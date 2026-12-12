import { AUTH_COOKIE_NAME, verifyToken } from '../../Services/AuthService.js'

/**
 * Middleware de página (View EJS; sai no Passo 11/12).
 *
 * Se o usuário JÁ tem sessão válida (cookie auth_token com JWT de assinatura e validade
 * verificadas pelo AuthService), não faz sentido mostrar o login: redireciona para /usuarios
 * ANTES de o HTML ser montado. Sem cookie, ou com token inválido/expirado, segue para o controller.
 */
export default function RedirectIfAuthenticatedMiddleware(request, response, next) {
    const token = request.cookies?.[AUTH_COOKIE_NAME]

    if (!token) {
        return next()
    }

    try {
        verifyToken(token)
    } catch (error) {
        return next()
    }

    return response.redirect('/usuarios')
}
