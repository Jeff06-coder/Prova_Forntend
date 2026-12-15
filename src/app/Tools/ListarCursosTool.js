import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import CourseService from '../Services/CourseService.js'

export default createTool({
    name: 'listar_cursos',
    description:
        'Lista os cursos da faculdade (id, nome e professor), com o total. ' +
        'Use quando perguntarem quais cursos existem, quem é o professor de um curso, ' +
        'ou para descobrir o id de um curso antes de chamar ultimas_mensagens_da_sala. ' +
        'NÃO use para saber quem são os usuários nem para ler o chat de um curso. ' +
        'Devolve a página com total, proxima_pagina e cursos. Só leitura.',
    input: {
        pagina: z.number().int().min(1).default(1).describe('Página da lista, a partir de 1. Padrão: 1.'),
        limite: z.number().int().min(1).max(50).default(20).describe('Cursos por página (1 a 50). Padrão: 20.')
    },
    handle: async ({ pagina, limite }) => {
        const { value } = await CourseService.list({ page: pagina, limit: limite })

        return {
            total: value.total,
            proxima_pagina: value.next,
            cursos: value.data.map(({ id, name, professor }) => ({ id, nome: name, professor }))
        }
    }
})
