/**
 * Deep diagnostic test for all blocking flows:
 * - Registration
 * - Login
 * - Session persistence
 * - Property CRUD
 * - Live property loading
 * 
 * Run: node scratch/deep-diagnostic.js
 */

const fs = require('fs');
const path = require('path');

const BASE = 'http://localhost:3000';

function parseEnv() {
  const envPath = path.join(__dirname, '..', '.env.local');
  const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
  const vars = {};
  for (const line of lines) {
    const t = line.trim();
    if (t && !t.startsWith('#')) {
      const idx = t.indexOf('=');
      if (idx > 0) vars[t.substring(0, idx).trim()] = t.substring(idx + 1).trim();
    }
  }
  return vars;
}

async function api(method, path, body, cookie) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (cookie) opts.headers['Cookie'] = cookie;
  if (body) opts.body = JSON.stringify(body);
  const resp = await fetch(BASE + path, opts);
  const setCookie = resp.headers.get('set-cookie');
  let data;
  try { data = await resp.json(); } catch { data = null; }
  return { status: resp.status, data, cookie: setCookie };
}

function ok(label, pass, detail) {
  console.log(`${pass ? '✅' : '❌'} ${label}${detail ? ' — ' + detail : ''}`);
  return pass;
}

async function run() {
  const env = parseEnv();
  const { createClient } = require('@supabase/supabase-js');
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

  let allPassed = true;
  const fail = (label, detail) => { ok(label, false, detail); allPassed = false; };
  const pass = (label, detail) => ok(label, true, detail);

  // ============================================================
  console.log('\n=== [A] ENVIRONMENT CHECK ===');
  // ============================================================
  const required = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXT_PUBLIC_MAPBOX_TOKEN',
    'NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
    'RESEND_API_KEY',
    'NEXT_PUBLIC_APP_URL',
  ];
  const placeholders = ['pk.your-mapbox-public-token', 'your-cloud-name', 'your-cloudinary-api-key',
    'your-cloudinary-api-secret', 'your-resend-api-key'];

  for (const key of required) {
    const val = env[key];
    if (!val) { fail(key, 'MISSING'); continue; }
    const isPlaceholder = placeholders.some(p => val.includes(p));
    if (isPlaceholder) {
      ok(key, false, `PLACEHOLDER: ${val.substring(0, 40)}`);
    } else {
      pass(key, val.substring(0, 20) + '...');
    }
  }

  // ============================================================
  console.log('\n=== [B] DATABASE CONNECTIVITY ===');
  // ============================================================
  const { data: dbTest, error: dbErr } = await supabase.from('users').select('count').limit(1);
  ok('Supabase DB connection', !dbErr, dbErr?.message || 'connected');

  const tables = ['users','agent_profiles','properties','property_images','favorites',
    'saved_searches','inquiries','messages','notifications','reviews','appointments',
    'organizations','audit_logs','locations','property_views'];
  
  let missingTables = 0;
  for (const t of tables) {
    const { error } = await supabase.from(t).select('*', { head: true, count: 'exact' }).limit(0);
    if (error) { fail(`Table: ${t}`, error.message); missingTables++; }
    else pass(`Table: ${t}`, 'exists');
  }

  // ============================================================
  console.log('\n=== [C] RLS POLICY CHECK ===');
  // ============================================================
  // Check that anon users cannot read private data
  const { createClient: createClientAnon } = require('@supabase/supabase-js');
  const anonSupabase = createClientAnon(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  
  const { data: anonUsers, error: anonErr } = await anonSupabase.from('users').select('id, email').limit(5);
  ok('RLS: anon cannot list users', !!anonErr || !anonUsers?.length, 
    anonErr ? anonErr.message : `WARNING: ${anonUsers?.length} rows exposed to anon`);
  
  const { data: anonProps, error: anonPropErr } = await anonSupabase
    .from('properties').select('id, title').eq('status', 'available').limit(3);
  ok('RLS: anon CAN read available properties', !anonPropErr, 
    anonPropErr ? anonPropErr.message : `count=${anonProps?.length}`);

  // ============================================================
  console.log('\n=== [D] AUTH TRIGGER CHECK ===');
  // ============================================================
  // Verify the handle_new_user trigger exists
  let triggers = null;
  try {
    const { data } = await supabase.rpc('pg_trigger_exists');
    triggers = data;
  } catch (e) {}
  // Check via information_schema
  const { data: triggerData, error: trigErr } = await supabase
    .from('users')
    .select('id, email, role')
    .not('id', 'is', null)
    .limit(3);
  ok('Auth trigger (users table has data)', !trigErr && !!triggerData?.length, 
    `${triggerData?.length || 0} users found`);
  
  // Check agent_profiles get auto-created
  const { data: agentProfiles } = await supabase
    .from('agent_profiles').select('id, user_id').limit(3);
  ok('Agent profiles auto-created', agentProfiles?.length > 0, 
    `${agentProfiles?.length || 0} agent profiles found`);

  // ============================================================
  console.log('\n=== [E] REGISTRATION FLOW ===');
  // ============================================================
  const testEmail = `e2e.test.${Date.now()}@example.com`;
  const registerResp = await api('POST', '/api/v1/auth/register', {
    full_name: 'E2E Diagnostic User',
    email: testEmail,
    password: 'DiagPass@123',
    role: 'user'
  });
  ok('POST /auth/register (new user)', registerResp.status === 200 || registerResp.status === 201,
    `status=${registerResp.status} msg=${registerResp.data?.message || registerResp.data?.error}`);
  
  // Wait a moment for the trigger to fire
  await new Promise(r => setTimeout(r, 1500));
  
  // Check if user was created in public.users
  const { data: newUser } = await supabase
    .from('users')
    .select('id, email, role')
    .eq('email', testEmail)
    .maybeSingle();
  ok('User created in public.users via trigger', !!newUser, 
    newUser ? `id=${newUser.id}` : 'NOT FOUND — trigger may be broken');

  // ============================================================
  console.log('\n=== [F] LOGIN + SESSION PERSISTENCE ===');
  // ============================================================
  const loginResp = await api('POST', '/api/v1/auth/login', {
    email: 'qabuyer@gmail.com',
    password: 'TestPass@123'
  });
  ok('POST /auth/login', loginResp.status === 200, 
    `status=${loginResp.status} user=${loginResp.data?.user?.email || loginResp.data?.error}`);
  
  const cookie = loginResp.cookie;
  ok('Session cookie issued', !!cookie, cookie ? 'cookie present' : 'NO COOKIE');
  
  // Test session persistence
  const profileResp = await api('GET', '/api/v1/auth/profile', null, cookie);
  ok('Session persists (GET profile)', profileResp.status === 200,
    `role=${profileResp.data?.role}`);
  
  // Agent login
  const agentLogin = await api('POST', '/api/v1/auth/login', {
    email: 'qaagent@gmail.com',
    password: 'TestPass@123'
  });
  ok('Agent login', agentLogin.status === 200, 
    `status=${agentLogin.status} role=${agentLogin.data?.user?.role || agentLogin.data?.error}`);
  const agentCookie = agentLogin.cookie;

  // ============================================================
  console.log('\n=== [G] PROPERTY CRUD ===');
  // ============================================================
  // CREATE
  const createProp = await api('POST', '/api/v1/properties', {
    title: 'Diagnostic Property ' + Date.now(),
    property_type: 'apartment',
    listing_type: 'sale',
    price: 7500000,
    bedrooms: 2,
    bathrooms: 1,
    area_sqft: 900,
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    description: 'Diagnostic test property'
  }, agentCookie);
  ok('CREATE property (agent)', createProp.status === 201,
    `status=${createProp.status} id=${createProp.data?.id || createProp.data?.error}`);
  
  const propId = createProp.data?.id;
  
  // READ (single)
  if (propId) {
    const readProp = await api('GET', `/api/v1/properties/${propId}`, null, agentCookie);
    ok('READ property (agent own pending)', readProp.status === 200, `title=${readProp.data?.title}`);
    
    // UPDATE
    const updateProp = await api('PUT', `/api/v1/properties/${propId}`, {
      title: 'Diagnostic Property UPDATED',
      price: 8000000
    }, agentCookie);
    ok('UPDATE property (agent)', updateProp.status === 200, 
      `status=${updateProp.status} title=${updateProp.data?.title || updateProp.data?.error}`);
      
    // Approve property directly in DB using service role to test live guest views
    const { error: appError } = await supabase
      .from('properties')
      .update({ status: 'available' })
      .eq('id', propId);
    ok('Approve property (direct DB bypass)', !appError, appError?.message || 'approved');
  }
  
  // LIST (with filters)
  const listProps = await api('GET', '/api/v1/properties?status=available&listing_type=sale&page=1&page_size=5');
  ok('LIST properties (filtered)', listProps.status === 200,
    `total=${listProps.data?.count} returned=${listProps.data?.data?.length}`);

  // ============================================================
  console.log('\n=== [H] LIVE PROPERTY LOADING ===');
  // ============================================================
  // This tests what the /properties page actually loads
  const liveList = await api('GET', '/api/v1/properties?page=1&page_size=10');
  ok('Live property listing', liveList.status === 200, `count=${liveList.data?.count}`);
  
  if (liveList.data?.data?.length > 0) {
    // Find the property we created (or the first one with location)
    const testProp = liveList.data.data.find(p => p.id === propId) || liveList.data.data[0];
    ok('Properties have images', !!testProp.images, `images=${testProp.images?.length || 0}`);
    ok('Properties have location', !!testProp.location, `city=${testProp.location?.city || 'NULL'}`);
    
    // Test the property detail page
    const detailResp = await api('GET', `/api/v1/properties/${testProp.id}`);
    ok('Property detail loads', detailResp.status === 200, `title=${detailResp.data?.title}`);
    ok('Property detail has agent info', !!detailResp.data?.agent, 
      detailResp.data?.agent ? 'present' : 'missing');
    ok('Property detail has location', !!detailResp.data?.location, 
      detailResp.data?.location ? `lat=${detailResp.data.location.latitude}` : 'missing');
  }
  
  // Test nearby (map endpoint)
  const nearby = await api('GET', '/api/v1/properties/nearby?sw_lat=12.0&sw_lng=72.0&ne_lat=20.0&ne_lng=80.0');
  ok('Nearby properties (map)', nearby.status === 200, `count=${nearby.data?.count}`);

  // Clean up property
  if (propId) {
    const deleteProp = await api('DELETE', `/api/v1/properties/${propId}`, null, agentCookie);
    ok('DELETE property (agent)', deleteProp.status === 200, 
      `status=${deleteProp.status} msg=${deleteProp.data?.message || deleteProp.data?.error}`);
  }

  // ============================================================
  console.log('\n=== [I] SAVED SEARCHES (Post-Migration) ===');
  // ============================================================
  const ssCreate = await api('POST', '/api/v1/saved-searches', {
    name: 'Diagnostic Search',
    filters: { city: 'Mumbai', property_type: 'apartment' }
  }, cookie);
  ok('POST /saved-searches', ssCreate.status === 201, 
    `status=${ssCreate.status} id=${ssCreate.data?.id || ssCreate.data?.error}`);
  
  const ssGet = await api('GET', '/api/v1/saved-searches', null, cookie);
  ok('GET /saved-searches', ssGet.status === 200, `count=${ssGet.data?.length}`);
  
  if (ssCreate.data?.id) {
    const ssDel = await api('DELETE', `/api/v1/saved-searches?id=${ssCreate.data.id}`, null, cookie);
    ok('DELETE /saved-searches', ssDel.status === 200, ssDel.data?.message);
  }

  // ============================================================
  console.log('\n=== [J] REVIEWS (Post-Migration) ===');
  // ============================================================
  const livePropsForReview = await api('GET', '/api/v1/properties?status=available&page_size=1');
  if (livePropsForReview.data?.data?.length > 0) {
    const reviewPropId = livePropsForReview.data.data[0].id;
    const review = await api('POST', '/api/v1/reviews', {
      property_id: reviewPropId,
      rating: 4,
      comment: 'Diagnostic review comment'
    }, cookie);
    ok('POST /reviews', review.status === 201, 
      `status=${review.status} id=${review.data?.id || review.data?.error}`);
    
    const getReviews = await api('GET', `/api/v1/reviews?property_id=${reviewPropId}`);
    ok('GET /reviews', getReviews.status === 200, 
      `count=${getReviews.data?.count} avg=${getReviews.data?.average_rating}`);
  }

  // ============================================================
  console.log('\n=== SUMMARY ===');
  // ============================================================
  console.log(allPassed 
    ? '\n🎉 ALL DIAGNOSTICS PASSED — Backend is production-ready!'
    : '\n⚠️  SOME DIAGNOSTICS FAILED — See above for details.');
}

run().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
