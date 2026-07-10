const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const t = line.trim();
  if (t && !t.startsWith('#')) {
    const idx = t.indexOf('=');
    if (idx > 0) {
      envVars[t.substring(0, idx).trim()] = t.substring(idx+1).trim();
    }
  }
});

const url = envVars.NEXT_PUBLIC_SUPABASE_URL;
const key = envVars.SUPABASE_SERVICE_ROLE_KEY;

async function checkSchema() {
  console.log('Fetching database OpenAPI schema...');
  const resp = await fetch(`${url}/rest/v1/`, {
    headers: {
      'apikey': key,
      'Authorization': `Bearer ${key}`
    }
  });
  const data = await resp.json();
  
  const usersTable = data.definitions.users;
  console.log('\n--- users table columns ---');
  for (const [colName, colDef] of Object.entries(usersTable.properties)) {
    console.log(`- ${colName}: ${colDef.type} (description: ${colDef.description || 'none'})`);
  }
  
  console.log('\nRequired columns:', usersTable.required);
}

checkSchema().catch(console.error);
