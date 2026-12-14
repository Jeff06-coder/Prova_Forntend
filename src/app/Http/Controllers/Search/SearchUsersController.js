import UserService from '../../../Services/UserService.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /search/users?q=&page=&limit= : busca textual (Elasticsearch → Postgres), ordenada por relevância */
export default async function SearchUsersController(request, response) {
    const { page, limit } = parsePagination(request.query)

    return response.json(await UserService.search(request.query.q, { page, limit }))
}
