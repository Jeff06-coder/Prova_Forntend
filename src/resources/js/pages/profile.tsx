import { Page } from "../components/Page"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="profile" title="Meu perfil">
        {() => <p className="text-muted">V3: conteúdo no passo 12.</p>}
    </Page>
)
