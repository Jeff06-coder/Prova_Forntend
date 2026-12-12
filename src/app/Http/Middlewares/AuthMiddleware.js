import { AUTH_COOKIE_NAME, verifyToken } from '../../Services/AuthService.js'

/**
 * Único middleware de autenticação da API: lê o JWT do cookie auth_token
 * (nunca de Authorization), confere e grava request.userId. O dono de qualquer
 * recurso /me sai daqui, nunca do cliente.
 */
export default function AuthMiddleware(request, response, next) {
    const token = request.cookies?.[AUTH_COOKIE_NAME]
    if (!token) {
        return response.status(401).json({ error: 'Token ausente' })
    }
    try {
        const { id } = verifyToken(token)
        request.userId = id
        return next()
    } catch (error) {
        const message = (error.name === 'TokenExpiredError') ? 'Token expirado' : 'Token inválido'
        return response.status(401).json({ error: message })
    }
}
