import clientApi from "./_clientApi"
import type { User, UserSummary, UserUpdate } from "../types/user"

const get = async (signal?: AbortSignal): Promise<User> => {
    const { data } = await clientApi.get<User>("/me", { signal })

    return data
}

const update = async (body: UserUpdate): Promise<UserSummary> => {
    const { data } = await clientApi.put<UserSummary>("/me", body)

    return data
}

const remove = async (): Promise<void> => {
    await clientApi.delete("/me")
}

const uploadPicture = async (image: File): Promise<UserSummary> => {
    const body = new FormData()
    body.append("image", image)

    const { data } = await clientApi.post<UserSummary>("/me/picture", body)

    return data
}

/** 404 = usuário sem foto: só chame quando user.picture não for null */
const downloadPicture = async (signal?: AbortSignal): Promise<Blob> => {
    const { data } = await clientApi.get<Blob>("/me/picture", { responseType: "blob", signal })

    return data
}

export const meApi = { get, update, remove, uploadPicture, downloadPicture }
