import { Router } from 'express';

import ListUsersController from '../../app/Http/Controllers/User/ListUsersController.js';

/**
 * /users (protegido). O cadastro (POST /users) é público e fica no router principal.
 * Nada de /users/:id: o próprio usuário é /me. A busca textual é GET /search/users (searchRouter).
 */
export default (() => {
    const router = Router();

    router.get('/', ListUsersController);

    return router;
})();
