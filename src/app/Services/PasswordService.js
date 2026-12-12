import bcrypt from 'bcrypt'

/**
 * Hash de senha num lugar só: cadastro, edição de perfil, seed e login usam o mesmo custo.
 */
export const BCRYPT_ROUNDS = 10

export async function hashPassword(plainPassword) {
    return bcrypt.hash(plainPassword, BCRYPT_ROUNDS)
}

export async function comparePassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword)
}

export default { BCRYPT_ROUNDS, hashPassword, comparePassword }
