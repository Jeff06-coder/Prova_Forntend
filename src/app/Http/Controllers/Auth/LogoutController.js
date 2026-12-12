import { AUTH_COOKIE_NAME, getClearAuthCookieOptions } from '../../../Services/AuthService.js'

/**
 * POST /logout (protegida). Responde 204 com o cookie zerado (Max-Age=0).
 * Se o token já expirou, a rota devolve 401 e quem apaga o cookie é o próprio frontend.
 */
export default function LogoutController(request, response) {
    response.cookie(AUTH_COOKIE_NAME, '', getClearAuthCookieOptions())

    return response.status(204).end()
}
