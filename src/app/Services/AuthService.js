import jwt from 'jsonwebtoken'
import UserModel from '../Models/UserModel.js'
import HttpError from '../Errors/HttpError.js'
import { comparePassword } from './PasswordService.js'
import UserService from './UserService.js'
import { parseCookies } from '../../utils/cookies.js'

/**
 * Autenticação por cookie.
 *
 * DECISÃO (vai para o README): o cookie auth_token é gravado pelo SERVIDOR, mas SEM HttpOnly.
 * O briefing exige que o frontend confira o token antes de mostrar a tela ("sem token, sem tela")
 * e que todo 401 apague o cookie no navegador: com HttpOnly o JavaScript não lê nem apaga o cookie.
 * A proteção contra CSRF vem do SameSite=Strict (o navegador não manda o cookie em requisição
 * vinda de outro site). O token nunca vai para localStorage/sessionStorage, e o login não
 * devolve o token no corpo: só o Set-Cookie.
 */

export const AUTH_COOKIE_NAME = 'auth_token'

/** Expiração única: vale para o JWT (segundos) e para o cookie (maxAge em ms no Express) */
export const AUTH_TOKEN_TTL_SECONDS = 3600

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha inválidos'

/**
 * Opções do cookie de sessão.
 * - httpOnly: false → decisão acima (o frontend precisa ler e apagar).
 * - secure: false → o ambiente é http://localhost; em produção (HTTPS) seria true.
 */
export function getAuthCookieOptions() {
    return {
        path: '/',
        sameSite: 'strict',
        httpOnly: false,
        secure: false,
        maxAge: AUTH_TOKEN_TTL_SECONDS * 1000
    }
}

/** Opções para zerar o cookie (logout e exclusão de conta): mesmo path, Max-Age=0 */
export function getClearAuthCookieOptions() {
    return {
        path: '/',
        sameSite: 'strict',
        maxAge: 0
    }
}

/** Gera o JWT da sessão. Payload só com o id do usuário. */
export function signToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: AUTH_TOKEN_TTL_SECONDS })
}

/**
 * Confere assinatura e validade do JWT e devolve { id }.
 * Lança o erro do jsonwebtoken (TokenExpiredError / JsonWebTokenError): quem chama decide a resposta.
 * Usado pelo AuthMiddleware, pelos RedirectIf* das Views e pelo websocket (authenticateCookieHeader).
 */
export function verifyToken(token) {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    const id = Number(payload?.id)

    if (!Number.isInteger(id) || id <= 0) {
        throw new jwt.JsonWebTokenError('payload sem id')
    }

    return { id }
}

/**
 * Autenticação do websocket (handshake do Socket.IO): lê o auth_token do cabeçalho Cookie, confere o JWT
 * e busca o nome UMA vez por conexão. Devolve { id, name } ou lança HttpError(401).
 * Usuário apagado depois de logar = recusa. userId e nome NUNCA vêm do payload do cliente.
 */
export async function authenticateCookieHeader(cookieHeader) {
    const token = parseCookies(cookieHeader)[AUTH_COOKIE_NAME]

    if (!token) {
        throw new HttpError(401, 'Token ausente')
    }

    const id = (() => {
        try {
            return verifyToken(token).id
        } catch (error) {
            throw new HttpError(401, error.name === 'TokenExpiredError' ? 'Token expirado' : 'Token inválido')
        }
    })()

    const user = await UserService.findPublicById(id)

    if (!user) {
        throw new HttpError(401, 'Usuário não encontrado')
    }

    return user
}

/**
 * Login: mesma mensagem para e-mail inexistente e senha errada (não revela quem tem conta).
 * Devolve { token, user } com o user sem password.
 */
export async function login(email, password) {
    const normalizedEmail = String(email).trim().toLowerCase()

    const user = await UserModel.scope('withPassword').findOne({ where: { email: normalizedEmail } })

    if (!user) {
        throw new HttpError(401, INVALID_CREDENTIALS_MESSAGE)
    }

    const isPasswordValid = await comparePassword(String(password), user.password)

    if (!isPasswordValid) {
        throw new HttpError(401, INVALID_CREDENTIALS_MESSAGE)
    }

    return { token: signToken(user.id), user: user.toJSON() }
}

export default {
    AUTH_COOKIE_NAME,
    AUTH_TOKEN_TTL_SECONDS,
    getAuthCookieOptions,
    getClearAuthCookieOptions,
    signToken,
    verifyToken,
    authenticateCookieHeader,
    login
}
