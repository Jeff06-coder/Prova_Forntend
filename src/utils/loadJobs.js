import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export default async function loadJobs(jobsPath) {
    const files = await fs.readdir(jobsPath)
    const jobs = {}

    for (const file of files) {
        if (!file.endsWith('.js')) {
            continue
        }

        const jobFilePath = path.join(jobsPath, file)
        const jobModule = await import(pathToFileURL(jobFilePath).href)
        const fileName = path.basename(file, '.js')

        const job = resolveJob(jobModule, fileName)

        if (!job) {
            continue
        }

        jobs[job.name] = job.handler
    }

    return jobs
}

/**
 * Descobre o Job exportado pelo módulo, na ordem: default função, default objeto { name, handle },
 * outro export objeto { name, handle } e, por último, qualquer função exportada.
 * Devolve { name, handler } ou null.
 */
function resolveJob(jobModule, fileName) {
    const defaultExport = jobModule.default

    if (typeof defaultExport === 'function') {
        return { name: fileName, handler: defaultExport }
    }

    const isDefaultDefinition = typeof defaultExport === 'object' && defaultExport !== null && typeof defaultExport.handle === 'function'

    if (isDefaultDefinition) {
        return { name: defaultExport.name || fileName, handler: defaultExport.handle }
    }

    const jobDefinition = Object.values(jobModule).find(value => typeof value === 'object' && value !== null && typeof value.handle === 'function')

    if (jobDefinition) {
        return { name: jobDefinition.name || fileName, handler: jobDefinition.handle }
    }

    const functionExport = Object.values(jobModule).find(value => typeof value === 'function')

    if (functionExport) {
        return { name: fileName, handler: functionExport }
    }

    return null
}
