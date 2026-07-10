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

async function cleanup() {
  const testEmails = ['qabuyer@gmail.com', 'qaagent@gmail.com', 'qabuyer@testtwahir.com', 'qaagent@testtwahir.com'];
  
  console.log("Cleaning up test users:", testEmails);

  try {
    // 1. Get auth users
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
    if (listError) {
      throw listError;
    }

    for (const email of testEmails) {
      const user = users.find(u => u.email === email);
      if (user) {
        console.log(`Deleting auth user: ${email} (${user.id})`);
        
        // Delete related DB profiles first to prevent foreign key constraint issues
        await supabase.from('notifications').delete().eq('user_id', user.id);
        await supabase.from('favorites').delete().eq('user_id', user.id);
        await supabase.from('inquiries').delete().eq('user_id', user.id);
        
        // Find properties by agent profile
        const { data: agentProfile } = await supabase.from('agent_profiles').select('id').eq('user_id', user.id).maybeSingle();
        if (agentProfile) {
          // Delete agent inquiries
          await supabase.from('inquiries').delete().eq('agent_id', agentProfile.id);
          
          // Delete properties
          const { data: properties } = await supabase.from('properties').select('id, location_id').eq('agent_id', agentProfile.id);
          if (properties) {
            for (const prop of properties) {
              await supabase.from('property_images').delete().eq('property_id', prop.id);
              await supabase.from('property_views').delete().eq('property_id', prop.id);
              await supabase.from('properties').delete().eq('id', prop.id);
              // Clean up location if orphaned
              if (prop.location_id) {
                await supabase.from('locations').delete().eq('id', prop.location_id);
              }
            }
          }
          await supabase.from('agent_profiles').delete().eq('id', agentProfile.id);
        }
        
        await supabase.from('users').delete().eq('id', user.id);
        
        // Delete auth user
        const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
        if (deleteError) {
          console.error(`Error deleting auth user ${email}:`, deleteError.message);
        } else {
          console.log(`Deleted auth user: ${email}`);
        }
      } else {
        console.log(`User not found: ${email}`);
      }
    }
    console.log("Cleanup complete!");
  } catch (err) {
    console.error("Cleanup failed:", err);
  }
}

cleanup();
