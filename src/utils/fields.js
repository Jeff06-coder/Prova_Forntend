/**
 * Lista branca de campos: copia de source só as chaves permitidas que vieram (!== undefined).
 * É assim que id, id_user, picture, is_active... enviados pelo cliente são ignorados.
 */
export function pickFields(source, allowedFields) {
    const picked = {}
    const isObject = typeof source === 'object' && source !== null && !Array.isArray(source)

    if (!isObject) {
        return picked
    }

    for (const field of allowedFields) {
        if (source[field] === undefined) {
            continue
        }

        picked[field] = source[field]
    }

    return picked
}

/** Texto obrigatório: string com algo além de espaços e até maxLength caracteres */
export function isRequiredText(value, maxLength = 255) {
    return typeof value === 'string' && value.trim() !== '' && value.trim().length <= maxLength
}

export default { pickFields, isRequiredText }
