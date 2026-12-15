import { Page } from "../components/Page"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="search" title="Busca de usuários">
        {() => <p className="text-muted">V8: conteúdo no passo 12.</p>}
    </Page>
)
