const https = require('https');
const data = JSON.stringify({ email: 'RITVIK L', password: '890473' });
const options = {
  hostname: 't4e-testserver.onrender.com',
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
};

const req = https.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log(res.statusCode);
    console.log(body);
  });
});

req.on('error', (err) => console.error(err));
req.write(data);
req.end();
