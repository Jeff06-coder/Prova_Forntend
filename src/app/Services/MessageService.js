import MessageModel from '../Models/MessageModel.js'

/**
 * Mensagens do chat por curso (cada curso é uma sala).
 * Quem grava é o SaveMessageJob (worker da fila save-message); quem lê o histórico é o chat e a Tool do MCP.
 */

const MAX_HISTORY = 100

/** Grava uma mensagem da sala do curso */
async function create({ courseId, userId, text }) {
    return MessageModel.create({
        id_course: courseId,
        id_user: userId,
        text: text
    })
}

/** Últimas mensagens da sala, da mais nova para a mais antiga, com o autor (id e nome) */
async function listLatestByCourse(courseId, limit = 50) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), MAX_HISTORY)

    return MessageModel.findAll({
        where: { id_course: courseId },
        order: [['created_at', 'DESC'], ['id', 'DESC']],
        limit: safeLimit,
        include: [{ association: 'user', attributes: ['id', 'name'] }]
    })
}

export default { create, listLatestByCourse }
export { create, listLatestByCourse }
