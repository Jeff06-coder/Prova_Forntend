import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectDir = path.dirname(fileURLToPath(import.meta.url))
const resourcesDir = path.join(projectDir, 'resources')
const publicDir = path.join(projectDir, 'public')

/** Uma entrada por view: /users no navegador é o users.html daqui */
const PAGES = ['login', 'users', 'profile', 'picture', 'addresses', 'courses', 'enrollment', 'search', 'chat']

/** /metrics é só do Prometheus: o mesmo bloqueio do Nginx (i: o Express ignora maiúsculas/minúsculas nas rotas) */
const METRICS_PATTERN = /^\/api\/+metrics(\/|\?|$)/i

/** false = o Vite responde 404; undefined = segue para o proxy */
const blockMetrics = ({ url }) => {
    if (METRICS_PATTERN.test(url)) {
        return false
    }

    return undefined
}

/** Soltos em resources/ (nenhuma página os importa): copiados para o public/ a cada build */
const STATIC_ASSETS = ['404.html', 'img']

const copyStaticAssets = () => ({
    name: 'copy-static-assets',
    apply: 'build',
    closeBundle: () => {
        STATIC_ASSETS.forEach((item) => {
            fs.cpSync(path.join(resourcesDir, item), path.join(publicDir, item), { recursive: true })
        })
    }
})

/**
 * Config única dos dois modos, cada um no seu container:
 * - nodevitecompiler: vite build --watch (escreve o public-volume, que o Nginx serve);
 * - nodevitehmr: servidor de desenvolvimento (http://localhost:5172), com proxy para a API e o websocket.
 */
export default defineConfig({
    root: 'resources',
    plugins: [react(), copyStaticAssets()],
    server: {
        host: true,
        port: 5172,
        strictPort: true,
        proxy: {
            '/api': {
                target: 'http://nodeweb_host:3000',
                bypass: blockMetrics,
                rewrite: (url) => url.replace(/^\/api/, '')
            },
            '/socket.io': { target: 'http://nodewebsocket_host:3001', ws: true }
        }
    },
    build: {
        outDir: '../public',
        emptyOutDir: true,
        rollupOptions: {
            input: Object.fromEntries(PAGES.map((page) => [page, path.join(resourcesDir, `${page}.html`)])),
            output: {
                assetFileNames: 'src/[name].[hash][extname]',
                entryFileNames: 'src/[name].[hash].js',
                chunkFileNames: 'src/[name].[hash].js'
            }
        }
    }
})
