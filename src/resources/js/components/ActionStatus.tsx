import { RequestState } from "./RequestState"

type ActionStatusProps = {
    isRunning: boolean
    error: string
    success: string
}

/** Os três estados de uma escrita: salvando, erro e sucesso */
export const ActionStatus = ({ isRunning, error, success }: ActionStatusProps) => (
    <div className="my-3">
        <RequestState isLoading={isRunning} error={error}>
            {success !== "" && <div className="alert alert-success mb-0" role="status">{success}</div>}
        </RequestState>
    </div>
)
