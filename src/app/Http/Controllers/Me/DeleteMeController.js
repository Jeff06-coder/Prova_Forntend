import UserService from '../../../Services/UserService.js'
import { AUTH_COOKIE_NAME, getClearAuthCookieOptions } from '../../../Services/AuthService.js'

/** DELETE /me: exclui a própria conta e zera o cookie. 204. */
export default async function DeleteMeController(request, response) {
    await UserService.remove(request.userId)

    response.cookie(AUTH_COOKIE_NAME, '', getClearAuthCookieOptions())

    return response.status(204).end()
}
