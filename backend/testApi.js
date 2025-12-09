import http from 'http';

const testRegister = async () => {
  const data = JSON.stringify({
    nombre: 'Maria',
    apellido: 'Garcia',
    dni: '87654321',
    email: 'maria@example.com',
    password: 'password123',
    telefono: '987654322'
  });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/auth/register',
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

testRegister();
