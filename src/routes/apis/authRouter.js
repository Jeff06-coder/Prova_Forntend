import { Router } from 'express'
import LogoutController from '../../app/Http/Controllers/Auth/LogoutController.js'

/** Rotas de sessão protegidas (o POST /login é público e fica no router principal) */
export default (() => {
    const router = Router()

    router.post('/logout', LogoutController)

    return router
})()
