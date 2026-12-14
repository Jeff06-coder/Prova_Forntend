import { parseCookies } from '../../../utils/cookies.js'

/**
 * Lê o cabeçalho Cookie e monta request.cookies ({ nome: valor }).
 * Roda antes do AuthMiddleware em todo o app. O parser mora em utils/cookies.js (o websocket usa o mesmo).
 */
export default function ParseCookiesMiddleware(request, response, next) {
    request.cookies = parseCookies(request.headers.cookie)

    return next()
}
