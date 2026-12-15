import type { Address } from "./address"
import type { Course } from "./course"

/** GET /me: o usuário com as relações carregadas */
export type User = {
    id: number
    name: string
    email: string
    picture: string | null
    job_title: string | null
    bio: string | null
    city: string | null
    state: string | null
    birth_date: string | null
    is_active: boolean
    created_at: string
    updated_at: string
    addresses: Address[]
    courses: Course[]
}

/** GET /users, GET /search/users, PUT /me, POST /me/picture e POST /login: a API NÃO manda as relações */
export type UserSummary = Omit<User, "addresses" | "courses">

type UserProfile = Pick<User, "job_title" | "bio" | "city" | "state" | "birth_date">

export type UserCreate = Pick<User, "name" | "email"> & Partial<UserProfile> & { password: string }
export type UserUpdate = Partial<Pick<User, "name" | "email"> & UserProfile & { password: string }>
