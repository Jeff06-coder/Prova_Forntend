import { Page } from "../components/Page"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="users" title="Usuários">
        {() => <p className="text-muted">V2: conteúdo no passo 12.</p>}
    </Page>
)
