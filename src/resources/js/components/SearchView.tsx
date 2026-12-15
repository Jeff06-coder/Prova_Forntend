import { useState } from "react"
import type { ChangeEvent } from "react"
import { searchApi } from "../api/searchApi"
import { useDebounce } from "../hooks/useDebounce"
import { usePaginated } from "../hooks/usePaginated"
import type { PaginationParams } from "../types/pagination"
import type { User, UserSummary } from "../types/user"
import { PaginatedTable } from "./PaginatedTable"
import { getUserKey, USER_COLUMNS } from "./userColumns"

type SearchViewProps = { user: User }

/** V8: busca no Elasticsearch (com fuzziness) só depois de 300 ms sem digitar; termo vazio não busca */
export const SearchView = ({ user }: SearchViewProps) => {
    const [term, setTerm] = useState("")
    const q = useDebounce(term.trim(), 300)
    const hasTerm = q !== ""

    const pagination = usePaginated<UserSummary>({
        key: hasTerm ? `search:${q}` : null,
        fetchPage: (params: PaginationParams, signal: AbortSignal) => searchApi.users(q, params, signal)
    })

    const handleTermChange = (event: ChangeEvent<HTMLInputElement>) => setTerm(event.target.value)

    return (
        <>
            <div className="mb-3" style={{ maxWidth: "480px" }}>
                <label className="form-label" htmlFor="search-q">Nome, e-mail, cargo ou cidade</label>
                <input
                    id="search-q"
                    type="search"
                    className="form-control"
                    placeholder={`Ex.: ${user.name}`}
                    maxLength={100}
                    value={term}
                    onChange={handleTermChange}
                />
            </div>

            {!hasTerm && <p className="text-muted">Digite algo para buscar.</p>}
            {hasTerm && (
                <PaginatedTable pagination={pagination} columns={USER_COLUMNS} getRowKey={getUserKey} emptyMessage="Ninguém encontrado." />
            )}
        </>
    )
}
