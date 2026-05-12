import pool from '../config/database';

async function testConnection() {
  try {
    console.log('🔄 Intentando conectar a la base de datos...');
    
    const connection = await pool.getConnection();
    console.log('✅ Conexión exitosa a la base de datos');
    
    // Realizar un query simple para verificar
    const result = await connection.query('SELECT 1 as connection_test');
    console.log('✅ Query ejecutada correctamente');
    console.log('📊 Resultado:', result[0]);
    
    // Obtener información de la base de datos
    const [databases] = await connection.query('SELECT DATABASE() as current_database');
    console.log('📁 Base de datos actual:', databases);
    
    // Listar tablas
    const [tables] = await connection.query('SHOW TABLES');
    console.log(`\n📋 Tablas encontradas (${(tables as any[]).length}):`);
    (tables as any[]).forEach((table: any) => {
      const tableName = Object.values(table)[0];
      console.log(`   - ${tableName}`);
    });
    
    connection.release();
    console.log('\n✅ Prueba completada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error de conexión:', error);
    process.exit(1);
  }
}

testConnection();
