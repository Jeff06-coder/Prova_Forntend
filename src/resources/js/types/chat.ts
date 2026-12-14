/**
 * Contrato do chat por curso (websocket + histórico REST). Espelha docs/websocket.md.
 * Cada curso é uma sala (roomId = id do curso); userId e name vêm SEMPRE do token no servidor.
 */

/** Mensagem: no tempo real (chat:message) o id vem null; no histórico (GET /courses/:id/messages), o id do banco */
export type ChatMessage = {
    id: number | null
    roomId: number
    userId: number
    name: string
    text: string
    sentAt: number
}

/** "fulano está digitando": o próprio autor também recebe, o cliente ignora o seu userId */
export type ChatTyping = {
    roomId: number
    userId: number
    name: string
}

export type ChatOnlineUser = {
    userId: number
    name: string
}

/** Quem está online na sala (sem duplicar usuário com duas abas); chega quando a lista muda */
export type ChatOnline = {
    roomId: number
    users: ChatOnlineUser[]
}

/** Erro só para o socket que errou (sala inválida, não matriculado, mensagem vazia...) */
export type ChatError = {
    roomId: number | null
    message: string
}

/** Cliente → servidor */
export type ClientToServerEvents = {
    "chat:join": (payload: { roomId: number }) => void
    "chat:message": (payload: { roomId: number; text: string }) => void
    "chat:typing": (payload: { roomId: number }) => void
}

/** Servidor → cliente */
export type ServerToClientEvents = {
    "chat:message": (payload: ChatMessage) => void
    "chat:typing": (payload: ChatTyping) => void
    "chat:online": (payload: ChatOnline) => void
    "chat:error": (payload: ChatError) => void
}
