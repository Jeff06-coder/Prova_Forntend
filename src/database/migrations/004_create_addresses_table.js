// Endereços do usuário (User 1×N Address): "Casa", "Trabalho"...
// Apagar o usuário apaga os endereços dele (ON DELETE CASCADE).
export async function up(db) {
  await db.query(`
    CREATE TABLE addresses (
      id SERIAL PRIMARY KEY,
      id_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(100) NOT NULL,
      district VARCHAR(255) NOT NULL,
      city VARCHAR(255) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)

  await db.query(`CREATE INDEX idx_addresses_id_user ON addresses (id_user)`)
}

export async function down(db) {
  await db.query(`
    DROP TABLE addresses
  `)
}
