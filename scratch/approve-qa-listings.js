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

async function approve() {
  console.log("Checking for pending QA listings to approve...");
  try {
    const { data: properties, error: findError } = await supabase
      .from('properties')
      .select('id, title, status')
      .eq('title', 'QA luxury villa');

    if (findError) {
      throw findError;
    }

    if (!properties || properties.length === 0) {
      console.log("No QA listings found yet.");
      return;
    }

    for (const prop of properties) {
      if (prop.status === 'pending') {
        console.log(`Approving property: ${prop.title} (${prop.id})`);
        const { error: updateError } = await supabase
          .from('properties')
          .update({ status: 'available' })
          .eq('id', prop.id);
        
        if (updateError) {
          console.error(`Error approving ${prop.id}:`, updateError.message);
        } else {
          console.log(`Property approved successfully!`);
        }
      } else {
        console.log(`Property ${prop.title} already has status: ${prop.status}`);
      }
    }
  } catch (err) {
    console.error("Approval script failed:", err);
  }
}

approve();
