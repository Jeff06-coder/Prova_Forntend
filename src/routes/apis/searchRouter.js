import { Router } from 'express';

import SearchUsersController from '../../app/Http/Controllers/Search/SearchUsersController.js';

/** /search (protegido): busca textual no Elasticsearch */
export default (() => {
    const router = Router();

    router.get('/users', SearchUsersController);

    return router;
})();
