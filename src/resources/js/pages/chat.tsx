import { createRoot } from "react-dom/client"
import { ChatApp } from "../components/ChatApp"

// A View (resources/views/chat.ejs) entrega o #root; a sala (curso) é escolhida dentro do componente.
createRoot(document.getElementById("root")!).render(<ChatApp />)
