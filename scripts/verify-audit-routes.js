import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const SCREENSHOT_DIR =
  '/Users/jayeshmehra547/.gemini/antigravity/brain/0122115e-d731-4005-87ba-eb879464297e/scratch/audit-screenshots';

const assert = (cond, msg) => {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const EXPECTED_SIDEBAR_ROUTES = [
  {
    navLabel: 'Overview',
    path: '/dashboard',
    heading: 'Executive Restaurant Dashboard',
    mustContain: ['Total Revenue', 'Total Orders', 'Active Orders', 'Recent Live Orders'],
    forbidKds: true,
    screenshot: '01-dashboard-overview.png',
  },
  {
    navLabel: 'Orders',
    path: '/dashboard/orders',
    heading: 'Live Order Management',
    mustContain: ['All Orders', 'Pending', 'Completed'],
    forbidKds: true,
    screenshot: '02-dashboard-orders.png',
  },
  {
    navLabel: 'Menu Management',
    path: '/dashboard/menu',
    heading: 'Menu Management & Catalog',
    mustContain: ['Add Food Item', 'Available'],
    forbidKds: true,
    screenshot: '03-dashboard-menu.png',
  },
  {
    navLabel: 'Kitchen',
    path: '/dashboard/kitchen',
    heading: 'Kitchen Queue & Display Monitor',
    mustContain: ['Open Fullscreen KDS'],
    forbidKds: false,
    screenshot: '04-dashboard-kitchen.png',
  },
  {
    navLabel: 'Customers',
    path: '/dashboard/customers',
    heading: 'Customer Relationship Management (CRM)',
    mustContain: ['Total Spending', 'Customer History'],
    forbidKds: true,
    screenshot: '05-dashboard-customers.png',
  },
  {
    navLabel: 'Payments',
    path: '/dashboard/payments',
    heading: 'Payment Management & Transactions',
    mustContain: ['Total Settled Volume', 'Refunds Processed', 'UPI'],
    forbidKds: true,
    screenshot: '06-dashboard-payments.png',
  },
  {
    navLabel: 'Analytics',
    path: '/dashboard/analytics',
    heading: 'Sales & Operational Analytics',
    mustContain: ['1. Revenue Overview & Net Margin', '2. Weekly Sales vs Target'],
    forbidKds: true,
    screenshot: '07-dashboard-analytics.png',
  },
  {
    navLabel: 'Staff',
    path: '/dashboard/staff',
    heading: 'Staff & Role Management',
    mustContain: ['Access Role:', 'Chef Alessandro Rossi'],
    forbidKds: true,
    screenshot: '08-dashboard-staff.png',
  },
  {
    navLabel: 'AI Automation',
    path: '/dashboard/automation',
    heading: 'AI Automation & Culinary Intelligence',
    mustContain: ['Launch AI Copilot Console', 'Low Stock Alert'],
    forbidKds: true,
    screenshot: '09-dashboard-automation.png',
  },
  {
    navLabel: 'Settings',
    path: '/dashboard/settings',
    heading: 'Store Profile & System Settings',
    mustContain: ['Branding & Identity', 'Taxes & Automated Service Fees'],
    forbidKds: true,
    screenshot: '10-dashboard-settings.png',
  },
];

async function runAuditTests() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  console.log(`🚀 Starting Complete Routing, Layout & Regression Audit on ${BASE_URL}...`);

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.toString()));
    page.on('requestfailed', (req) => {
      failedRequests.push(`${req.url()} (${req.failure()?.errorText})`);
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. Desktop Sidebar Click Walkthrough Across All 10 Dashboard Routes
    console.log('\n--- 1. Testing All 10 Dashboard Sections via Real Sidebar Navigation (1440x900) ---');
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle0' });
    await sleep(450);

    for (const step of EXPECTED_SIDEBAR_ROUTES) {
      await page.evaluate((label) => {
        const links = Array.from(document.querySelectorAll('aside a'));
        const target = links.find((a) => {
          const span = a.querySelector('span');
          return (span?.textContent || a.textContent).trim() === label;
        });
        if (target) target.click();
      }, step.navLabel);

      await page.waitForFunction(
        (expectedPath) => window.location.pathname === expectedPath,
        { timeout: 4000 },
        step.path
      );
      await sleep(260);

      const snapshot = await page.evaluate(() => {
        const activeLinks = Array.from(
          document.querySelectorAll('aside a[aria-current="page"]')
        ).map((a) => (a.querySelector('span')?.textContent || a.textContent).trim());

        const h2List = Array.from(document.querySelectorAll('main h1, main h2')).map((h) =>
          h.textContent.trim()
        );
        return {
          pathname: window.location.pathname,
          title: document.title,
          activeLinks,
          h2List,
          bodyText: document.body.textContent,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
        };
      });

      assert(
        snapshot.pathname === step.path,
        `Path mismatch for ${step.navLabel}: got ${snapshot.pathname}`
      );
      assert(
        snapshot.activeLinks.length === 1 && snapshot.activeLinks[0] === step.navLabel,
        `Active sidebar link mismatch on ${step.path}: ${JSON.stringify(snapshot.activeLinks)}`
      );
      assert(
        snapshot.h2List.includes(step.heading),
        `Missing heading "${step.heading}" on ${step.path}. Found: ${JSON.stringify(snapshot.h2List)}`
      );
      for (const expectedText of step.mustContain) {
        assert(
          snapshot.bodyText.includes(expectedText),
          `Missing expected content "${expectedText}" on ${step.path}`
        );
      }
      if (step.forbidKds) {
        assert(
          !snapshot.bodyText.includes('KITCHEN DISPLAY SYSTEM (KDS)') &&
            !snapshot.bodyText.includes('Kitchen Queue & Display Monitor'),
          `Unexpected Kitchen content found on ${step.path}`
        );
      }
      assert(!snapshot.overflow, `Desktop horizontal overflow on ${step.path}`);

      await page.screenshot({ path: path.join(SCREENSHOT_DIR, step.screenshot) });
      console.log(`✓ ${step.path} (${step.navLabel}) -> "${step.heading}" [active: ${snapshot.activeLinks[0]}]`);
    }

    // 2. Test Public Customer Ordering (/order/aura-dining) & Dedicated KDS (/kitchen) & Legacy QR Redirect
    console.log('\n--- 2. Testing Customer Ordering (/order/aura-dining), QR Hash Redirect, & Dedicated KDS (/kitchen) ---');
    await page.goto(`${BASE_URL}/order/aura-dining`, { waitUntil: 'networkidle0' });
    await sleep(450);
    const customerSnap = await page.evaluate(() => ({
      pathname: window.location.pathname,
      h1: document.querySelector('h1')?.textContent.trim(),
      body: document.body.textContent,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
    }));
    assert(customerSnap.pathname === '/order/aura-dining', 'Unexpected customer route redirect');
    assert(
      customerSnap.h1?.includes('AURA Dining'),
      `Customer menu heading wrong: "${customerSnap.h1}"`
    );
    assert(
      customerSnap.body.includes('Featured Signature Dishes') &&
        !customerSnap.body.includes('KITCHEN DISPLAY SYSTEM') &&
        !customerSnap.body.includes('Executive Restaurant Dashboard'),
      'Customer ordering rendered wrong page content'
    );
    assert(!customerSnap.overflow, 'Desktop overflow on /order/aura-dining');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11-customer-ordering.png') });
    console.log(`✓ /order/aura-dining -> "${customerSnap.h1}" verified.`);

    // Legacy `/#table-07` hash QR check
    await page.goto(`${BASE_URL}/#table-07`, { waitUntil: 'networkidle0' });
    await sleep(400);
    const qrRedirectCheck = await page.evaluate(() => ({
      href: window.location.href,
      text: document.body.textContent,
    }));
    assert(
      qrRedirectCheck.href.includes('/order/aura-dining') &&
        qrRedirectCheck.text.includes('Table #07'),
      `Legacy QR hash redirect failed: ${qrRedirectCheck.href}`
    );
    console.log('✓ Legacy QR hash `/#table-07` cleanly routed to /order/aura-dining?table=07.');

    // Dedicated Kitchen Display (/kitchen)
    await page.goto(`${BASE_URL}/kitchen`, { waitUntil: 'networkidle0' });
    await sleep(450);
    const kitchenSnap = await page.evaluate(() => ({
      pathname: window.location.pathname,
      h1: document.querySelector('h1')?.textContent.trim(),
      cols: document.querySelectorAll('section[aria-label*="column"]').length,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
    }));
    assert(
      kitchenSnap.pathname === '/kitchen' &&
        kitchenSnap.h1?.includes('KITCHEN DISPLAY SYSTEM') &&
        kitchenSnap.cols === 4,
      `KDS screen invalid: ${JSON.stringify(kitchenSnap)}`
    );
    assert(!kitchenSnap.overflow, 'Desktop overflow on /kitchen');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12-kitchen-display.png') });
    console.log('✓ /kitchen -> Dedicated 4-column KDS verified.');

    // 3. Verify Demo Kitchen Role Safeguard Never Silently Hijacks Admin Payments to /kitchen
    console.log('\n--- 3. Verifying Demo Kitchen Role Cannot Hijack /dashboard/payments into /kitchen ---');
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle0' });
    await sleep(300);
    await page.evaluate(() => {
      const profileBtn = Array.from(document.querySelectorAll('header button')).find(
        (b) => b.querySelector('div.rounded-xl') && b.textContent.trim().length > 0
      );
      if (profileBtn) profileBtn.click();
    });
    await sleep(200);
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('header button')).find(
        (b) => b.textContent.trim().toLowerCase() === 'kitchen'
      );
      if (btn) btn.click();
    });
    await sleep(250);

    // Attempt visiting /dashboard/payments as kitchen -> must NOT redirect to /kitchen (KitchenDisplay)
    await page.goto(`${BASE_URL}/dashboard/payments`, { waitUntil: 'networkidle0' });
    await sleep(350);
    const guardSnap = await page.evaluate(() => ({
      pathname: window.location.pathname,
      hasSwitchBanner: document.body.textContent.includes('Demo Kitchen Role Active'),
      leakedFullKds: document.body.textContent.includes('KITCHEN DISPLAY SYSTEM (KDS)'),
    }));
    assert(
      guardSnap.pathname === '/dashboard' && !guardSnap.leakedFullKds && guardSnap.hasSwitchBanner,
      `Kitchen role safeguard misbehaved: ${JSON.stringify(guardSnap)}`
    );

    // Click 1-click Switch to Owner banner, then click Payments in sidebar -> must show Payments!
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('main button')).find((b) =>
        b.textContent.includes('Switch to Owner')
      );
      if (btn) btn.click();
    });
    await sleep(250);
    await page.evaluate(() => {
      const link = Array.from(document.querySelectorAll('aside a')).find((a) =>
        a.textContent.trim().startsWith('Payments')
      );
      if (link) link.click();
    });
    await sleep(300);
    const restoredPayments = await page.evaluate(
      () =>
        window.location.pathname === '/dashboard/payments' &&
        document.body.textContent.includes('Payment Management & Transactions')
    );
    assert(restoredPayments, 'Switching back to Owner and clicking Payments failed');
    console.log('✓ Demo Kitchen Role safeguard + 1-click Switch to Owner -> Payments verified.');

    // 4. Mobile Responsive Navigation Drawer Walkthrough (390x844)
    console.log('\n--- 4. Testing Mobile Sidebar Drawer & Responsive Layouts (390x844) ---');
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle0' });
    await sleep(350);

    for (const mobileCheck of [
      { label: 'Payments', path: '/dashboard/payments', heading: 'Payment Management & Transactions' },
      { label: 'Menu Management', path: '/dashboard/menu', heading: 'Menu Management & Catalog' },
      { label: 'Overview', path: '/dashboard', heading: 'Executive Restaurant Dashboard' },
    ]) {
      await page.click('button[aria-label="Toggle navigation menu"]');
      await sleep(200);
      await page.evaluate((lbl) => {
        const link = Array.from(document.querySelectorAll('aside a')).find(
          (a) => (a.querySelector('span')?.textContent || a.textContent).trim() === lbl
        );
        if (link) link.click();
      }, mobileCheck.label);
      await sleep(350);
      const mobSnap = await page.evaluate(() => ({
        pathname: window.location.pathname,
        h2: document.querySelector('main h1, main h2')?.textContent.trim(),
        overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
      }));
      assert(
        mobSnap.pathname === mobileCheck.path && mobSnap.h2 === mobileCheck.heading,
        `Mobile nav failed for ${mobileCheck.label}: ${JSON.stringify(mobSnap)}`
      );
      assert(!mobSnap.overflow, `Mobile horizontal overflow on ${mobileCheck.path}`);
    }

    await page.goto(`${BASE_URL}/order/aura-dining`, { waitUntil: 'networkidle0' });
    await sleep(350);
    assert(
      !(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2)),
      'Mobile horizontal overflow on /order/aura-dining'
    );

    await page.goto(`${BASE_URL}/kitchen`, { waitUntil: 'networkidle0' });
    await sleep(350);
    assert(
      !(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2)),
      'Mobile horizontal overflow on /kitchen'
    );
    console.log('✓ Mobile drawer navigation & responsive layouts verified with 0 horizontal overflow.');

    assert(consoleErrors.length === 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert(pageErrors.length === 0, `Page errors: ${pageErrors.join('; ')}`);
    assert(failedRequests.length === 0, `Failed network requests: ${failedRequests.join('; ')}`);

    console.log('\n🎉 ALL 12 ROUTES, SIDEBAR NAVIGATION, ROLE GUARDS, MOBILE DRAWER & SCREENSHOTS VERIFIED CLEANLY!');
  } finally {
    await browser.close();
  }
}

runAuditTests().catch((err) => {
  console.error('\n❌ AUDIT SUITE FAILED:', err);
  process.exit(1);
});
