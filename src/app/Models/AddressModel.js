import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

/** Endereço do usuário (User 1×N Address) */
const AddressModel = sequelize.define(
    'AddressModel',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },

        district: {
            type: DataTypes.STRING(255),
            allowNull: false
        },

        city: {
            type: DataTypes.STRING(255),
            allowNull: false
        }
    },
    {
        tableName: 'addresses',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default AddressModel
