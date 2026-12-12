import { AUTH_COOKIE_NAME, getClearAuthCookieOptions } from '../../../Services/AuthService.js'

/**
 * Logout da View EJS (link "Sair" do Header): zera o cookie e volta para o login.
 * A API tem o próprio POST /logout (Auth/LogoutController). Sai no Passo 11/12.
 *
 * Rota: GET /logout
 */
export default function LogoutViewController(request, response) {
    response.cookie(AUTH_COOKIE_NAME, '', getClearAuthCookieOptions())

    return response.redirect('/login')
}
