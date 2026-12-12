import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

/** Mensagem do chat de um curso (cada curso é uma sala). Não é editada: só created_at. */
const MessageModel = sequelize.define(
    'MessageModel',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        id_course: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        text: {
            type: DataTypes.TEXT,
            allowNull: false
        }
    },
    {
        tableName: 'messages',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    }
)

export default MessageModel
