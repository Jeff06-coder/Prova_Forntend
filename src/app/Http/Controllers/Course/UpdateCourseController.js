import CourseService from '../../../Services/CourseService.js'
import { parseIdParam } from '../../../../utils/params.js'

/** PUT /courses/:id : 200 ou 404 */
export default async function UpdateCourseController(request, response) {
    const id = parseIdParam(request.params.id)

    return response.json(await CourseService.update(id, request.body ?? {}))
}
