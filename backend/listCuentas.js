import pool from './src/config/database.js';

async function listCuentas() {
  try {
    const [cuentas] = await pool.query('SELECT id, usuario_id, numero_cuenta, saldo FROM cuentas');
    console.log('Cuentas en la base de datos:');
    console.table(cuentas);
    
    const [usuarios] = await pool.query('SELECT id, nombre, apellido, email FROM usuarios');
    console.log('\nUsuarios en la base de datos:');
    console.table(usuarios);
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

listCuentas();
