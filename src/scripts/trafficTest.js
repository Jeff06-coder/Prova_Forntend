import { sleep } from '../utils/sleep.js'

/**
 * Gera tráfego para o painel do Grafana (com o seed aplicado):
 * docker compose exec nodeweb-container node scripts/trafficTest.js 90
 * Mistura leituras com cache (HIT/MISS), busca, erros 4xx e um PUT /me (invalida o cache e despacha o SyncElasticJob).
 * Para ver 5xx: pare o elasticsearch-container antes de rodar (a busca responde 503).
 */
const BASE_URL = process.env.TRAFFIC_URL ?? 'http://localhost:3000'
const SECONDS = Number(process.argv[2] ?? 60)
const PAUSE_SECONDS = 0.5

const counts = new Map()

const send = async (path, options = {}) => {
    const response = await fetch(`${BASE_URL}${path}`, options)

    await response.arrayBuffer()
    counts.set(response.status, (counts.get(response.status) ?? 0) + 1)

    return response
}

const sendJson = (path, method, body, headers = {}) =>
    send(path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })

const login = async () => {
    const response = await sendJson('/login', 'POST', { email: 'aluno@teste.com', password: '123456' })
    const [cookie] = response.headers.getSetCookie()

    if (!response.ok || !cookie) {
        throw new Error(`Login falhou (${response.status}): rode migrate e seed antes`)
    }

    return cookie.split(';')[0]
}

const runRound = async (round, headers) => {
    await Promise.all([
        send('/users?page=1&limit=10', { headers }),
        send(`/courses?page=${(round % 2) + 1}&limit=2`, { headers }),
        send('/me', { headers }),
        send('/search/users?q=alnuo', { headers })
    ])

    if (round % 4 === 0) {
        await Promise.all([
            send('/users'),
            send('/courses/999999', { headers }),
            sendJson('/login', 'POST', { email: 'aluno@teste.com', password: 'senha-errada' })
        ])
    }

    if (round % 10 === 0) {
        await sendJson('/me', 'PUT', { city: 'Atibaia' }, headers)
    }
}

const headers = { cookie: await login() }
const rounds = Math.ceil(SECONDS / PAUSE_SECONDS)

for (const round of Array.from({ length: rounds }, (_, index) => index + 1)) {
    await runRound(round, headers)
    await sleep(PAUSE_SECONDS)
}

console.log('Respostas por status:', Object.fromEntries(counts))
