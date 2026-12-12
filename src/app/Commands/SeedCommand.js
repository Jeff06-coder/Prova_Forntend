import path from 'node:path'
import { pathToFileURL } from 'node:url'
import sequelize from '../../database/connections/sequelize.js'
import CONSTANTS from '../../bootstrap/config.js'
import UserModel from '../Models/UserModel.js'
import UserElasticService from '../Services/UserElasticService.js'

export default {
    name: 'seed',
    description: 'Popula o banco com dados de exemplo (idempotente)',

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

            await indexUsersInElastic()
        } finally {
            await sequelize.close()
        }
    }
}

/**
 * Pré-população do Elasticsearch: todos os usuários do Postgres (fonte da verdade, sem senha pelo
 * defaultScope) vão para o índice "users" pelo _bulk. Falha aqui não desfaz o seed do banco:
 * o Elastic pode ainda estar subindo, e o reindex (Passo 7) refaz o índice.
 */
async function indexUsersInElastic() {
    try {
        const users = await UserModel.findAll()
        const result = await UserElasticService.bulkIndex(users)

        if (result.errors) {
            console.warn('Atenção: o Elasticsearch recusou parte dos documentos do _bulk')
            return
        }

        console.log(`✓ ${result.indexed} usuários indexados no Elasticsearch`)
    } catch (error) {
        console.warn(`Atenção: não foi possível indexar no Elasticsearch (${error.message}). O banco foi populado.`)
    }
}
