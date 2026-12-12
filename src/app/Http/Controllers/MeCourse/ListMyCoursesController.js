import EnrollmentService from '../../../Services/EnrollmentService.js'

/** GET /me/courses : cursos em que o usuário logado está matriculado */
export default async function ListMyCoursesController(request, response) {
    return response.json(await EnrollmentService.listMine(request.userId))
}
