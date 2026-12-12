import { Router } from 'express';

import ListUsersController from '../../app/Http/Controllers/User/ListUsersController.js';
import SearchUserController from '../../app/Http/Controllers/User/SearchUserController.js';

/**
 * /users (protegido). O cadastro (POST /users) é público e fica no router principal.
 * Nada de /users/:id: o próprio usuário é /me.
 */
export default (() => {
    const router = Router();

    router.get('/', ListUsersController);

    // Busca em duas etapas: Elasticsearch (ids) → Postgres (WHERE IN). Vira GET /search/users no Passo 7
    router.post('/search', SearchUserController);

    return router;
})();
