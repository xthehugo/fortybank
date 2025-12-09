import * as transactionModel from './src/models/transactionModel.js';
import * as userModel from './src/models/userModel.js';

const testTransfer = async () => {
  try {
    console.log('Saldo usuario 2:', await transactionModel.getBalance(2));
    
    // Obtener tarjeta del usuario 2
    const card2 = await userModel.getUserCard(2);
    console.log('Tarjeta usuario 2:', card2.numero_tarjeta);

    console.log('\nProbando transferencia de 100 a tarjeta del usuario 1...');
    const trans_id = await transactionModel.transferir(2, card2.numero_tarjeta, 100, 'Transferencia a otro');
    console.log('Transacción ID:', trans_id);

    console.log('Nuevo saldo usuario 2:', await transactionModel.getBalance(2));
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testTransfer();
