import { Router } from 'express';

import ListCoursesController from '../../app/Http/Controllers/Course/ListCoursesController.js';
import GetCourseController from '../../app/Http/Controllers/Course/GetCourseController.js';
import CreateCourseController from '../../app/Http/Controllers/Course/CreateCourseController.js';
import UpdateCourseController from '../../app/Http/Controllers/Course/UpdateCourseController.js';
import DeleteCourseController from '../../app/Http/Controllers/Course/DeleteCourseController.js';

/** /courses (protegido): CRUD de cursos */
export default (() => {
    const router = Router();

    router.get('/', ListCoursesController);
    router.get('/:id', GetCourseController);
    router.post('/', CreateCourseController);
    router.put('/:id', UpdateCourseController);
    router.delete('/:id', DeleteCourseController);

    return router;
})();
