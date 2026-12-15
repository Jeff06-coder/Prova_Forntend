import clientApi from "./_clientApi"
import type { CacheStatus, Paginated, PaginatedResult, PaginationParams } from "../types/pagination"

const toCacheStatus = (value: unknown): CacheStatus => {
    if (value === "HIT" || value === "MISS") {
        return value
    }

    return null
}

/** GET paginado: devolve a página da API + o X-Cache, que só existe no cabeçalho */
export const fetchPage = async <T>(
    resource: string,
    params: PaginationParams & { q?: string },
    signal?: AbortSignal
): Promise<PaginatedResult<T>> => {
    const { data, headers } = await clientApi.get<Paginated<T>>(`/${resource}`, { params, signal })

    return { ...data, cacheStatus: toCacheStatus(headers["x-cache"]) }
}
