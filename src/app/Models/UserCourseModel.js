import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

/**
 * Pivô da matrícula (User N×N Course). PK composta (id_user, id_course), sem coluna id:
 * a mesma matrícula não entra duas vezes.
 */
const UserCourseModel = sequelize.define(
    'UserCourseModel',
    {
        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false,
            primaryKey: true
        },

        id_course: {
            type: DataTypes.INTEGER,
            allowNull: false,
            primaryKey: true
        }
    },
    {
        tableName: 'user_courses',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

// Sem coluna id: o Sequelize não deve inventar uma
UserCourseModel.removeAttribute('id')

export default UserCourseModel
