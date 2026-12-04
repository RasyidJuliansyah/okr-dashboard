import mysql, { type Pool } from 'mysql2/promise'

/** Buat pool koneksi MySQL. Semua sesi memakai UTC supaya waktu klaim konsisten. */
export function createPool(databaseUrl: string): Pool {
  const pool = mysql.createPool({
    uri: databaseUrl,
    connectionLimit: 10,
    timezone: 'Z',
    charset: 'utf8mb4'
  })
  pool.on('connection', (conn) => {
    conn.query("SET time_zone = '+00:00'")
  })
  return pool
}
