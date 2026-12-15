import { Op } from 'sequelize'
import UserModel from '../Models/UserModel.js'
import AddressModel from '../Models/AddressModel.js'
import CourseModel from '../Models/CourseModel.js'
import HttpError from '../Errors/HttpError.js'
import SyncElasticJob from '../Jobs/SyncElasticJob.js'
import UserElasticService from './UserElasticService.js'
import ImageService from './ImageService.js'
import CacheService, { USERS_LIST_PREFIX } from './CacheService.js'
import { hashPassword } from './PasswordService.js'
import { buildPage } from '../../utils/pagination.js'
import { pickFields, isRequiredText } from '../../utils/fields.js'

/**
 * Regra de negócio de usuário, compartilhada por Controllers, Commands e Tools.
 * Nenhuma função conhece request/response. A senha nunca sai daqui (defaultScope + toJSON do Model)
 * e nunca vai no payload do Job: ele recebe só o id.
 */

const PROFILE_FIELDS = ['job_title', 'bio', 'city', 'state', 'birth_date']

/** Cadastro (POST /users) e edição (PUT /me) aceitam os mesmos campos: nunca id, picture ou is_active */
const EDITABLE_FIELDS = ['name', 'email', 'password', ...PROFILE_FIELDS]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MIN_PASSWORD_LENGTH = 6

const ELASTIC_QUEUE = 'sync-elastic'

const MAX_SEARCH_LENGTH = 100

/** O Elastic recusa from + size acima de 10000 (index.max_result_window) */
const MAX_SEARCH_WINDOW = 10000

function normalizeEmail(email) {
    return String(email).trim().toLowerCase()
}

function isValidDate(value) {
    if (!DATE_PATTERN.test(value)) {
        return false
    }

    const date = new Date(`${value}T00:00:00Z`)

    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** Texto opcional de perfil: null/"" limpa o campo; senão string até maxLength */
function isOptionalText(value, maxLength) {
    if (value === null || value === '') {
        return true
    }

    return typeof value === 'string' && value.length <= maxLength
}

/** Campos de perfil vazios viram null; state em maiúsculas */
function normalizeProfile(data) {
    const normalized = { ...data }

    for (const field of PROFILE_FIELDS) {
        if (normalized[field] === '') {
            normalized[field] = null
        }
    }

    if (typeof normalized.state === 'string') {
        normalized.state = normalized.state.toUpperCase()
    }

    return normalized
}

/** Valida os campos que vieram; isCreate exige name, email e password */
function validate(data, isCreate) {
    const errors = []

    const hasName = data.name !== undefined
    const hasEmail = data.email !== undefined
    const hasPassword = data.password !== undefined

    if ((isCreate || hasName) && !isRequiredText(data.name)) {
        errors.push('name é obrigatório (até 255 caracteres)')
    }

    if ((isCreate || hasEmail) && !(typeof data.email === 'string' && EMAIL_PATTERN.test(data.email.trim()))) {
        errors.push('email é obrigatório e precisa ser um e-mail válido')
    }

    if ((isCreate || hasPassword) && !(typeof data.password === 'string' && data.password.length >= MIN_PASSWORD_LENGTH)) {
        errors.push(`password é obrigatório (mínimo ${MIN_PASSWORD_LENGTH} caracteres)`)
    }

    if (data.job_title !== undefined && !isOptionalText(data.job_title, 100)) {
        errors.push('job_title deve ser texto (até 100 caracteres)')
    }

    if (data.bio !== undefined && !isOptionalText(data.bio, 5000)) {
        errors.push('bio deve ser texto')
    }

    if (data.city !== undefined && !isOptionalText(data.city, 100)) {
        errors.push('city deve ser texto (até 100 caracteres)')
    }

    if (data.state !== undefined && !(isOptionalText(data.state, 2) && (!data.state || /^[A-Za-z]{2}$/.test(data.state)))) {
        errors.push('state deve ser a sigla da UF, com 2 letras')
    }

    if (data.birth_date !== undefined && data.birth_date !== null && data.birth_date !== '' && !(typeof data.birth_date === 'string' && isValidDate(data.birth_date))) {
        errors.push('birth_date deve estar no formato AAAA-MM-DD')
    }

    if (errors.length > 0) {
        throw new HttpError(400, 'Dados inválidos', errors)
    }
}

async function ensureEmailIsFree(email, exceptUserId = null) {
    const where = exceptUserId === null ? { email } : { email, id: { [Op.ne]: exceptUserId } }
    const existing = await UserModel.findOne({ where, attributes: ['id'] })

    if (existing) {
        throw new HttpError(409, 'E-mail já cadastrado')
    }
}

/**
 * Espelha o usuário no Elasticsearch fora do ciclo HTTP (fila sync-elastic). Payload: só { id }.
 * O Postgres é a fonte da verdade: se o RabbitMQ falhar, a operação não é desfeita (o reindex corrige).
 */
async function dispatchElasticSync(userId) {
    try {
        // persistent: a mensagem sobrevive a um restart do RabbitMQ (a fila já é durable)
        await SyncElasticJob.dispatch(ELASTIC_QUEUE, { id: userId }, { persistent: true })
    } catch (error) {
        console.error(`Falha ao despachar SyncElasticJob do usuário ${userId}:`, error.message)
    }
}

async function findUserOrFail(userId) {
    const user = await UserModel.findByPk(userId)

    if (!user) {
        throw new HttpError(404, 'Usuário não encontrado')
    }

    return user
}

/**
 * Invalida todas as páginas da listagem de usuários (users:list:*). Chamada DEPOIS de gravar no Postgres
 * por create/update/remove daqui e pelo ImageService (a foto muda picture, que aparece na listagem).
 */
export async function invalidateUsersList() {
    return CacheService.invalidatePrefix(USERS_LIST_PREFIX)
}

/**
 * Listagem paginada (id ASC) com cache-aside: devolve { value, isHit }.
 * page e limit já chegam sanitizados pelo parsePagination, então a chave não explode em variações.
 */
async function list({ page, limit }) {
    return CacheService.remember({
        resource: 'users',
        key: `${USERS_LIST_PREFIX}page=${page}:limit=${limit}`,
        loader: async () => {
            const { rows, count } = await UserModel.findAndCountAll({
                order: [['id', 'ASC']],
                limit,
                offset: (page - 1) * limit
            })

            return buildPage({ page, limit, total: count, data: rows })
        }
    })
}

/**
 * Busca textual (GET /search/users e, no Passo 9, a Tool do MCP).
 * Etapa 1: o Elasticsearch decide quem aparece e em que ordem (relevância) e devolve só ids + total.
 * Etapa 2: o Postgres completa os dados (WHERE id IN, sem password) e a lista é reordenada pelos ids.
 * Usuário apagado no Postgres e ainda no índice simplesmente some da página.
 */
async function search(q, { page, limit }) {
    const query = String(q ?? '').trim()

    if (query === '') {
        throw new HttpError(400, 'Informe o termo de busca (q)')
    }

    if (query.length > MAX_SEARCH_LENGTH) {
        throw new HttpError(400, `O termo de busca (q) aceita até ${MAX_SEARCH_LENGTH} caracteres`)
    }

    if ((page - 1) * limit + limit > MAX_SEARCH_WINDOW) {
        return buildPage({ page, limit, total: 0, data: [] })
    }

    const { total, ids } = await UserElasticService.searchIds(query, { page, limit })

    if (ids.length === 0) {
        return buildPage({ page, limit, total, data: [] })
    }

    const users = await UserModel.findAll({ where: { id: ids } })
    const usersById = new Map(users.map((user) => [user.id, user]))
    const data = ids.map((id) => usersById.get(id)).filter((user) => user !== undefined)

    return buildPage({ page, limit, total, data })
}

/** Só { id, name } do usuário, em objeto puro, ou null (handshake do websocket) */
async function findPublicById(id) {
    const user = await UserModel.findByPk(id, { attributes: ['id', 'name'] })

    if (!user) {
        return null
    }

    return { id: user.id, name: user.name }
}

/** O próprio usuário, com endereços e cursos (sem os dados da pivô) */
async function findMe(userId) {
    const user = await UserModel.findByPk(userId, {
        include: [
            { model: AddressModel, as: 'addresses' },
            { model: CourseModel, as: 'courses', through: { attributes: [] } }
        ],
        order: [
            [{ model: AddressModel, as: 'addresses' }, 'id', 'ASC'],
            [{ model: CourseModel, as: 'courses' }, 'id', 'ASC']
        ]
    })

    if (!user) {
        throw new HttpError(404, 'Usuário não encontrado')
    }

    return user
}

async function create(data) {
    const fields = pickFields(data, EDITABLE_FIELDS)

    validate(fields, true)

    const values = normalizeProfile(fields)

    values.name = values.name.trim()
    values.email = normalizeEmail(values.email)

    await ensureEmailIsFree(values.email)

    values.password = await hashPassword(values.password)

    const user = await UserModel.create(values)

    await invalidateUsersList()
    await dispatchElasticSync(user.id)

    return user
}

async function update(userId, data) {
    const fields = pickFields(data, EDITABLE_FIELDS)

    validate(fields, false)

    const user = await findUserOrFail(userId)
    const values = normalizeProfile(fields)

    if (values.name !== undefined) {
        values.name = values.name.trim()
    }

    if (values.email !== undefined) {
        values.email = normalizeEmail(values.email)
        await ensureEmailIsFree(values.email, userId)
    }

    if (values.password !== undefined) {
        values.password = await hashPassword(values.password)
    }

    user.set(values)
    await user.save()

    await invalidateUsersList()
    await dispatchElasticSync(user.id)

    return user
}

/** Exclui a própria conta: foto do disco, usuário (CASCADE leva endereços, matrículas e mensagens) e índice */
async function remove(userId) {
    const user = await findUserOrFail(userId)

    await ImageService.remove(userId)
    await user.destroy()

    await invalidateUsersList()

    // O Job não acha mais o usuário no Postgres e remove o documento do Elasticsearch
    await dispatchElasticSync(userId)
}

export default { list, search, findPublicById, findMe, create, update, remove, invalidateUsersList }
