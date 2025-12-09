import pool from './src/config/database.js';

const limpiarBD = async () => {
  try {
    const connection = await pool.getConnection();
    try {
      console.log('Limpiando base de datos...');
      
      // Eliminar datos de transacciones (sin foreign keys en esta tabla)
      await connection.query('DELETE FROM transacciones');
      console.log('✓ Transacciones eliminadas');
      
      // Eliminar tarjetas
      await connection.query('DELETE FROM tarjetas');
      console.log('✓ Tarjetas eliminadas');
      
      // Eliminar cuentas
      await connection.query('DELETE FROM cuentas');
      console.log('✓ Cuentas eliminadas');
      
      // Eliminar usuarios
      await connection.query('DELETE FROM usuarios');
      console.log('✓ Usuarios eliminados');
      
      // Reset auto increment
      await connection.query('ALTER TABLE usuarios AUTO_INCREMENT = 1');
      await connection.query('ALTER TABLE cuentas AUTO_INCREMENT = 1');
      await connection.query('ALTER TABLE tarjetas AUTO_INCREMENT = 1');
      await connection.query('ALTER TABLE transacciones AUTO_INCREMENT = 1');
      console.log('✓ Auto increment reseteado');
      
      console.log('\n✅ Base de datos limpia y lista para nuevos registros');
    } finally {
      await connection.release();
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
};

limpiarBD();
