/**
 * Rota da API não encontrada: sempre JSON. A página 404 (HTML) é do Nginx, que nunca manda página para o Node.
 */
export default function Return404Controller(request, response) {
    return response.status(404).json({ error: 'Rota não encontrada' });
}
