import { useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { authApi } from "../api/authApi"
import { getErrorMessage } from "../utils/getErrorMessage"
import { goToHome } from "../utils/navigation"
import { isValidEmail, MIN_PASSWORD_LENGTH } from "../utils/validation"

type RegisterValues = { name: string; email: string; password: string }

const EMPTY_VALUES: RegisterValues = { name: "", email: "", password: "" }

const isRegisterField = (name: string): name is keyof RegisterValues => name in EMPTY_VALUES

/** Lista as falhas antes de enviar (vazia = pode mandar) */
const validateRegister = ({ name, email, password }: RegisterValues): string[] => {
    const nameError = name.trim() === "" ? ["Informe o nome."] : []
    const emailError = isValidEmail(email) ? [] : ["Informe um e-mail válido."]
    const passwordError = password.length >= MIN_PASSWORD_LENGTH ? [] : [`A senha precisa de ${MIN_PASSWORD_LENGTH} caracteres ou mais.`]

    return [...nameError, ...emailError, ...passwordError]
}

/** Criar conta: POST /users e, dando certo, o login de uma vez (grava o cookie) */
export const RegisterForm = () => {
    const [values, setValues] = useState<RegisterValues>(EMPTY_VALUES)
    const [errors, setErrors] = useState<string[]>([])
    const [isLoading, setIsLoading] = useState(false)

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = event.target

        if (!isRegisterField(name)) {
            return
        }

        setValues((current) => ({ ...current, [name]: value }))
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const validationErrors = validateRegister(values)
        setErrors(validationErrors)

        if (validationErrors.length > 0) {
            return
        }

        setIsLoading(true)

        try {
            const { email, password } = values
            await authApi.register({ ...values, name: values.name.trim(), email: email.trim() })
            await authApi.login({ email: email.trim(), password })
            goToHome()
            return
        } catch (err) {
            setErrors([getErrorMessage(err, "Erro ao criar a conta")])
        }

        setIsLoading(false)
    }

    const hasErrors = errors.length > 0

    return (
        <form className="d-flex flex-column gap-3" onSubmit={handleSubmit} noValidate>
            <div>
                <label className="form-label" htmlFor="register-name">Nome</label>
                <input id="register-name" name="name" className="form-control" autoComplete="name" maxLength={255} value={values.name} onChange={handleChange} />
            </div>

            <div>
                <label className="form-label" htmlFor="register-email">E-mail</label>
                <input id="register-email" name="email" type="email" className="form-control" autoComplete="email" value={values.email} onChange={handleChange} />
            </div>

            <div>
                <label className="form-label" htmlFor="register-password">Senha</label>
                <input id="register-password" name="password" type="password" className="form-control" autoComplete="new-password" value={values.password} onChange={handleChange} />
            </div>

            {hasErrors && (
                <div className="alert alert-danger mb-0" role="alert">
                    {errors.map((message) => <div key={message}>{message}</div>)}
                </div>
            )}

            <button type="submit" className="btn btn-success btn-lg" disabled={isLoading}>
                {isLoading ? "Criando..." : "Criar conta"}
            </button>
        </form>
    )
}
