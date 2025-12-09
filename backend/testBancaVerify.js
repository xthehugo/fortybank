import http from 'http';

const testBancaVerify = async () => {
  const data = JSON.stringify({
    email: 'maria@example.com',
    numero_tarjeta: '7270152639655262',
    cvv: '505',
    fecha_expiracion: '2028-12-05'
  });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/auth/banca-verificar',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    }
  };

  const req = http.request(options, (res) => {
    let responseData = '';
    res.on('data', (chunk) => {
      responseData += chunk;
    });
    res.on('end', () => {
      console.log('Status:', res.statusCode);
      console.log('Response:', JSON.parse(responseData));
    });
  });

  req.on('error', (error) => {
    console.error('Error:', error.message);
  });

  req.write(data);
  req.end();
};

testBancaVerify();
