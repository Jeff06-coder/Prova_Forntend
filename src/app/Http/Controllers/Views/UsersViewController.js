import UserService from "../../../Services/UserService.js";

const LIMIT = 10;

/**
 * Tela de usuários como View: o HTML vem de resources/views/users.ejs e o React
 * monta a lista de usuários dentro do #root. O usuário logado vem do token já
 * verificado (request.userId); a primeira página de usuários vem do UserService (sem a senha).
 * Sai no Passo 11/12.
 *
 * Rota: GET /usuarios (protegida por RedirectIfGuestMiddleware)
 */
export default async function UsersViewController(request, response) {
    const user = await UserService.findMe(request.userId).catch(() => null);

    if (!user) {
        return response.redirect("/login");
    }

    // O list já devolve objeto simples ({ value, isHit } do cache): o EJS faz JSON.stringify no data-initial-users
    const { value: initialUsers } = await UserService.list({ page: 1, limit: LIMIT });

    return response.status(200).render("users", { user, initialUsers });
}
