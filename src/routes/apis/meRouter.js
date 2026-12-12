import { Router } from 'express';
import fileUpload from 'express-fileupload';

import GetMeController from '../../app/Http/Controllers/Me/GetMeController.js';
import UpdateMeController from '../../app/Http/Controllers/Me/UpdateMeController.js';
import DeleteMeController from '../../app/Http/Controllers/Me/DeleteMeController.js';
import ListMyAddressesController from '../../app/Http/Controllers/MeAddress/ListMyAddressesController.js';
import CreateMyAddressController from '../../app/Http/Controllers/MeAddress/CreateMyAddressController.js';
import UpdateMyAddressController from '../../app/Http/Controllers/MeAddress/UpdateMyAddressController.js';
import DeleteMyAddressController from '../../app/Http/Controllers/MeAddress/DeleteMyAddressController.js';
import ListMyCoursesController from '../../app/Http/Controllers/MeCourse/ListMyCoursesController.js';
import SyncMyCoursesController from '../../app/Http/Controllers/MeCourse/SyncMyCoursesController.js';
import DeleteMyCourseController from '../../app/Http/Controllers/MeCourse/DeleteMyCourseController.js';
import UploadMyPictureController from '../../app/Http/Controllers/MePicture/UploadMyPictureController.js';
import GetMyPictureController from '../../app/Http/Controllers/MePicture/GetMyPictureController.js';
import VerifyImageMiddleware from '../../app/Http/Middlewares/VerifyImageMiddleware.js';

/** Upload da foto: 5 MB (o mesmo client_max_body_size do location /api/ no Nginx) */
const MAX_PICTURE_BYTES = 5 * 1024 * 1024;

/**
 * API contextual /me (protegida): o dono é sempre request.userId (do token).
 * Nenhum id de usuário na URL nem no corpo.
 */
export default (() => {
    const router = Router();

    router.get('/', GetMeController);
    router.put('/', UpdateMeController);
    router.delete('/', DeleteMeController);

    router.get('/addresses', ListMyAddressesController);
    router.post('/addresses', CreateMyAddressController);
    router.put('/addresses/:id', UpdateMyAddressController);
    router.delete('/addresses/:id', DeleteMyAddressController);

    router.get('/courses', ListMyCoursesController);
    router.post('/courses', SyncMyCoursesController);
    router.delete('/courses/:id', DeleteMyCourseController);

    // multipart (campo image) → validação do arquivo → Controller
    router.post(
        '/picture',
        fileUpload({ limits: { fileSize: MAX_PICTURE_BYTES }, abortOnLimit: true, responseOnLimit: 'Imagem maior que 5 MB' }),
        VerifyImageMiddleware,
        UploadMyPictureController
    );
    router.get('/picture', GetMyPictureController);

    return router;
})();
