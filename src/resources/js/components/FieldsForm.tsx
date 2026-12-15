import { useState } from "react"
import type { ChangeEvent, FormEvent } from "react"

export type FormField<K extends string> = {
    name: K
    label: string
    maxLength: number
}

type FieldsFormProps<K extends string> = {
    fields: readonly FormField<K>[]
    initial: Record<K, string>
    submitLabel: string
    isSaving: boolean
    onSubmit: (values: Record<K, string>) => void
    onCancel?: () => void
}

/**
 * Formulário filho dos CRUDs simples (cursos, endereços): só guarda o que se digita e valida os obrigatórios.
 * Quem chama a API é o pai; para trocar o registro em edição, o pai muda a key.
 */
export const FieldsForm = <K extends string>({ fields, initial, submitLabel, isSaving, onSubmit, onCancel }: FieldsFormProps<K>) => {
    const [values, setValues] = useState<Record<K, string>>(initial)
    const [missing, setMissing] = useState<K[]>([])

    const isField = (name: string): name is K => fields.some((field) => field.name === name)

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = event.target

        if (!isField(name)) {
            return
        }

        setValues((current) => ({ ...current, [name]: value }))
    }

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const empty = fields.filter((field) => values[field.name].trim() === "").map((field) => field.name)
        setMissing(empty)

        if (empty.length > 0) {
            return
        }

        onSubmit(values)
    }

    const missingLabels = fields.filter((field) => missing.includes(field.name)).map((field) => field.label)
    const hasMissing = missingLabels.length > 0

    return (
        <form className="row g-2 align-items-end mb-3" onSubmit={handleSubmit} noValidate>
            {fields.map((field) => (
                <div key={field.name} className="col-md">
                    <label className="form-label" htmlFor={`field-${field.name}`}>{field.label}</label>
                    <input
                        id={`field-${field.name}`}
                        name={field.name}
                        className={`form-control ${missing.includes(field.name) ? "is-invalid" : ""}`}
                        maxLength={field.maxLength}
                        value={values[field.name]}
                        onChange={handleChange}
                    />
                </div>
            ))}

            <div className="col-md-auto d-flex gap-2">
                <button type="submit" className="btn btn-primary" disabled={isSaving}>{submitLabel}</button>
                {onCancel && <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancelar</button>}
            </div>

            {hasMissing && <div className="col-12 text-danger small">{`Preencha: ${missingLabels.join(", ")}`}</div>}
        </form>
    )
}
