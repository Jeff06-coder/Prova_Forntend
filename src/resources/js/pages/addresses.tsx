import { Page } from "../components/Page"
import { AddressesView } from "../components/AddressesView"
import { mountPage } from "../utils/mountPage"

mountPage(
    <Page active="addresses" title="Meus endereços">
        {(user) => <AddressesView user={user} />}
    </Page>
)
