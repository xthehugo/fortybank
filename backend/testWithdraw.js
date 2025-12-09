import * as transactionModel from './src/models/transactionModel.js';

const testWithdraw = async () => {
  try {
    console.log('Saldo actual:', await transactionModel.getBalance(2));
    
    console.log('\nProbando retiro de 100...');
    const trans_id = await transactionModel.retirar(2, 100, 'Retiro cajero');
    console.log('Transacción ID:', trans_id);

    console.log('Nuevo saldo:', await transactionModel.getBalance(2));
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testWithdraw();
