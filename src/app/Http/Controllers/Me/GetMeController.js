import UserService from '../../../Services/UserService.js'

/** GET /me: o usuário logado com addresses e courses */
export default async function GetMeController(request, response) {
    return response.json(await UserService.findMe(request.userId))
}
