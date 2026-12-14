import { randomUUID } from 'node:crypto'
import { roomName } from './chatRoom.js'

const HEARTBEAT_MS = 5000
const EXPIRES_MS = 15000

/**
 * Presença POR SALA (quem está online em cada curso), compartilhada entre as réplicas do websocket.
 *
 * Cada réplica só conhece os sockets dela: publica no exchange (presence:instance) o mapa
 * { instance, rooms: { [roomId]: { userId, name }[] } } montado dos seus sockets que entraram numa sala,
 * e guarda o mapa das outras. A lista de uma sala é a união de todas as réplicas, SEM duplicar usuário
 * (o mesmo aluno com duas abas aparece uma vez). Réplica sem batimento por 15 s expira sozinha.
 *
 * Quando a lista de uma sala muda (inclusive quando fica vazia), cada réplica faz
 * io.to('course:<id>').emit('chat:online', ...): entrega só aos SEUS sockets daquela sala.
 */
export function createPresence({ io, notify }) {
    const instanceId = randomUUID()
    const byInstance = new Map()
    const lastSentByRoom = new Map()

    /** Mapa desta réplica, lido AO VIVO dos sockets conectados: { [roomId]: { userId, name }[] } */
    const localRooms = () => {
        const rooms = {}

        for (const socket of io.sockets.sockets.values()) {
            const roomId = socket.data.roomId

            if (!roomId) {
                continue
            }

            rooms[roomId] = [...(rooms[roomId] ?? []), { userId: socket.data.userId, name: socket.data.name }]
        }

        return rooms
    }

    /** Junta todas as réplicas (a nossa ao vivo, as outras pelo último batimento): roomId → usuários sem repetir */
    const mergedRooms = () => {
        const now = Date.now()
        const usersByRoom = new Map()

        const add = (rooms) => {
            for (const [roomKey, users] of Object.entries(rooms)) {
                const roomId = Number(roomKey)
                const usersById = usersByRoom.get(roomId) ?? new Map()

                users.forEach((user) => usersById.set(user.userId, user))
                usersByRoom.set(roomId, usersById)
            }
        }

        for (const [id, entry] of byInstance) {
            if (now - entry.seenAt > EXPIRES_MS) {
                byInstance.delete(id)
                continue
            }

            if (id === instanceId) {
                continue
            }

            add(entry.rooms)
        }

        add(localRooms())

        return new Map([...usersByRoom].map(([roomId, usersById]) => [
            roomId,
            [...usersById.values()].sort((first, second) => first.userId - second.userId)
        ]))
    }

    const listRoom = (roomId) => mergedRooms().get(roomId) ?? []

    /** Avisa só as salas cuja lista mudou desde o último envio (o batimento repete a mesma lista) */
    const broadcastChanged = () => {
        const rooms = mergedRooms()
        const roomIds = new Set([...rooms.keys(), ...lastSentByRoom.keys()])

        for (const roomId of roomIds) {
            const users = rooms.get(roomId) ?? []
            const json = JSON.stringify(users)

            if (lastSentByRoom.get(roomId) === json) {
                continue
            }

            io.to(roomName(roomId)).emit('chat:online', { roomId, users })

            if (users.length === 0) {
                lastSentByRoom.delete(roomId)
                continue
            }

            lastSentByRoom.set(roomId, json)
        }
    }

    const publish = () => notify('presence:instance', { instance: instanceId, rooms: localRooms() })

    // Chegou o mapa de uma réplica (inclusive o nosso, que volta pelo exchange)
    const receive = (payload) => {
        const isValid = payload && typeof payload.instance === 'string' && payload.rooms && typeof payload.rooms === 'object'

        if (!isValid) {
            return
        }

        byInstance.set(payload.instance, { rooms: payload.rooms, seenAt: Date.now() })
        broadcastChanged()
    }

    setInterval(() => {
        publish().catch((error) => console.error('Erro ao publicar a presença:', error))
        broadcastChanged()
    }, HEARTBEAT_MS)

    return { publish, receive, listRoom }
}
