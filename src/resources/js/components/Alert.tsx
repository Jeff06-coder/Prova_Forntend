type AlertProps = {
    variant: "success" | "danger" | "warning"
    message: string
    onClose: () => void
}

export const Alert = ({ variant, message, onClose }: AlertProps) => (
    <div className={`alert alert-${variant} d-flex justify-content-between align-items-center`} role="alert">
        <span>{message}</span>
        <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose}></button>
    </div>
)
