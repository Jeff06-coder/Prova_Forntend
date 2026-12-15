# Arquitetura

Os nomes abaixo são exatamente os serviços do `docker-compose.yml`. Containers que aparecem nas duas redes (`nodeweb-container`, `nodewebsocket-container`, `nodemcp-container`, `grafana-container`) são as **pontes**: recebem tráfego da borda e falam com os dados. O `nginx-container` e o `nodevitehmr-container` ficam só na borda e não enxergam o banco; o `nodevitecompiler-container` não tem rede nenhuma.

```mermaid
flowchart LR
    browser(["Navegador"])
    ia(["Agente de IA (MCP)"])

    subgraph host["Portas publicadas no host"]
        p8080[":8080"]
        p3003[":3003"]
        p3002[":3002"]
        p15672[":15672"]
        p5172[":5172"]
    end

    subgraph semrede["Sem rede"]
        vite["nodevitecompiler-container<br/>vite build --watch"]
    end

    vol[("public-volume")]

    subgraph edge["edge-network"]
        nginx["nginx-container"]
        hmr["nodevitehmr-container<br/>Vite dev (HMR)"]

        subgraph ponte["containers-ponte (edge + data)"]
            web["nodeweb-container<br/>_web.js · Controller"]
            ws["nodewebsocket-container<br/>_websocket.js · Event"]
            mcp["nodemcp-container<br/>_mcp.js · Tool"]
            grafana["grafana-container"]
        end
    end

    subgraph data["data-network"]
        cmd["nodecommand-container<br/>_command.js · Command"]
        wsave["nodeworkersavemessage-container<br/>_worker.js · Job (fila save-message)"]
        wsync["nodeworkersyncelastic-container<br/>_worker.js · Job (fila sync-elastic)"]
        pg[("postgres-container")]
        es[("elasticsearch-container")]
        redis[("redis-container")]
        rabbit[["rabbitmq-container<br/>exchange notifications<br/>filas save-message / sync-elastic"]]
        prom["prometheus-container"]
    end

    %% build do frontend
    vite -- "escreve" --> vol
    vol -- "só leitura" --> nginx

    %% entradas pelo host
    browser --> p8080 --> nginx
    browser -. "dev" .-> p5172 --> hmr
    ia --> p3003 --> mcp
    browser --> p3002 --> grafana
    browser --> p15672 --> rabbit

    %% borda → pontes
    nginx -- "/api/* (tira o /api)" --> web
    nginx -- "/socket.io/" --> ws
    hmr -. "proxy /api e /socket.io" .-> web
    hmr -.-> ws

    %% pontes → dados
    web --> pg
    web --> redis
    web --> es
    web -- "SyncElasticJob" --> rabbit
    mcp --> pg
    mcp --> es
    mcp --> redis
    cmd --> pg
    cmd -- "reindex" --> rabbit
    rabbit -- "sync-elastic" --> wsync --> es
    prom -- "scrape /metrics" --> web
    grafana --> prom
    grafana --> pg

    %% caminho da mensagem do chat
    ws -- "1 · publica chat:*" --> rabbit
    rabbit -- "2 · fila dinâmica (uma por instância)" --> ws
    ws -- "3 · emite para a sala" --> nginx
    ws -- "SaveMessageJob" --> rabbit
    rabbit -- "save-message" --> wsave --> pg
```

## Caminho de uma mensagem do chat

1. O navegador manda `chat:message` pelo socket: **navegador → `nginx-container` (`/socket.io/`) → `nodewebsocket-container`**. O autor vem do JWT do cookie no handshake.
2. O `nodewebsocket-container` publica a mensagem na **exchange `notifications`** do `rabbitmq-container`. Cada instância do websocket tem a sua **fila dinâmica** ligada a essa exchange, então todas as instâncias recebem e emitem para os **clientes da sala** (curso).
3. Em paralelo, despacha um `SaveMessageJob` na **fila `save-message`**; o `nodeworkersavemessage-container` consome e grava no **`postgres-container`**. O histórico (`GET /api/courses/:id/messages`) lê de lá.

## Entrypoints

| Entrypoint | Container(s) | Unidade |
|---|---|---|
| `src/_web.js` | `nodeweb-container` | Controller (`src/app/Http/Controllers`) |
| `src/_websocket.js` | `nodewebsocket-container` | Event (`src/app/Events`) |
| `src/_worker.js` | `nodeworkersavemessage-container`, `nodeworkersyncelastic-container` | Job (`src/app/Jobs`) |
| `src/_command.js` | `nodecommand-container` | Command (`src/app/Commands`) |
| `src/_mcp.js` | `nodemcp-container` | Tool (`src/app/Tools`) |

Todos usam os mesmos Services de `src/app/Services` (regra de negócio em um só lugar).
