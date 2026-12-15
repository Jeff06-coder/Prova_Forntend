import { userApi } from "../api/userApi"
import { usePaginated } from "../hooks/usePaginated"
import type { User, UserSummary } from "../types/user"
import { PaginatedTable } from "./PaginatedTable"
import { getUserKey, USER_COLUMNS } from "./userColumns"

type UsersViewProps = { user: User }

/** V2: lista paginada de usuários (GET /users, com X-Cache) */
export const UsersView = ({ user }: UsersViewProps) => {
    const pagination = usePaginated<UserSummary>({ key: "users", fetchPage: userApi.list })

    return (
        <>
            <p className="text-muted">{`Olá, ${user.name}. Estes são os usuários cadastrados.`}</p>
            <PaginatedTable pagination={pagination} columns={USER_COLUMNS} getRowKey={getUserKey} />
        </>
    )
}
