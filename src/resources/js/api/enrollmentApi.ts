import clientApi from "./_clientApi"
import type { Course } from "../types/course"

const list = async (signal?: AbortSignal): Promise<Course[]> => {
    const { data } = await clientApi.get<Course[]>("/me/courses", { signal })

    return data
}

/** A matrícula final é exatamente esta lista de ids */
const sync = async (courseIds: Course["id"][]): Promise<Course[]> => {
    const { data } = await clientApi.post<Course[]>("/me/courses", { courseIds })

    return data
}

const remove = async (courseId: Course["id"]): Promise<void> => {
    await clientApi.delete(`/me/courses/${courseId}`)
}

export const enrollmentApi = { list, sync, remove }
