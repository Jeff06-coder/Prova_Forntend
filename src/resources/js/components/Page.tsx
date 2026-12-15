import type { ReactNode } from "react"
import { useAuth } from "../hooks/useAuth"
import type { User } from "../types/user"
import { Header } from "./Header"
import type { PageName } from "./Header"
import { RequestState } from "./RequestState"

type PageProps = {
    active: PageName
    title: string
    /** Recebe o usuário logado (GET /me): o conteúdo só existe depois da guarda */
    children: (user: User) => ReactNode
}

/** Layout das telas logadas: guarda de autenticação, menu e área de conteúdo */
export const Page = ({ active, title, children }: PageProps) => {
    const { user, error, retry } = useAuth()

    if (user === null) {
        return (
            <main className="container py-5">
                <RequestState isLoading={error === ""} error={error} onRetry={retry} />
            </main>
        )
    }

    return (
        <>
            <Header userName={user.name} active={active} />

            <main className="container flex-grow-1 py-4">
                <h2 className="h4 mb-4">{title}</h2>
                {children(user)}
            </main>
        </>
    )
}
