import { useEffect, useRef, useState } from "react"
import { isCancel } from "axios"
import { getErrorMessage } from "../utils/getErrorMessage"

type UseAxiosOptions<T> = {
    /** Identifica a requisição: mudou, busca de novo. null = parado (ainda não sei o que buscar) */
    key: string | null
    /** Função de resources/js/api/: o hook só entrega o signal do cancelamento */
    request: (signal: AbortSignal) => Promise<T>
}

type UseAxiosResult<T> = {
    data: T | null
    error: string
    isLoading: boolean
    refetch: () => void
}

/**
 * Leitura na API com os três estados e cancelamento.
 * O efeito depende só de primitivos (key, attempt). A função request muda a cada render, então mora
 * numa ref: nas dependências, ela rodaria o efeito sem parar.
 */
export const useAxios = <T>({ key, request }: UseAxiosOptions<T>): UseAxiosResult<T> => {
    const [data, setData] = useState<T | null>(null)
    const [error, setError] = useState("")
    const [isLoading, setIsLoading] = useState(key !== null)
    const [attempt, setAttempt] = useState(0)
    const requestRef = useRef(request)

    useEffect(() => {
        requestRef.current = request
    })

    useEffect(() => {
        setError("")

        if (key === null) {
            setData(null)
            setIsLoading(false)
            return
        }

        const controller = new AbortController()

        const load = async () => {
            setIsLoading(true)

            try {
                setData(await requestRef.current(controller.signal))
            } catch (err) {
                if (isCancel(err)) {
                    return
                }

                setError(getErrorMessage(err, "Erro ao carregar os dados"))
            }

            setIsLoading(false)
        }

        load()

        return () => controller.abort()
    }, [key, attempt])

    const refetch = () => setAttempt((current) => current + 1)

    return { data, error, isLoading, refetch }
}
