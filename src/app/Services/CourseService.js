import { Op } from 'sequelize'
import CourseModel from '../Models/CourseModel.js'
import HttpError from '../Errors/HttpError.js'
import { buildPage } from '../../utils/pagination.js'
import { pickFields, isRequiredText } from '../../utils/fields.js'
import CacheService, { COURSES_LIST_PREFIX } from './CacheService.js'

/** Cursos da faculdade (CRUD). Cada curso também é uma sala de chat. */

const COURSE_FIELDS = ['name', 'professor']

function validate(fields, isCreate) {
    const errors = []

    for (const field of COURSE_FIELDS) {
        const isPresent = fields[field] !== undefined

        if ((isCreate || isPresent) && !isRequiredText(fields[field], 255)) {
            errors.push(`${field} é obrigatório (até 255 caracteres)`)
        }
    }

    if (!isCreate && Object.keys(fields).length === 0) {
        errors.push(`informe ao menos um campo: ${COURSE_FIELDS.join(', ')}`)
    }

    if (errors.length > 0) {
        throw new HttpError(400, 'Dados inválidos', errors)
    }
}

function trimAll(fields) {
    return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]))
}

async function ensureNameIsFree(name, exceptId = null) {
    const where = exceptId === null ? { name } : { name, id: { [Op.ne]: exceptId } }
    const existing = await CourseModel.findOne({ where, attributes: ['id'] })

    if (existing) {
        throw new HttpError(409, 'Já existe um curso com esse nome')
    }
}

/** Invalida todas as páginas da listagem de cursos (courses:list:*), depois de gravar no Postgres */
async function invalidateCoursesList() {
    return CacheService.invalidatePrefix(COURSES_LIST_PREFIX)
}

/** Listagem paginada (id ASC) com cache-aside: devolve { value, isHit } */
async function list({ page, limit }) {
    return CacheService.remember({
        resource: 'courses',
        key: `${COURSES_LIST_PREFIX}page=${page}:limit=${limit}`,
        loader: async () => {
            const { rows, count } = await CourseModel.findAndCountAll({
                order: [['id', 'ASC']],
                limit,
                offset: (page - 1) * limit
            })

            return buildPage({ page, limit, total: count, data: rows })
        }
    })
}

async function findById(id) {
    const course = await CourseModel.findByPk(id)

    if (!course) {
        throw new HttpError(404, 'Curso não encontrado')
    }

    return course
}

async function create(data) {
    const fields = pickFields(data, COURSE_FIELDS)

    validate(fields, true)

    const values = trimAll(fields)

    await ensureNameIsFree(values.name)

    const course = await CourseModel.create(values)

    await invalidateCoursesList()

    return course
}

async function update(id, data) {
    const fields = pickFields(data, COURSE_FIELDS)

    validate(fields, false)

    const course = await findById(id)
    const values = trimAll(fields)

    if (values.name !== undefined) {
        await ensureNameIsFree(values.name, id)
    }

    course.set(values)
    await course.save()

    await invalidateCoursesList()

    return course
}

/** Apaga o curso: o CASCADE leva as matrículas e as mensagens da sala */
async function remove(id) {
    const course = await findById(id)

    await course.destroy()

    await invalidateCoursesList()
}

export default { list, findById, create, update, remove }
