import { useEffect, useState } from "react"

/** URL temporária para mostrar um File/Blob; a limpeza do efeito revoga a anterior (sem vazar memória) */
export const useObjectUrl = (source: Blob | null): string | null => {
    const [url, setUrl] = useState<string | null>(null)

    useEffect(() => {
        if (source === null) {
            setUrl(null)
            return
        }

        const objectUrl = URL.createObjectURL(source)
        setUrl(objectUrl)

        return () => URL.revokeObjectURL(objectUrl)
    }, [source])

    return url
}
