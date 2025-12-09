import * as transactionModel from './src/models/transactionModel.js';
import * as userModel from './src/models/userModel.js';
import { hashPassword } from './src/utils/bcryptHelper.js';
import pool from './src/config/database.js';

const createUser = async (nombre, apellido, email) => {
  const connection = await pool.getConnection();
  try {
    const hashedPassword = await hashPassword('password123');
    await connection.query(
      'CALL sp_crear_usuario_con_cuenta_y_tarjeta(?, ?, ?, ?, ?, ?, @out_usuario_id, @out_cuenta_id, @out_tarjeta_numero, @out_cvv, @out_fecha_exp)',
      [nombre, apellido, '11111111', email, hashedPassword, '999999999']
    );

    const [result] = await connection.query(
      'SELECT @out_usuario_id as usuario_id, @out_cuenta_id as cuenta_id, @out_tarjeta_numero as numero_tarjeta'
    );

    return result[0];
  } finally {
    await connection.release();
  }
};

const testTransfer = async () => {
  try {
    // Crear segundo usuario
    console.log('Creando usuario 3...');
    const user3 = await createUser('Carlos', 'Lopez', 'carlos@example.com');
    console.log('Usuario 3 creado:', user3);

    // Depositar dinero en usuario 3
    console.log('\nDepositando 200 a usuario 3...');
    await transactionModel.depositar(user3.cuenta_id, 200, 'Depósito inicial');
    console.log('Saldo usuario 3:', await transactionModel.getBalance(user3.cuenta_id));

    // Transferir de usuario 2 a usuario 3
    console.log('\nTransfiriendo 100 de usuario 2 a usuario 3...');
    console.log('Saldo usuario 2 antes:', await transactionModel.getBalance(2));
    
    const trans_id = await transactionModel.transferir(2, user3.numero_tarjeta, 100, 'Transferencia a Carlos');
    console.log('Transacción ID:', trans_id);

    console.log('Saldo usuario 2 después:', await transactionModel.getBalance(2));
    console.log('Saldo usuario 3 después:', await transactionModel.getBalance(user3.cuenta_id));
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testTransfer();
