import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import type { ChatError, ChatMessage, ChatOnline, ChatOnlineUser, ClientToServerEvents, ServerToClientEvents } from "../types/chat"

// V9 de verdade: passo 12. Aqui é só o mínimo para usar o contrato novo (sala por curso, autor pelo token).

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>

function formatTime(sentAt: number): string {
    return new Date(sentAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}

// O chat por curso: o túnel só abre com o cookie auth_token (login antes). Digita o id do curso e entra na sala.
export function ChatApp() {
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

        const socket: ChatSocket = io({ transports: ["websocket"] })

        const aoConectar = () => {
            setIsConnected(true)
            socket.emit("chat:join", { roomId })
        }
        const aoDesconectar = () => setIsConnected(false)
        const aoFalharConexao = () => setError("Não foi possível conectar: faça login antes de abrir o chat.")
        const aoReceber = (message: ChatMessage) => setMessages(current => [...current, message])
        const aoReceberOnline = (payload: ChatOnline) => setOnline(payload.users)
        const aoReceberErro = (payload: ChatError) => setError(payload.message)

        socket.on("connect", aoConectar)
        socket.on("disconnect", aoDesconectar)
        socket.on("connect_error", aoFalharConexao)
        socket.on("chat:message", aoReceber)
        socket.on("chat:online", aoReceberOnline)
        socket.on("chat:error", aoReceberErro)

        socketRef.current = socket

        return () => {
            socket.removeAllListeners()
            socket.disconnect()
        }
    }, [roomId])

    function aoEntrar(event: FormEvent<HTMLFormElement>) {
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

    function aoEnviar(event: FormEvent<HTMLFormElement>) {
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
            <form className="card-header d-flex gap-2 align-items-center" onSubmit={aoEntrar}>
                <label className="form-label mb-0" htmlFor="chat-room">Curso (id)</label>
                <input
                    id="chat-room"
                    className="form-control"
                    style={{ maxWidth: "8rem" }}
                    type="number"
                    min={1}
                    value={roomDraft}
                    onChange={event => setRoomDraft(event.target.value)}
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

            <form className="card-footer d-flex gap-2" onSubmit={aoEnviar}>
                <input
                    className="form-control"
                    value={text}
                    onChange={event => setText(event.target.value)}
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
