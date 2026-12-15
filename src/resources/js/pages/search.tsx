import { Page } from "../components/Page"
import { SearchView } from "../components/SearchView"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="search" title="Busca de usuários">
        {(user) => <SearchView user={user} />}
    </Page>
)
