import sequelize from '../connections/sequelize.js'
import UserModel from '../../app/Models/UserModel.js'
import AddressModel from '../../app/Models/AddressModel.js'
import CourseModel from '../../app/Models/CourseModel.js'
import UserCourseModel from '../../app/Models/UserCourseModel.js'
import MessageModel from '../../app/Models/MessageModel.js'
import { hashPassword } from '../../app/Services/PasswordService.js'

/**
 * Seed inicial da Faculdade. Idempotente: rodar duas vezes não duplica nem quebra
 * (findOrCreate por e-mail/nome e ignoreDuplicates na pivô).
 *
 * Grava direto no banco: NÃO despacha o SyncElasticJob. O reindex do Passo 7 cobre o Elasticsearch.
 */

const PASSWORD = '123456'

const users = [
    {
        name: 'Aluno Teste', email: 'aluno@teste.com',
        job_title: 'Estudante de Frontend', bio: 'Aluno de ADS. Estuda React, TypeScript e Node.js.',
        city: 'Atibaia', state: 'SP', birth_date: '2002-03-15'
    },
    {
        name: 'Maria Souza', email: 'maria@teste.com',
        job_title: 'Dev Backend', bio: 'Trabalha com APIs REST em Node.js e PostgreSQL.',
        city: 'Bragança Paulista', state: 'SP', birth_date: '1999-07-22'
    },
    {
        name: 'João Pereira', email: 'joao@teste.com',
        job_title: 'Analista de Redes', bio: 'Cuida de infraestrutura, Docker e Nginx.',
        city: 'Campinas', state: 'SP', birth_date: '1997-11-02'
    },
    {
        name: 'Ana Lima', email: 'ana@teste.com',
        job_title: 'Designer UX', bio: 'Pesquisa com usuários e acessibilidade na web.',
        city: 'São Paulo', state: 'SP', birth_date: '2001-05-30'
    }
]

const addresses = {
    'aluno@teste.com': [
        { name: 'Casa', district: 'Centro', city: 'Atibaia' },
        { name: 'Trabalho', district: 'Jardim Alvinópolis', city: 'Atibaia' }
    ],
    'maria@teste.com': [{ name: 'Casa', district: 'Taboão', city: 'Bragança Paulista' }],
    'joao@teste.com': [{ name: 'Casa', district: 'Cambuí', city: 'Campinas' }],
    'ana@teste.com': [{ name: 'Casa', district: 'Pinheiros', city: 'São Paulo' }]
}

const courses = [
    { name: 'Frontend', professor: 'Prof. Luan Tavares' },
    { name: 'Backend', professor: 'Prof. Carla Mendes' },
    { name: 'Banco de Dados', professor: 'Prof. Rafael Monteiro' },
    { name: 'Redes', professor: 'Prof. Hugo Peixoto' },
    { name: 'Engenharia de Software', professor: 'Prof. Natalia Vieira' }
]

const enrollments = {
    'aluno@teste.com': ['Frontend', 'Backend', 'Banco de Dados'],
    'maria@teste.com': ['Backend', 'Banco de Dados'],
    'joao@teste.com': ['Redes'],
    'ana@teste.com': ['Frontend', 'Engenharia de Software']
}

// Mensagens só de quem está matriculado no curso (sala)
const messages = [
    { course: 'Frontend', email: 'aluno@teste.com', text: 'Bom dia, turma! Alguém já começou o projeto da prova?' },
    { course: 'Frontend', email: 'ana@teste.com', text: 'Comecei pelas telas de login e cadastro.' },
    { course: 'Frontend', email: 'aluno@teste.com', text: 'Boa! Vou fazer a parte da API.' },
    { course: 'Backend', email: 'maria@teste.com', text: 'Lembrando: o cookie é SameSite=Strict.' },
    { course: 'Backend', email: 'aluno@teste.com', text: 'Valeu, Maria! Já ajustei o middleware.' }
]

export default async function seed() {
    await sequelize.transaction(async (transaction) => {
        const usersByEmail = {}

        for (const user of users) {
            const [record] = await UserModel.findOrCreate({
                where: { email: user.email },
                defaults: { ...user, password: await hashPassword(PASSWORD) },
                transaction
            })

            usersByEmail[user.email] = record
        }

        for (const [email, list] of Object.entries(addresses)) {
            for (const address of list) {
                await AddressModel.findOrCreate({
                    where: { id_user: usersByEmail[email].id, name: address.name },
                    defaults: address,
                    transaction
                })
            }
        }

        const coursesByName = {}

        for (const course of courses) {
            const [record] = await CourseModel.findOrCreate({
                where: { name: course.name },
                defaults: course,
                transaction
            })

            coursesByName[course.name] = record
        }

        const pivotRows = Object.entries(enrollments).flatMap(([email, names]) => {
            return names.map((name) => ({ id_user: usersByEmail[email].id, id_course: coursesByName[name].id }))
        })

        // PK composta (id_user, id_course): ON CONFLICT DO NOTHING na segunda rodada
        await UserCourseModel.bulkCreate(pivotRows, { ignoreDuplicates: true, transaction })

        for (const message of messages) {
            await MessageModel.findOrCreate({
                where: {
                    id_course: coursesByName[message.course].id,
                    id_user: usersByEmail[message.email].id,
                    text: message.text
                },
                transaction
            })
        }
    })
}
