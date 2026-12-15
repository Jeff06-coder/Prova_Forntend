import type { MouseEvent } from "react"

type RowActionsProps = {
    id: number
    isDisabled: boolean
    onEdit: (event: MouseEvent<HTMLButtonElement>) => void
    onRemove: (event: MouseEvent<HTMLButtonElement>) => void
}

/** Editar / Excluir de uma linha: o id vai em data-id */
export const RowActions = ({ id, isDisabled, onEdit, onRemove }: RowActionsProps) => (
    <div className="d-flex gap-2">
        <button type="button" className="btn btn-outline-primary btn-sm" data-id={id} disabled={isDisabled} onClick={onEdit}>Editar</button>
        <button type="button" className="btn btn-outline-danger btn-sm" data-id={id} disabled={isDisabled} onClick={onRemove}>Excluir</button>
    </div>
)
