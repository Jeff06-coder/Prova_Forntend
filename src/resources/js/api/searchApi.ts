import { fetchPage } from "./_fetchPage"
import type { PaginatedResult, PaginationParams } from "../types/pagination"
import type { UserSummary } from "../types/user"

const users = (q: string, params: PaginationParams, signal?: AbortSignal): Promise<PaginatedResult<UserSummary>> =>
    fetchPage<UserSummary>("search/users", { ...params, q }, signal)

export const searchApi = { users }
