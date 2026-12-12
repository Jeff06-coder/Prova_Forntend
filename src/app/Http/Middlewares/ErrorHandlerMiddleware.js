import HttpError from '../../Errors/HttpError.js'

/**
 * Tratador de erros (4 argumentos), registrado por último no router.
 * Express 5: erro lançado em Controller async já chega aqui sem try/catch.
 * - HttpError (lançado pelos Services) → status + { error }
 * - Erros do Sequelize: unique → 409; validação → 400; FK → 409
 * - Erros do body-parser (JSON malformado, corpo grande) → o status que eles trazem
 * - O resto → 500 { error: 'Erro interno' } (o stack só vai para o log)
 */
export default function ErrorHandlerMiddleware(error, request, response, next) {
    if (response.headersSent) {
        return next(error)
    }

    if (error instanceof HttpError) {
        const body = error.details === undefined ? { error: error.message } : { error: error.message, details: error.details }
        return response.status(error.status).json(body)
    }

    if (error.name === 'SequelizeUniqueConstraintError') {
        return response.status(409).json({ error: 'Registro duplicado', details: error.errors?.map((item) => item.path) })
    }

    if (error.name === 'SequelizeValidationError') {
        return response.status(400).json({ error: 'Dados inválidos', details: error.errors?.map((item) => item.message) })
    }

    if (error.name === 'SequelizeForeignKeyConstraintError') {
        return response.status(409).json({ error: 'Registro relacionado inexistente ou em uso' })
    }

    if (error.type === 'entity.parse.failed') {
        return response.status(400).json({ error: 'JSON inválido no corpo da requisição' })
    }

    const isClientError = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 && error.expose === true

    if (isClientError) {
        return response.status(error.status).json({ error: error.message })
    }

    console.error(error.stack ?? error)

    return response.status(500).json({ error: 'Erro interno' })
}
