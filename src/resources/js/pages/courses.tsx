import { Page } from "../components/Page"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="courses" title="Cursos">
        {() => <p className="text-muted">V6: conteúdo no passo 12.</p>}
    </Page>
)
