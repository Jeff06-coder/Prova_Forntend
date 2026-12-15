import { useState } from "react"
import { authApi } from "../api/authApi"
import { clearAuthCookie } from "../utils/authCookie"
import { goToLogin } from "../utils/navigation"

const NAV_ITEMS = [
    { name: "users", label: "Usuários" },
    { name: "search", label: "Busca" },
    { name: "courses", label: "Cursos" },
    { name: "enrollment", label: "Minha matrícula" },
    { name: "chat", label: "Chat" },
    { name: "profile", label: "Meu perfil" },
    { name: "picture", label: "Minha foto" },
    { name: "addresses", label: "Meus endereços" }
] as const

export type PageName = (typeof NAV_ITEMS)[number]["name"]

type HeaderProps = { userName: string; active: PageName }

export const Header = ({ userName, active }: HeaderProps) => {
    const [isLeaving, setIsLeaving] = useState(false)

    const handleLogout = async () => {
        setIsLeaving(true)

        try {
            await authApi.logout()
        } catch (error) {
            // Sair funciona mesmo com a API fora: o cookie é apagado aqui de qualquer jeito
            console.error("Falha no logout:", error)
        }

        clearAuthCookie()
        goToLogin()
    }

    return (
        <header className="bg-primary text-white d-flex flex-wrap justify-content-between align-items-center gap-3 py-3 px-4 shadow-sm">
            <h1 className="h4 m-0">Faculdade</h1>

            <nav className="nav" aria-label="Principal">
                {NAV_ITEMS.map(({ name, label }) => {
                    const isActive = name === active

                    return (
                        <a
                            key={name}
                            href={`/${name}`}
                            className={`nav-link text-white ${isActive ? "active fw-bold text-decoration-underline" : ""}`}
                            aria-current={isActive ? "page" : undefined}
                        >
                            {label}
                        </a>
                    )
                })}
            </nav>

            <div className="d-flex align-items-center gap-3">
                <span className="small">{userName}</span>
                <button type="button" className="btn btn-light btn-sm" disabled={isLeaving} onClick={handleLogout}>
                    Sair
                </button>
            </div>
        </header>
    )
}
