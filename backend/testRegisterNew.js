import pool from './src/config/database.js';
import { hashPassword } from './src/utils/bcryptHelper.js';

const testRegister = async () => {
  try {
    const nombre = 'Carlos';
    const apellido = 'Mendez';
    const dni = '98765432';
    const email = 'carlos.mendez@example.com';
    const password = 'password123';
    const telefono = '987654321';

    const hashedPassword = await hashPassword(password);

    const connection = await pool.getConnection();
    try {
      console.log('Llamando procedimiento con DNI:', dni);
      await connection.query(
        'CALL sp_crear_usuario_con_cuenta_y_tarjeta(?, ?, ?, ?, ?, ?, @out_usuario_id, @out_cuenta_id, @out_tarjeta_numero, @out_cvv, @out_fecha_exp)',
        [nombre, apellido, dni, email, hashedPassword, telefono]
      );

      console.log('Obteniendo resultados...');
      const [result] = await connection.query(
        'SELECT @out_usuario_id as usuario_id, @out_cuenta_id as cuenta_id, @out_tarjeta_numero as numero_tarjeta, @out_cvv as cvv, @out_fecha_exp as fecha_expiracion'
      );

      console.log('Resultado:', JSON.stringify(result[0], null, 2));
    } finally {
      await connection.release();
    }
  } catch (error) {
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
  }
};

testRegister();
