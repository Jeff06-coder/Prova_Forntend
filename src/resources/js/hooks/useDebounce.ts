import { useEffect, useState } from "react"

/** Devolve o valor só depois de delayMs sem mudança (a limpeza cancela o timer anterior) */
export const useDebounce = <T>(value: T, delayMs = 300): T => {
    const [debounced, setDebounced] = useState(value)

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delayMs)

        return () => clearTimeout(timer)
    }, [value, delayMs])

    return debounced
}
