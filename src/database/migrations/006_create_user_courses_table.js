// Matrícula (User N×N Course). PK composta (id_user, id_course), sem coluna id:
// o próprio banco impede matricular o mesmo usuário duas vezes no mesmo curso.
export async function up(db) {
  await db.query(`
    CREATE TABLE user_courses (
      id_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id_course INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id_user, id_course)
    )
  `)

  // A PK já indexa por id_user (primeira coluna); este cobre "quem está no curso X"
  await db.query(`CREATE INDEX idx_user_courses_id_course ON user_courses (id_course)`)
}

export async function down(db) {
  await db.query(`
    DROP TABLE user_courses
  `)
}
