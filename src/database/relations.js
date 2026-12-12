import UserModel from '../app/Models/UserModel.js'
import AddressModel from '../app/Models/AddressModel.js'
import CourseModel from '../app/Models/CourseModel.js'
import UserCourseModel from '../app/Models/UserCourseModel.js'
import MessageModel from '../app/Models/MessageModel.js'

/**
 * Associações entre os Models do Sequelize (Faculdade):
 * - User 1×N Address
 * - User N×N Course, pela pivô user_courses (UserCourseModel)
 * - Message pertence a um User e a um Course (cada curso é uma sala de chat)
 *
 * Idempotente: associar duas vezes faria o Sequelize reclamar de alias repetido,
 * então a flag de módulo garante uma vez só, mesmo que dois bootstraps chamem.
 */
const state = { isInitialized: false }

export default function initRelations() {
    if (state.isInitialized) {
        return
    }

    state.isInitialized = true

    // User 1×N Address
    UserModel.hasMany(AddressModel, { foreignKey: 'id_user', as: 'addresses' })
    AddressModel.belongsTo(UserModel, { foreignKey: 'id_user', as: 'user' })

    // User N×N Course (pivô com Model próprio)
    UserModel.belongsToMany(CourseModel, { through: UserCourseModel, foreignKey: 'id_user', otherKey: 'id_course', as: 'courses' })
    CourseModel.belongsToMany(UserModel, { through: UserCourseModel, foreignKey: 'id_course', otherKey: 'id_user', as: 'users' })

    // A pivô também enxerga as pontas (o chat:join confere matrícula no Passo 8)
    UserCourseModel.belongsTo(UserModel, { foreignKey: 'id_user', as: 'user' })
    UserCourseModel.belongsTo(CourseModel, { foreignKey: 'id_course', as: 'course' })
    UserModel.hasMany(UserCourseModel, { foreignKey: 'id_user', as: 'enrollments' })
    CourseModel.hasMany(UserCourseModel, { foreignKey: 'id_course', as: 'enrollments' })

    // Mensagens do chat por curso
    MessageModel.belongsTo(UserModel, { foreignKey: 'id_user', as: 'user' })
    MessageModel.belongsTo(CourseModel, { foreignKey: 'id_course', as: 'course' })
    UserModel.hasMany(MessageModel, { foreignKey: 'id_user', as: 'messages' })
    CourseModel.hasMany(MessageModel, { foreignKey: 'id_course', as: 'messages' })
}

export { initRelations }
