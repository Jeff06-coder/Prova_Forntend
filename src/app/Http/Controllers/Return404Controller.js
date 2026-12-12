import path from 'node:path';
import CONSTANTS from '../../../bootstrap/config.js';

/**
 * Rota não encontrada. A API responde JSON; um navegador pedindo HTML recebe a página 404.
 */
export default function Return404Controller(request, response) {
    const isHtmlRequest = request.accepts(['json', 'html']) === 'html';

    if (isHtmlRequest) {
        return response.status(404).sendFile(path.join(CONSTANTS.DIR, 'public', '404.html'));
    }

    return response.status(404).json({ error: 'Rota não encontrada' });
}
