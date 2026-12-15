import { createCrudApi } from "./_createCrudApi"
import { fetchPage } from "./_fetchPage"
import type { Course, CourseCreate } from "../types/course"
import type { PaginatedResult, PaginationParams } from "../types/pagination"

const RESOURCE = "courses"

const list = (params: PaginationParams, signal?: AbortSignal): Promise<PaginatedResult<Course>> =>
    fetchPage<Course>(RESOURCE, params, signal)

export const courseApi = { list, ...createCrudApi<Course, CourseCreate>(RESOURCE) }
