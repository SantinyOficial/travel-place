import pool from '../config/database';
import dotenv from 'dotenv';
dotenv.config();

async function addColumnIfMissing(connection: any, table: string, column: string, definition: string, after?: string) {
  const [rows]: any[] = await connection.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  if (rows.length === 0) {
    const afterClause = after ? ` AFTER ${after}` : '';
    await connection.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}${afterClause}`);
    console.log(`  ✅ Columna ${column} agregada.`);
  } else {
    console.log(`  ℹ️  Columna ${column} ya existe.`);
  }
}

async function migrate() {
  const connection = await pool.getConnection();
  try {
    console.log('🔄 Ejecutando migración: agregar columnas photo_url y audio_url...');
    await addColumnIfMissing(connection, 'places', 'photo_url', 'LONGTEXT', 'image_url');
    await addColumnIfMissing(connection, 'places', 'audio_url', 'LONGTEXT', 'photo_url');
    console.log('✅ Migración completada correctamente.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error en migración:', err);
    process.exit(1);
  } finally {
    connection.release();
  }
}

migrate();

