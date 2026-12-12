import CourseService from '../../../Services/CourseService.js'
import { parseIdParam } from '../../../../utils/params.js'

/** DELETE /courses/:id : 204 ou 404 */
export default async function DeleteCourseController(request, response) {
    const id = parseIdParam(request.params.id)

    await CourseService.remove(id)

    return response.status(204).end()
}
