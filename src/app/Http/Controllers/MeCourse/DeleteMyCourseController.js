import EnrollmentService from '../../../Services/EnrollmentService.js'
import { parseIdParam } from '../../../../utils/params.js'

/** DELETE /me/courses/:id : 204, ou 404 se não estava matriculado */
export default async function DeleteMyCourseController(request, response) {
    const courseId = parseIdParam(request.params.id)

    await EnrollmentService.remove(request.userId, courseId)

    return response.status(204).end()
}
