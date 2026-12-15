import clientApi from "./_clientApi"

/** Fábrica genérica: o mesmo código tipado atende courses e me/addresses. A leitura fica fora (uma é paginada, a outra não) */
export const createCrudApi = <T extends { id: number }, TCreate, TUpdate = Partial<TCreate>>(resource: string) => ({
    create: async (body: TCreate): Promise<T> => {
        const { data } = await clientApi.post<T>(`/${resource}`, body)

        return data
    },

    update: async (id: T["id"], body: TUpdate): Promise<T> => {
        const { data } = await clientApi.put<T>(`/${resource}/${id}`, body)

        return data
    },

    remove: async (id: T["id"]): Promise<void> => {
        await clientApi.delete(`/${resource}/${id}`)
    }
})
