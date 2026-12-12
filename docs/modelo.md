# Modelo de dados — Faculdade

```mermaid
erDiagram
    users ||--o{ addresses : "tem"
    users ||--o{ user_courses : "matricula-se"
    courses ||--o{ user_courses : "recebe"
    users ||--o{ messages : "escreve"
    courses ||--o{ messages : "sala de"

    users {
        int id PK
        varchar name
        varchar email UK
        text password "hash bcrypt, nunca sai na API"
        text picture "nome do arquivo em storage/users"
        varchar job_title
        text bio
        varchar city
        char state
        date birth_date
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    addresses {
        int id PK
        int id_user FK
        varchar name "Casa, Trabalho..."
        varchar district
        varchar city
        timestamptz created_at
        timestamptz updated_at
    }

    courses {
        int id PK
        varchar name UK
        varchar professor
        timestamptz created_at
        timestamptz updated_at
    }

    user_courses {
        int id_user PK, FK
        int id_course PK, FK
        timestamptz created_at
        timestamptz updated_at
    }

    messages {
        int id PK
        int id_course FK
        int id_user FK
        text text
        timestamptz created_at
    }
```

A relação **1×N** é `users` → `addresses`: cada endereço pertence a um único usuário (`addresses.id_user`) e um usuário tem vários endereços. A relação **N×N** é `users` ↔ `courses`, resolvida pela tabela pivô `user_courses` (com Model próprio, `UserCourseModel`), cuja chave primária composta `(id_user, id_course)` impede matrícula duplicada. A foto do usuário é um arquivo gravado em `storage/users` (nome gerado no servidor) e só o nome fica em `users.picture`; ela é servida apenas pela rota protegida `GET /api/me/picture`. Cada curso é também uma sala de chat: `messages.id_course` diz em que sala a mensagem foi escrita e `messages.id_user`, quem escreveu. Todas as FKs usam `ON DELETE CASCADE`: apagar um usuário leva seus endereços, matrículas e mensagens.
