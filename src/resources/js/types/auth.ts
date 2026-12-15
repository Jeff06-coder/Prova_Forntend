import type { UserSummary } from "./user"

export type LoginBody = { email: string; password: string }
export type LoginResponse = { user: UserSummary }
