import axios, { AxiosError } from "axios"
import { clearAuthCookie } from "../utils/authCookie"
import { goToLogin } from "../utils/navigation"

/** Único cliente HTTP: /api (o Nginx tira o prefixo) e o cookie auth_token vai sozinho */
const clientApi = axios.create({ baseURL: "/api", withCredentials: true })

// Todo 401 apaga o cookie e volta ao login (no próprio login, só apaga: quem mostra o erro é o formulário)
clientApi.interceptors.response.use(undefined, (error: unknown) => {
    const isUnauthorized = error instanceof AxiosError && error.response?.status === 401

    if (isUnauthorized) {
        clearAuthCookie()
        goToLogin()
    }

    return Promise.reject(error)
})

export default clientApi
