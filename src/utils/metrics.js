import { Registry, Histogram, Counter, collectDefaultMetrics } from 'prom-client'

/**
 * Métricas do nodeweb, no formato que o Prometheus lê (GET /metrics).
 * O nodeweb só EXPÕE os números; quem busca (pull) e guarda é o Prometheus, quem desenha é o Grafana.
 */
export const register = new Registry()

// Métricas do próprio processo Node: memória, CPU, event loop
collectDefaultMetrics({ register })

// Duração de cada requisição HTTP: o histograma guarda a contagem por faixa de tempo (buckets),
// e é daí que o Grafana calcula o p95
export const httpDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duração das requisições HTTP em segundos',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [register]
})

// Cache-aside (CacheService): acertos e faltas por recurso (users, courses)
export const cacheHits = new Counter({
    name: 'cache_hits_total',
    help: 'Leituras servidas pelo cache Redis (HIT), por recurso',
    labelNames: ['resource'],
    registers: [register]
})

export const cacheMisses = new Counter({
    name: 'cache_misses_total',
    help: 'Leituras que foram ao Postgres (MISS ou Redis fora do ar), por recurso',
    labelNames: ['resource'],
    registers: [register]
})

// Jobs entregues ao RabbitMQ (incrementado no dispatch do createJob, depois do publish dar certo).
// Só o nodeweb é coletado pelo Prometheus: dispatches do websocket e do reindex não aparecem aqui.
// O label é job_name, e não job: "job" é reservado pelo Prometheus (job_name do scrape, "nodeweb") e, na
// coleta, o da aplicação seria renomeado para exported_job; um "sum by (job)" mostraria só "nodeweb".
export const jobsDispatched = new Counter({
    name: 'jobs_dispatched_total',
    help: 'Jobs publicados nas filas do RabbitMQ, por job',
    labelNames: ['job_name'],
    registers: [register]
})
