import ChatService from '../../../Services/ChatService.js'
import { parseIdParam } from '../../../../utils/params.js'

/** GET /courses/:id/messages : histórico do chat da sala (cronológico). 400, 403 não matriculado, 404 curso */
export default async function ListCourseMessagesController(request, response) {
    const id = parseIdParam(request.params.id)

    return response.json(await ChatService.listHistory(request.userId, id))
}
