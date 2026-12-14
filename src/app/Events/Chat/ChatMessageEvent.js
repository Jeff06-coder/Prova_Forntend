import { createEvent } from '../../../utils/event.js'
import { emitChatError } from '../../../utils/chatRoom.js'
import ChatService from '../../Services/ChatService.js'
import SaveMessageJob from '../../Jobs/SaveMessageJob.js'

/**
 * chat:message { roomId, text }: só de quem já entrou na sala. Autor (userId, nome) vem do token (socket.data).
 * O Event NÃO entrega nada na tela nem grava no banco: publica no exchange (cada réplica entrega à sala)
 * e despacha o SaveMessageJob na fila save-message (um worker grava no Postgres).
 */
export default createEvent({
    name: 'chat:message',
    handle: async (payload, { socket, notify }) => {
        const roomId = ChatService.parseRoomId(payload?.roomId)

        if (!roomId) {
            socket.emit('chat:error', { roomId: null, message: 'Sala inválida' })
            return
        }

        if (socket.data.roomId !== roomId) {
            socket.emit('chat:error', { roomId, message: 'Entre na sala antes de enviar' })
            return
        }

        try {
            const text = ChatService.normalizeText(payload?.text)
            const { userId, name } = socket.data

            await notify('chat:message', { id: null, roomId, userId, name, text, sentAt: Date.now() })
            await SaveMessageJob.dispatch('save-message', { courseId: roomId, userId, text }, { persistent: true })
        } catch (error) {
            emitChatError(socket, roomId, error)
        }
    }
})
