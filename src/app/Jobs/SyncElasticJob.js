import { createJob } from '../../utils/job.js'
import UserElasticService from '../Services/UserElasticService.js'

/**
 * Fila sync-elastic: o ÚNICO escritor do índice "users" do Elasticsearch.
 * Disparado pelo UserService (create, update, remove) e pelo comando reindex. Payload: só { id }.
 * O Service lê o estado atual no Postgres e espelha no Elastic (existe → upsert; sumiu → delete).
 * Payload inválido só avisa e retorna: lançar erro não ajudaria (a mensagem nunca vai ficar válida).
 */
export default createJob({
    name: 'SyncElasticJob',
    handle: async (payload) => {
        const id = Number(payload?.id)

        if (!Number.isInteger(id) || id <= 0) {
            console.warn('SyncElasticJob: payload sem id inteiro positivo; mensagem ignorada', payload)
            return
        }

        await UserElasticService.ensureIndex()

        const result = await UserElasticService.sync(id)

        console.log(`SyncElasticJob: usuário ${id} → ${result}`)
    }
})
