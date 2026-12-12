/**
 * Lê o cabeçalho Cookie e monta request.cookies ({ nome: valor }).
 * Roda antes do AuthMiddleware em todo o app.
 * Divide só no primeiro "=" (o valor pode ter "=") e ignora pedaço sem nome.
 */
export default function ParseCookiesMiddleware(request, response, next) {
    const cookieHeader = request.headers.cookie ?? ''
    const cookies = {}

    for (const part of cookieHeader.split(';')) {
        const separatorIndex = part.indexOf('=')

        if (separatorIndex < 1) {
            continue
        }

        const name = part.slice(0, separatorIndex).trim()
        const rawValue = part.slice(separatorIndex + 1).trim()

        cookies[name] = safeDecode(rawValue)
    }

    request.cookies = cookies

    return next()
}

function safeDecode(value) {
    try {
        return decodeURIComponent(value)
    } catch (error) {
        return value
    }
}
