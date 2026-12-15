import { fetchPage } from "./_fetchPage"
import type { PaginatedResult, PaginationParams } from "../types/pagination"
import type { UserSummary } from "../types/user"

const list = (params: PaginationParams, signal?: AbortSignal): Promise<PaginatedResult<UserSummary>> =>
    fetchPage<UserSummary>("users", params, signal)

export const userApi = { list }
