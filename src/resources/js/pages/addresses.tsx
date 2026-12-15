import { Page } from "../components/Page"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="addresses" title="Meus endereços">
        {() => <p className="text-muted">V5: conteúdo no passo 12.</p>}
    </Page>
)
