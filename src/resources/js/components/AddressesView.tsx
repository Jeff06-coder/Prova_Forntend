import { useState } from "react"
import type { MouseEvent } from "react"
import { addressApi } from "../api/addressApi"
import { useAction } from "../hooks/useAction"
import { useAxios } from "../hooks/useAxios"
import type { Address, AddressCreate } from "../types/address"
import type { User } from "../types/user"
import { getDatasetId } from "../utils/getDatasetId"
import { ActionStatus } from "./ActionStatus"
import { FieldsForm } from "./FieldsForm"
import type { FormField } from "./FieldsForm"
import { RequestState } from "./RequestState"
import { RowActions } from "./RowActions"
import { Table } from "./Table"
import type { Column } from "./Table"

type AddressesViewProps = { user: User }

const ADDRESS_FIELDS: readonly FormField<keyof AddressCreate>[] = [
    { name: "name", label: "Endereço", maxLength: 100 },
    { name: "district", label: "Bairro", maxLength: 255 },
    { name: "city", label: "Cidade", maxLength: 255 }
]

const EMPTY_ADDRESS: AddressCreate = { name: "", district: "", city: "" }

const toAddressValues = ({ name, district, city }: Address): AddressCreate => ({ name, district, city })

const getAddressKey = ({ id }: Address) => id

/** V5: endereços do usuário (1×N). A lista e a edição moram aqui; o formulário filho só devolve os valores */
export const AddressesView = ({ user }: AddressesViewProps) => {
    const [editing, setEditing] = useState<Address | null>(null)
    const { data, error, isLoading, refetch } = useAxios<Address[]>({ key: `addresses:${user.id}`, request: addressApi.list })
    const action = useAction()

    const addresses = data ?? []

    const handleSave = async (values: AddressCreate) => {
        const editingId = editing?.id ?? null
        const isEditing = editingId !== null

        const isSaved = await action.run(async () => {
            await (editingId === null ? addressApi.create(values) : addressApi.update(editingId, values))
        }, { fallbackError: "Erro ao salvar o endereço", successMessage: isEditing ? "Endereço atualizado." : "Endereço criado." })

        if (!isSaved) {
            return
        }

        setEditing(null)
        refetch()
    }

    const handleEdit = (event: MouseEvent<HTMLButtonElement>) => {
        const id = getDatasetId(event)
        action.reset()
        setEditing(addresses.find((address) => address.id === id) ?? null)
    }

    const handleCancel = () => setEditing(null)

    const handleRemove = async (event: MouseEvent<HTMLButtonElement>) => {
        const id = getDatasetId(event)

        if (!window.confirm("Excluir este endereço?")) {
            return
        }

        const isRemoved = await action.run(() => addressApi.remove(id), {
            fallbackError: "Erro ao excluir o endereço",
            successMessage: "Endereço excluído."
        })

        if (!isRemoved) {
            return
        }

        setEditing((current) => (current?.id === id ? null : current))
        refetch()
    }

    const columns: Column<Address>[] = [
        { header: "Endereço", render: ({ name }) => name },
        { header: "Bairro", render: ({ district }) => district },
        { header: "Cidade", render: ({ city }) => city },
        {
            header: "Ações",
            render: ({ id }) => <RowActions id={id} isDisabled={action.isRunning} onEdit={handleEdit} onRemove={handleRemove} />
        }
    ]

    const formTitle = editing === null ? "Novo endereço" : `Editando: ${editing.name}`
    const initial = editing === null ? EMPTY_ADDRESS : toAddressValues(editing)
    const formKey = editing?.id ?? "new"
    const onCancel = editing === null ? undefined : handleCancel

    return (
        <>
            <h3 className="h6">{formTitle}</h3>
            <FieldsForm
                key={formKey}
                fields={ADDRESS_FIELDS}
                initial={initial}
                submitLabel="Salvar"
                isSaving={action.isRunning}
                onSubmit={handleSave}
                onCancel={onCancel}
            />

            <ActionStatus isRunning={action.isRunning} error={action.error} success={action.success} />

            <RequestState isLoading={isLoading} error={error} onRetry={refetch}>
                <Table rows={addresses} columns={columns} getRowKey={getAddressKey} emptyMessage="Nenhum endereço cadastrado." />
            </RequestState>
        </>
    )
}
