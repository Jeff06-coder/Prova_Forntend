# Websocket do chat por curso

Cada **curso é uma sala** (`course:<id>`). Só entra quem está **matriculado** no curso. O autor de
qualquer evento (`userId` e `name`) vem **sempre do token** do cookie `auth_token`, lido no handshake;
o que o cliente mandar nesses campos é ignorado.

Os tipos do frontend ficam em `src/resources/js/types/chat.ts` (mesmo contrato desta página).

## Eventos

### Cliente → servidor (`ClientToServerEvents`)

| Evento | Payload | O que faz |
|---|---|---|
| `chat:join` | `{ roomId: number }` | Entra na sala do curso (sai da anterior). Não matriculado → `chat:error` |
| `chat:message` | `{ roomId: number; text: string }` | Envia mensagem (1 a 500 caracteres, após `trim`). Só depois do `chat:join` na mesma sala |
| `chat:typing` | `{ roomId: number }` | "Está digitando". Efêmero; fora da sala é ignorado em silêncio |

### Servidor → cliente (`ServerToClientEvents`)

| Evento | Payload | Quem recebe |
|---|---|---|
| `chat:message` | `{ id: null; roomId; userId; name; text; sentAt }` (`sentAt` em ms; `id` é `null` no tempo real e vem preenchido no histórico) | a sala, via exchange |
| `chat:typing` | `{ roomId; userId; name }` | a sala, via exchange (o próprio autor também recebe; o cliente ignora o seu `userId`) |
| `chat:online` | `{ roomId; users: { userId; name }[] }` (sem duplicar usuário com duas abas) | a sala, quando a lista muda; e quem acabou de entrar recebe a lista atual |
| `chat:error` | `{ roomId: number \| null; message: string }` | só o socket que errou (`socket.emit` direto) |

Conexão sem cookie, com token inválido/expirado ou de usuário apagado é recusada no handshake
(`connect_error` com a mensagem `unauthorized`).

## Histórico (REST)

`GET /api/courses/:id/messages` (protegida pelo cookie): as 50 últimas mensagens da sala, em ordem
**cronológica** (mais antiga primeiro), no mesmo formato do `chat:message` (com o `id` do banco).
`400` id inválido, `401` sem sessão, `403` não matriculado, `404` curso inexistente.
A tela chama ao entrar na sala e depois segue pelo websocket, sem conversão.

## Caminho de uma mensagem

```
navegador ──(wss /socket.io/, cookie auth_token)──▶ nginx ──▶ nodewebsocket (qualquer réplica)
    │
    ├─ io.use: AuthService.authenticateCookieHeader (JWT do cookie → { id, name }) → socket.data
    │
    └─ Event (ChatJoinEvent / ChatMessageEvent / ChatTypingEvent)
          │   regras no ChatService (sala válida, matrícula, texto 1..500)
          │
          ├─ notify ──▶ exchange fanout "notifications" ──▶ fila dinâmica (exclusiva) de CADA réplica
          │                                                     └─ io.to('course:<id>').emit(...)
          │                                                        (cada réplica entrega só aos seus sockets da sala)
          │
          └─ (só chat:message) SaveMessageJob.dispatch ──▶ fila "save-message" (durable, persistent)
                                                            └─ nodeworkersavemessage ──▶ Postgres (messages)
```

- O websocket **não grava** no banco: quem grava é o worker da fila `save-message`.
- A volta do exchange **nunca** faz `io.emit` global: evento sem `roomId` válido é descartado.
- Presença entre réplicas: cada réplica publica `presence:instance` (`{ instance, rooms }`) a cada 5 s e quando
  alguém entra/sai; réplica sem batimento por 15 s expira. A lista de cada sala é a união, sem repetir `userId`.

## Regras

- Só matriculado entra (`ChatService.assertCanJoin`: 404 curso inexistente, 403 não matriculado).
- `userId` e `name` sempre do token (uma consulta por conexão, no handshake).
- O token só é conferido no handshake: uma conexão aberta continua viva depois que o JWT expira
  (a próxima reconexão é recusada).

## Teste

Com o seed aplicado e os workers no ar:

```bash
docker compose exec nodewebsocket-container node scripts/chatSmokeTest.js
```
