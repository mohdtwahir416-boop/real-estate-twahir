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

async function setup() {
  const testUsers = [
    {
      email: 'qabuyer@gmail.com',
      password: 'TestPass@123',
      role: 'user',
      full_name: 'QA Test Buyer',
      phone: '+91 9000000001'
    },
    {
      email: 'qaagent@gmail.com',
      password: 'TestPass@123',
      role: 'agent',
      full_name: 'QA Test Agent',
      phone: '+91 9000000002'
    }
  ];

  try {
    // 1. Get auth users list to clean them first
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
    if (listError) {
      throw listError;
    }

    for (const u of testUsers) {
      const existing = users.find(usr => usr.email === u.email);
      if (existing) {
        console.log(`Cleaning up existing user: ${u.email} (${existing.id})`);
        // Delete related database records
        await supabase.from('notifications').delete().eq('user_id', existing.id);
        await supabase.from('favorites').delete().eq('user_id', existing.id);
        await supabase.from('inquiries').delete().eq('user_id', existing.id);
        
        const { data: agentProfile } = await supabase.from('agent_profiles').select('id').eq('user_id', existing.id).maybeSingle();
        if (agentProfile) {
          await supabase.from('inquiries').delete().eq('agent_id', agentProfile.id);
          const { data: properties } = await supabase.from('properties').select('id, location_id').eq('agent_id', agentProfile.id);
          if (properties) {
            for (const prop of properties) {
              await supabase.from('property_images').delete().eq('property_id', prop.id);
              await supabase.from('property_views').delete().eq('property_id', prop.id);
              await supabase.from('properties').delete().eq('id', prop.id);
              if (prop.location_id) {
                await supabase.from('locations').delete().eq('id', prop.location_id);
              }
            }
          }
          await supabase.from('agent_profiles').delete().eq('id', agentProfile.id);
        }
        await supabase.from('users').delete().eq('id', existing.id);
        await supabase.auth.admin.deleteUser(existing.id);
        console.log(`Deleted: ${u.email}`);
      }

      // 2. Create user with auto email confirmation
      console.log(`Creating user: ${u.email}`);
      const { data: created, error: createError } = await supabase.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: {
          role: u.role,
          full_name: u.full_name,
          phone: u.phone
        }
      });

      if (createError) {
        console.error(`Failed to create ${u.email}:`, createError.message);
        continue;
      }

      const authUser = created.user;
      console.log(`Created Auth User: ${authUser.email} with ID: ${authUser.id}`);

      // 3. Upsert DB Profile record explicitly
      const { error: dbError } = await supabase.from('users').upsert({
        id: authUser.id,
        full_name: u.full_name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        is_verified: true
      });

      if (dbError) {
        console.error(`Failed to create DB profile for ${u.email}:`, dbError.message);
        continue;
      }
      console.log(`Created DB profile for ${u.email}`);

      // 4. Create Agent Profile record if role is agent
      if (u.role === 'agent') {
        const { error: agentError } = await supabase.from('agent_profiles').upsert({
          user_id: authUser.id,
          experience_years: 0,
          rating: 5.0
        });
        if (agentError) {
          console.error(`Failed to create agent profile for ${u.email}:`, agentError.message);
        } else {
          console.log(`Created agent profile for ${u.email}`);
        }
      }
    }

    console.log("E2E users setup successfully!");
  } catch (err) {
    console.error("Setup script failed:", err);
  }
}

setup();
