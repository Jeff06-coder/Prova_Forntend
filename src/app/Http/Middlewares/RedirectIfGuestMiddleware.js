import { AUTH_COOKIE_NAME, verifyToken } from '../../Services/AuthService.js'

/**
 * Middleware de página (View EJS; sai no Passo 11/12), o espelho do RedirectIfAuthenticatedMiddleware.
 *
 * Página que exige sessão: sem cookie auth_token válido, o usuário é mandado para o login
 * ANTES de o HTML ser montado. Com token válido, grava request.userId e segue para o controller.
 */
export default function RedirectIfGuestMiddleware(request, response, next) {
    const token = request.cookies?.[AUTH_COOKIE_NAME]

    if (!token) {
        return response.redirect('/login')
    }

    try {
        request.userId = verifyToken(token).id
    } catch (error) {
        return response.redirect('/login')
    }

    return next()
}
