import elastic from '../../database/connections/elastic.js'
import UserModel from '../Models/UserModel.js'
import HttpError from '../Errors/HttpError.js'
import { sleep } from '../../utils/sleep.js'

/**
 * Cópia dos usuários no Elasticsearch (índice "users"), só para a busca textual.
 * O Postgres é a fonte da verdade: o índice guarda só os campos que a busca usa.
 * Quem escreve aqui é exclusivamente o SyncElasticJob (fila sync-elastic).
 */
export const INDEX = 'users'

const textWithKeyword = {
    type: 'text',
    fields: {
        keyword: { type: 'keyword', ignore_above: 256 }
    }
}

/**
 * dynamic: strict → qualquer campo fora deste mapping é REJEITADO pelo Elastic.
 * Assim password, birth_date etc. não entram no índice nem por engano.
 */
export const INDEX_MAPPING = {
    mappings: {
        dynamic: 'strict',
        properties: {
            name: textWithKeyword,
            email: textWithKeyword,
            job_title: textWithKeyword,
            bio: textWithKeyword,
            city: textWithKeyword,
            state: textWithKeyword
        }
    }
}

/** Campos e pesos da busca: nome vale mais que e-mail, que vale mais que o resto */
const SEARCH_FIELDS = ['name^3', 'email^2', 'job_title', 'bio', 'city']

/** Espera do Elastic subindo (logo depois do docker compose up): até 30 tentativas, 2 s entre elas */
const WAIT_ATTEMPTS = 30
const WAIT_SECONDS = 2

/** "Pronto" em memória: depois da primeira confirmação, não pergunta mais ao Elastic */
const indexState = { isReady: false }

function isStatus(error, status) {
    return error?.response?.status === status
}

function errorType(error) {
    return error?.response?.data?.error?.type
}

/**
 * HEAD /users esperando o Elastic aceitar conexão. Sem resposta HTTP (ECONNREFUSED, timeout) = ainda subindo:
 * espera e tenta de novo. Sem isso o worker consumiria o job, falharia e a mensagem se perderia (o worker dá ack).
 */
async function headIndexWhenUp() {
    for (const attempt of Array.from({ length: WAIT_ATTEMPTS }, (_, index) => index + 1)) {
        try {
            return await elastic.head(`/${INDEX}`, {
                validateStatus: (code) => code === 200 || code === 404
            })
        } catch (error) {
            const isNotUpYet = !error.response && attempt < WAIT_ATTEMPTS

            if (!isNotUpYet) {
                throw error
            }

            console.warn(`Elasticsearch ainda não respondeu (${error.code ?? error.message}); tentativa ${attempt}/${WAIT_ATTEMPTS}`)
            await sleep(WAIT_SECONDS)
        }
    }
}

/**
 * Garante o índice com o mapping (idempotente):
 * HEAD 200 → já existe; 404 → cria (PUT com o mapping); 400 resource_already_exists_exception
 * (outro worker criou no meio do caminho) → pronto também.
 */
export async function ensureIndex() {
    if (indexState.isReady) {
        return
    }

    const { status } = await headIndexWhenUp()

    if (status === 200) {
        indexState.isReady = true
        return
    }

    try {
        await elastic.put(`/${INDEX}`, INDEX_MAPPING)
    } catch (error) {
        const isAlreadyCreated = isStatus(error, 400) && errorType(error) === 'resource_already_exists_exception'

        if (!isAlreadyCreated) {
            throw error
        }
    }

    indexState.isReady = true
}

/** Documento do Elastic a partir do usuário do Postgres: só os campos do mapping */
export function toDocument(user) {
    return {
        name: user.name,
        email: user.email,
        job_title: user.job_title,
        bio: user.bio,
        city: user.city,
        state: user.state
    }
}

/** Cria ou substitui o documento: PUT /users/_doc/{id} (upsert) */
async function upsert(user) {
    const { data } = await elastic.put(`/${INDEX}/_doc/${user.id}`, toDocument(user))

    return data.result // "created" ou "updated"
}

/** Remove o documento; 404 não é erro (o objetivo era ele não existir) */
async function remove(id) {
    const { data } = await elastic.delete(`/${INDEX}/_doc/${id}`, {
        validateStatus: (status) => status === 200 || status === 404
    })

    return data.result ?? 'not_found' // "deleted" ou "not_found"
}

/**
 * Sincroniza um usuário pelo id: lê o estado ATUAL no Postgres e espelha no Elastic.
 * Existe → upsert. Não existe mais → remove. Serve para criar, atualizar e excluir.
 */
async function sync(id) {
    const user = await UserModel.findByPk(id)

    if (!user) {
        return remove(id)
    }

    return upsert(user)
}

/**
 * Etapa 1 da busca: o Elastic decide QUEM aparece e em que ordem (relevância, _score),
 * e devolve só os ids (_source: false). Os dados vêm do Postgres depois (UserService.search).
 * multi_match com fuzziness AUTO: tolera erro de digitação ("alnuo" acha "Aluno").
 * Índice inexistente → nada encontrado. Elastic fora do ar ou 5xx → 503.
 */
async function searchIds(q, { page, limit }) {
    try {
        const { data } = await elastic.post(`/${INDEX}/_search`, {
            _source: false,
            from: (page - 1) * limit,
            size: limit,
            track_total_hits: true,
            query: {
                multi_match: {
                    query: q,
                    fields: SEARCH_FIELDS,
                    fuzziness: 'AUTO'
                }
            }
        })

        return {
            total: data.hits.total.value,
            ids: data.hits.hits.map((hit) => Number(hit._id))
        }
    } catch (error) {
        if (isStatus(error, 404) && errorType(error) === 'index_not_found_exception') {
            return { total: 0, ids: [] }
        }

        console.error('Busca no Elasticsearch falhou:', error.message)
        throw new HttpError(503, 'Busca indisponível')
    }
}

export default {
    INDEX,
    INDEX_MAPPING,
    ensureIndex,
    toDocument,
    upsert,
    remove,
    sync,
    searchIds
}
