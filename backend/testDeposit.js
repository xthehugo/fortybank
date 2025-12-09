import http from 'http';

const testDeposit = async (cookies) => {
  const data = JSON.stringify({
    monto: 500,
    descripcion: 'Depósito inicial'
  });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/banca/depositar',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length,
      'Cookie': cookies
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

const testBancaVerifyWithCookies = async () => {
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
    const cookies = res.headers['set-cookie']?.join('; ') || '';
    let responseData = '';
    res.on('data', (chunk) => {
      responseData += chunk;
    });
    res.on('end', () => {
      console.log('Banca verificada, cookies:', cookies);
      setTimeout(() => testDeposit(cookies), 500);
    });
  });

  req.on('error', (error) => {
    console.error('Error:', error.message);
  });

  req.write(data);
  req.end();
};

testBancaVerifyWithCookies();
