import ImageService from '../../../Services/ImageService.js'

/** GET /me/picture : o arquivo da foto, ou 404 { error: 'Usuário sem foto' } */
export default async function GetMyPictureController(request, response) {
    const filePath = await ImageService.getPath(request.userId)

    if (!filePath) {
        return response.status(404).json({ error: 'Usuário sem foto' })
    }

    return response.sendFile(filePath)
}
