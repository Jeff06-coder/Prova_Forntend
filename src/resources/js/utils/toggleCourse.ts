/** Função pura: marca o curso se não estava, desmarca se estava (nunca altera a lista recebida) */
export const toggleCourse = (selectedIds: readonly number[], courseId: number): number[] => {
    if (selectedIds.includes(courseId)) {
        return selectedIds.filter((id) => id !== courseId)
    }

    return [...selectedIds, courseId]
}
