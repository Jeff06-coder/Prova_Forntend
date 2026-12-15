import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import UserService from '../Services/UserService.js'

export default createTool({
    name: 'listar_usuarios',
    description:
        'Lista todos os usuários cadastrados, em ordem de cadastro, com o total. ' +
        'Use quando perguntarem quantos usuários existem ou pedirem a lista completa, sem filtro. ' +
        'NÃO use para achar uma pessoa, um cargo ou uma cidade: para isso use buscar_usuarios, que aceita nome aproximado. ' +
        'Devolve a página com total, proxima_pagina e usuarios (id, nome, cargo, cidade, uf). ' +
        'Só leitura; não devolve e-mail nem senha.',
    input: {
        pagina: z.number().int().min(1).default(1).describe('Página da lista, a partir de 1. Padrão: 1.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Usuários por página (1 a 50). Padrão: 10.')
    },
    handle: async ({ pagina, limite }) => {
        const { value } = await UserService.list({ page: pagina, limit: limite })

        return {
            total: value.total,
            proxima_pagina: value.next,
            usuarios: value.data.map(({ id, name, job_title, city, state }) => ({ id, nome: name, cargo: job_title, cidade: city, uf: state }))
        }
    }
})
