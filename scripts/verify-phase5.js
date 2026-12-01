import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

const assert = (cond, msg) => {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const clearAndType = async (page, handle, text) => {
  await handle.evaluate((el) => {
    el.focus();
    el.select();
  });
  await page.keyboard.press('Backspace');
  if (text) {
    await handle.type(text);
  }
};

async function verifySqlMigrationsAndEnv() {
  console.log('\n--- 1. Auditing SQL Migrations, RLS, Storage Buckets, Seed & Env Docs ---');

  const requiredFiles = [
    'supabase/migrations/0001_initial_schema.sql',
    'supabase/migrations/0002_rls_and_security.sql',
    'supabase/migrations/0003_storage_buckets.sql',
    'supabase/seed.sql',
    '.env.example',
    '.gitignore',
    'docs/SUPABASE_SETUP.md',
  ];

  for (const rel of requiredFiles) {
    assert(fs.existsSync(path.resolve(rel)), `Missing required Phase 5 file: ${rel}`);
  }

  const schemaSql = fs.readFileSync('supabase/migrations/0001_initial_schema.sql', 'utf8');
  const requiredTables = [
    'profiles',
    'restaurants',
    'restaurant_members',
    'categories',
    'menu_items',
    'restaurant_tables',
    'customers',
    'orders',
    'order_items',
    'payments',
    'staff',
    'notifications',
    'inventory',
  ];
  for (const tbl of requiredTables) {
    assert(
      new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${tbl}\\b`).test(schemaSql),
      `0001_initial_schema.sql missing table: ${tbl}`
    );
  }
  assert(/NUMERIC\(10,2\)/.test(schemaSql), 'Missing NUMERIC(10,2) monetary types');

  const rlsSql = fs.readFileSync('supabase/migrations/0002_rls_and_security.sql', 'utf8');
  for (const tbl of requiredTables) {
    assert(
      rlsSql.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`),
      `0002_rls_and_security.sql missing ENABLE ROW LEVEL SECURITY for: ${tbl}`
    );
  }
  assert(
    !rlsSql.includes('USING (TRUE)'),
    'Found insecure permissive USING (TRUE) policy in 0002_rls_and_security.sql'
  );
  assert(
    rlsSql.includes('supabase_realtime ADD TABLE public.orders'),
    'Missing Realtime publication setup for orders'
  );
  assert(
    rlsSql.includes('place_customer_order') && rlsSql.includes('get_public_order_tracking'),
    'Missing secure guest ordering & token tracking RPCs'
  );

  const storageSql = fs.readFileSync('supabase/migrations/0003_storage_buckets.sql', 'utf8');
  for (const bucket of ['restaurant-logos', 'menu-images', 'restaurant-media']) {
    assert(storageSql.includes(`'${bucket}'`), `0003_storage_buckets.sql missing bucket: ${bucket}`);
  }

  const envExample = fs.readFileSync('.env.example', 'utf8');
  assert(
    envExample.includes('VITE_SUPABASE_URL=') && envExample.includes('VITE_SUPABASE_ANON_KEY='),
    '.env.example missing required VITE_SUPABASE_* variables'
  );

  // Confirm no service_role secret leaks in src/
  const walkSrc = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkSrc(full);
      else if (entry.name.endsWith('.js') || entry.name.endsWith('.jsx')) {
        const txt = fs.readFileSync(full, 'utf8');
        assert(
          !txt.includes('SUPABASE_SERVICE_ROLE_KEY'),
          `Forbidden secret identifier SUPABASE_SERVICE_ROLE_KEY referenced in ${full}`
        );
      }
    }
  };
  walkSrc('src');

  console.log('✓ All 13 tables, tenant RLS policies, storage buckets, Realtime SQL, and secret safety verified.');
}

async function runPhase5BrowserTests() {
  console.log('\n--- 2. Testing Auth UI (Login, Register, Forgot/Reset Password) & Cloud-Mode Guards ---');

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const dialogsTriggered = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.toString()));
    page.on('dialog', async (d) => {
      dialogsTriggered.push(d.message());
      await d.dismiss();
    });

    // A. Verify Login Page autofill attrs, Password visibility toggle, & Inline Password Reset
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0' });
    await sleep(400);

    const loginAttrs = await page.evaluate(() => {
      const email = document.querySelector('input[type="email"]');
      const pwd = document.querySelector('input[name="password"]');
      const showBtn = document.querySelector('button[aria-label*="password" i]');
      return {
        emailAuto: email?.getAttribute('autocomplete'),
        pwdAuto: pwd?.getAttribute('autocomplete'),
        hasShowToggle: Boolean(showBtn),
      };
    });
    assert(loginAttrs.emailAuto === 'username', 'Login email missing autocomplete="username"');
    assert(loginAttrs.pwdAuto === 'current-password', 'Login password missing autocomplete="current-password"');
    assert(loginAttrs.hasShowToggle, 'Missing show/hide password button');

    // Toggle show password
    await page.click('button[aria-label="Show password"]');
    const pwdTypeToggled = await page.evaluate(
      () => document.querySelector('input[name="password"]')?.getAttribute('type')
    );
    assert(pwdTypeToggled === 'text', 'Show password toggle did not reveal password');

    // Open Forgot password inline panel (must NOT fire native alert())
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Forgot password?')
      );
      btn.click();
    });
    await sleep(250);
    const resetHeading = await page.evaluate(() =>
      document.body.textContent.includes('Reset Password')
    );
    assert(resetHeading, 'Forgot password did not open inline Reset Password view');

    const resetEmailInput = await page.$('form input[type="email"]');
    await clearAndType(page, resetEmailInput, 'owner@testvenue.com');
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button[type="submit"]')).find((b) =>
        b.textContent.includes('Send Reset Link')
      );
      btn.click();
    });
    await sleep(450);
    const resetDispatched = await page.evaluate(() =>
      document.body.textContent.includes('owner@testvenue.com')
    );
    assert(resetDispatched, 'Password reset feedback banner did not display');
    assert(dialogsTriggered.length === 0, 'Forgot password still triggered browser alert()');

    // B. Test /reset-password route
    await page.goto(`${BASE_URL}/reset-password`, { waitUntil: 'networkidle0' });
    await sleep(350);
    const hasResetRoute = await page.evaluate(() =>
      document.body.textContent.includes('Set New Password')
    );
    assert(hasResetRoute, '/reset-password route failed to render');
    const newPwdInput = await page.$('input[name="newPassword"]');
    assert(
      (await newPwdInput.evaluate((el) => el.getAttribute('autocomplete'))) === 'new-password',
      '/reset-password input missing autocomplete="new-password"'
    );
    await newPwdInput.type('newSecurePass123');
    await page.click('button[type="submit"]');
    await sleep(450);
    assert(
      await page.evaluate(() => document.body.textContent.includes('Password updated cleanly!')),
      'Reset password update did not confirm success'
    );

    // C. Test Register Page onboarding flow
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle0' });
    await sleep(400);
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => window.location.pathname === '/dashboard', { timeout: 5000 });

    // D. Test Admin Settings logo uploader & Supabase migration reference + Role Permissions
    await page.goto(`${BASE_URL}/dashboard/settings`, { waitUntil: 'networkidle0' });
    await sleep(450);
    const settingsText = await page.evaluate(() => document.body.textContent);
    assert(settingsText.includes('Restaurant Logo'), 'AdminSettings missing Restaurant Logo uploader');
    assert(settingsText.includes('.env.local'), 'AdminSettings missing .env.local setup note');

    // Switch role to Kitchen via demo switcher & confirm role-restricted route guard blocks /dashboard/payments
    await page.evaluate(() => {
      const profileBtn = Array.from(document.querySelectorAll('header button')).find((b) =>
        b.textContent.trim().length > 0 && b.querySelector('div.rounded-xl')
      );
      if (profileBtn) profileBtn.click();
    });
    await sleep(250);
    await page.evaluate(() => {
      const kitchenBtn = Array.from(document.querySelectorAll('header button')).find(
        (b) => b.textContent.trim().toLowerCase() === 'kitchen'
      );
      if (kitchenBtn) kitchenBtn.click();
    });
    await sleep(300);

    // Attempt direct navigation to restricted management route /dashboard/payments as kitchen role
    await page.goto(`${BASE_URL}/dashboard/payments`, { waitUntil: 'networkidle0' });
    await sleep(400);
    const redirectedFromRestricted = await page.evaluate(
      () => !window.location.pathname.includes('/payments')
    );
    assert(
      redirectedFromRestricted,
      'Role guard failed: kitchen role should be redirected away from /dashboard/payments'
    );

    // Restore owner role & test logout redirect cleanly
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle0' });
    await sleep(300);
    await page.evaluate(() => {
      const profileBtn = Array.from(document.querySelectorAll('header button')).find((b) =>
        b.textContent.trim().length > 0 && b.querySelector('div.rounded-xl')
      );
      if (profileBtn) profileBtn.click();
    });
    await sleep(250);
    await page.evaluate(() => {
      const ownerBtn = Array.from(document.querySelectorAll('header button')).find(
        (b) => b.textContent.trim().toLowerCase() === 'owner'
      );
      if (ownerBtn) ownerBtn.click();
    });
    await sleep(200);
    await page.evaluate(() => {
      const profileBtn = Array.from(document.querySelectorAll('header button')).find((b) =>
        b.textContent.trim().length > 0 && b.querySelector('div.rounded-xl')
      );
      if (profileBtn) profileBtn.click();
    });
    await sleep(200);
    await page.evaluate(() => {
      const signOutBtn = Array.from(document.querySelectorAll('header button')).find((b) =>
        b.textContent.includes('Sign Out')
      );
      if (signOutBtn) signOutBtn.click();
    });
    await page.waitForFunction(() => window.location.pathname === '/login', { timeout: 5000 });
    console.log('✓ Auth UI, Password Reset, RBAC route guards, Settings Logo UI & Sign Out verified.');

    // E. Verify Service Tenant Isolation & Realtime Cleanup Contracts via Module Audit
    console.log('\n--- 3. Verifying Service Tenant Isolation & Realtime Unsubscribe Contracts ---');
    const serviceAudit = await page.evaluate(async () => {
      const { orderSubscriptionService } = await import('/src/services/orderSubscriptionService.js');
      const { normalizeUserRole } = await import('/src/context/AuthContext.jsx');
      const syncInfo = orderSubscriptionService.getSyncInfo();
      return {
        syncInfo,
        roleMapManager: normalizeUserRole('manager') === 'admin',
        roleMapKitchen: normalizeUserRole('kitchen') === 'kitchen_staff',
        hasRealtimeSubscribe: typeof orderSubscriptionService.subscribeRestaurantRealtime === 'function',
        hasSingleOrderRealtime: typeof orderSubscriptionService.subscribeSingleOrderRealtime === 'function',
      };
    });
    assert(serviceAudit.roleMapManager && serviceAudit.roleMapKitchen, 'Role normalization check failed');
    assert(
      serviceAudit.hasRealtimeSubscribe && serviceAudit.hasSingleOrderRealtime,
      'Missing Supabase Realtime subscription methods on orderSubscriptionService'
    );
    assert(serviceAudit.syncInfo.isRealtimeBackend === false, 'Expected demo sync mode when .env.local absent');

    // Static check that Supabase queries enforce restaurant_id isolation & storage cleans up channels
    for (const svcFile of [
      'src/services/menuService.js',
      'src/services/customerService.js',
      'src/services/staffService.js',
      'src/services/paymentService.js',
      'src/services/inventoryService.js',
      'src/services/orderService.js',
    ]) {
      const code = fs.readFileSync(svcFile, 'utf8');
      assert(code.includes("'restaurant_id'"), `${svcFile} missing explicit restaurant_id scoping`);
    }
    const subCode = fs.readFileSync('src/services/orderSubscriptionService.js', 'utf8');
    assert(subCode.includes('supabase.removeChannel(channel)'), 'Realtime cleanup missing removeChannel');
    console.log('✓ Multi-tenant restaurant_id scoping and Realtime cleanup contracts verified.');

    assert(consoleErrors.length === 0, `Console errors detected: ${consoleErrors.join('; ')}`);
    assert(pageErrors.length === 0, `Page errors detected: ${pageErrors.join('; ')}`);

    console.log('\n✅ PHASE 5 CODEBASE, SECURITY, AUTH UI & SERVICE VERIFICATION PASSED!');
    console.log(
      'ℹ️  Note: Live Supabase Cloud E2E tests against external PostgreSQL require populating .env.local and executing supabase/migrations/*.sql per docs/SUPABASE_SETUP.md.'
    );
  } finally {
    await browser.close();
  }
}

async function main() {
  console.log('🚀 Starting RestaurantOS Phase 5 Supabase Integration & Security Verification...');
  await verifySqlMigrationsAndEnv();
  await runPhase5BrowserTests();
}

main().catch((err) => {
  console.error('\n❌ PHASE 5 VERIFICATION FAILED:', err);
  process.exit(1);
});
