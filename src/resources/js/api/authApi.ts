import clientApi from "./_clientApi"
import type { LoginBody, LoginResponse } from "../types/auth"
import type { UserCreate, UserSummary } from "../types/user"

const login = async (body: LoginBody): Promise<LoginResponse> => {
    const { data } = await clientApi.post<LoginResponse>("/login", body)

    return data
}

const register = async (body: UserCreate): Promise<UserSummary> => {
    const { data } = await clientApi.post<UserSummary>("/users", body)

    return data
}

const logout = async (): Promise<void> => {
    await clientApi.post("/logout")
}

export const authApi = { login, register, logout }
