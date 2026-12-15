import { createCrudApi } from "./_createCrudApi"
import { fetchPage } from "./_fetchPage"
import type { Course, CourseCreate } from "../types/course"
import type { PaginatedResult, PaginationParams } from "../types/pagination"

const RESOURCE = "courses"

/** O maior limit que a API aceita (utils/pagination.js) */
const MAX_LIMIT = 50

const list = (params: PaginationParams, signal?: AbortSignal): Promise<PaginatedResult<Course>> =>
    fetchPage<Course>(RESOURCE, params, signal)

/** Todos os cursos: segue o "next" da paginação até acabar */
const listAll = async (signal?: AbortSignal): Promise<Course[]> => {
    const collect = async (page: number): Promise<Course[]> => {
        const { data, next } = await list({ page, limit: MAX_LIMIT }, signal)

        if (next === null) {
            return data
        }

        return [...data, ...(await collect(next))]
    }

    return collect(1)
}

export const courseApi = { list, listAll, ...createCrudApi<Course, CourseCreate>(RESOURCE) }
