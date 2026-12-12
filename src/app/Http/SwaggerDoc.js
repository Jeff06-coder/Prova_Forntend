import fs from 'fs';
import path from 'path';

/**
 * Carrega e mescla os arquivos Swagger JSON em ./docs (um por recurso: 01_Auth, 02_User...).
 * Cada arquivo vira uma tag no Swagger UI; paths e components (schemas e securitySchemes) são unidos.
 *
 * servers: /api, porque o navegador fala com o Nginx (que remove o prefixo antes do Node).
 * security global: cookieAuth (cookie auth_token). As rotas públicas (POST /login e POST /users)
 * declaram "security": [] no próprio arquivo.
 */
export default function SwaggerDoc() {
    const docsDir = path.resolve(process.cwd(), 'docs');

    const files = fs
        .readdirSync(docsDir)
        .filter((fileName) => fileName.endsWith('.json'))
        .sort();

    const combined = {
        openapi: '3.0.0',
        info: {
            title: 'API da Faculdade',
            version: '1.0.0',
            description: 'Autenticação pelo cookie auth_token (faça POST /login antes). Rotas /me usam sempre o usuário do cookie.'
        },
        servers: [{ url: '/api' }],
        security: [{ cookieAuth: [] }],
        tags: [],
        paths: {},
        components: {
            schemas: {},
            securitySchemes: {}
        }
    };

    for (const fileName of files) {
        const json = JSON.parse(fs.readFileSync(path.join(docsDir, fileName), 'utf8'));
        const resourceName = path.basename(fileName, '.json').replace(/^\d+_/, '');

        combined.tags.push({
            name: resourceName,
            description: `Rotas do recurso ${resourceName}`
        });

        Object.assign(combined.components.schemas, json.components?.schemas ?? {});
        Object.assign(combined.components.securitySchemes, json.components?.securitySchemes ?? {});

        for (const [route, methods] of Object.entries(json.paths ?? {})) {
            combined.paths[route] = combined.paths[route] ?? {};

            for (const [method, config] of Object.entries(methods)) {
                combined.paths[route][method] = { ...config, tags: [resourceName] };
            }
        }
    }

    return combined;
}
