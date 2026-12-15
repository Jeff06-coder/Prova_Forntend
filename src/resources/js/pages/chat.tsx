import { Page } from "../components/Page"
import { ChatView } from "../components/ChatView"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="chat" title="Chat do curso">
        {(user) => <ChatView user={user} />}
    </Page>
)
