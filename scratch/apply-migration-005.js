/**
 * Apply migration 005 to live Supabase database.
 * 
 * Run: node scratch/apply-migration-005.js
 * 
 * This creates: saved_searches, messages, reviews, appointments tables
 * + RLS policies + indexes + triggers (all idempotent via IF NOT EXISTS)
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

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
const serviceKey = envVars.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '005_apply_missing.sql');
const sql = fs.readFileSync(migrationPath, 'utf-8');

async function applyMigration() {
  console.log('Applying migration 005_apply_missing.sql...\n');
  
  // Split SQL into individual statements (simplified approach)
  // Supabase REST API doesn't have a SQL execution endpoint for standard plans
  // We'll use the supabase-js client with rpc if available, otherwise guide manually
  
  const { createClient } = require('@supabase/supabase-js');
  const supabase = createClient(supabaseUrl, serviceKey);
  
  // Test connection first
  const { data: testData, error: testError } = await supabase
    .from('users')
    .select('id')
    .limit(1);
    
  if (testError) {
    console.error('❌ Connection failed:', testError.message);
    process.exit(1);
  }
  
  console.log('✅ Connected to Supabase successfully\n');
  
  // Check which tables already exist
  const tablesToCheck = ['saved_searches', 'messages', 'reviews', 'appointments'];
  
  console.log('Checking table existence via REST API...');
  for (const table of tablesToCheck) {
    const res = await fetch(`${supabaseUrl}/rest/v1/${table}?limit=0`, {
      headers: {
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
      }
    });
    const exists = res.status !== 404;
    console.log(`  ${exists ? '✅' : '❌'} ${table}: ${exists ? 'EXISTS' : 'MISSING — needs migration'}`);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('MANUAL ACTION REQUIRED');
  console.log('='.repeat(60));
  console.log('\nThe missing tables cannot be created via the REST API.');
  console.log('Please apply migration 005 via the Supabase SQL Editor:\n');
  console.log('1. Go to: https://supabase.com/dashboard/project/dapvxlatzuckedxlnxtb/editor');
  console.log('2. Open: supabase/migrations/005_apply_missing.sql');
  console.log('3. Copy the SQL and paste it into the SQL Editor');
  console.log('4. Click "Run"\n');
  console.log('Migration file location:');
  console.log('  ' + migrationPath);
  console.log('\nAlternatively, use the Supabase CLI:');
  console.log('  supabase db push --linked\n');
}

applyMigration().catch(console.error);
