// Mensagens do chat por curso (cada curso é uma sala). Mensagem não é editada: só created_at.
// Substitui a antiga 004_create_messages_table (ip, name, message, date): a tabela precisa
// de FK para courses, então é criada depois dela. Quem grava é o SaveMessageJob (fila save-message).
export async function up(db) {
  await db.query(`
    CREATE TABLE messages (
      id SERIAL PRIMARY KEY,
      id_course INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      id_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // Histórico da sala: "últimas N mensagens do curso X"
  await db.query(`CREATE INDEX idx_messages_id_course_created_at ON messages (id_course, created_at)`)
}

export async function down(db) {
  await db.query(`
    DROP TABLE messages
  `)
}
