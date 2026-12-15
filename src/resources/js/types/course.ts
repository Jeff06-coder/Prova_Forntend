export type Course = {
    id: number
    name: string
    professor: string
    created_at: string
    updated_at: string
}

export type CourseCreate = Omit<Course, "id" | "created_at" | "updated_at">
export type CourseUpdate = Partial<CourseCreate>
