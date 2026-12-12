import CourseService from '../../../Services/CourseService.js'
import { parsePagination } from '../../../../utils/pagination.js'

/** GET /courses?page=&limit= : listagem paginada (id ASC) */
export default async function ListCoursesController(request, response) {
    const { page, limit } = parsePagination(request.query)

    return response.json(await CourseService.list({ page, limit }))
}
