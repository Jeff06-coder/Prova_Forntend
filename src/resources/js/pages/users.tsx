import { Page } from "../components/Page"
import { UsersView } from "../components/UsersView"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="users" title="Usuários">
        {(user) => <UsersView user={user} />}
    </Page>
)
