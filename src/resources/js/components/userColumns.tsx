import type { UserSummary } from "../types/user"
import type { Column } from "./Table"

const formatPlace = ({ city, state }: UserSummary): string => [city, state].filter(Boolean).join(" / ") || "—"

/** Colunas da lista de usuários (V2) e dos resultados da busca (V8) */
export const USER_COLUMNS: Column<UserSummary>[] = [
    { header: "#", render: ({ id }) => id },
    { header: "Nome", render: ({ name }) => name },
    { header: "E-mail", render: ({ email }) => email },
    { header: "Cargo", render: ({ job_title }) => job_title ?? "—" },
    { header: "Cidade / UF", render: formatPlace }
]

export const getUserKey = ({ id }: UserSummary) => id
