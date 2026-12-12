/**
 * Paginação compartilhada pelas listagens (GET /users, GET /courses).
 * Valor ausente ou inválido cai no padrão: page ≥ 1 (padrão 1) e limit entre 1 e 50 (padrão 10).
 */

export const DEFAULT_PAGE = 1
export const DEFAULT_LIMIT = 10
export const MAX_LIMIT = 50

function toIntInRange(value, min, max, fallback) {
    const number = Number(value)

    if (!Number.isInteger(number) || number < min || number > max) {
        return fallback
    }

    return number
}

export function parsePagination(query = {}) {
    const page = toIntInRange(query?.page, 1, Number.MAX_SAFE_INTEGER, DEFAULT_PAGE)
    const limit = toIntInRange(query?.limit, 1, MAX_LIMIT, DEFAULT_LIMIT)

    return { page, limit, offset: (page - 1) * limit }
}

export function buildPage({ page, limit, total, data }) {
    const next = page * limit < total ? page + 1 : null

    return { page, limit, total, next, data }
}

export default { parsePagination, buildPage }
