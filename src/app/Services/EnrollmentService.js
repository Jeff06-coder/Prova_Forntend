import sequelize from '../../database/connections/sequelize.js'
import UserModel from '../Models/UserModel.js'
import CourseModel from '../Models/CourseModel.js'
import UserCourseModel from '../Models/UserCourseModel.js'
import HttpError from '../Errors/HttpError.js'

/** Matrícula do usuário logado em cursos (User N×N Course, pivô user_courses) */

async function findUserOrFail(userId, options = {}) {
    const user = await UserModel.findByPk(userId, options)

    if (!user) {
        throw new HttpError(404, 'Usuário não encontrado')
    }

    return user
}

function validateCourseIds(courseIds) {
    const isValidList = Array.isArray(courseIds) && courseIds.every((id) => Number.isSafeInteger(id) && id > 0)

    if (!isValidList) {
        throw new HttpError(400, 'courseIds deve ser um array de inteiros positivos')
    }

    const hasDuplicates = new Set(courseIds).size !== courseIds.length

    if (hasDuplicates) {
        throw new HttpError(400, 'courseIds não pode ter ids repetidos')
    }
}

/** Cursos do usuário (id ASC), sem os dados da pivô */
async function listMine(userId) {
    const user = await findUserOrFail(userId, { attributes: ['id'] })

    return user.getCourses({ joinTableAttributes: [], order: [['id', 'ASC']] })
}

/**
 * Sincroniza: no fim, o usuário está matriculado exatamente nos cursos de courseIds
 * (os que faltam entram, os que sobram saem). Tudo numa transação.
 */
async function sync(userId, courseIds) {
    validateCourseIds(courseIds)

    const courses = await CourseModel.findAll({ where: { id: courseIds }, attributes: ['id'] })
    const foundIds = new Set(courses.map((course) => course.id))
    const invalidIds = courseIds.filter((id) => !foundIds.has(id))

    if (invalidIds.length > 0) {
        throw new HttpError(400, `Cursos inexistentes: ${invalidIds.join(', ')}`, { invalidCourseIds: invalidIds })
    }

    await sequelize.transaction(async (transaction) => {
        const user = await findUserOrFail(userId, { attributes: ['id'], transaction })

        await user.setCourses(courseIds, { transaction })
    })

    return listMine(userId)
}

/** Desmatricula de um curso; 404 se não estava matriculado */
async function remove(userId, courseId) {
    const deleted = await UserCourseModel.destroy({ where: { id_user: userId, id_course: courseId } })

    if (deleted === 0) {
        throw new HttpError(404, 'Matrícula não encontrada')
    }
}

/** O usuário está matriculado no curso? (o chat:join do Passo 8 usa) */
async function isEnrolled(userId, courseId) {
    const count = await UserCourseModel.count({ where: { id_user: userId, id_course: courseId } })

    return count > 0
}

export default { listMine, sync, remove, isEnrolled }
