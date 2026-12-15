import clientApi from "./_clientApi"
import type { ChatMessage } from "../types/chat"

const history = async (courseId: number, signal?: AbortSignal): Promise<ChatMessage[]> => {
    const { data } = await clientApi.get<ChatMessage[]>(`/courses/${courseId}/messages`, { signal })

    return data
}

export const chatApi = { history }
