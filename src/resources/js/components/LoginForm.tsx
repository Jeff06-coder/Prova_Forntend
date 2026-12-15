import { useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { authApi } from "../api/authApi"
import { getLoginErrorMessage } from "../utils/getLoginErrorMessage"
import { goToHome } from "../utils/navigation"

/** Login: o servidor confere a senha e grava o JWT no cookie auth_token (Set-Cookie, SameSite=Strict) */
export const LoginForm = () => {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [isLoading, setIsLoading] = useState(false)

    const handleEmailChange = (event: ChangeEvent<HTMLInputElement>) => setEmail(event.target.value)
    const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) => setPassword(event.target.value)

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setError("")
        setIsLoading(true)

        try {
            await authApi.login({ email, password })
            goToHome()
            return
        } catch (err) {
            setError(getLoginErrorMessage(err))
        }

        setIsLoading(false)
    }

    return (
        <form className="d-flex flex-column gap-3" onSubmit={handleSubmit}>
            <div>
                <label className="form-label" htmlFor="login-email">E-mail</label>
                <input
                    id="login-email"
                    type="email"
                    className="form-control"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={handleEmailChange}
                />
            </div>

            <div>
                <label className="form-label" htmlFor="login-password">Senha</label>
                <input
                    id="login-password"
                    type="password"
                    className="form-control"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={handlePasswordChange}
                />
            </div>

            {error !== "" && <div className="alert alert-danger mb-0" role="alert">{error}</div>}

            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
                {isLoading ? "Entrando..." : "Entrar"}
            </button>
        </form>
    )
}
