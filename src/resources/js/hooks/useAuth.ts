import { useEffect, useState } from "react"
import { AxiosError, isCancel } from "axios"
import { meApi } from "../api/meApi"
import { clearAuthCookie, hasAuthCookie } from "../utils/authCookie"
import { getErrorMessage } from "../utils/getErrorMessage"
import { goToLogin } from "../utils/navigation"
import type { User } from "../types/user"

/**
 * Guarda das páginas: sem token, sem tela.
 * Sem cookie → login. 401 → o interceptor do clientApi apaga o cookie e vai ao login.
 * 404 → token válido de usuário que não existe mais (conta excluída, banco recriado): mesmo destino.
 * Outro erro (API subindo, 500) → mostra a mensagem, sem expulsar ninguém.
 */
export const useAuth = () => {
    const [user, setUser] = useState<User | null>(null)
    const [error, setError] = useState("")
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (!hasAuthCookie()) {
            goToLogin()
            return
        }

        const controller = new AbortController()

        const load = async () => {
            setError("")

            try {
                setUser(await meApi.get(controller.signal))
            } catch (err) {
                const status = err instanceof AxiosError ? err.response?.status : undefined

                if (isCancel(err) || status === 401) {
                    return
                }

                if (status === 404) {
                    clearAuthCookie()
                    goToLogin()
                    return
                }

                setError(getErrorMessage(err, "Não foi possível confirmar a sessão"))
            }
        }

        load()

        return () => controller.abort()
    }, [attempt])

    const retry = () => setAttempt((current) => current + 1)

    return { user, error, retry }
}
