// Quick test to check saved-searches with authentication
const fs = require('fs');
const path = require('path');

async function test() {
  // Login first
  const loginResp = await fetch('http://localhost:3000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'qabuyer@gmail.com', password: 'TestPass@123' })
  });
  const cookie = loginResp.headers.get('set-cookie');
  console.log('Login status:', loginResp.status);
  
  // Test saved-searches
  const ssResp = await fetch('http://localhost:3000/api/v1/saved-searches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Cookie': cookie },
    body: JSON.stringify({ name: 'Test Search', filters: { city: 'Bangalore' } })
  });
  const ssData = await ssResp.json();
  console.log('Saved search POST status:', ssResp.status);
  console.log('Saved search response:', JSON.stringify(ssData));
}

test().catch(console.error);
