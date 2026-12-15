import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import type { ChatError, ChatMessage, ChatOnline, ChatOnlineUser, ClientToServerEvents, ServerToClientEvents } from "../types/chat"

// V9 de verdade: passo 12. Aqui é só o mínimo para usar o contrato novo (sala por curso, autor pelo token).

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>

const formatTime = (sentAt: number): string =>
    new Date(sentAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

// O chat por curso: o túnel só abre com o cookie auth_token (login antes). Digita o id do curso e entra na sala.
export const ChatApp = () => {
    const [roomDraft, setRoomDraft] = useState("")
    const [roomId, setRoomId] = useState<number | null>(null)
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [online, setOnline] = useState<ChatOnlineUser[]>([])
    const [error, setError] = useState("")
    const [text, setText] = useState("")
    const [isConnected, setIsConnected] = useState(false)

    const socketRef = useRef<ChatSocket | null>(null)

    // Abre o túnel ao escolher a sala; a limpeza fecha a conexão
    useEffect(() => {
        if (roomId === null) {
            return
        }

        const socket: ChatSocket = io({ transports: ["websocket"], withCredentials: true })

        const handleConnect = () => {
            setIsConnected(true)
            socket.emit("chat:join", { roomId })
        }
        const handleDisconnect = () => setIsConnected(false)
        const handleConnectError = () => setError("Não foi possível conectar: faça login antes de abrir o chat.")
        const handleMessage = (message: ChatMessage) => setMessages(current => [...current, message])
        const handleOnline = (payload: ChatOnline) => setOnline(payload.users)
        const handleChatError = (payload: ChatError) => setError(payload.message)

        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        socket.on("connect_error", handleConnectError)
        socket.on("chat:message", handleMessage)
        socket.on("chat:online", handleOnline)
        socket.on("chat:error", handleChatError)

        socketRef.current = socket

        return () => {
            socket.removeAllListeners()
            socket.disconnect()
        }
    }, [roomId])

    const handleRoomDraftChange = (event: ChangeEvent<HTMLInputElement>) => setRoomDraft(event.target.value)
    const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => setText(event.target.value)

    const handleJoin = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const id = Number(roomDraft)

        if (!Number.isInteger(id) || id <= 0) {
            setError("Informe o id do curso (inteiro positivo).")
            return
        }

        setError("")
        setMessages([])
        setOnline([])
        setRoomId(id)
    }

    const handleSend = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const trimmed = text.trim()

        if (!trimmed || !isConnected || roomId === null) {
            return
        }

        socketRef.current?.emit("chat:message", { roomId, text: trimmed })
        setText("")
    }

    return (
        <div className="card">
            <form className="card-header d-flex gap-2 align-items-center" onSubmit={handleJoin}>
                <label className="form-label mb-0" htmlFor="chat-room">Curso (id)</label>
                <input
                    id="chat-room"
                    className="form-control"
                    style={{ maxWidth: "8rem" }}
                    type="number"
                    min={1}
                    value={roomDraft}
                    onChange={handleRoomDraftChange}
                />
                <button className="btn btn-primary" type="submit">Entrar na sala</button>
                <span className={`badge ms-auto ${isConnected ? "text-bg-success" : "text-bg-secondary"}`}>
                    {isConnected ? "conectado" : "desconectado"}
                </span>
            </form>

            {error && <div className="alert alert-danger m-3 mb-0">{error}</div>}

            <div className="card-body" style={{ height: "45vh", overflowY: "auto" }}>
                {messages.map(message => (
                    <p key={`${message.sentAt}-${message.userId}-${message.text}`} className="mb-1">
                        <small className="text-muted">{message.name} · {formatTime(message.sentAt)}</small><br />
                        {message.text}
                    </p>
                ))}
            </div>

            <form className="card-footer d-flex gap-2" onSubmit={handleSend}>
                <input
                    className="form-control"
                    value={text}
                    onChange={handleTextChange}
                    placeholder="Digite uma mensagem..."
                    maxLength={500}
                />
                <button className="btn btn-primary" type="submit" disabled={!isConnected}>Enviar</button>
            </form>

            <div className="card-footer">
                <strong>Online ({online.length}):</strong> {online.map(user => user.name).join(", ")}
            </div>
        </div>
    )
}
