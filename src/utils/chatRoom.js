import HttpError from '../app/Errors/HttpError.js'

/**
 * Sala do chat no Socket.IO: cada curso é uma sala "course:<id>".
 * Usado pelo _websocket.js (volta do exchange), pela presença e pelos Events.
 */
export const roomName = (roomId) => `course:${roomId}`

/**
 * Responde o erro do chat SÓ para o socket que errou (socket.emit direto, nunca pelo exchange).
 * HttpError (regra do Service) → a mensagem dele; erro inesperado → loga e manda uma mensagem genérica.
 */
export function emitChatError(socket, roomId, error) {
    if (error instanceof HttpError) {
        socket.emit('chat:error', { roomId, message: error.message })
        return
    }

    console.error('Erro inesperado no chat:', error)
    socket.emit('chat:error', { roomId, message: 'Erro inesperado no chat' })
}

export default { roomName, emitChatError }
