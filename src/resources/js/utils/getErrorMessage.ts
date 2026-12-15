import { AxiosError } from "axios"

type ApiErrorBody = { error?: string; details?: unknown }

const isTextList = (value: unknown): value is string[] =>
    Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string")

/** Mensagem legível: o campo "error" da API (com os "details" da validação) ou o texto padrão */
export const getErrorMessage = (error: unknown, fallback: string): string => {
    if (!(error instanceof AxiosError)) {
        return fallback
    }

    const body: ApiErrorBody | undefined = error.response?.data
    const message = body?.error ?? fallback

    if (!isTextList(body?.details)) {
        return message
    }

    return `${message}: ${body.details.join("; ")}`
}
