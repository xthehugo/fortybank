import pool from './src/config/database.js';

const listarUsuarios = async () => {
  try {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.query('SELECT id, nombre, apellido, dni, email FROM usuarios');
      console.log('Usuarios registrados:');
      result.forEach(u => {
        console.log(`- ID: ${u.id}, Nombre: ${u.nombre} ${u.apellido}, DNI: ${u.dni}, Email: ${u.email}`);
      });
    } finally {
      await connection.release();
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
};

listarUsuarios();
