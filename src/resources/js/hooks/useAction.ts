import { useState } from "react"
import { getErrorMessage } from "../utils/getErrorMessage"

type RunOptions = {
    fallbackError: string
    successMessage?: string
}

/** Escrita na API (salvar, excluir, enviar): estado de "salvando", erro legível e mensagem de sucesso */
export const useAction = () => {
    const [isRunning, setIsRunning] = useState(false)
    const [error, setError] = useState("")
    const [success, setSuccess] = useState("")

    /** Devolve true se deu certo, para quem chamou decidir o próximo passo */
    const run = async (action: () => Promise<void>, { fallbackError, successMessage = "" }: RunOptions): Promise<boolean> => {
        setIsRunning(true)
        setError("")
        setSuccess("")

        try {
            await action()
            setSuccess(successMessage)
            setIsRunning(false)
            return true
        } catch (err) {
            setError(getErrorMessage(err, fallbackError))
        }

        setIsRunning(false)
        return false
    }

    const reset = () => {
        setError("")
        setSuccess("")
    }

    return { run, isRunning, error, success, setError, reset }
}
