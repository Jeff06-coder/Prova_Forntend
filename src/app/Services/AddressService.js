import AddressModel from '../Models/AddressModel.js'
import HttpError from '../Errors/HttpError.js'
import { pickFields, isRequiredText } from '../../utils/fields.js'

/**
 * Endereços do usuário logado (User 1×N Address). O dono vem sempre do token (userId):
 * id_user do corpo é ignorado, e endereço de outro usuário responde 404 (não revela que existe).
 */

const ADDRESS_FIELDS = ['name', 'district', 'city']

const LIMITS = { name: 100, district: 255, city: 255 }

function validate(fields, isCreate) {
    const errors = []

    for (const field of ADDRESS_FIELDS) {
        const isPresent = fields[field] !== undefined

        if ((isCreate || isPresent) && !isRequiredText(fields[field], LIMITS[field])) {
            errors.push(`${field} é obrigatório (até ${LIMITS[field]} caracteres)`)
        }
    }

    if (!isCreate && Object.keys(fields).length === 0) {
        errors.push(`informe ao menos um campo: ${ADDRESS_FIELDS.join(', ')}`)
    }

    if (errors.length > 0) {
        throw new HttpError(400, 'Dados inválidos', errors)
    }
}

function trimAll(fields) {
    return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]))
}

async function findMineOrFail(userId, addressId) {
    const address = await AddressModel.findOne({ where: { id: addressId, id_user: userId } })

    if (!address) {
        throw new HttpError(404, 'Endereço não encontrado')
    }

    return address
}

async function listMine(userId) {
    return AddressModel.findAll({ where: { id_user: userId }, order: [['id', 'ASC']] })
}

async function create(userId, data) {
    const fields = pickFields(data, ADDRESS_FIELDS)

    validate(fields, true)

    return AddressModel.create({ ...trimAll(fields), id_user: userId })
}

async function update(userId, addressId, data) {
    const fields = pickFields(data, ADDRESS_FIELDS)

    validate(fields, false)

    const address = await findMineOrFail(userId, addressId)

    address.set(trimAll(fields))
    await address.save()

    return address
}

async function remove(userId, addressId) {
    const address = await findMineOrFail(userId, addressId)

    await address.destroy()
}

export default { listMine, create, update, remove }
