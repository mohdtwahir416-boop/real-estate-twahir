const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Parse .env.local manually
const envPath = path.join(__dirname, '..', '.env.local');
const envFileContent = fs.readFileSync(envPath, 'utf-8');
const envVars = {};
envFileContent.split('\n').forEach(line => {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith('#')) {
    const parts = trimmed.split('=');
    const key = parts[0].trim();
    const val = parts.slice(1).join('=').trim();
    envVars[key] = val;
  }
});

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = envVars.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function test() {
  try {
    console.log("Checking connection and schema...");
    const { data: users, error: usersErr } = await supabase.from('users').select('*').limit(5);
    if (usersErr) {
      console.error("Error querying 'users' table:", usersErr.message);
    } else {
      console.log("Successfully connected! First 5 users:", users.map(u => ({ id: u.id, email: u.email, role: u.role })));
    }

    const { data: properties, error: propertiesErr } = await supabase.from('properties').select('*').limit(5);
    if (propertiesErr) {
      console.error("Error querying 'properties' table:", propertiesErr.message);
    } else {
      console.log("First 5 properties:", properties.map(p => ({ id: p.id, title: p.title })));
    }
  } catch (err) {
    console.error("Unexpected error:", err);
  }
}

test();
