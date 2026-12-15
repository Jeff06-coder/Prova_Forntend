import { useState } from "react"
import type { MouseEvent } from "react"
import { courseApi } from "../api/courseApi"
import { useAction } from "../hooks/useAction"
import { usePaginated } from "../hooks/usePaginated"
import type { Course, CourseCreate } from "../types/course"
import type { User } from "../types/user"
import { getDatasetId } from "../utils/getDatasetId"
import { ActionStatus } from "./ActionStatus"
import { FieldsForm } from "./FieldsForm"
import type { FormField } from "./FieldsForm"
import { PaginatedTable } from "./PaginatedTable"
import { RowActions } from "./RowActions"
import type { Column } from "./Table"

type CoursesViewProps = { user: User }

const COURSE_FIELDS: readonly FormField<keyof CourseCreate>[] = [
    { name: "name", label: "Nome do curso", maxLength: 255 },
    { name: "professor", label: "Professor", maxLength: 255 }
]

const EMPTY_COURSE: CourseCreate = { name: "", professor: "" }

const toCourseValues = ({ name, professor }: Course): CourseCreate => ({ name, professor })

const getCourseKey = ({ id }: Course) => id

/** V6: CRUD de cursos com a mesma lista paginada da V2 */
export const CoursesView = ({ user }: CoursesViewProps) => {
    const [editing, setEditing] = useState<Course | null>(null)
    const pagination = usePaginated<Course>({ key: "courses", fetchPage: courseApi.list })
    const action = useAction()

    const courses = pagination.result?.data ?? []

    const handleSave = async (values: CourseCreate) => {
        const editingId = editing?.id ?? null
        const isEditing = editingId !== null

        const isSaved = await action.run(async () => {
            await (editingId === null ? courseApi.create(values) : courseApi.update(editingId, values))
        }, { fallbackError: "Erro ao salvar o curso", successMessage: isEditing ? "Curso atualizado." : "Curso criado." })

        if (!isSaved) {
            return
        }

        setEditing(null)
        pagination.refetch()
    }

    const handleEdit = (event: MouseEvent<HTMLButtonElement>) => {
        const id = getDatasetId(event)
        action.reset()
        setEditing(courses.find((course) => course.id === id) ?? null)
    }

    const handleCancel = () => setEditing(null)

    const handleRemove = async (event: MouseEvent<HTMLButtonElement>) => {
        const id = getDatasetId(event)

        if (!window.confirm("Excluir este curso? As matrículas nele também saem.")) {
            return
        }

        const isRemoved = await action.run(() => courseApi.remove(id), {
            fallbackError: "Erro ao excluir o curso",
            successMessage: "Curso excluído."
        })

        if (!isRemoved) {
            return
        }

        setEditing((current) => (current?.id === id ? null : current))
        pagination.refetch()
    }

    const columns: Column<Course>[] = [
        { header: "#", render: ({ id }) => id },
        { header: "Curso", render: ({ name }) => name },
        { header: "Professor", render: ({ professor }) => professor },
        {
            header: "Ações",
            render: ({ id }) => <RowActions id={id} isDisabled={action.isRunning} onEdit={handleEdit} onRemove={handleRemove} />
        }
    ]

    const formTitle = editing === null ? "Novo curso" : `Editando: ${editing.name}`
    const initial = editing === null ? EMPTY_COURSE : toCourseValues(editing)
    const formKey = editing?.id ?? "new"
    const onCancel = editing === null ? undefined : handleCancel

    return (
        <>
            <p className="text-muted small">{`Logado como ${user.name}.`}</p>
            <h3 className="h6">{formTitle}</h3>
            <FieldsForm
                key={formKey}
                fields={COURSE_FIELDS}
                initial={initial}
                submitLabel="Salvar"
                isSaving={action.isRunning}
                onSubmit={handleSave}
                onCancel={onCancel}
            />

            <ActionStatus isRunning={action.isRunning} error={action.error} success={action.success} />

            <PaginatedTable pagination={pagination} columns={columns} getRowKey={getCourseKey} emptyMessage="Nenhum curso cadastrado." />
        </>
    )
}
