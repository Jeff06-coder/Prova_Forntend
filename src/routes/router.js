/**
 * Arquivo principal de rotas da aplicação.
 * Define todas as rotas da API REST e servindo de arquivos estáticos.
 */

import { Router } from 'express';
import express from 'express';
import path from 'path';
import CONSTANTS from '../bootstrap/config.js';
import Return404Controller from '../app/Http/Controllers/Return404Controller.js';
import userRouter from './apis/userRouter.js';
import fileUpload from 'express-fileupload';
import swaggerUi from 'swagger-ui-express';
import LoginController from '../app/Http/Controllers/LoginController.js';
import MetricsController from '../app/Http/Controllers/MetricsController.js';
import MetricsMiddleware from '../app/Http/Middlewares/MetricsMiddleware.js';
import AuthMiddleware from '../app/Http/Middlewares/AuthMiddleware.js';
import CorsMiddleware from '../app/Http/Middlewares/CorsMiddleware.js';
import ParseCookiesMiddleware from '../app/Http/Middlewares/ParseCookiesMiddleware.js';
import SwaggerDoc from '../app/Http/SwaggerDoc.js';
import LoginViewController from '../app/Http/Controllers/Views/LoginViewController.js';
import RedirectIfAuthenticatedMiddleware from '../app/Http/Middlewares/RedirectIfAuthenticatedMiddleware.js';
import RedirectIfGuestMiddleware from '../app/Http/Middlewares/RedirectIfGuestMiddleware.js';
import ChatViewController from '../app/Http/Controllers/Views/ChatViewController.js';
import LogoutController from '../app/Http/Controllers/Views/LogoutController.js';
import UsersViewController from '../app/Http/Controllers/Views/UsersViewController.js';

const router = Router();

/**
 * Middleware de CORS
 * Libera o acesso à API para o front-end de desenvolvimento (Vite)
 */
router.use(CorsMiddleware);

/**
 * Métricas: mede a duração de toda requisição (histograma do Prometheus)
 */
router.use(MetricsMiddleware);

/**
 * Endpoint que o Prometheus coleta (o nginx bloqueia o acesso de fora)
 * GET /metrics
 */
router.get('/metrics', MetricsController);

/**
 * Middleware para parsear cookies
 * Permite ler cookies nas requisições
 */
router.use(ParseCookiesMiddleware);

/**
 * Middleware para parsear requisições com Content-Type: application/json
 * Permite receber e processar dados JSON no body das requisições
 */
router.use(express.json());

/**
 * Middleware para parsear requisições com Content-Type: application/x-www-form-urlencoded
 * Permite receber dados enviados por formulários HTML tradicionais
 */
router.use(express.urlencoded({ extended: true }));

/**
 * Middleware para upload de arquivos
 * Adiciona suporte a multipart/form-data para envio de arquivos
 */
router.use(fileUpload());

/**
 * Rota raiz: provisório, manda para o login (senão a raiz cai no 404)
 * GET /
 */
router.get('/', (request, response) => response.redirect('/login'));

/**
 * Middleware para servir arquivos estáticos da pasta 'public'
 * Qualquer arquivo em public/ será acessível diretamente
 * Ex: public/teste.css será acessível em /teste.css
 */
router.use(express.static(path.join(CONSTANTS.DIR, 'public')));

/**
 * ========================================
 * VIEWS (HTML montado no servidor com EJS)
 * ========================================
 */

/** Chat em tempo real (React + WebSocket): View pública, sem login; o nome é digitado na própria tela. O túnel abre em /socket.io/ (nginx → container websocket) */
router.get('/chat', ChatViewController);

/** Login: se já tem sessão válida, o middleware redireciona antes do HTML existir */
router.get('/login', RedirectIfAuthenticatedMiddleware, LoginViewController);

/** Logout: o cookie auth_token é HttpOnly, só o servidor consegue apagá-lo */
router.get('/logout', LogoutController);

/** Usuários (React dentro da View): sem sessão válida, o middleware redireciona para /login antes do HTML existir */
router.get('/usuarios', RedirectIfGuestMiddleware, UsersViewController);

/**
 * Rota de documentação Swagger
 * Usa swagger-ui-express com o spec gerado pelo DocSwaggerController.
 */
router.use('/docs', swaggerUi.serve, swaggerUi.setup(SwaggerDoc()));

/**
 * ========================================
 * ROTAS DE API REST
 * ========================================
 */

/** Login */
router.post('/api/login', LoginController);

/** Router para usuários */
router.use("/users", userRouter);

/**
 * Fallback 404 para requisições não encontradas
 * Captura qualquer rota que não foi definida acima
 * e retorna um erro 404 apropriado
 */
router.use(Return404Controller);

export default router;

