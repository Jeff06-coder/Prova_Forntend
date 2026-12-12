import UserService from '../../../Services/UserService.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /users?page=&limit= : listagem paginada (id ASC) */
export default async function ListUsersController(request, response) {
    const { page, limit } = parsePagination(request.query)

    return response.json(await UserService.list({ page, limit }))
}
