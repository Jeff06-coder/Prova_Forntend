import AddressService from '../../../Services/AddressService.js'
import { parseIdParam } from '../../../../utils/params.js'

/** DELETE /me/addresses/:id : 204, ou 404 se o endereço não é do usuário logado */
export default async function DeleteMyAddressController(request, response) {
    const addressId = parseIdParam(request.params.id)

    await AddressService.remove(request.userId, addressId)

    return response.status(204).end()
}
