import { configDotenv } from 'dotenv'
import { createClient } from 'redis'

export default (() => {
    configDotenv({
        quiet: true
    })

    const isDocker = process.env.IS_DOCKER === 'true'
    const redisHost = process.env.REDIS_HOST || (isDocker ? 'redis_host' : 'localhost')
    const redisPort = process.env.REDIS_PORT || '6379'

    // Redis fora do ar NÃO pode pendurar a requisição:
    // - disableOfflineQueue: comando com o cliente desconectado falha na hora (sem fila esperando reconectar);
    // - connectTimeout curto e reconexão com espera crescente (até 2 s) em segundo plano.
    const client = createClient({
        url: `redis://${redisHost}:${redisPort}`,
        disableOfflineQueue: true,
        socket: {
            connectTimeout: 1000,
            reconnectStrategy: (retries) => Math.min(retries * 200, 2000)
        }
    })

    client.on('error', (error) => {
        console.error('Redis:', error.message)
    })

    // Conecta só no primeiro uso (importar o módulo não derruba o processo se o Redis estiver fora).
    // Uma conexão por processo: quem chegar depois reaproveita a mesma promessa; se falhar, tenta de novo.
    // Objeto de estado (const): a promessa memorizada é trocada aqui dentro.
    const state = { connecting: null }

    const connect = () => {
        state.connecting = state.connecting ?? client.connect().catch((error) => {
            state.connecting = null
            throw error
        })

        return state.connecting
    }

    const get = async (key) => {
        await connect()
        return client.get(key)
    }

    // ttlSeconds: a chave expira sozinha (o TTL do cache)
    const set = async (key, value, ttlSeconds) => {
        await connect()
        return client.set(key, value, { expiration: { type: 'EX', value: ttlSeconds } })
    }

    const del = async (key) => {
        await connect()
        return client.del(key)
    }

    /**
     * Varre as chaves que casam com o padrão usando SCAN (nunca o comando que lista tudo de uma vez, que trava o Redis inteiro).
     * Versão instalada: redis / @redis/client 6.3.1. Do node-redis 5 em diante, cada volta do
     * scanIterator é um ARRAY de chaves (no 4 era uma chave por volta): normalizamos os dois casos.
     */
    async function* scanKeys(pattern) {
        await connect()

        for await (const batch of client.scanIterator({ MATCH: pattern, COUNT: 100 })) {
            const keys = Array.isArray(batch) ? batch : [batch]

            if (keys.length > 0) {
                yield keys
            }
        }
    }

    // Apaga várias chaves de uma vez (DEL k1 k2 ...); lista vazia não vai ao Redis
    const delMany = async (keys) => {
        if (!Array.isArray(keys) || keys.length === 0) {
            return 0
        }

        await connect()
        return client.del(keys)
    }

    return { get, set, del, scanKeys, delMany }
})()
