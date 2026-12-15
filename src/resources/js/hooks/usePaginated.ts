import { useState } from "react"
import { useAxios } from "./useAxios"
import type { PaginatedResult, PaginationParams } from "../types/pagination"

type UsePaginatedOptions<T> = {
    /** Nome da lista (na busca, inclui o termo). Mudou, volta à página 1. null = parado */
    key: string | null
    fetchPage: (params: PaginationParams, signal: AbortSignal) => Promise<PaginatedResult<T>>
    limit?: number
}

export const usePaginated = <T>({ key, fetchPage, limit = 10 }: UsePaginatedOptions<T>) => {
    const [position, setPosition] = useState({ key, page: 1 })

    // A página só vale para a lista em que foi escolhida: lista nova começa na 1, sem efeito extra
    const page = position.key === key ? position.page : 1

    const { data: result, error, isLoading, refetch } = useAxios<PaginatedResult<T>>({
        key: key === null ? null : `${key}:${page}:${limit}`,
        request: (signal) => fetchPage({ page, limit }, signal)
    })

    const next = result?.next ?? null
    const hasPrevious = page > 1
    const hasNext = next !== null

    const goToPrevious = () => {
        if (!hasPrevious) {
            return
        }

        setPosition({ key, page: page - 1 })
    }

    const goToNext = () => {
        if (next === null) {
            return
        }

        setPosition({ key, page: next })
    }

    return { result, page, error, isLoading, hasPrevious, hasNext, goToPrevious, goToNext, refetch }
}

export type UsePaginatedResult<T> = ReturnType<typeof usePaginated<T>>
