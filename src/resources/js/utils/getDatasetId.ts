import type { MouseEvent } from "react"

/** Botões de linha guardam o id em data-id: um handler nomeado serve a tabela inteira */
export const getDatasetId = (event: MouseEvent<HTMLElement>): number => Number(event.currentTarget.dataset.id)
