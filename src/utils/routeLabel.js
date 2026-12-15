const segments = (path) => path.split('/').filter((part) => part !== '')

/**
 * Label "route" das métricas: o padrão da rota com o prefixo do router (/courses/:id), nunca a URL com ids.
 * Não usa request.baseUrl: o Express o restaura quando a rota termina em erro, e /courses/:id viraria /:id.
 * O prefixo sai da URL original: o que sobra dela à esquerda dos segmentos da rota.
 */
export const routeLabel = (request) => {
    if (!request.route) {
        return 'outras'
    }

    const [pathname] = request.originalUrl.split('?')
    const urlParts = segments(pathname)
    const routeParts = segments(request.route.path)
    const mountParts = urlParts.slice(0, urlParts.length - routeParts.length)

    return `/${[...mountParts, ...routeParts].join('/')}`
}
