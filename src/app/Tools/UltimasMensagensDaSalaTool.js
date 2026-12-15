import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import CourseService from '../Services/CourseService.js'
import MessageService from '../Services/MessageService.js'

export default createTool({
    name: 'ultimas_mensagens_da_sala',
    description:
        'Lê as mensagens mais recentes do chat de UM curso (cada curso é uma sala), da mais nova para a mais antiga. ' +
        'Use quando perguntarem o que foi dito no chat de um curso ou se alguém mandou determinada mensagem. ' +
        'Precisa do id do curso: se só souber o nome, chame listar_cursos antes. ' +
        'NÃO use para listar cursos nem para procurar pessoas. ' +
        'Devolve o curso e as mensagens (autor, texto, enviada_em); lista vazia quer dizer que a sala existe e ninguém escreveu. Só leitura.',
    input: {
        curso_id: z.number().int().positive().describe('Id do curso (a sala do chat), como devolvido por listar_cursos.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver (1 a 50). Padrão: 10.')
    },
    handle: async ({ curso_id, limite }) => {
        // Curso inexistente lança 404: a IA recebe "Curso não encontrado", e não uma sala vazia
        const course = await CourseService.findById(curso_id)
        const messages = await MessageService.listLatestByCourse(curso_id, limite)

        return {
            curso: { id: course.id, nome: course.name },
            mensagens: messages.map((message) => ({
                autor: message.user?.name ?? null,
                texto: message.text,
                enviada_em: message.created_at
            }))
        }
    }
})
