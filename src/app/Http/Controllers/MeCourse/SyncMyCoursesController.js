import EnrollmentService from '../../../Services/EnrollmentService.js'

/** POST /me/courses { "courseIds": number[] } : a matrícula final é exatamente essa lista. 200 com a lista. */
export default async function SyncMyCoursesController(request, response) {
    const courseIds = request.body?.courseIds

    return response.json(await EnrollmentService.sync(request.userId, courseIds))
}
