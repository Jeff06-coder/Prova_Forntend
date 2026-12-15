/**
 * Arquivo principal de rotas da aplicação.
 *
 * O prefixo /api existe só no Nginx (location /api/ remove o prefixo): aqui as rotas são /login, /users, /me...
 * A ORDEM abaixo é o que garante que nada fica sem proteção e que nada aberto fica bloqueado:
 *  1. middlewares globais (CORS, métricas, cookies, corpo)
 *  2. GET /metrics (o Prometheus coleta sem cookie pela data-network; o Nginx bloqueia para o navegador)
 *  3. Swagger /docs
 *  4. API pública: só POST /login e POST /users
 *  5. AuthMiddleware global: daqui para baixo tudo exige o cookie auth_token
 *  6. routers protegidos
 *  7. 404 (sempre JSON) e ErrorHandlerMiddleware
 *
 * As páginas (/login, /users...) não passam pelo Node: são HTML do Vite servidos pelo Nginx.
 */

import { Router } from 'express';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import SwaggerDoc from '../app/Http/SwaggerDoc.js';

import CorsMiddleware from '../app/Http/Middlewares/CorsMiddleware.js';
import MetricsMiddleware from '../app/Http/Middlewares/MetricsMiddleware.js';
import ParseCookiesMiddleware from '../app/Http/Middlewares/ParseCookiesMiddleware.js';
import AuthMiddleware from '../app/Http/Middlewares/AuthMiddleware.js';
import ErrorHandlerMiddleware from '../app/Http/Middlewares/ErrorHandlerMiddleware.js';

import MetricsController from '../app/Http/Controllers/MetricsController.js';
import Return404Controller from '../app/Http/Controllers/Return404Controller.js';
import LoginController from '../app/Http/Controllers/Auth/LoginController.js';
import CreateUserController from '../app/Http/Controllers/User/CreateUserController.js';

import authRouter from './apis/authRouter.js';
import userRouter from './apis/userRouter.js';
import meRouter from './apis/meRouter.js';
import courseRouter from './apis/courseRouter.js';
import searchRouter from './apis/searchRouter.js';

const router = Router();

/** ======================== 1. Middlewares globais ======================== */

/** CORS: libera a API para o front-end de desenvolvimento (Vite) */
router.use(CorsMiddleware);

/** Métricas: mede a duração de toda requisição (histograma do Prometheus) */
router.use(MetricsMiddleware);

/** Cookies em request.cookies: precisa rodar antes do AuthMiddleware */
router.use(ParseCookiesMiddleware);

/** Corpo JSON e de formulário (o LoginForm antigo manda URLSearchParams) */
router.use(express.json());
router.use(express.urlencoded({ extended: false }));

/** ======================== 2. Métricas ======================== */

/** GET /metrics: público dentro da data-network (Prometheus), bloqueado no Nginx */
router.get('/metrics', MetricsController);

/** ======================== 3. Documentação ======================== */

router.use('/docs', swaggerUi.serve, swaggerUi.setup(SwaggerDoc()));

/** ======================== 4. API pública ======================== */

router.post('/login', LoginController);
router.post('/users', CreateUserController);

/** ======================== 5. Daqui para baixo, tudo protegido ======================== */

router.use(AuthMiddleware);

/** ======================== 6. API protegida ======================== */

router.use(authRouter);
router.use('/users', userRouter);
router.use('/me', meRouter);
router.use('/courses', courseRouter);
router.use('/search', searchRouter);

/** ======================== 7. 404 e erros ======================== */

router.use(Return404Controller);
router.use(ErrorHandlerMiddleware);

export default router;
