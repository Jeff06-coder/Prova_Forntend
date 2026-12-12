import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageService from '../Services/MessageService.js'

export default createTool({
    name: 'ultimas_mensagens',
    description:
        'Lista as mensagens mais recentes gravadas no chat de um curso (autor, texto e horário), da mais nova para a mais antiga. ' +
        'Cada curso é uma sala: informe o id do curso. ' +
        'Use quando perguntarem o que foi dito no chat de um curso ou se alguém mandou determinada mensagem.',
    input: {
        curso_id: z.number().int().positive().optional().describe('Id do curso (a sala do chat). Sem ele não há sala para ler.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver (1 a 50). Padrão: 10.')
    },
    handle: async ({ curso_id, limite }) => {
        // Passo 8: o chat passa a ser por curso; sem curso não existe histórico para mostrar
        if (!curso_id) {
            return []
        }

        const messages = await MessageService.listLatestByCourse(curso_id, limite)

        return messages.map((message) => ({
            autor: message.user?.name ?? null,
            texto: message.text,
            enviada_em: message.created_at
        }))
    }
})
