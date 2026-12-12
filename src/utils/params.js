import HttpError from '../app/Errors/HttpError.js'

/**
 * Validação de :id de rota, usada pelos Controllers: inteiro positivo ou 400.
 */
export function parseIdParam(value, label = 'id') {
    const isDigitsOnly = /^\d+$/.test(String(value ?? ''))
    const id = Number(value)

    if (!isDigitsOnly || !Number.isSafeInteger(id) || id <= 0) {
        throw new HttpError(400, `${label} deve ser um inteiro positivo`)
    }

    return id
}

export default { parseIdParam }
