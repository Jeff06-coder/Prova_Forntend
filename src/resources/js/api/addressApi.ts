import clientApi from "./_clientApi"
import { createCrudApi } from "./_createCrudApi"
import type { Address, AddressCreate } from "../types/address"

const RESOURCE = "me/addresses"

const list = async (signal?: AbortSignal): Promise<Address[]> => {
    const { data } = await clientApi.get<Address[]>(`/${RESOURCE}`, { signal })

    return data
}

export const addressApi = { list, ...createCrudApi<Address, AddressCreate>(RESOURCE) }
