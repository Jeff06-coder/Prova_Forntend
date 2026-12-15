import { Page } from "../components/Page"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="enrollment" title="Minha matrícula">
        {() => <p className="text-muted">V7: conteúdo no passo 12.</p>}
    </Page>
)
