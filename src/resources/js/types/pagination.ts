export type Paginated<T> = {
    page: number
    limit: number
    total: number
    next: number | null
    data: T[]
}

export type PaginationParams = { page?: number; limit?: number }

/** Cabeçalho X-Cache das listagens com cache (null quando a rota não usa cache, como a busca) */
export type CacheStatus = "HIT" | "MISS" | null

export type PaginatedResult<T> = Paginated<T> & { cacheStatus: CacheStatus }
