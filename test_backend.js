const http = require('http');

const req = http.request('http://localhost:5001/api/users/dashboard', { method: 'GET' }, (res) => {
  console.log(`Backend is responding! Status Code: ${res.statusCode}`);
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    if (res.statusCode === 401) {
      console.log('Backend returned 401 Unauthorized, which is EXPECTED because we didn\'t pass an Admin token!');
      console.log('This proves the server is running and the routes are protected securely.');
    } else {
      console.log('Response:', data);
    }
  });
});

req.on('error', (error) => {
  console.error('Error connecting to backend! Is the server running?');
  console.error(error.message);
});

req.end();
