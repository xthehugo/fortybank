import * as transactionModel from './src/models/transactionModel.js';

const testPayService = async () => {
  try {
    console.log('Saldo usuario 2 antes:', await transactionModel.getBalance(2));

    console.log('\nPagando servicio (Luz = ID 1) 50...');
    const trans_id = await transactionModel.pagarServicio(2, 1, 50, 'Pago de luz');
    console.log('Transacción ID:', trans_id);

    console.log('Saldo usuario 2 después:', await transactionModel.getBalance(2));

    console.log('\nHistorial de transacciones:');
    const transacciones = await transactionModel.getTransactions(2);
    transacciones.forEach(t => {
      console.log(`- ${t.tipo} ${t.monto} (${new Date(t.fecha_transaccion).toLocaleString()})`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testPayService();
