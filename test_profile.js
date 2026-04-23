const fetch = globalThis.fetch;
const fs = require('fs');

async function test() {
  const loginReq = await fetch('http://localhost:5001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({email:'mouniramir39@gmail.com', password:'#Pa$$w0rd!'})
  });
  const loginRes = await loginReq.json();
  const token = loginRes.token;
  console.log('Token:', token ? 'GOT_IT' : 'FAIL');
  if (!token) return console.log(loginRes);

  const putReq = await fetch('http://localhost:5001/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({github: 'github.com/mouniramir39', linkedin: 'linkedin.com/in/mouniramir39'})
  });
  const putRes = await putReq.json();
  console.log('PUT Response:', putRes);
}

test();
