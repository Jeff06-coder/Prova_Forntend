import { createJob } from '../../utils/job.js'
import MessageService from '../Services/MessageService.js'

/**
 * Fila save-message. O websocket só distribui a mensagem e entrega este job a um worker,
 * que grava no Postgres fora do túnel. Payload: { courseId, userId, text }.
 *
 * Até o Passo 8 o ChatMessageEvent ainda manda o formato antigo ({ ip, name, message, sentAt }):
 * nesse caso só avisa e retorna. Lançar erro devolveria a mensagem para a fila em loop.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const courseId = Number(payload?.courseId)
        const userId = Number(payload?.userId)
        const text = String(payload?.text ?? '').trim()

        const hasValidPayload = Number.isInteger(courseId) && courseId > 0 && Number.isInteger(userId) && userId > 0 && text !== ''

        if (!hasValidPayload) {
            console.warn('SaveMessageJob: payload sem courseId, userId e text; mensagem ignorada (o chat por curso entra no Passo 8)')
            return
        }

        await MessageService.create({ courseId, userId, text })

        console.log(`Mensagem do usuário ${userId} salva no curso ${courseId}`)
    }
})
