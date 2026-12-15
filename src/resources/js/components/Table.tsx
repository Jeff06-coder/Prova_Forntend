import type { ReactNode } from "react"

export type Column<T> = {
    header: string
    render: (row: T) => ReactNode
}

type TableProps<T> = {
    rows: T[]
    columns: Column<T>[]
    getRowKey: (row: T) => string | number
    emptyMessage?: string
}

/** Tabela genérica: as colunas dizem o que mostrar de cada linha */
export const Table = <T,>({ rows, columns, getRowKey, emptyMessage = "Nenhum registro." }: TableProps<T>) => {
    if (rows.length === 0) {
        return <p className="text-muted">{emptyMessage}</p>
    }

    return (
        <div className="table-responsive">
            <table className="table table-striped table-hover align-middle">
                <thead>
                    <tr>
                        {columns.map((column) => <th key={column.header} scope="col">{column.header}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={getRowKey(row)}>
                            {columns.map((column) => <td key={column.header}>{column.render(row)}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
