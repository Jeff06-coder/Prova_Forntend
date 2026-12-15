import { Page } from "../components/Page"
import { PictureView } from "../components/PictureView"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="picture" title="Minha foto">
        {(user) => <PictureView user={user} />}
    </Page>
)
