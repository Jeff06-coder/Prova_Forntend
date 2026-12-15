import { Page } from "../components/Page"
import { CoursesView } from "../components/CoursesView"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="courses" title="Cursos">
        {(user) => <CoursesView user={user} />}
    </Page>
)
