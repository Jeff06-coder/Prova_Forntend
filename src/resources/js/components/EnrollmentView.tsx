import { useState } from "react"
import type { ChangeEvent } from "react"
import { courseApi } from "../api/courseApi"
import { enrollmentApi } from "../api/enrollmentApi"
import { useAction } from "../hooks/useAction"
import { useAxios } from "../hooks/useAxios"
import type { Course } from "../types/course"
import type { User } from "../types/user"
import { toggleCourse } from "../utils/toggleCourse"
import { ActionStatus } from "./ActionStatus"
import { RequestState } from "./RequestState"

type EnrollmentData = {
    courses: Course[]
    enrolledIds: Course["id"][]
}

type EnrollmentViewProps = { user: User }

/** As duas leituras não dependem uma da outra: saem juntas */
const loadEnrollment = async (signal: AbortSignal): Promise<EnrollmentData> => {
    const [courses, mine] = await Promise.all([courseApi.listAll(signal), enrollmentApi.list(signal)])

    return { courses, enrolledIds: mine.map(({ id }) => id) }
}

/** V7: marca os cursos e salva a matrícula inteira (POST /me/courses { courseIds }) */
export const EnrollmentView = ({ user }: EnrollmentViewProps) => {
    // null = ainda não mexeu: vale o que veio da API (sem efeito para copiar o estado)
    const [selectedIds, setSelectedIds] = useState<number[] | null>(null)
    const { data, error, isLoading, refetch } = useAxios<EnrollmentData>({ key: `enrollment:${user.id}`, request: loadEnrollment })
    const action = useAction()

    const courses = data?.courses ?? []
    const currentIds = selectedIds ?? data?.enrolledIds ?? []

    const handleToggle = (event: ChangeEvent<HTMLInputElement>) => {
        action.reset()
        setSelectedIds(toggleCourse(currentIds, Number(event.target.value)))
    }

    const handleSave = async () => {
        await action.run(async () => {
            const saved = await enrollmentApi.sync(currentIds)
            setSelectedIds(saved.map(({ id }) => id))
        }, { fallbackError: "Erro ao salvar a matrícula", successMessage: "Matrícula salva." })
    }

    const hasCourses = courses.length > 0

    return (
        <RequestState isLoading={isLoading} error={error} onRetry={refetch}>
            {!hasCourses && <p className="text-muted">Nenhum curso cadastrado ainda.</p>}

            <ul className="list-group mb-3" style={{ maxWidth: "640px" }}>
                {courses.map((course) => (
                    <li key={course.id} className="list-group-item">
                        <input
                            id={`course-${course.id}`}
                            type="checkbox"
                            className="form-check-input me-2"
                            value={course.id}
                            checked={currentIds.includes(course.id)}
                            onChange={handleToggle}
                        />
                        <label className="form-check-label" htmlFor={`course-${course.id}`}>
                            {`${course.name} — ${course.professor}`}
                        </label>
                    </li>
                ))}
            </ul>

            <p className="small text-muted">{`${currentIds.length} curso(s) marcado(s)`}</p>

            <button type="button" className="btn btn-primary" disabled={action.isRunning} onClick={handleSave}>Salvar</button>

            <ActionStatus isRunning={action.isRunning} error={action.error} success={action.success} />
        </RequestState>
    )
}
