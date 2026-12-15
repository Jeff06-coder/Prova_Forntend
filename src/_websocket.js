import { Command } from 'commander'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import loadEvents from './utils/loadEvents.js'
import { createPresence } from './utils/presence.js'
import { roomName } from './utils/chatRoom.js'
import { authenticateCookieHeader } from './app/Services/AuthService.js'
import { parseRoomId } from './app/Services/ChatService.js'
import HttpError from './app/Errors/HttpError.js'
import rabbit from './database/connections/rabbit.js'
import bootstrap from './bootstrap/app.js'

// Inicializador: .env e relações entre os Models (initRelations) antes de atender qualquer coisa
bootstrap()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const program = new Command()

program
    .name('websocket')
    .description('Servidor WebSocket: segura as conexões dos clients e distribui eventos pelo RabbitMQ')
    .option('--exchange <exchange>', 'Nome do exchange fanout que este servidor assina')
    .option('--port <port>', 'Porta do servidor WebSocket')
    .parse(process.argv)

const options = program.opts()
const exchange = options.exchange || 'notifications'
const port = Number(options.port || 3001)

const events = await loadEvents(path.join(__dirname, 'app', 'Events'))

if (Object.keys(events).length === 0) {
    console.warn('Atenção: nenhum Event registrado em app/Events')
}

const httpServer = createServer()
const io = new Server(httpServer, { serveClient: false })

await rabbit.connect()

// O Event só enxerga "notify": o exchange fica preso aqui, na hora de montar
const notify = (event, payload) => rabbit.notify(exchange, event, payload)

// Quem está online em cada sala: cada réplica só conhece os sockets dela, então a lista circula pelo exchange
const presence = createPresence({ io, notify })

/**
 * Handshake: só conecta quem tem o cookie auth_token válido (o navegador manda o cookie no upgrade,
 * mesma origem). userId e nome saem do TOKEN (uma consulta por conexão) e ficam em socket.data:
 * os Events nunca leem quem é o autor do payload.
 */
io.use(async (socket, next) => {
    try {
        const user = await authenticateCookieHeader(socket.handshake.headers.cookie)

        socket.data.userId = user.id
        socket.data.name = user.name

        return next()
    } catch (error) {
        if (!(error instanceof HttpError)) {
            console.error('Erro no handshake do websocket:', error)
        }

        return next(new Error('unauthorized'))
    }
})

io.on('connection', (socket) => {
    console.log(`Cliente conectado: ${socket.id} (usuário ${socket.data.userId})`)

    for (const event of Object.values(events)) {
        socket.on(event.name, (payload) => {
            event.handle(payload, { socket, notify, presence }).catch((error) => {
                console.error(`Erro no Event ${event.name}:`, error)
            })
        })
    }

    socket.on('disconnect', () => {
        console.log(`Cliente saiu: ${socket.id}`)
        presence.publish().catch((error) => console.error('Erro ao publicar a presença:', error))
    })
})

// Volta do exchange: cria a fila dinâmica DESTE servidor e entrega aos SEUS clients DA SALA do evento
await rabbit.subscribe(exchange, (event, payload) => {
    // A presença das réplicas é só informação de conexão: vira chat:online dentro do presence
    if (event === 'presence:instance') {
        presence.receive(payload)
        return
    }

    const roomId = parseRoomId(payload?.roomId)

    // Nada de io.emit global: evento sem sala válida é descartado
    if (!roomId) {
        console.warn(`Evento ${event} sem roomId válido descartado`)
        return
    }

    io.to(roomName(roomId)).emit(event, payload)
})

const shutdown = async () => {
    console.log('\nEncerrando websocket...')
    io.close()
    await rabbit.close()
    process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

httpServer.listen(port, () => {
    console.log(`Websocket iniciado na porta ${port}. Exchange: ${exchange}`)
})
