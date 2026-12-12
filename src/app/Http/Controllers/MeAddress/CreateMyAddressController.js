import AddressService from '../../../Services/AddressService.js'

/** POST /me/addresses: o dono é sempre o usuário do token (id_user do corpo é ignorado). 201. */
export default async function CreateMyAddressController(request, response) {
    const address = await AddressService.create(request.userId, request.body ?? {})

    return response.status(201).json(address)
}
