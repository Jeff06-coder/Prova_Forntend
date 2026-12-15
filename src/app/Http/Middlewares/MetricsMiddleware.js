import { httpDuration } from '../../../utils/metrics.js'
import { routeLabel } from '../../../utils/routeLabel.js'

/**
 * Mede a duração de cada requisição e guarda no histograma (method, route, status).
 * O label route é o padrão da rota com o prefixo do router (/courses/:id), nunca a URL com ids: cada valor
 * novo de label vira uma série nova no Prometheus. O routeLabel acerta o prefixo também nas respostas de erro.
 */
export default function MetricsMiddleware(request, response, next) {
    const stopTimer = httpDuration.startTimer()

    response.on('finish', () => {
        stopTimer({
            method: request.method,
            route: routeLabel(request),
            status: response.statusCode
        })
    })

    return next()
}
