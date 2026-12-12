import { AUTH_COOKIE_NAME, getAuthCookieOptions, login } from '../../../Services/AuthService.js'
import HttpError from '../../../Errors/HttpError.js'

/**
 * POST /login (pública). Aceita JSON ou application/x-www-form-urlencoded.
 * Responde 200 { user } e grava o cookie auth_token (Set-Cookie). O token NÃO vai no corpo.
 */
export default async function LoginController(request, response) {
    const email = request.body?.email
    const password = request.body?.password

    if (!email || !password) {
        throw new HttpError(400, 'E-mail e senha são obrigatórios')
    }

    const { token, user } = await login(email, password)

    response.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions())

    return response.status(200).json({ user })
}
