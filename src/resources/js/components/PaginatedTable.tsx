import type { UsePaginatedResult } from "../hooks/usePaginated"
import type { CacheStatus } from "../types/pagination"
import { RequestState } from "./RequestState"
import { Table } from "./Table"
import type { Column } from "./Table"

const CACHE_BADGE_CLASS: Record<Exclude<CacheStatus, null>, string> = {
    HIT: "text-bg-success",
    MISS: "text-bg-warning"
}

type CacheBadgeProps = { cacheStatus: CacheStatus }

/** Selo do cabeçalho X-Cache (a busca não usa cache: sem selo) */
const CacheBadge = ({ cacheStatus }: CacheBadgeProps) => {
    if (cacheStatus === null) {
        return null
    }

    return <span className={`badge ${CACHE_BADGE_CLASS[cacheStatus]}`} title="Cabeçalho X-Cache">{`cache ${cacheStatus}`}</span>
}

type PaginatedTableProps<T> = {
    pagination: UsePaginatedResult<T>
    columns: Column<T>[]
    getRowKey: (row: T) => string | number
    emptyMessage?: string
}

/** Lista paginada completa: três estados, tabela, Anterior/Próxima e selo HIT/MISS */
export const PaginatedTable = <T,>({ pagination, columns, getRowKey, emptyMessage }: PaginatedTableProps<T>) => {
    const { result, page, error, isLoading, hasPrevious, hasNext, goToPrevious, goToNext, refetch } = pagination
    const rows = result?.data ?? []
    const total = result?.total ?? 0

    return (
        <RequestState isLoading={isLoading} error={error} onRetry={refetch}>
            <Table rows={rows} columns={columns} getRowKey={getRowKey} emptyMessage={emptyMessage} />

            <div className="d-flex align-items-center flex-wrap gap-2">
                <button type="button" className="btn btn-outline-primary btn-sm" disabled={!hasPrevious} onClick={goToPrevious}>
                    Anterior
                </button>
                <span className="small">{`Página ${page} · ${total} registro(s)`}</span>
                <button type="button" className="btn btn-outline-primary btn-sm" disabled={!hasNext} onClick={goToNext}>
                    Próxima
                </button>
                <CacheBadge cacheStatus={result?.cacheStatus ?? null} />
            </div>
        </RequestState>
    )
}
