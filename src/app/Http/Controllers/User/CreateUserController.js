import UserService from '../../../Services/UserService.js'

/** POST /users (pública): cadastro. 201 com o usuário (sem password). */
export default async function CreateUserController(request, response) {
    const user = await UserService.create(request.body ?? {})

    return response.status(201).json(user)
}
