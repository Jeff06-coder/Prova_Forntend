import { useRef, useState } from "react"
import type { ChangeEvent, FormEvent, RefObject } from "react"
import { meApi } from "../api/meApi"
import { useAction } from "../hooks/useAction"
import type { User } from "../types/user"
import { clearAuthCookie } from "../utils/authCookie"
import { goToLogin } from "../utils/navigation"
import { isValidEmail, isValidUf } from "../utils/validation"
import { ActionStatus } from "./ActionStatus"

type ProfileValues = {
    name: string
    email: string
    job_title: string
    bio: string
    city: string
    state: string
}

type ProfileField = keyof ProfileValues

type FieldElement = HTMLInputElement | HTMLTextAreaElement

type ProfileViewProps = { user: User }

const toProfileValues = ({ name, email, job_title, bio, city, state }: User): ProfileValues => ({
    name,
    email,
    job_title: job_title ?? "",
    bio: bio ?? "",
    city: city ?? "",
    state: state ?? ""
})

const isProfileField = (name: string, values: ProfileValues): name is ProfileField => name in values

/** Campos inválidos na ordem do formulário: o primeiro recebe o foco */
const validateProfile = ({ name, email, state }: ProfileValues): Partial<Record<ProfileField, string>> => ({
    ...(name.trim() === "" && { name: "Informe o nome." }),
    ...(!isValidEmail(email) && { email: "Informe um e-mail válido." }),
    ...(!isValidUf(state) && { state: "A UF tem 2 letras (ex.: SP)." })
})

const FIELD_ORDER: ProfileField[] = ["name", "email", "job_title", "bio", "city", "state"]

/** V3: edita o próprio perfil (PUT /me) e permite excluir a conta (DELETE /me) */
export const ProfileView = ({ user }: ProfileViewProps) => {
    const [values, setValues] = useState<ProfileValues>(() => toProfileValues(user))
    const [errors, setErrors] = useState<Partial<Record<ProfileField, string>>>({})
    const { run, isRunning, error, success } = useAction()

    const nameRef = useRef<HTMLInputElement>(null)
    const emailRef = useRef<HTMLInputElement>(null)
    const stateRef = useRef<HTMLInputElement>(null)

    const fieldRefs: Partial<Record<ProfileField, RefObject<HTMLInputElement | null>>> = {
        name: nameRef,
        email: emailRef,
        state: stateRef
    }

    const handleChange = (event: ChangeEvent<FieldElement>) => {
        const { name, value } = event.target

        if (!isProfileField(name, values)) {
            return
        }

        setValues((current) => ({ ...current, [name]: value }))
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const validationErrors = validateProfile(values)
        setErrors(validationErrors)

        const firstInvalid = FIELD_ORDER.find((field) => validationErrors[field] !== undefined)

        if (firstInvalid !== undefined) {
            fieldRefs[firstInvalid]?.current?.focus()
            return
        }

        const body = { ...values, name: values.name.trim(), email: values.email.trim(), state: values.state.trim().toUpperCase() }

        await run(async () => {
            const saved = await meApi.update(body)
            setValues(toProfileValues({ ...user, ...saved }))
        }, { fallbackError: "Erro ao salvar o perfil", successMessage: "Perfil atualizado." })
    }

    const handleDeleteAccount = async () => {
        const isConfirmed = window.confirm("Excluir sua conta? Essa ação não pode ser desfeita.")

        if (!isConfirmed) {
            return
        }

        const isDeleted = await run(() => meApi.remove(), { fallbackError: "Erro ao excluir a conta" })

        if (!isDeleted) {
            return
        }

        clearAuthCookie()
        goToLogin()
    }

    const invalidClass = (field: ProfileField): string => (errors[field] === undefined ? "" : "is-invalid")

    return (
        <>
            <form className="row g-3" onSubmit={handleSubmit} noValidate style={{ maxWidth: "720px" }}>
                <div className="col-md-6">
                    <label className="form-label" htmlFor="profile-name">Nome *</label>
                    <input id="profile-name" name="name" ref={nameRef} className={`form-control ${invalidClass("name")}`} maxLength={255} value={values.name} onChange={handleChange} />
                    <div className="invalid-feedback">{errors.name}</div>
                </div>

                <div className="col-md-6">
                    <label className="form-label" htmlFor="profile-email">E-mail *</label>
                    <input id="profile-email" name="email" type="email" ref={emailRef} className={`form-control ${invalidClass("email")}`} value={values.email} onChange={handleChange} />
                    <div className="invalid-feedback">{errors.email}</div>
                </div>

                <div className="col-12">
                    <label className="form-label" htmlFor="profile-job">Cargo</label>
                    <input id="profile-job" name="job_title" className="form-control" maxLength={100} value={values.job_title} onChange={handleChange} />
                </div>

                <div className="col-12">
                    <label className="form-label" htmlFor="profile-bio">Bio</label>
                    <textarea id="profile-bio" name="bio" className="form-control" rows={3} maxLength={5000} value={values.bio} onChange={handleChange} />
                </div>

                <div className="col-md-9">
                    <label className="form-label" htmlFor="profile-city">Cidade</label>
                    <input id="profile-city" name="city" className="form-control" maxLength={100} value={values.city} onChange={handleChange} />
                </div>

                <div className="col-md-3">
                    <label className="form-label" htmlFor="profile-state">UF</label>
                    <input id="profile-state" name="state" ref={stateRef} className={`form-control ${invalidClass("state")}`} maxLength={2} value={values.state} onChange={handleChange} />
                    <div className="invalid-feedback">{errors.state}</div>
                </div>

                <div className="col-12 d-flex justify-content-between">
                    <button type="submit" className="btn btn-primary" disabled={isRunning}>Salvar</button>
                    <button type="button" className="btn btn-outline-danger" disabled={isRunning} onClick={handleDeleteAccount}>
                        Excluir minha conta
                    </button>
                </div>
            </form>

            <ActionStatus isRunning={isRunning} error={error} success={success} />
        </>
    )
}
