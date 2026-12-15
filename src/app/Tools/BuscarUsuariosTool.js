import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import UserService from '../Services/UserService.js'

export default createTool({
    name: 'buscar_usuarios',
    description:
        'Busca usuários por texto aproximado (nome, e-mail, cargo, bio ou cidade), tolerando erro de digitação: "alnuo" acha "Aluno". ' +
        'Use quando a pergunta citar uma pessoa, um cargo ou uma cidade específica ("quem é a Maria?", "tem alguém de Atibaia?"). ' +
        'NÃO use para listar todo mundo nem para contar quantos usuários existem: para isso use listar_usuarios. ' +
        'Devolve a página com total, proxima_pagina e usuarios (id, nome, cargo, cidade, uf), do mais relevante para o menos. ' +
        'Só leitura; não devolve e-mail nem senha.',
    input: {
        termo: z.string().trim().min(1).max(100).describe('O que procurar, como a pessoa escreveu: nome, cargo ou cidade. Ex.: "maria".'),
        pagina: z.number().int().min(1).default(1).describe('Página do resultado, a partir de 1. Padrão: 1.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Usuários por página (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, pagina, limite }) => {
        const { total, next, data } = await UserService.search(termo, { page: pagina, limit: limite })

        return {
            total,
            proxima_pagina: next,
            usuarios: data.map(({ id, name, job_title, city, state }) => ({ id, nome: name, cargo: job_title, cidade: city, uf: state }))
        }
    }
})
