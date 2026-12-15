import { useEffect } from "react"
import { meApi } from "../api/meApi"
import { clearAuthCookie, hasAuthCookie } from "../utils/authCookie"
import { goToHome } from "../utils/navigation"

/** Login: quem já tem sessão VÁLIDA vai para a lista. Só o GET /me decide: confiar no cookie daria laço login ↔ lista */
export const useRedirectIfAuthenticated = (): void => {
    useEffect(() => {
        if (!hasAuthCookie()) {
            return
        }

        const controller = new AbortController()

        const check = async () => {
            try {
                await meApi.get(controller.signal)
                goToHome()
            } catch {
                if (controller.signal.aborted) {
                    return
                }

                clearAuthCookie()
            }
        }

        check()

        return () => controller.abort()
    }, [])
}
