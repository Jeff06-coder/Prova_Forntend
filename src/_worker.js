import { Command } from 'commander'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import loadJobs from './utils/loadJobs.js'
import rabbit from './database/connections/rabbit.js'
import bootstrap from './bootstrap/app.js'

// Inicializador: .env e relações entre os Models (initRelations) antes de atender qualquer coisa
bootstrap()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const program = new Command()

program
    .name('worker')
    .description('Worker RabbitMQ')
    .option('--queue <queue>', 'Nome da fila RabbitMQ')
    .parse(process.argv)

const options = program.opts()
const queue = options.queue || 'default'

const jobsPath = path.join(__dirname, 'app', 'Jobs')
const jobs = await loadJobs(jobsPath)

if (Object.keys(jobs).length === 0) {
    console.warn('Atenção: nenhum job registrado em app/Jobs')
}

process.on('SIGINT', async () => {
    console.log('\nEncerrando worker...')
    await rabbit.close()
    process.exit(0)
})

process.on('SIGTERM', async () => {
    console.log('\nEncerrando worker...')
    await rabbit.close()
    process.exit(0)
})

// Lê o corpo da mensagem ({ job, payload }); mensagem ilegível é descartada com log
function parseMessage(msg) {
    try {
        return JSON.parse(msg.content.toString())
    } catch (error) {
        console.error('Falha ao ler mensagem:', error)
        return null
    }
}

await rabbit.connect()

console.log(`Worker iniciado. Aguardando mensagens na fila: ${queue}`)

await rabbit.consume(queue, async (msg) => {
    if (!msg) {
        return
    }

    const data = parseMessage(msg)

    if (!data) {
        return
    }

    const jobName = data.job
    const payload = data.payload

    if (!jobName || !jobs[jobName]) {
        console.error(`Job não encontrado: ${jobName}`)
        return
    }

    try {
        await jobs[jobName](payload)
        console.log(`Job executado: ${jobName}`)
    } catch (error) {
        console.error(`Erro ao executar job ${jobName}:`, error)
    }
})
