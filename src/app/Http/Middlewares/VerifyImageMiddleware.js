import path from 'node:path'

/**
 * Valida o arquivo do upload da foto (campo "image") antes do Controller.
 * Roda depois do parser multipart (express-fileupload) e só olha o arquivo:
 * o dono da foto é sempre o usuário do token (request.userId).
 */
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp']

export default function VerifyImageMiddleware(request, response, next) {
    const image = request.files?.image

    if (!image) {
        return response.status(400).json({ error: 'Envie uma imagem no campo "image" (multipart/form-data)' })
    }

    if (Array.isArray(image)) {
        return response.status(400).json({ error: 'Envie apenas uma imagem' })
    }

    const extension = path.extname(String(image.name)).toLowerCase()

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
        return response.status(400).json({ error: `Extensão inválida. Permitidas: ${ALLOWED_EXTENSIONS.join(', ')}` })
    }

    const hasMimetype = typeof image.mimetype === 'string' && image.mimetype !== ''

    if (hasMimetype && !image.mimetype.startsWith('image/')) {
        return response.status(400).json({ error: 'O arquivo enviado não é uma imagem' })
    }

    return next()
}
