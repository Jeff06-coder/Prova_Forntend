import CourseService from '../../../Services/CourseService.js'
import { parseIdParam } from '../../../../utils/params.js'

/** GET /courses/:id : 200 ou 404 */
export default async function GetCourseController(request, response) {
    const id = parseIdParam(request.params.id)

    return response.json(await CourseService.findById(id))
}
