# MCP: as Tools da Faculdade para uma IA

O servidor MCP expõe consultas da aplicação para um agente de IA (Claude Code, Cursor...). Ele **não tem regra de negócio própria**: cada Tool chama um Service de `src/app/Services/`, o mesmo que os Controllers da API usam.

- **Entrypoint**: `src/_mcp.js` (transporte HTTP sem sessão: cada `POST /mcp` é independente).
- **Container**: `nodemcp-container`, nas redes `edge-network` (porta publicada) e `data-network` (Postgres, Elasticsearch e Redis).
- **Porta**: `3003` (`http://localhost:3003/mcp`).
- **Uma Tool por arquivo** em `src/app/Tools/`, criada com `createTool` (`src/utils/tool.js`) e carregada por `loadTools` (`src/utils/loadTools.js`): Tool nova = arquivo novo na pasta.
- Erro do Service (ex.: 404) vira resposta `isError: true` com a mensagem, e a IA lê o motivo.

> O servidor **não tem autenticação**: é para uso local. Por isso as Tools só leem e as de usuário nunca devolvem e-mail, nascimento nem senha (só `id, nome, cargo, cidade, uf`).

## Tools

| Tool | Quando usar | Service chamado |
|---|---|---|
| `buscar_usuarios` | A pergunta cita uma pessoa, cargo ou cidade ("quem é a Maria?"). Tolera erro de digitação. | `UserService.search` (Elasticsearch + Postgres) |
| `listar_usuarios` | "Quantos usuários existem?" ou a lista completa, sem filtro. | `UserService.list` (cache Redis) |
| `listar_cursos` | Quais cursos existem, quem é o professor, ou descobrir o id de um curso. | `CourseService.list` (cache Redis) |
| `ultimas_mensagens_da_sala` | O que foi dito no chat de um curso. Precisa do `curso_id`. | `CourseService.findById` + `MessageService.listLatestByCourse` |

## Testando com curl (Git Bash)

```bash
mcp() { curl -sN -X POST http://localhost:3003/mcp -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d "$1" | sed -n 's/^data: //p'; }
```

Saídas reais, logo depois de `migrate`, `seed` e `reindex` (o texto da Tool vem como JSON dentro de `content[0].text`; abaixo, só esse JSON).

**Lista das Tools**

```bash
mcp '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | grep -o '"name":"[a-z_]*"'
```
```
"name":"buscar_usuarios"
"name":"listar_cursos"
"name":"listar_usuarios"
"name":"ultimas_mensagens_da_sala"
```

**Busca com erro de digitação** ("alnuo" acha "Aluno")

```bash
mcp '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"buscar_usuarios","arguments":{"termo":"alnuo"}}}'
```
```json
{ "total": 1, "proxima_pagina": null,
  "usuarios": [ { "id": 1, "nome": "Aluno Teste", "cargo": "Estudante de Frontend", "cidade": "Atibaia", "uf": "SP" } ] }
```

**Todos os usuários**

```bash
mcp '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"listar_usuarios","arguments":{}}}'
```
```json
{ "total": 4, "proxima_pagina": null,
  "usuarios": [
    { "id": 1, "nome": "Aluno Teste", "cargo": "Estudante de Frontend", "cidade": "Atibaia", "uf": "SP" },
    { "id": 2, "nome": "Maria Souza", "cargo": "Dev Backend", "cidade": "Bragança Paulista", "uf": "SP" },
    { "id": 3, "nome": "João Pereira", "cargo": "Analista de Redes", "cidade": "Campinas", "uf": "SP" },
    { "id": 4, "nome": "Ana Lima", "cargo": "Designer UX", "cidade": "São Paulo", "uf": "SP" } ] }
```

**Cursos**

```bash
mcp '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"listar_cursos","arguments":{}}}'
```
```json
{ "total": 5, "proxima_pagina": null,
  "cursos": [
    { "id": 1, "nome": "Frontend", "professor": "Prof. Luan Tavares" },
    { "id": 2, "nome": "Backend", "professor": "Prof. Carla Mendes" },
    { "id": 3, "nome": "Banco de Dados", "professor": "Prof. Rafael Monteiro" },
    { "id": 4, "nome": "Redes", "professor": "Prof. Hugo Peixoto" },
    { "id": 5, "nome": "Engenharia de Software", "professor": "Prof. Natalia Vieira" } ] }
```

**Mensagens da sala de Frontend (id 1)**

```bash
mcp '{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"ultimas_mensagens_da_sala","arguments":{"curso_id":1}}}'
```
```json
{ "curso": { "id": 1, "nome": "Frontend" },
  "mensagens": [
    { "autor": "Aluno Teste", "texto": "Boa! Vou fazer a parte da API.", "enviada_em": "2026-12-15T12:42:35.117Z" },
    { "autor": "Ana Lima", "texto": "Comecei pelas telas de login e cadastro.", "enviada_em": "2026-12-15T12:42:35.115Z" },
    { "autor": "Aluno Teste", "texto": "Bom dia, turma! Alguém já começou o projeto da prova?", "enviada_em": "2026-12-15T12:42:35.112Z" } ] }
```
(Na execução real apareceu também, no topo, uma mensagem `smoke-...` deixada pelo `scripts/chatSmokeTest.js`.)

**Curso inexistente**: erro legível, não sala vazia

```bash
mcp '{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"ultimas_mensagens_da_sala","arguments":{"curso_id":9999}}}'
```
```json
{"result":{"content":[{"type":"text","text":"Erro ao executar ultimas_mensagens_da_sala: Curso não encontrado"}],"isError":true},"jsonrpc":"2.0","id":6}
```

**Sem `curso_id`**: o zod recusa antes do Service

```json
{"result":{"content":[{"type":"text","text":"MCP error -32602: Input validation error: Invalid arguments for tool ultimas_mensagens_da_sala: Invalid input: expected number, received undefined at curso_id"}],"isError":true},"jsonrpc":"2.0","id":7}
```

**Nada de dado sensível**: `grep -ciE 'password|@teste.com|\$2b'` na saída de `buscar_usuarios` e `listar_usuarios` → `0` e `0`.

## Conectando a IA

```bash
claude mcp add --transport http faculdade http://localhost:3003/mcp
```

Perguntas de exemplo e a Tool que a IA deve escolher (a `description` de cada Tool diz quando usar e quando NÃO usar):

| Pergunta | Tool esperada |
|---|---|
| "Tem algum usuário chamado Alnuo?" | `buscar_usuarios` |
| "Quantos usuários existem?" | `listar_usuarios` |
| "O que falaram por último no chat de Frontend?" | `listar_cursos` (descobre o id) e depois `ultimas_mensagens_da_sala` |

<!-- PRINT: a IA conectada respondendo uma das perguntas acima, mostrando a Tool escolhida -->
![A IA escolhendo a Tool](img/mcp-pergunta.png)
