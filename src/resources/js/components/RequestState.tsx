import type { ReactNode } from "react"

type RequestStateProps = {
    isLoading: boolean
    error: string
    onRetry?: () => void
    children?: ReactNode
}

/** Os três estados de toda tela que fala com a API: carregando, erro legível e sucesso (children) */
export const RequestState = ({ isLoading, error, onRetry, children }: RequestStateProps) => {
    if (isLoading) {
        return (
            <div className="d-flex align-items-center gap-2 text-muted" role="status">
                <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                Carregando...
            </div>
        )
    }

    if (error !== "") {
        return (
            <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
                <span>{error}</span>
                {onRetry && (
                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={onRetry}>
                        Tentar de novo
                    </button>
                )}
            </div>
        )
    }

    return <>{children}</>
}
