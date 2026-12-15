import { LoginForm } from "../components/LoginForm"
import { useRedirectIfAuthenticated } from "../hooks/useRedirectIfAuthenticated"
import { mountPage } from "../utils/mountPage"

const LoginPage = () => {
    useRedirectIfAuthenticated()

    return (
        <main className="container flex-grow-1 d-flex align-items-center justify-content-center py-5">
            <div className="card shadow-sm p-5 w-100" style={{ maxWidth: "400px" }}>
                <LoginForm />
            </div>
        </main>
    )
}

mountPage(<LoginPage />)
