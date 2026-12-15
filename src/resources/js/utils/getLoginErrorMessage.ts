import { AxiosError } from "axios"
import { getErrorMessage } from "./getErrorMessage"

/** 401 no login = credenciais erradas: frase clara em vez do texto técnico */
export const getLoginErrorMessage = (error: unknown): string => {
    const isUnauthorized = error instanceof AxiosError && error.response?.status === 401

    if (isUnauthorized) {
        return "E-mail ou senha incorretos."
    }

    return getErrorMessage(error, "Erro ao fazer login")
}
