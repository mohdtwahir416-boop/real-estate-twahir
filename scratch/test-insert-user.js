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

const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(url, key);

async function testInsert() {
  const testId = '00000000-0000-0000-0000-' + Math.floor(Math.random() * 900000000000 + 100000000000);
  const email = `test.insert.${Date.now()}@example.com`;
  console.log(`Testing direct insert for ID ${testId} and email ${email}...`);
  
  const { data, error } = await supabase.from('users').insert({
    id: testId,
    full_name: 'Test Insert Column',
    email: email,
    role: 'user',
    is_verified: false
  });
  
  if (error) {
    console.error('❌ Insert failed:', error);
  } else {
    console.log('✅ Insert succeeded! data:', data);
    // Clean up
    await supabase.from('users').delete().eq('id', testId);
  }
}

testInsert().catch(console.error);
