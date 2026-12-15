import { ChatApp } from "../components/ChatApp"
import { Page } from "../components/Page"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="chat" title="Chat do curso">
        {() => <ChatApp />}
    </Page>
)
