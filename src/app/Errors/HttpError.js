/**
 * Erro com status HTTP. Os Services lançam (new HttpError(404, 'Endereço não encontrado'))
 * e o ErrorHandlerMiddleware transforma em resposta { error: message } com o status certo.
 */
export default class HttpError extends Error {
    constructor(status, message, details = undefined) {
        super(message)
        this.name = 'HttpError'
        this.status = status
        this.details = details
    }
}
