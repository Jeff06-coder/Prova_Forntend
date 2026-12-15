const AUTH_COOKIE_NAME = "auth_token"

export const hasAuthCookie = (): boolean =>
    document.cookie.split("; ").some((item) => item.startsWith(`${AUTH_COOKIE_NAME}=`))

export const clearAuthCookie = (): void => {
    document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0; SameSite=Strict`
}
