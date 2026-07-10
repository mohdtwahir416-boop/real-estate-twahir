/**
 * E2E API Test Suite for Twahir Backend
 * Tests the complete user journey via API calls.
 * Run: node scratch/e2e-api-test.js
 */

const BASE_URL = 'http://localhost:3000';

let buyerCookie = '';
let agentCookie = '';
let testPropertyId = '';

async function apiCall(method, path, body, cookie) {
  const opts = {
    method,
    headers: { 
      'Content-Type': 'application/json',
    },
  };
  if (cookie) opts.headers['Cookie'] = cookie;
  if (body) opts.body = JSON.stringify(body);
  
  const resp = await fetch(BASE_URL + path, opts);
  const setCookie = resp.headers.get('set-cookie');
  const data = await resp.json().catch(() => null);
  return { status: resp.status, data, cookie: setCookie };
}

function log(label, ok, detail) {
  const icon = ok ? '✅' : '❌';
  console.log(`${icon} ${label}${detail ? ': ' + detail : ''}`);
}

async function runTests() {
  console.log('=' .repeat(60));
  console.log('Twahir Backend E2E API Test Suite');
  console.log('='.repeat(60));
  
  // ── 1. HEALTH CHECK ────────────────────────────────────────────────────────
  console.log('\n[1] Health Check');
  const health = await apiCall('GET', '/api/v1/health');
  log('Health endpoint', health.status === 200, JSON.stringify(health.data));
  
  // ── 2. AUTHENTICATION ──────────────────────────────────────────────────────
  console.log('\n[2] Authentication');
  
  // Login as buyer
  const buyerLogin = await apiCall('POST', '/api/v1/auth/login', {
    email: 'qabuyer@gmail.com',
    password: 'TestPass@123'
  });
  log('Buyer Login', buyerLogin.status === 200, `status=${buyerLogin.status}`);
  if (buyerLogin.cookie) buyerCookie = buyerLogin.cookie;
  if (buyerLogin.status !== 200) {
    log('Buyer login data', false, JSON.stringify(buyerLogin.data));
  }
  
  // Login as agent
  const agentLogin = await apiCall('POST', '/api/v1/auth/login', {
    email: 'qaagent@gmail.com',
    password: 'TestPass@123'
  });
  log('Agent Login', agentLogin.status === 200, `status=${agentLogin.status}`);
  if (agentLogin.cookie) agentCookie = agentLogin.cookie;
  if (agentLogin.status !== 200) {
    log('Agent login data', false, JSON.stringify(agentLogin.data));
  }
  
  // ── 3. PROFILE ────────────────────────────────────────────────────────────
  console.log('\n[3] User Profile');
  
  const buyerProfile = await apiCall('GET', '/api/v1/auth/profile', null, buyerCookie);
  log('Buyer Profile GET', buyerProfile.status === 200, `role=${buyerProfile.data?.role}`);
  
  const agentProfile = await apiCall('GET', '/api/v1/auth/profile', null, agentCookie);
  log('Agent Profile GET', agentProfile.status === 200, `role=${agentProfile.data?.role}`);
  
  // Profile update
  const profileUpdate = await apiCall('PUT', '/api/v1/auth/profile', {
    full_name: 'QA Test Buyer Updated',
    phone: '+91 9000000001'
  }, buyerCookie);
  log('Buyer Profile PUT', profileUpdate.status === 200, profileUpdate.data?.message);
  
  // ── 4. PROPERTIES ─────────────────────────────────────────────────────────
  console.log('\n[4] Properties');
  
  // List properties (public)
  const propList = await apiCall('GET', '/api/v1/properties?page=1&page_size=5');
  log('GET /properties (public)', propList.status === 200, `count=${propList.data?.count}`);
  
  // Get existing property if any
  if (propList.data?.data?.length > 0) {
    testPropertyId = propList.data.data[0].id;
    const singleProp = await apiCall('GET', `/api/v1/properties/${testPropertyId}`);
    log('GET /properties/:id', singleProp.status === 200, `title=${singleProp.data?.title}`);
  }
  
  // Create property as agent
  const createProp = await apiCall('POST', '/api/v1/properties', {
    title: 'E2E Test Property - 3BHK Apartment',
    property_type: 'apartment',
    listing_type: 'sale',
    price: 5000000,
    bedrooms: 3,
    bathrooms: 2,
    area_sqft: 1200,
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
    description: 'This is a test property created by the E2E test suite.'
  }, agentCookie);
  log('POST /properties (agent)', [200, 201].includes(createProp.status), `status=${createProp.status} id=${createProp.data?.id}`);
  if (createProp.data?.id) testPropertyId = createProp.data.id;
  
  // ── 5. FAVORITES ──────────────────────────────────────────────────────────
  console.log('\n[5] Favorites');
  
  if (testPropertyId) {
    const addFav = await apiCall('POST', '/api/v1/favorites', { property_id: testPropertyId }, buyerCookie);
    log('POST /favorites', [200, 201].includes(addFav.status), `status=${addFav.status}`);
    
    const getFavs = await apiCall('GET', '/api/v1/favorites', null, buyerCookie);
    log('GET /favorites', getFavs.status === 200, `count=${getFavs.data?.length}`);
    
    const delFav = await apiCall('DELETE', '/api/v1/favorites', { property_id: testPropertyId }, buyerCookie);
    log('DELETE /favorites', delFav.status === 200, delFav.data?.message);
  }
  
  // ── 6. INQUIRIES ─────────────────────────────────────────────────────────
  console.log('\n[6] Inquiries');
  
  // Need an available property for inquiry
  const availProps = await apiCall('GET', '/api/v1/properties?status=available&page_size=1');
  if (availProps.data?.data?.length > 0) {
    const availPropId = availProps.data.data[0].id;
    
    const inquiry = await apiCall('POST', '/api/v1/inquiries', {
      property_id: availPropId,
      message: 'This is an E2E test inquiry. I am interested in this property.'
    }, buyerCookie);
    log('POST /inquiries', [200, 201].includes(inquiry.status), `status=${inquiry.status} id=${inquiry.data?.id}`);
    
    const getInquiries = await apiCall('GET', '/api/v1/inquiries', null, buyerCookie);
    log('GET /inquiries (buyer)', getInquiries.status === 200, `count=${getInquiries.data?.length}`);
    
    const agentInquiries = await apiCall('GET', '/api/v1/inquiries', null, agentCookie);
    log('GET /inquiries (agent)', agentInquiries.status === 200, `count=${agentInquiries.data?.length}`);
  } else {
    log('Inquiries test', false, 'No available properties found to test inquiry');
  }
  
  // ── 7. NOTIFICATIONS ─────────────────────────────────────────────────────
  console.log('\n[7] Notifications');
  
  const notifications = await apiCall('GET', '/api/v1/notifications', null, buyerCookie);
  log('GET /notifications', notifications.status === 200, `count=${notifications.data?.count} unread=${notifications.data?.unread_count}`);
  
  // ── 8. SAVED SEARCHES ────────────────────────────────────────────────────
  console.log('\n[8] Saved Searches');
  
  const savedSearch = await apiCall('POST', '/api/v1/saved-searches', {
    name: 'Bangalore Apartments',
    filters: { city: 'Bangalore', property_type: 'apartment', max_price: 10000000 }
  }, buyerCookie);
  log('POST /saved-searches', [200, 201].includes(savedSearch.status), `status=${savedSearch.status} (note: 404 = migration needed)`);
  
  const getSavedSearches = await apiCall('GET', '/api/v1/saved-searches', null, buyerCookie);
  log('GET /saved-searches', getSavedSearches.status === 200, `count=${getSavedSearches.data?.length}`);
  
  // ── 9. ADMIN APIS ────────────────────────────────────────────────────────
  console.log('\n[9] Admin APIs (buyer attempting - should fail with 403)');
  
  const adminAnalytics = await apiCall('GET', '/api/v1/admin/analytics', null, buyerCookie);
  log('GET /admin/analytics (buyer=403 expected)', adminAnalytics.status === 403, `status=${adminAnalytics.status}`);
  
  // ── 10. GEOCODING ────────────────────────────────────────────────────────
  console.log('\n[10] Geocoding');
  
  const geocode = await apiCall('GET', '/api/v1/geocoding?q=Bangalore%2C%20Karnataka');
  log('GET /geocoding', [200, 404].includes(geocode.status), `status=${geocode.status}`);
  
  // ── 11. AGENT DASHBOARD API ──────────────────────────────────────────────
  console.log('\n[11] Agent Dashboard API');
  
  const agentDash = await apiCall('GET', '/api/v1/agent/dashboard', null, agentCookie);
  log('GET /agent/dashboard', agentDash.status === 200, `total_properties=${agentDash.data?.stats?.total_properties}`);
  
  // ── 12. BUYER DASHBOARD API ──────────────────────────────────────────────
  console.log('\n[12] Buyer Dashboard API');
  
  const buyerDash = await apiCall('GET', '/api/v1/buyer/dashboard', null, buyerCookie);
  log('GET /buyer/dashboard', buyerDash.status === 200, `total_favorites=${buyerDash.data?.stats?.total_favorites}`);
  
  // ── 13. LOGOUT ───────────────────────────────────────────────────────────
  console.log('\n[13] Logout');
  
  const logout = await apiCall('POST', '/api/v1/auth/logout', null, buyerCookie);
  log('POST /logout', [200, 302].includes(logout.status), `status=${logout.status}`);
  
  // ── 14. PROTECTED ROUTE AFTER LOGOUT ────────────────────────────────────
  console.log('\n[14] Protected Route Guard After Logout');
  
  const protectedAfterLogout = await apiCall('GET', '/api/v1/auth/profile', null, buyerCookie);
  log('Profile after logout (401 expected)', protectedAfterLogout.status === 401, `status=${protectedAfterLogout.status}`);
  
  // ── RATE LIMITING TEST ───────────────────────────────────────────────────
  console.log('\n[15] Rate Limiting (login - should 429 after 10 attempts)');
  
  let lastStatus = 0;
  for (let i = 0; i < 11; i++) {
    const r = await apiCall('POST', '/api/v1/auth/login', { email: 'test@test.com', password: 'wrongpass' });
    lastStatus = r.status;
  }
  log('Rate limit triggered (429 expected)', lastStatus === 429, `last_status=${lastStatus}`);
  
  console.log('\n' + '='.repeat(60));
  console.log('E2E API Tests Complete!');
  console.log('='.repeat(60));
}

runTests().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
