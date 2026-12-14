import rabbit from '../../database/connections/rabbit.js'
import sequelize from '../../database/connections/sequelize.js'
import UserModel from '../Models/UserModel.js'
import SyncElasticJob from '../Jobs/SyncElasticJob.js'

const QUEUE = 'sync-elastic'
const BATCH_SIZE = 100

/**
 * Reindexa o Elasticsearch a partir do Postgres. NÃO escreve no índice: despacha um SyncElasticJob por
 * usuário na fila sync-elastic, e o worker (único escritor do índice) faz o resto.
 * Lê só os ids, em lotes de 100, para não carregar a tabela inteira na memória.
 * O RabbitMQ é aberto UMA vez aqui: o dispatch vê a conexão aberta e a reaproveita (e o canal também).
 */
export default {
    name: 'reindex',
    description: 'Despacha um SyncElasticJob por usuário (fila sync-elastic) para reconstruir o índice users',

    async handle() {
        const counter = { dispatched: 0 }

        try {
            await rabbit.connect()

            // "let" do for: o offset avança a cada lote (forma mais simples de paginar até vir vazio)
            for (let offset = 0; ; offset += BATCH_SIZE) {
                const users = await UserModel.findAll({
                    attributes: ['id'],
                    order: [['id', 'ASC']],
                    limit: BATCH_SIZE,
                    offset
                })

                if (users.length === 0) {
                    break
                }

                for (const user of users) {
                    await SyncElasticJob.dispatch(QUEUE, { id: user.id }, { persistent: true })
                    counter.dispatched += 1
                }
            }

            console.log(`Reindex: ${counter.dispatched} SyncElasticJob despachados na fila ${QUEUE}`)
        } finally {
            await rabbit.close()
            await sequelize.close()
        }
    }
}
