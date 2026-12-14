import { createEvent } from '../../../utils/event.js'
import { roomName, emitChatError } from '../../../utils/chatRoom.js'
import ChatService from '../../Services/ChatService.js'

/**
 * chat:join { roomId }: entra na sala do curso. Só quem está matriculado (ChatService.assertCanJoin).
 * Troca de sala sai da anterior. Depois publica a presença: a lista nova chega à sala como chat:online.
 * Entrar duas vezes na mesma sala é inofensivo.
 */
export default createEvent({
    name: 'chat:join',
    handle: async (payload, { socket, presence }) => {
        const roomId = ChatService.parseRoomId(payload?.roomId)

        if (!roomId) {
            socket.emit('chat:error', { roomId: null, message: 'Sala inválida' })
            return
        }

        try {
            await ChatService.assertCanJoin(socket.data.userId, roomId)
        } catch (error) {
            emitChatError(socket, roomId, error)
            return
        }

        const previousRoomId = socket.data.roomId

        if (previousRoomId && previousRoomId !== roomId) {
            socket.leave(roomName(previousRoomId))
        }

        socket.join(roomName(roomId))
        socket.data.roomId = roomId

        // Quem acabou de entrar recebe a lista atual mesmo que ela não mude (ex.: 2ª aba do mesmo usuário)
        socket.emit('chat:online', { roomId, users: presence.listRoom(roomId) })

        await presence.publish()
    }
})
