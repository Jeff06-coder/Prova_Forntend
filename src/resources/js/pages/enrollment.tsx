import { Page } from "../components/Page"
import { EnrollmentView } from "../components/EnrollmentView"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="enrollment" title="Minha matrícula">
        {(user) => <EnrollmentView user={user} />}
    </Page>
)
