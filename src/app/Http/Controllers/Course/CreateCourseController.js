import CourseService from '../../../Services/CourseService.js'

/** POST /courses : 201 */
export default async function CreateCourseController(request, response) {
    const course = await CourseService.create(request.body ?? {})

    return response.status(201).json(course)
}
