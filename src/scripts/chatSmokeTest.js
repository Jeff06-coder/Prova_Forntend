import { io } from 'socket.io-client'
import bootstrap from '../bootstrap/app.js'
import UserModel from '../app/Models/UserModel.js'
import CourseModel from '../app/Models/CourseModel.js'
import EnrollmentService from '../app/Services/EnrollmentService.js'
import MessageService from '../app/Services/MessageService.js'
import { signToken } from '../app/Services/AuthService.js'

/**
 * Teste de fumaça do chat (Passo 8). Rodar com o seed aplicado e os workers no ar:
 * docker compose exec nodewebsocket-container node scripts/chatSmokeTest.js
 * Prova: sem cookie é recusado; só matriculado entra; a sala recebe message/typing; outra sala não; o worker grava.
 */
bootstrap()

const WS_URL = process.env.WS_URL ?? 'http://localhost:3001'
const WAIT_MS = 1500
const results = []

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const check = (label, isOk) => {
    results.push({ label, isOk })
    console.log(`${isOk ? 'PASS' : 'FAIL'}  ${label}`)
}

const connect = (cookie) => io(WS_URL, {
    transports: ['websocket'],
    reconnection: false,
    extraHeaders: cookie ? { cookie } : {}
})

const waitConnect = (socket) => new Promise((resolve) => {
    socket.once('connect', () => resolve({ isConnected: true, error: null }))
    socket.once('connect_error', (error) => resolve({ isConnected: false, error: error.message }))
})

const record = (socket) => {
    const received = []
    socket.onAny((event, payload) => received.push({ event, payload }))
    return received
}

const hasEvent = (received, event, predicate = () => true) =>
    received.some((item) => item.event === event && predicate(item.payload))

const main = async () => {
    const aluno = await UserModel.findOne({ where: { email: 'aluno@teste.com' } })

    if (!aluno) {
        throw new Error('Rode o seed antes (aluno@teste.com)')
    }

    const myIds = (await EnrollmentService.listMine(aluno.id)).map((course) => course.id)
    const allIds = (await CourseModel.findAll({ attributes: ['id'], order: [['id', 'ASC']] })).map((course) => course.id)
    const deniedRoom = allIds.find((id) => !myIds.includes(id))
    const [roomA, roomC] = myIds

    if (!roomA || !roomC || !deniedRoom) {
        throw new Error('O aluno precisa de 2 cursos matriculados e 1 não matriculado (confira o seed)')
    }

    const cookie = `auth_token=${signToken(aluno.id)}`

    const anonymous = connect(null)
    const anonymousResult = await waitConnect(anonymous)
    check('sem cookie: conexão recusada (unauthorized)', !anonymousResult.isConnected && anonymousResult.error === 'unauthorized')
    anonymous.close()

    const forged = connect('auth_token=abc')
    const forgedResult = await waitConnect(forged)
    check('token inválido: conexão recusada', !forgedResult.isConnected)
    forged.close()

    const sockets = [connect(cookie), connect(cookie), connect(cookie)]
    const [receivedA, receivedB, receivedC] = sockets.map(record)
    const [socketA, socketB, socketC] = sockets
    const opened = await Promise.all(sockets.map(waitConnect))
    check('com cookie: 3 conexões abertas', opened.every((result) => result.isConnected))

    socketA.emit('chat:join', { roomId: deniedRoom })
    await sleep(WAIT_MS)
    check(`curso ${deniedRoom} (não matriculado): chat:error`, hasEvent(receivedA, 'chat:error'))

    socketA.emit('chat:join', { roomId: roomA })
    socketB.emit('chat:join', { roomId: roomA })
    socketC.emit('chat:join', { roomId: roomC })
    await sleep(WAIT_MS)
    check('chat:online da sala com o aluno (sem duplicar)', hasEvent(receivedB, 'chat:online', (payload) =>
        payload.roomId === roomA && payload.users.filter((user) => user.userId === aluno.id).length === 1))

    const text = `smoke-${Date.now()}`
    socketA.emit('chat:typing', { roomId: roomA })
    socketA.emit('chat:message', { roomId: roomA, text, userId: 999, name: 'Intruso' })
    await sleep(WAIT_MS)
    check('B recebe chat:typing da sala', hasEvent(receivedB, 'chat:typing', (payload) => payload.roomId === roomA))
    check('B recebe chat:message com userId e nome do TOKEN', hasEvent(receivedB, 'chat:message', (payload) =>
        payload.text === text && payload.userId === aluno.id && payload.name === aluno.name))
    check('C (outra sala) não recebe message nem typing', !hasEvent(receivedC, 'chat:message') && !hasEvent(receivedC, 'chat:typing'))

    socketA.emit('chat:message', { roomId: roomC, text: 'fora da sala' })
    socketA.emit('chat:message', { roomId: roomA, text: '   ' })
    await sleep(WAIT_MS)
    check('mensagem para sala em que não entrou: ignorada', !hasEvent(receivedC, 'chat:message'))
    check('mensagem vazia: chat:error', hasEvent(receivedA, 'chat:error', (payload) => payload.roomId === roomA))

    await sleep(2000)
    const latest = await MessageService.listLatestByCourse(roomA, 5)
    check('worker save-message gravou a mensagem', latest.some((message) => message.text === text && message.id_user === aluno.id))

    sockets.forEach((socket) => socket.close())

    const failed = results.filter((result) => !result.isOk)
    console.log(`\n${results.length - failed.length}/${results.length} ok — sala ${roomA}, outra sala ${roomC}, negada ${deniedRoom}`)
    process.exit(failed.length > 0 ? 1 : 0)
}

main().catch((error) => {
    console.error(error)
    process.exit(1)
})
