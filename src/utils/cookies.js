/**
 * Parser do cabeçalho Cookie ("a=1; b=2" → { a: '1', b: '2' }), num lugar só:
 * usado pelo ParseCookiesMiddleware (HTTP) e pelo handshake do websocket (AuthService).
 * Divide só no primeiro "=" (o valor pode ter "=") e ignora pedaço sem nome.
 */
export function parseCookies(header) {
    const cookies = {}

    for (const part of String(header ?? '').split(';')) {
        const separatorIndex = part.indexOf('=')

        if (separatorIndex < 1) {
            continue
        }

        const name = part.slice(0, separatorIndex).trim()
        const rawValue = part.slice(separatorIndex + 1).trim()

        cookies[name] = safeDecode(rawValue)
    }

    return cookies
}

function safeDecode(value) {
    try {
        return decodeURIComponent(value)
    } catch (error) {
        return value
    }
}

export default { parseCookies }
