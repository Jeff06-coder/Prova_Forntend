export type Address = {
    id: number
    id_user: number
    name: string
    district: string
    city: string
    created_at: string
    updated_at: string
}

/** O dono nunca vai no corpo: vem do token */
export type AddressCreate = Pick<Address, "name" | "district" | "city">
export type AddressUpdate = Partial<AddressCreate>
