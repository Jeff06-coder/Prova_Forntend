import UserService from '../../../Services/UserService.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /users?page=&limit= : listagem paginada (id ASC), com X-Cache: HIT | MISS */
export default async function ListUsersController(request, response) {
    const { page, limit } = parsePagination(request.query)

    const { value, isHit } = await UserService.list({ page, limit })

    response.set('X-Cache', isHit ? 'HIT' : 'MISS')

    return response.json(value)
}
