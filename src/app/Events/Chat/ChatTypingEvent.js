import { createEvent } from '../../../utils/event.js'
import ChatService from '../../Services/ChatService.js'

/**
 * chat:typing { roomId }: "fulano está digitando". Efêmero (não grava nada) e só de quem está na sala;
 * fora dela é ignorado em silêncio. Vai pelo exchange para a sala inteira (o próprio autor também recebe
 * e o cliente ignora o seu userId).
 */
export default createEvent({
    name: 'chat:typing',
    handle: async (payload, { socket, notify }) => {
        const roomId = ChatService.parseRoomId(payload?.roomId)

        if (!roomId) {
            socket.emit('chat:error', { roomId: null, message: 'Sala inválida' })
            return
        }

        if (socket.data.roomId !== roomId) {
            return
        }

        await notify('chat:typing', { roomId, userId: socket.data.userId, name: socket.data.name })
    }
})
