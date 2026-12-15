import { Page } from "../components/Page"
import { ProfileView } from "../components/ProfileView"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="profile" title="Meu perfil">
        {(user) => <ProfileView user={user} />}
    </Page>
)
