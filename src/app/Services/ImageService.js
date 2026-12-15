import fs from 'node:fs/promises'
import path from 'node:path'
import CONSTANTS from '../../bootstrap/config.js'
import UserModel from '../Models/UserModel.js'
import HttpError from '../Errors/HttpError.js'
import CacheService, { USERS_LIST_PREFIX } from './CacheService.js'

/**
 * Foto do usuário: o arquivo fica em storage/users (fora do public, nunca servido como estático)
 * e só o nome vai para users.picture. Quem entrega a foto é a rota protegida GET /me/picture.
 */
export const USERS_STORAGE_DIR = path.resolve(CONSTANTS.DIR, 'storage', 'users')

/** Caminho absoluto de um nome salvo em users.picture (basename impede sair da pasta) */
function resolvePicturePath(fileName) {
    return path.join(USERS_STORAGE_DIR, path.basename(fileName))
}

async function deleteFileIfExists(fileName) {
    if (!fileName) {
        return
    }

    await fs.rm(resolvePicturePath(fileName), { force: true })
}

async function findUserOrFail(userId) {
    const user = await UserModel.findByPk(userId)

    if (!user) {
        throw new HttpError(404, 'Usuário não encontrado')
    }

    return user
}

/**
 * Grava a foto nova. O nome é gerado no servidor (user-<id>-<timestamp>.<ext>), nunca o original.
 * A foto anterior, se houver, é apagada. Devolve o usuário atualizado.
 */
async function save(userId, file) {
    const user = await findUserOrFail(userId)

    const extension = path.extname(String(file.name)).toLowerCase()
    const fileName = `user-${userId}-${Date.now()}${extension}`

    await fs.mkdir(USERS_STORAGE_DIR, { recursive: true })
    await file.mv(resolvePicturePath(fileName))

    const previousPicture = user.picture

    user.picture = fileName
    await user.save()

    // picture aparece na listagem de usuários: invalida o cache depois de gravar
    await CacheService.invalidatePrefix(USERS_LIST_PREFIX)
    await deleteFileIfExists(previousPicture)

    return user
}

/** Caminho absoluto da foto do usuário, ou null se ele não tem foto ou o arquivo sumiu */
async function getPath(userId) {
    const user = await UserModel.findByPk(userId, { attributes: ['id', 'picture'] })

    if (!user || !user.picture) {
        return null
    }

    const filePath = resolvePicturePath(user.picture)

    try {
        await fs.access(filePath)
    } catch (error) {
        return null
    }

    return filePath
}

/** Apaga a foto do disco e limpa users.picture */
async function remove(userId) {
    const user = await UserModel.findByPk(userId)

    if (!user || !user.picture) {
        return
    }

    await deleteFileIfExists(user.picture)

    user.picture = null
    await user.save()

    await CacheService.invalidatePrefix(USERS_LIST_PREFIX)
}

export default { USERS_STORAGE_DIR, save, getPath, remove }
