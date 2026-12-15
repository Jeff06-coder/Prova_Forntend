import { Page } from "../components/Page"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="picture" title="Minha foto">
        {() => <p className="text-muted">V4: conteúdo no passo 12.</p>}
    </Page>
)
