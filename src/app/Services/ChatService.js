import HttpError from '../Errors/HttpError.js'
import CourseModel from '../Models/CourseModel.js'
import EnrollmentService from './EnrollmentService.js'
import MessageService from './MessageService.js'

/**
 * Regras do chat por curso (cada curso é uma sala), usadas pelos Events do websocket
 * e pela rota REST de histórico (GET /courses/:id/messages).
 * Só quem está matriculado entra na sala; o autor vem sempre do token, nunca do payload.
 */

export const MAX_TEXT_LENGTH = 500
export const HISTORY_LIMIT = 50

/** Id da sala vindo do cliente: inteiro positivo (número ou texto só com dígitos) ou null */
export function parseRoomId(value) {
    const isDigitsText = typeof value === 'string' && /^\d+$/.test(value)
    const id = isDigitsText ? Number(value) : value

    if (!Number.isSafeInteger(id) || id <= 0) {
        return null
    }

    return id
}

/** 404 se o curso não existe; 403 se o usuário não está matriculado nele */
export async function assertCanJoin(userId, courseId) {
    const course = await CourseModel.findByPk(courseId, { attributes: ['id'] })

    if (!course) {
        throw new HttpError(404, 'Curso não encontrado')
    }

    const isEnrolled = await EnrollmentService.isEnrolled(userId, courseId)

    if (!isEnrolled) {
        throw new HttpError(403, 'Você não está matriculado neste curso')
    }
}

/** Texto da mensagem: trim, de 1 a 500 caracteres; senão 400 */
export function normalizeText(value) {
    const text = typeof value === 'string' ? value.trim() : ''

    if (text.length === 0) {
        throw new HttpError(400, 'A mensagem não pode ser vazia')
    }

    if (text.length > MAX_TEXT_LENGTH) {
        throw new HttpError(400, `A mensagem aceita até ${MAX_TEXT_LENGTH} caracteres`)
    }

    return text
}

/** Mensagem do banco → mesmo formato do evento chat:message (sentAt em ms) */
export function toChatMessage(message) {
    return {
        id: message.id,
        roomId: message.id_course,
        userId: message.id_user,
        name: message.user?.name ?? null,
        text: message.text,
        sentAt: new Date(message.created_at).getTime()
    }
}

/**
 * Histórico da sala (as 50 últimas), em ordem CRONOLÓGICA (mais antiga primeiro) e no formato do
 * chat:message: a tela junta histórico e tempo real sem conversão.
 */
export async function listHistory(userId, courseId) {
    await assertCanJoin(userId, courseId)

    const latest = await MessageService.listLatestByCourse(courseId, HISTORY_LIMIT)

    return [...latest].reverse().map(toChatMessage)
}

export default { MAX_TEXT_LENGTH, HISTORY_LIMIT, parseRoomId, assertCanJoin, normalizeText, toChatMessage, listHistory }
