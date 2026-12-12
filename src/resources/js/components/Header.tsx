type HeaderProps = {
    userName: string
    active: "users"
}

export function Header({ userName, active }: HeaderProps) {
    const usersClass = active === "users" ? "nav-link active fw-bold" : "nav-link"

    return (
        <header className="bg-primary text-white d-flex flex-wrap justify-content-between align-items-center gap-3 py-3 px-4 shadow-sm">
            <h1 className="h4 m-0">Faculdade</h1>

            <nav className="nav">
                <a className={`${usersClass} text-white`} href="/usuarios">Usuários</a>
            </nav>

            <div className="d-flex align-items-center gap-3">
                <span className="small">{userName}</span>
                <a className="btn btn-light btn-sm" href="/logout">Sair</a>
            </div>
        </header>
    )
}
