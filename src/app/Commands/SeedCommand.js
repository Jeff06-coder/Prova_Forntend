import path from 'node:path'
import { pathToFileURL } from 'node:url'
import sequelize from '../../database/connections/sequelize.js'
import CONSTANTS from '../../bootstrap/config.js'

/**
 * Popula o banco com dados de exemplo (idempotente).
 *
 * O seed grava SÓ no Postgres. Command nunca escreve no índice do Elasticsearch: quem escreve
 * é exclusivamente o SyncElasticJob (fila sync-elastic, no worker). O índice é populado depois
 * pelo comando reindex (Passo 7), que despacha um SyncElasticJob por usuário.
 */
export default {
    name: 'seed',
    description: 'Popula o banco com dados de exemplo (idempotente, só Postgres)',

    async handle() {
        // Só o seed que existe: database/seeds/initialSeed.js
        const initialSeedPath = path.resolve(CONSTANTS.DIR, 'database', 'seeds', 'initialSeed.js')

        const initialSeedModule = await import(pathToFileURL(initialSeedPath).href)

        if (typeof initialSeedModule.default !== 'function') {
            throw new Error('Initial seed não exporta uma função padrão')
        }

        console.log('Executando seed inicial...')

        try {
            // O próprio seed abre a transação (sequelize.transaction): ou grava tudo, ou nada
            await initialSeedModule.default()
            console.log('✓ Usuários, endereços, cursos, matrículas e mensagens')
            console.log('Seed concluída com sucesso.')
        } finally {
            await sequelize.close()
        }
    }
}
