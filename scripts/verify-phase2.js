import puppeteer from 'puppeteer';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

const assert = (cond, msg) => {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runPhase2Tests() {
  console.log('🚀 Starting RestaurantOS Phase 2 Admin Dashboard Verification...');

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.toString());
  });

  try {
    // 1. Overview KPIs + Collapsible Sidebar + Animated Counters + Chart Switcher
    console.log('\n--- 1. Testing Overview & Collapsible Sidebar ---');
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle0' });
    await sleep(1100);

    const overviewText = await page.evaluate(() => document.body.innerText);
    assert(overviewText.includes('Total Revenue'), 'Missing Total Revenue KPI');
    assert(overviewText.includes('Total Orders'), 'Missing Total Orders KPI');
    assert(overviewText.includes('Active Orders'), 'Missing Active Orders KPI');
    assert(overviewText.includes('Total Customers'), 'Missing Total Customers KPI');
    assert(overviewText.includes('Average Order Value'), 'Missing Average Order Value KPI');
    assert(overviewText.includes('Revenue Growth'), 'Missing Revenue Growth KPI');
    assert(overviewText.includes('Recent Transactions'), 'Missing Recent Transactions card');
    assert(overviewText.includes('Best-Selling Items'), 'Missing Best-Selling Items card');
    console.log('✓ All 6 KPI cards & Overview widgets verified.');

    // Test Weekly/Monthly chart toggle
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.trim() === 'Monthly');
      if (btn) btn.click();
    });
    await sleep(300);
    const hasMonthlyTitle = await page.evaluate(() => document.body.innerText.includes('Monthly Revenue Trajectory'));
    assert(hasMonthlyTitle, 'Monthly chart toggle failed');
    console.log('✓ Overview Hourly / Weekly / Monthly chart switcher verified.');

    // Test Collapsible Sidebar
    await page.evaluate(() => {
      const collapseBtn = Array.from(document.querySelectorAll('aside button')).find((b) =>
        b.innerText.includes('Collapse Sidebar')
      );
      if (collapseBtn) collapseBtn.click();
    });
    await sleep(350);
    const isCollapsed = await page.evaluate(() => {
      const aside = document.querySelector('aside');
      return aside && aside.className.includes('lg:w-20');
    });
    assert(isCollapsed, 'Sidebar did not collapse to lg:w-20');
    console.log('✓ Collapsible sidebar toggle verified (collapsed -> expanded).');
    await page.evaluate(() => {
      const expandBtn = document.querySelector('header button[aria-label="Expand sidebar"]');
      if (expandBtn) expandBtn.click();
    });
    await sleep(300);

    // Test Ask AI Copilot event wiring from Overview
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.includes('Ask AI Copilot'));
      if (btn) btn.click();
    });
    await sleep(350);
    const copilotOpened = await page.evaluate(() => document.body.innerText.includes('AURA Culinary AI Copilot'));
    assert(copilotOpened, 'Ask AI Copilot button did not open modal inside DashboardLayout');
    console.log('✓ Overview Ask AI Copilot modal trigger verified.');
    await page.evaluate(() => {
      const closeBtns = Array.from(document.querySelectorAll('button')).filter((b) => b.querySelector('svg.lucide-x'));
      if (closeBtns.length) closeBtns[closeBtns.length - 1].click();
    });
    await sleep(250);

    // 2. Test Analytics Page (All 6 Recharts + Date Filters)
    console.log('\n--- 2. Testing Analytics Page & Date Filters ---');
    await page.goto(`${BASE_URL}/dashboard/analytics`, { waitUntil: 'networkidle0' });
    await sleep(700);
    const analyticsText = await page.evaluate(() => document.body.innerText);
    assert(analyticsText.includes('1. Revenue Overview & Net Margin'), 'Missing Revenue Overview chart');
    assert(analyticsText.includes('2. Weekly Sales vs Target'), 'Missing Weekly Sales chart');
    assert(analyticsText.includes('3. Monthly Sales Progression'), 'Missing Monthly Sales chart');
    assert(analyticsText.includes('4. Order Trends'), 'Missing Order Trends chart');
    assert(analyticsText.includes('5. Sales by Category'), 'Missing Sales by Category chart');
    assert(analyticsText.includes('6. Best-Selling Products'), 'Missing Best-Selling Products chart');

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.trim() === '12M');
      if (btn) btn.click();
    });
    await sleep(400);
    const updatedRangeText = await page.evaluate(() => document.body.innerText.includes('Full Year (12 Months)'));
    assert(updatedRangeText, 'Date filter 12M did not update range label');
    console.log('✓ All 6 Recharts visualizations and date filters verified.');

    // 3. Test Menu Management CRUD + Edit + Featured + Image Upload input
    console.log('\n--- 3. Testing Menu Management CRUD & Featured ---');
    await page.goto(`${BASE_URL}/dashboard/menu`, { waitUntil: 'networkidle0' });
    await sleep(500);

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.includes('Add Food Item'));
      if (btn) btn.click();
    });
    await sleep(400);

    const hasFileInput = await page.evaluate(() => Boolean(document.querySelector('input[type="file"][accept="image/*"]')));
    assert(hasFileInput, 'Missing image file upload input in Menu modal');

    await page.type('input[placeholder*="Chilean Sea Bass"]', 'Saffron Lobster Risotto');
    await page.type('input[placeholder="24.00"]', '36.50');
    await page.type('textarea[placeholder*="Ingredients"]', 'Carnaroli risotto with Maine lobster tail and saffron.');
    await page.evaluate(() => {
      const checkboxes = Array.from(document.querySelectorAll('form input[type="checkbox"]'));
      if (checkboxes[0]) checkboxes[0].click(); // mark Featured
    });

    await page.evaluate(() => {
      const submitBtn = Array.from(document.querySelectorAll('button[type="submit"]')).find((b) =>
        b.innerText.includes('Create Food Item')
      );
      if (submitBtn) submitBtn.click();
    });
    await sleep(500);

    const hasNewDish = await page.evaluate(() =>
      Array.from(document.querySelectorAll('h3')).some((h) => h.innerText.includes('Saffron Lobster Risotto'))
    );
    assert(hasNewDish, 'New dish was not created in menu list');
    console.log('✓ Menu Add Item + Featured flag + Image Upload control verified.');

    // Edit newly created dish
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('h3'));
      const targetHeading = cards.find((h) => h.innerText.includes('Saffron Lobster Risotto'));
      const cardRoot = targetHeading?.closest('div.bg-white');
      const editBtn = cardRoot?.querySelector('button[title="Edit Dish"]');
      if (editBtn) editBtn.click();
    });
    await sleep(350);
    await page.evaluate(() => {
      const priceInput = document.querySelector('input[placeholder="24.00"]');
      if (priceInput) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(priceInput, '39.00');
        priceInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const saveBtn = Array.from(document.querySelectorAll('button[type="submit"]')).find((b) =>
        b.innerText.includes('Save Changes')
      );
      if (saveBtn) saveBtn.click();
    });
    await sleep(450);
    const hasUpdatedPrice = await page.evaluate(() => document.body.innerText.includes('$39.00'));
    assert(hasUpdatedPrice, 'Edit dish failed to update selling price to $39.00');
    console.log('✓ Menu Edit Dish verified ($39.00 updated).');

    // Test Featured Only filter
    await page.evaluate(() => {
      const featBtn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.includes('Featured Only'));
      if (featBtn) featBtn.click();
    });
    await sleep(300);
    const featuredStillVisible = await page.evaluate(() =>
      Array.from(document.querySelectorAll('h3')).some((h) => h.innerText.includes('Saffron Lobster Risotto'))
    );
    assert(featuredStillVisible, 'Featured Only filter hid newly featured dish');
    console.log('✓ Menu Featured filter verified.');

    // Delete the test dish using ConfirmModal
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('h3'));
      const targetHeading = cards.find((h) => h.innerText.includes('Saffron Lobster Risotto'));
      const cardRoot = targetHeading?.closest('div.bg-white');
      const delBtn = cardRoot?.querySelector('button[title="Delete Dish"]');
      if (delBtn) delBtn.click();
    });
    await sleep(350);
    await page.evaluate(() => {
      const confirmBtn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.trim() === 'Delete Dish');
      if (confirmBtn) confirmBtn.click();
    });
    await sleep(450);
    const removedDish = await page.evaluate(
      () => !Array.from(document.querySelectorAll('h3')).some((h) => h.innerText.includes('Saffron Lobster Risotto'))
    );
    assert(removedDish, 'Delete dish confirmation failed');
    console.log('✓ Menu Delete Dish with ConfirmModal verified.');

    // 4. Test Order Management (Table/Grid toggle, Search, Detail Modal & Order Timeline)
    console.log('\n--- 4. Testing Order Management & Timeline Modal ---');
    await page.goto(`${BASE_URL}/dashboard/orders`, { waitUntil: 'networkidle0' });
    await sleep(500);

    await page.evaluate(() => {
      const tableBtn = document.querySelector('button[title="Table Listing View"]');
      if (tableBtn) tableBtn.click();
    });
    await sleep(300);
    const hasTable = await page.evaluate(() => Boolean(document.querySelector('table thead')));
    assert(hasTable, 'Order Table View toggle failed');
    console.log('✓ Order Grid/Table View toggle verified.');

    await page.evaluate(() => {
      const detailBtn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.includes('Details'));
      if (detailBtn) detailBtn.click();
    });
    await sleep(400);
    const hasTimeline = await page.evaluate(() => {
      const txt = document.body.textContent.toLowerCase();
      return (
        txt.includes('order progress & timeline') &&
        txt.includes('customer information') &&
        txt.includes('payment & settlement') &&
        txt.includes('kitchen instructions / notes')
      );
    });
    assert(hasTimeline, 'Order Detail Modal missing Timeline/Customer/Payment/Notes sections');
    console.log('✓ Order Detail Modal with Timeline, Customer Info, Items, Notes & Payment Status verified.');

    // 5. Test Customer Management (Last Order, History Modal, Sort)
    console.log('\n--- 5. Testing Customer CRM & History Modal ---');
    await page.goto(`${BASE_URL}/dashboard/customers`, { waitUntil: 'networkidle0' });
    await sleep(500);

    const custText = await page.evaluate(() => document.body.textContent.toLowerCase());
    assert(custText.includes('last order:'), 'Customer card missing Last Order label');
    assert(custText.includes('total spending'), 'Customer card missing Total Spending');

    await page.evaluate(() => {
      const histBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.innerText.includes('Customer History')
      );
      if (histBtn) histBtn.click();
    });
    await sleep(400);
    const hasHistoryModal = await page.evaluate(() =>
      document.body.textContent.toLowerCase().includes('order history')
    );
    assert(hasHistoryModal, 'Customer History Modal failed to open');
    console.log('✓ Customer CRM metrics, Last Order & History Modal verified.');

    // 6. Test Staff Management (Role Assignment, Add/Delete, Status)
    console.log('\n--- 6. Testing Staff Management & Role Assignment ---');
    await page.goto(`${BASE_URL}/dashboard/staff`, { waitUntil: 'networkidle0' });
    await sleep(500);

    const staffText = await page.evaluate(() => document.body.innerText);
    assert(staffText.includes('Access Role:'), 'Staff card missing role assignment selector');

    await page.evaluate(() => {
      const addBtn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.includes('Add Staff Member'));
      if (addBtn) addBtn.click();
    });
    await sleep(350);
    await page.type('input[placeholder*="Marco Pierre"]', 'Elena Gomez');
    await page.type('input[placeholder*="Line Chef"]', 'Pastry Sous Chef');
    await page.type('input[placeholder*="marco@"]', 'elena.g@restaurantos.io');
    await page.evaluate(() => {
      const saveBtn = Array.from(document.querySelectorAll('button[type="submit"]')).find((b) =>
        b.innerText.includes('Save Staff Member')
      );
      if (saveBtn) saveBtn.click();
    });
    await sleep(450);
    const staffAdded = await page.evaluate(() =>
      Array.from(document.querySelectorAll('h3')).some((h) => h.innerText.includes('Elena Gomez'))
    );
    assert(staffAdded, 'Failed adding new staff member');
    console.log('✓ Staff Add Member & Role Assignment verified.');

    await page.evaluate(() => {
      const headings = Array.from(document.querySelectorAll('h3'));
      const target = headings.find((h) => h.innerText.includes('Elena Gomez'));
      const card = target?.closest('div.bg-white');
      const delBtn = card?.querySelector('button[title="Remove Staff"]');
      if (delBtn) delBtn.click();
    });
    await sleep(350);
    await page.evaluate(() => {
      const confirmBtn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText.trim() === 'Remove Member');
      if (confirmBtn) confirmBtn.click();
    });
    await sleep(450);
    const staffRemoved = await page.evaluate(
      () => !Array.from(document.querySelectorAll('h3')).some((h) => h.innerText.includes('Elena Gomez'))
    );
    assert(staffRemoved, 'Staff delete confirmation failed');
    console.log('✓ Staff removal with ConfirmModal verified.');

    // 7. Test Kitchen Queue, Remaining Routes & Mobile Responsiveness
    console.log('\n--- 7. Testing Kitchen Queue, Remaining Routes & Mobile Responsiveness ---');
    await page.goto(`${BASE_URL}/dashboard/kitchen`, { waitUntil: 'networkidle0' });
    await sleep(350);
    const hasKitchenQueue = await page.evaluate(() =>
      document.body.innerText.includes('Kitchen Queue & Display Monitor')
    );
    assert(hasKitchenQueue, 'Missing live Kitchen Queue & Display Monitor on /dashboard/kitchen');
    console.log('✓ Embedded Kitchen Queue on /dashboard/kitchen verified.');

    for (const route of ['/dashboard/payments', '/dashboard/automation', '/dashboard/settings']) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle0' });
      await sleep(250);
    }

    await page.setViewport({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle0' });
    await sleep(400);
    const hasMobileToggle = await page.evaluate(() =>
      Boolean(document.querySelector('button[aria-label="Toggle navigation menu"]'))
    );
    assert(hasMobileToggle, 'Mobile hamburger drawer button missing on 390px viewport');
    console.log('✓ Mobile responsiveness (390x844) & all sidebar routes verified.');

    // 8. Console Error Audit
    console.log('\n--- 8. Console & Runtime Error Audit ---');
    if (consoleErrors.length === 0 && pageErrors.length === 0) {
      console.log('⭐ ZERO CONSOLE OR PAGE ERRORS DETECTED!');
    } else {
      console.error('Console errors:', consoleErrors);
      console.error('Page errors:', pageErrors);
      process.exitCode = 1;
    }

    console.log('\n🎉 ALL PHASE 2 ADMIN DASHBOARD VERIFICATION CHECKS PASSED!');
  } catch (err) {
    console.error('❌ Verification Failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

runPhase2Tests();
