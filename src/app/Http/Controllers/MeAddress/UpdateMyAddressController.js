import AddressService from '../../../Services/AddressService.js'
import { parseIdParam } from '../../../../utils/params.js'

/** PUT /me/addresses/:id : 200, ou 404 se o endereço não é do usuário logado */
export default async function UpdateMyAddressController(request, response) {
    const addressId = parseIdParam(request.params.id)

    return response.json(await AddressService.update(request.userId, addressId, request.body ?? {}))
}
