const email = `test.${Date.now()}@gmail.com`;
console.log('Registering email:', email);

fetch('http://localhost:3000/api/v1/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email,
    password: 'Password@123',
    full_name: 'Test Registration',
    role: 'user'
  })
})
.then(async r => {
  const data = await r.text();
  console.log('Status:', r.status);
  console.log('Headers:', Object.fromEntries(r.headers.entries()));
  console.log('Body:', data);
})
.catch(console.error);
