import * as transactionModel from './src/models/transactionModel.js';

const testGetServicios = async () => {
  try {
    console.log('Servicios disponibles:');
    const servicios = await transactionModel.getServicios();
    console.log(servicios);
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testGetServicios();
