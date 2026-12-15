export const LOGIN_PATH = "/login"
export const HOME_PATH = "/users"

export const isLoginPage = (): boolean => [LOGIN_PATH, `${LOGIN_PATH}.html`].includes(window.location.pathname)

/** Já no login não recarrega: um 401 de senha errada precisa mostrar o erro, não dar refresh */
export const goToLogin = (): void => {
    if (isLoginPage()) {
        return
    }

    window.location.replace(LOGIN_PATH)
}

export const goToHome = (): void => window.location.replace(HOME_PATH)
