import { createJob } from '../../utils/job.js'
import MessageService from '../Services/MessageService.js'

/**
 * Fila save-message. O websocket só distribui a mensagem e entrega este job a um worker,
 * que grava no Postgres fora do túnel. Payload: { courseId, userId, text } (o ChatMessageEvent já validou).
 *
 * Payload inválido (ex.: formato antigo { ip, name, message }) só avisa e retorna:
 * lançar erro não ajudaria, a mensagem nunca vai ficar válida.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const courseId = Number(payload?.courseId)
        const userId = Number(payload?.userId)
        const text = String(payload?.text ?? '').trim()

        const hasValidPayload = Number.isInteger(courseId) && courseId > 0 && Number.isInteger(userId) && userId > 0 && text !== ''

        if (!hasValidPayload) {
            console.warn('SaveMessageJob: payload sem courseId, userId e text; mensagem ignorada')
            return
        }

        await MessageService.create({ courseId, userId, text })

        console.log(`Mensagem do usuário ${userId} salva no curso ${courseId}`)
    }
})
