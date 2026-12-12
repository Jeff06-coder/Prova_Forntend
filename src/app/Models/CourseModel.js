import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

/** Curso da faculdade; cada curso também é uma sala de chat */
const CourseModel = sequelize.define(
    'CourseModel',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true
        },

        professor: {
            type: DataTypes.STRING(255),
            allowNull: false
        }
    },
    {
        tableName: 'courses',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default CourseModel
