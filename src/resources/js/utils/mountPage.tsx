import type { ReactNode } from "react"
import { createRoot } from "react-dom/client"

export const mountPage = (page: ReactNode): void => {
    const root = document.getElementById("root")

    if (!root) {
        throw new Error("A página precisa de um elemento #root")
    }

    createRoot(root).render(page)
}
