import { useState } from "react"
import { useRedirectIfAuthenticated } from "../hooks/useRedirectIfAuthenticated"
import { LoginForm } from "./LoginForm"
import { RegisterForm } from "./RegisterForm"

type Mode = "login" | "register"

const SWITCH_LABEL: Record<Mode, string> = {
    login: "Não tem conta? Criar conta",
    register: "Já tem conta? Entrar"
}

/** V1: entrar ou criar conta (sem Header: ainda não há usuário) */
export const LoginView = () => {
    const [mode, setMode] = useState<Mode>("login")

    useRedirectIfAuthenticated()

    const handleSwitchMode = () => setMode((current) => (current === "login" ? "register" : "login"))

    const isLogin = mode === "login"
    const form = isLogin ? <LoginForm /> : <RegisterForm />

    return (
        <main className="container flex-grow-1 d-flex align-items-center justify-content-center py-5">
            <div className="card shadow-sm p-5 w-100" style={{ maxWidth: "420px" }}>
                <h1 className="h3 text-center mb-4">Faculdade</h1>
                {form}
                <button type="button" className="btn btn-link mt-3" onClick={handleSwitchMode}>{SWITCH_LABEL[mode]}</button>
            </div>
        </main>
    )
}
