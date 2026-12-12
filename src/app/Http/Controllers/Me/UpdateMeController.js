import UserService from '../../../Services/UserService.js'

/** PUT /me: edita o próprio perfil (lista branca no Service; id, picture e is_active são ignorados) */
export default async function UpdateMeController(request, response) {
    return response.json(await UserService.update(request.userId, request.body ?? {}))
}
