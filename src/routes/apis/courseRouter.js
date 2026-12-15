import { Router } from 'express';

import ListCoursesController from '../../app/Http/Controllers/Course/ListCoursesController.js';
import GetCourseController from '../../app/Http/Controllers/Course/GetCourseController.js';
import CreateCourseController from '../../app/Http/Controllers/Course/CreateCourseController.js';
import UpdateCourseController from '../../app/Http/Controllers/Course/UpdateCourseController.js';
import DeleteCourseController from '../../app/Http/Controllers/Course/DeleteCourseController.js';
import ListCourseMessagesController from '../../app/Http/Controllers/Course/ListCourseMessagesController.js';

/** /courses (protegido): CRUD de cursos e histórico do chat de cada curso (sala) */
export default (() => {
    const router = Router();

    router.get('/', ListCoursesController);
    router.get('/:id', GetCourseController);
    router.get('/:id/messages', ListCourseMessagesController);
    router.post('/', CreateCourseController);
    router.put('/:id', UpdateCourseController);
    router.delete('/:id', DeleteCourseController);

    return router;
})();
