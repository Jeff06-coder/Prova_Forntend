import ImageService from '../../../Services/ImageService.js'

/** POST /me/picture (multipart, campo image; já validado pelo VerifyImageMiddleware) : 200 com o usuário */
export default async function UploadMyPictureController(request, response) {
    const user = await ImageService.save(request.userId, request.files.image)

    return response.json(user)
}
