import redis from '../../database/connections/redis.js'
import { cacheHits, cacheMisses } from '../../utils/metrics.js'

/**
 * Cache-aside no Redis, num lugar só (listagens de users e courses).
 *
 * remember: tenta o Redis; achou → HIT. Não achou (ou o Redis falhou) → MISS: lê a fonte (loader),
 * grava no Redis com TTL e devolve. HIT e MISS devolvem o MESMO formato: no MISS o valor passa por
 * JSON (instância do Sequelize vira objeto puro, e o toJSON do UserModel já tira a password).
 *
 * Redis fora do ar nunca derruba a listagem: toda operação tem timeout curto e qualquer erro
 * vira MISS (lê o Postgres, não grava) com uma linha de log.
 */

export const CACHE_TTL_SECONDS = 60
export const CACHE_TIMEOUT_MS = 300

/** Prefixos das chaves: quem grava e quem invalida usam a mesma constante */
export const USERS_LIST_PREFIX = 'users:list:'
export const COURSES_LIST_PREFIX = 'courses:list:'

function withTimeout(promise, ms = CACHE_TIMEOUT_MS) {
    const timeout = new Promise((resolve, reject) => {
        setTimeout(() => reject(new Error(`timeout de ${ms} ms`)), ms).unref()
    })

    return Promise.race([promise, timeout])
}

/** Lê a chave: { cached, isAvailable }. Erro/timeout → isAvailable false (MISS sem tentar gravar) */
async function readKey(key) {
    try {
        return { cached: await withTimeout(redis.get(key)), isAvailable: true }
    } catch (error) {
        console.warn(`Cache: Redis indisponível ao ler ${key} (${error.message}); seguindo como MISS`)
        return { cached: null, isAvailable: false }
    }
}

async function writeKey(key, value, ttlSeconds) {
    try {
        await withTimeout(redis.set(key, JSON.stringify(value), ttlSeconds))
    } catch (error) {
        console.warn(`Cache: gravação de ${key} falhou (${error.message})`)
    }
}

/**
 * @param {{ resource: string, key: string, ttlSeconds?: number, loader: () => Promise<unknown> }} options
 * @returns {Promise<{ value: unknown, isHit: boolean }>}
 */
async function remember({ resource, key, ttlSeconds = CACHE_TTL_SECONDS, loader }) {
    const { cached, isAvailable } = await readKey(key)

    if (cached !== null) {
        cacheHits.inc({ resource })
        return { value: JSON.parse(cached), isHit: true }
    }

    cacheMisses.inc({ resource })

    const value = JSON.parse(JSON.stringify(await loader()))

    if (isAvailable) {
        await writeKey(key, value, ttlSeconds)
    }

    return { value, isHit: false }
}

async function deleteByPrefix(prefix) {
    const counter = { deleted: 0 }

    for await (const keys of redis.scanKeys(`${prefix}*`)) {
        counter.deleted += await redis.delMany(keys)
    }

    return counter.deleted
}

/**
 * Apaga todas as chaves que começam com o prefixo (SCAN + DEL em lotes). Devolve quantas apagou.
 * Chamado DEPOIS do commit no Postgres. Falha só loga e devolve 0: o TTL limita o dado velho.
 */
async function invalidatePrefix(prefix) {
    try {
        return await withTimeout(deleteByPrefix(prefix))
    } catch (error) {
        console.warn(`Cache: invalidação de ${prefix}* falhou (${error.message})`)
        return 0
    }
}

export default { CACHE_TTL_SECONDS, CACHE_TIMEOUT_MS, USERS_LIST_PREFIX, COURSES_LIST_PREFIX, remember, invalidatePrefix }
