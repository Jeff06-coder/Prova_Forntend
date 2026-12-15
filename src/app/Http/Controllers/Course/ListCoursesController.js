import CourseService from '../../../Services/CourseService.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /courses?page=&limit= : listagem paginada (id ASC), com X-Cache: HIT | MISS */
export default async function ListCoursesController(request, response) {
    const { page, limit } = parsePagination(request.query)

    const { value, isHit } = await CourseService.list({ page, limit })

    response.set('X-Cache', isHit ? 'HIT' : 'MISS')

    return response.json(value)
}
