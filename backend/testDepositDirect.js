import * as transactionModel from './src/models/transactionModel.js';

const testDeposit = async () => {
  try {
    console.log('Probando depósito...');
    const trans_id = await transactionModel.depositar(2, 500, 'Depósito inicial');
    console.log('Transacción ID:', trans_id);

    const saldo = await transactionModel.getBalance(2);
    console.log('Nuevo saldo:', saldo);

    const transacciones = await transactionModel.getTransactions(2);
    console.log('Transacciones:', transacciones);
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testDeposit();
