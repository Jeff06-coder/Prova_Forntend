import AddressService from '../../../Services/AddressService.js'

/** GET /me/addresses */
export default async function ListMyAddressesController(request, response) {
    return response.json(await AddressService.listMine(request.userId))
}
