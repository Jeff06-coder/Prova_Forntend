import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import { chatApi } from "../api/chatApi"
import { enrollmentApi } from "../api/enrollmentApi"
import { useAxios } from "../hooks/useAxios"
import type { ChatError, ChatMessage, ChatOnline, ChatOnlineUser, ChatTyping, ClientToServerEvents, ServerToClientEvents } from "../types/chat"
import type { Course } from "../types/course"
import type { User } from "../types/user"
import { RequestState } from "./RequestState"

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>

type ChatViewProps = { user: User }

/** "fulano está digitando…" some depois disso sem novo aviso */
const TYPING_TIMEOUT_MS = 2000

const formatTime = (sentAt: number): string =>
    new Date(sentAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

const getMessageKey = ({ id, sentAt, userId }: ChatMessage, index: number): string => `${id ?? "live"}-${sentAt}-${userId}-${index}`

/** V9: chat por curso. Salas = cursos em que estou matriculado; o autor vem do token no servidor */
export const ChatView = ({ user }: ChatViewProps) => {
    const [roomId, setRoomId] = useState<number | null>(null)
    const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([])
    const [online, setOnline] = useState<ChatOnlineUser[]>([])
    const [typingName, setTypingName] = useState("")
    const [socketError, setSocketError] = useState("")
    const [text, setText] = useState("")
    const [isConnected, setIsConnected] = useState(false)

    const socketRef = useRef<ChatSocket | null>(null)
    const bottomRef = useRef<HTMLDivElement>(null)
    const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const rooms = useAxios<Course[]>({ key: `rooms:${user.id}`, request: enrollmentApi.list })
    const history = useAxios<ChatMessage[]>({
        key: roomId === null ? null : `history:${roomId}`,
        request: (signal) => chatApi.history(roomId ?? 0, signal)
    })

    // Um túnel por sala: abre ao escolher, a limpeza fecha (socket.disconnect)
    useEffect(() => {
        if (roomId === null) {
            return
        }

        const socket: ChatSocket = io({ transports: ["websocket"], withCredentials: true })
        socketRef.current = socket

        const clearTyping = () => {
            setTypingName("")
        }

        const handleConnect = () => {
            setIsConnected(true)
            setSocketError("")
            socket.emit("chat:join", { roomId })
        }
        const handleDisconnect = () => setIsConnected(false)
        const handleConnectError = () => setSocketError("Não foi possível conectar ao chat. Faça login de novo.")
        const handleMessage = (message: ChatMessage) => {
            if (message.roomId !== roomId) {
                return
            }

            setLiveMessages((current) => [...current, message])
        }
        const handleOnline = (payload: ChatOnline) => setOnline(payload.users)
        const handleChatError = ({ message }: ChatError) => setSocketError(message)
        const handleTyping = ({ userId, name, roomId: typingRoomId }: ChatTyping) => {
            if (userId === user.id || typingRoomId !== roomId) {
                return
            }

            setTypingName(name)

            if (typingTimerRef.current) {
                clearTimeout(typingTimerRef.current)
            }

            typingTimerRef.current = setTimeout(clearTyping, TYPING_TIMEOUT_MS)
        }

        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        socket.on("connect_error", handleConnectError)
        socket.on("chat:message", handleMessage)
        socket.on("chat:online", handleOnline)
        socket.on("chat:error", handleChatError)
        socket.on("chat:typing", handleTyping)

        return () => {
            if (typingTimerRef.current) {
                clearTimeout(typingTimerRef.current)
            }

            socket.removeAllListeners()
            socket.disconnect()
            socketRef.current = null
        }
    }, [roomId, user.id])

    const messages = [...(history.data ?? []), ...liveMessages]

    // Rola até a última mensagem sempre que chega uma
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages.length])

    const handleRoomChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const id = Number(event.target.value)

        setLiveMessages([])
        setOnline([])
        setTypingName("")
        setSocketError("")
        setIsConnected(false)
        setRoomId(id > 0 ? id : null)
    }

    const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
        setText(event.target.value)

        if (roomId === null) {
            return
        }

        socketRef.current?.emit("chat:typing", { roomId })
    }

    const handleSend = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const trimmed = text.trim()

        if (trimmed === "" || !isConnected || roomId === null) {
            return
        }

        socketRef.current?.emit("chat:message", { roomId, text: trimmed })
        setText("")
    }

    const courses = rooms.data ?? []
    const hasRooms = courses.length > 0
    const hasRoom = roomId !== null
    const statusClass = isConnected ? "text-bg-success" : "text-bg-secondary"
    const statusLabel = isConnected ? "conectado" : "desconectado"
    const onlineNames = online.map(({ name }) => name).join(", ")
    const isSendDisabled = !isConnected

    return (
        <RequestState isLoading={rooms.isLoading} error={rooms.error} onRetry={rooms.refetch}>
            {!hasRooms && <p className="text-muted">Matricule-se em um curso (Minha matrícula) para entrar no chat.</p>}

            {hasRooms && (
                <div className="card">
                    <div className="card-header d-flex gap-2 align-items-center">
                        <label className="form-label mb-0" htmlFor="chat-room">Sala</label>
                        <select id="chat-room" className="form-select" style={{ maxWidth: "20rem" }} value={roomId ?? ""} onChange={handleRoomChange}>
                            <option value="">Escolha um curso…</option>
                            {courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}
                        </select>
                        <span className={`badge ms-auto ${statusClass}`}>{statusLabel}</span>
                    </div>

                    {socketError !== "" && <div className="alert alert-danger m-3 mb-0" role="alert">{socketError}</div>}

                    <div className="card-body" style={{ height: "45vh", overflowY: "auto" }}>
                        {!hasRoom && <p className="text-muted">Escolha uma sala.</p>}
                        {hasRoom && (
                            <RequestState isLoading={history.isLoading} error={history.error} onRetry={history.refetch}>
                                {messages.map((message, index) => (
                                    <p key={getMessageKey(message, index)} className="mb-1">
                                        <small className="text-muted">{`${message.name} · ${formatTime(message.sentAt)}`}</small>
                                        <br />
                                        {message.text}
                                    </p>
                                ))}
                            </RequestState>
                        )}
                        <div ref={bottomRef} />
                    </div>

                    <div className="px-3 small text-muted" style={{ minHeight: "1.5rem" }}>
                        {typingName !== "" && `${typingName} está digitando…`}
                    </div>

                    <form className="card-footer d-flex gap-2" onSubmit={handleSend}>
                        <input
                            className="form-control"
                            value={text}
                            onChange={handleTextChange}
                            placeholder="Digite uma mensagem..."
                            maxLength={500}
                            disabled={!hasRoom}
                        />
                        <button className="btn btn-primary" type="submit" disabled={isSendDisabled}>Enviar</button>
                    </form>

                    <div className="card-footer small">
                        <strong>{`Online (${online.length}):`}</strong> {onlineNames}
                    </div>
                </div>
            )}
        </RequestState>
    )
}
