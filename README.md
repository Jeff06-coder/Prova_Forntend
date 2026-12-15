# Faculdade — Prova 2 de Frontend (UNIFAAT)

Sistema de uma faculdade: **usuários** com foto e perfil, **endereços** (User 1×N Address), **cursos** com matrícula (User N×N Course, tabela `user_courses`) e **chat por curso** em tempo real (cada curso é uma sala; só entra quem está matriculado).

Backend em Node/Express com cookie `auth_token` (JWT), Postgres, Redis (cache das listagens), Elasticsearch (busca com tolerância a erro), RabbitMQ (jobs e chat entre instâncias), websocket (Socket.IO), servidor MCP e observabilidade (Prometheus + Grafana). Frontend em React + TypeScript, com 9 páginas compiladas pelo Vite e servidas pelo Nginx.

## Integrantes

| Nome | RA | GitHub | O que fez |
|---|---|---|---|
| Jefferson Camargo Coelho | 6325120 | [Jeff06-coder](https://github.com/Jeff06-coder) | Projeto inteiro (trabalho individual): API, websocket, workers, MCP, Docker, observabilidade e frontend |

## Como rodar do zero

Pré-requisito: Docker Desktop (no Windows, os comandos abaixo foram testados no Git Bash).

```bash
git clone https://github.com/Jeff06-coder/Prova_Forntend.git
cd Prova_Forntend
cp .env.example .env
```

Preencha no `.env`: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `RABBITMQ_USER`, `RABBITMQ_PASSWORD` e `JWT_SECRET` (qualquer texto longo). `GRAFANA_PASSWORD` vazio usa `admin`. As portas já vêm preenchidas.

```bash
docker compose up -d --build
docker compose run --rm nodecommand-container migrate
docker compose run --rm nodecommand-container seed
docker compose run --rm nodecommand-container reindex
docker compose ps
```

Na primeira subida o Postgres leva alguns segundos para iniciar. Se o `migrate` falhar com erro de conexão, espere um pouco e rode o mesmo comando de novo.

- Aplicação: **http://localhost:8080** (abre o login)
- Usuário de teste: **`aluno@teste.com`** / **`123456`**
- Documentação da API (Swagger): http://localhost:8080/docs

## Portas publicadas e por quê

| Porta | Serviço | Por quê |
|---|---|---|
| **8080** | `nginx-container` | Única entrada da aplicação: serve o build do Vite e faz proxy de `/api/` (nodeweb) e `/socket.io/` (nodewebsocket). |
| **3003** | `nodemcp-container` | O agente de IA (Claude Code, Cursor...) roda no host e precisa alcançar `http://localhost:3003/mcp`. |
| **3002** | `grafana-container` | Painel de observabilidade para o navegador. |
| **15672** | `rabbitmq-container` | Só o painel de gerenciamento web, para ver filas e exchanges. A porta AMQP (5672) fica fechada na `data-network`. |
| **5172** | `nodevitehmr-container` | Vite em modo desenvolvimento (HMR): editar um `.tsx` atualiza a tela sem rebuild. Uso só em desenvolvimento; a entrega é pela 8080. |

Postgres (5432), Elasticsearch (9200), Redis (6379), RabbitMQ (5672) e Prometheus (9090) **não** são publicados: só a `data-network` os enxerga.

## Arquitetura

| Entrypoint | Container(s) | Unidade |
|---|---|---|
| `src/_web.js` | `nodeweb-container` | Controller |
| `src/_websocket.js` | `nodewebsocket-container` | Event |
| `src/_worker.js` | `nodeworkersavemessage-container`, `nodeworkersyncelastic-container` | Job |
| `src/_command.js` | `nodecommand-container` | Command |
| `src/_mcp.js` | `nodemcp-container` | Tool |

Os cinco entrypoints usam os mesmos **Services** de `src/app/Services` (`UserService`, `AddressService`, `CourseService`, `EnrollmentService`, `ChatService`, `MessageService`, `CacheService`, `UserElasticService`...): Controller, Event, Job, Command e Tool só traduzem a entrada e chamam o Service.

Frontend: `src/resources/{login,users,profile,picture,addresses,courses,enrollment,search,chat}.html` → `js/pages/<nome>.tsx` → uma view por tela em `js/components/` (`UsersView`, `ProfileView`...). Toda chamada HTTP fica em `js/api/`; as telas usam os hooks `useAxios`, `usePaginated`, `useDebounce` e `useAction`.

Mais detalhes:

- [docs/arquitetura.md](docs/arquitetura.md) — diagrama das redes, containers e do caminho da mensagem do chat
- [docs/modelo.md](docs/modelo.md) — modelo de dados
- [docs/websocket.md](docs/websocket.md) — contrato do chat
- [docs/mcp.md](docs/mcp.md) — Tools do MCP

## Prova de cada servidor

Saídas reais, logo depois de `down -v`, `up -d --build`, `migrate`, `seed` e `reindex`.

### Redes

```
$ docker network inspect prova_forntend_edge-network --format '{{range .Containers}}{{.Name}} {{end}}'
grafana-container nginx-container nodemcp-container nodevitehmr-container nodeweb-container nodewebsocket-container

$ docker network inspect prova_forntend_data-network --format '{{range .Containers}}{{.Name}} {{end}}'
elasticsearch-container grafana-container nodemcp-container nodeweb-container nodewebsocket-container
nodeworkersavemessage-container nodeworkersyncelastic-container postgres-container prometheus-container
rabbitmq-container redis-container
```

(Nomes sem o prefixo `prova_forntend-` e o sufixo `-1`. O `nodecommand-container` também está na `data-network`, mas só existe enquanto um comando roda.)

```
$ nc -zv localhost 5432        # feito com node net.connect: o Git Bash não traz nc
localhost:5432 falhou (ECONNREFUSED)
$ nc -zv localhost 9200
localhost:9200 falhou (ECONNREFUSED)
$ nc -zv localhost 6379
localhost:6379 falhou (ECONNREFUSED)

$ docker compose exec nginx-container sh -c "nc -zv -w 3 postgres_host 5432"
nc: bad address 'postgres_host'          # o Nginx está só na borda: nem resolve o nome do banco

$ docker compose exec nodeweb-container node -e "net.connect(5432, 'postgres_host')"
postgres_host:5432 conectou
```

### Frontend, login e cache HIT/MISS

```
$ curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/login
200

$ curl -s -c cookies.txt -o /dev/null -w "%{http_code}" -H "Content-Type: application/json" \
    -d '{"email":"aluno@teste.com","password":"123456"}' http://localhost:8080/api/login
200                                       # cookies.txt agora tem auth_token

$ curl -s -b cookies.txt -D - -o /dev/null "http://localhost:8080/api/users?page=1&limit=2" | grep -i x-cache
X-Cache: MISS
$ curl -s -b cookies.txt -D - -o /dev/null "http://localhost:8080/api/users?page=1&limit=2" | grep -i x-cache
X-Cache: HIT

$ curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/api/metrics
404                                       # métricas só para o Prometheus, pela rede interna
```

### Busca com fuzziness (Elasticsearch)

```
$ curl -s -b cookies.txt "http://localhost:8080/api/search/users?q=alnuo"
{"page":1,"limit":10,"total":1,"next":null,"data":[{"id":1,"name":"Aluno Teste", ...}]}
```

"alnuo" (duas letras trocadas) encontra "Aluno Teste".

### Workers

Mensagem de chat gerada com o teste de fumaça (`docker compose exec nodewebsocket-container node scripts/chatSmokeTest.js` → `11/11 ok`):

```
$ docker compose logs --tail 5 nodeworkersavemessage-container nodeworkersyncelastic-container
nodeworkersavemessage-container-1  | Worker iniciado. Aguardando mensagens na fila: save-message
nodeworkersavemessage-container-1  | Mensagem do usuário 1 salva no curso 1
nodeworkersavemessage-container-1  | Job executado: SaveMessageJob
nodeworkersyncelastic-container-1  | SyncElasticJob: usuário 3 → created
nodeworkersyncelastic-container-1  | Job executado: SyncElasticJob
nodeworkersyncelastic-container-1  | SyncElasticJob: usuário 2 → created
nodeworkersyncelastic-container-1  | Job executado: SyncElasticJob
```

### MCP

```bash
mcp() { curl -sN -X POST http://localhost:3003/mcp -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d "$1" | sed -n 's/^data: //p'; }

mcp '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | grep -o '"name":"[a-z_]*"'
"name":"buscar_usuarios"
"name":"listar_cursos"
"name":"listar_usuarios"
"name":"ultimas_mensagens_da_sala"

mcp '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"buscar_usuarios","arguments":{"termo":"alnuo"}}}'
{ "total": 1, "proxima_pagina": null,
  "usuarios": [ { "id": 1, "nome": "Aluno Teste", "cargo": "Estudante de Frontend", "cidade": "Atibaia", "uf": "SP" } ] }
```

Todas as Tools e saídas: [docs/mcp.md](docs/mcp.md).

### Grafana

- URL: http://localhost:3002 — login `admin` / valor de `GRAFANA_PASSWORD` (vazio = `admin`)
- Painel provisionado: **Faculdade - Observabilidade** (req/s por rota, erros 4xx/5xx, hit ratio do cache, jobs despachados)

![Grafana](docs/img/grafana.png)

### Chat em duas abas

Duas abas logadas com usuários matriculados no mesmo curso, em **Chat**: a mensagem aparece nas duas, o "fulano está digitando…" aparece só na outra e a lista de online mostra os dois.

![Chat em duas abas](docs/img/chat.png)

## Decisões

- **Cookie `auth_token` sem `httpOnly` + `SameSite=Strict`.** O frontend precisa saber se há sessão antes de mostrar a tela ("sem token, sem tela") e apagar o cookie em todo 401; com `httpOnly` o JavaScript não lê nem apaga. A proteção contra CSRF vem do `SameSite=Strict` (o navegador não manda o cookie em requisição vinda de outro site). O token não vai para nenhum outro armazenamento do navegador e o login não devolve o token no corpo.
- **Prefixo `/api` no Nginx.** O frontend chama `/api/...` e o `proxy_pass` com barra final tira o prefixo (`/api/login` → `/login` no Express). Assim as rotas da API nunca colidem com as páginas (`/users` é a tela, `/api/users` é o JSON). `/metrics` e `/api/metrics` são bloqueados (404) no Nginx, e o proxy do Vite HMR (5172) também bloqueia `/api/metrics`.
- **`jobs_dispatched_total` só do nodeweb.** O Prometheus coleta apenas o `nodeweb-container` (`nodeweb_host:3000`, pela `data-network`). Jobs despachados pelo websocket (`SaveMessageJob`) e pelo `reindex` não entram nessa métrica; o label é `job_name` porque `job` é reservado pelo Prometheus.
- **Volume `public-volume`.** O `nodevitecompiler-container` (sem rede) escreve o build nele e o Nginx o monta só leitura; o `public/` não vai para o git. Prova: `docker compose down -v` apaga o volume; `docker compose up -d --build` recria e o compilador gera tudo de novo — `curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/login` volta a dar `200`.

## O que não ficou pronto

Nenhum requisito ficou de fora. Limitação conhecida: `jobs_dispatched_total` conta só os jobs despachados pelo `nodeweb-container` (ver Decisões).

## Comandos úteis

```bash
# Typecheck do frontend
docker compose exec nodeweb-container npm run typecheck

# Logs
docker compose logs -f nodeweb-container
docker compose logs --tail 20 nodevitecompiler-container
docker compose logs --tail 5 nodeworkersavemessage-container nodeworkersyncelastic-container

# Reindexar o Elasticsearch a partir do Postgres
docker compose run --rm nodecommand-container reindex

# Rebuild do frontend (no Windows o --watch não recebe eventos do bind mount)
docker compose restart nodevitecompiler-container

# Teste do chat (precisa do seed)
docker compose exec nodewebsocket-container node scripts/chatSmokeTest.js
```
