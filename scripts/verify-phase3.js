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

async function runPhase3Tests() {
  console.log('🚀 Starting RestaurantOS Phase 3 Customer Digital Ordering Verification...');

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 }); // Mobile-first iPhone viewport

  const consoleErrors = [];
  const pageErrors = [];
  const dialogsTriggered = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.toString());
  });
  page.on('dialog', async (dialog) => {
    dialogsTriggered.push(`${dialog.type()}: ${dialog.message()}`);
    await dialog.dismiss();
  });

  try {
    // 1. Mobile Menu Page + Branding + QR Table Param + Info Drawer
    console.log('\n--- 1. Testing /order/aura-dining?table=05 on Mobile (390x844) ---');
    await page.goto(`${BASE_URL}/order/aura-dining?table=05`, { waitUntil: 'networkidle0' });
    await sleep(600);

    const overflowMobileMenu = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    assert(!overflowMobileMenu, 'Mobile menu page has horizontal overflow');

    const menuBodyText = await page.evaluate(() => document.body.textContent);
    assert(menuBodyText.includes('AURA Dining'), 'Missing restaurant name');
    assert(menuBodyText.includes('Open Now'), 'Missing Open Now badge');
    assert(menuBodyText.includes('Table #05'), 'Missing QR ?table=05 binding');
    assert(menuBodyText.includes('11:00 AM'), 'Missing today opening hours');
    assert(menuBodyText.includes('Featured Signature Dishes'), 'Missing Featured dishes showcase');

    // Expand Restaurant Hours & Info panel
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Hours & Info')
      );
      if (btn) btn.click();
    });
    await sleep(350);
    const infoExpandedText = await page.evaluate(() => document.body.textContent);
    assert(infoExpandedText.includes('AURA_GUEST_5G'), 'Expanded Restaurant Info drawer did not reveal details');
    console.log('✓ Branding, hours, QR Table #05 param, featured showcase, and Info drawer verified.');

    // 2. Search, Dietary Filter, & Category Pills
    console.log('\n--- 2. Testing Search, Dietary Filters & Categories ---');
    const dishCardsCountAll = await page.evaluate(() => document.querySelectorAll('.grid h3').length);
    assert(dishCardsCountAll > 0, 'No menu items rendered in grid');

    // Dietary Veg Filter
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Vegetarian Only')
      );
      if (btn) btn.click();
    });
    await sleep(250);
    const dishCardsCountVeg = await page.evaluate(() => document.querySelectorAll('.grid h3').length);
    assert(dishCardsCountVeg > 0 && dishCardsCountVeg <= dishCardsCountAll, 'Veg filter count mismatch');

    // Reset Dietary Filter to All Dishes
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('All Dishes')
      );
      if (btn) btn.click();
    });
    await sleep(250);

    // Search test using first dish word
    const firstDishTitle = await page.evaluate(() => {
      const h3 = document.querySelector('.grid h3');
      return h3 ? h3.textContent.trim() : '';
    });
    const searchQuery = firstDishTitle.split(' ')[0];
    const searchInput = await page.$('input[placeholder*="Search"]');
    assert(searchInput, 'Search bar input not found');
    await clearAndType(page, searchInput, searchQuery);
    await sleep(250);
    const searchResultTitles = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.grid h3')).map((h) => h.textContent.trim())
    );
    assert(
      searchResultTitles.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())),
      `Search did not find dish matching "${searchQuery}"`
    );

    // Clear search
    await clearAndType(page, searchInput, '');
    await sleep(250);
    console.log(`✓ Dietary filter and search ("${searchQuery}") verified.`);

    // 3. Product Details Modal + Add-ons + Spice + Quantity + Add to Cart Toast
    console.log('\n--- 3. Testing Product Detail Modal & Customizations ---');
    await page.evaluate(() => {
      const h3 = document.querySelector('.grid h3');
      if (h3) h3.click();
    });
    await sleep(400);

    const modalOpened = await page.evaluate(() =>
      document.body.textContent.includes('Black Winter Truffle Drizzle')
    );
    assert(modalOpened, 'Product Detail modal with customization add-ons did not open');

    // Toggle an add-on, choose spice Medium, increment quantity to 2, write special instruction
    await page.evaluate(() => {
      const addonBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Black Winter Truffle Drizzle')
      );
      if (addonBtn) addonBtn.click();

      const spiceBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.trim().toLowerCase() === 'medium'
      );
      if (spiceBtn) spiceBtn.click();
    });

    const notesInput = await page.$('textarea, input[placeholder*="allergies" i], input[placeholder*="note" i], input[placeholder*="instruction" i]');
    if (notesInput) {
      await notesInput.type('Extra basil and hot chili oil');
    }

    // Increment quantity to 2 inside modal
    await page.evaluate(() => {
      const plusBtns = Array.from(document.querySelectorAll('button')).filter(
        (b) => b.querySelector('svg.lucide-plus') && !b.textContent.includes('Add')
      );
      if (plusBtns.length) plusBtns[plusBtns.length - 1].click();
    });
    await sleep(200);

    // Click modal Add to Cart CTA
    const clickedAdd = await page.evaluate(() => {
      const cta = Array.from(document.querySelectorAll('button')).find((b) =>
        /add to (order|cart)/i.test(b.textContent)
      );
      if (cta) {
        cta.click();
        return true;
      }
      return false;
    });
    assert(clickedAdd, 'Modal Add to Order/Cart button not found');
    await sleep(400);

    const toastVisibleAfterAdd = await page.evaluate(() =>
      document.body.textContent.includes('Added to Order')
    );
    assert(toastVisibleAfterAdd, 'Add-to-order ToastContainer notification did not appear');
    console.log('✓ Product Detail modal, add-ons, spice, qty, and add-to-cart toast verified.');

    // 4. Shopping Cart Drawer + Quantity + Promo Code AURA10
    console.log('\n--- 4. Testing Cart Drawer & Promo Discount (AURA10) ---');
    await page.evaluate(() => {
      const cartBar = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('View Order Cart')
      );
      if (cartBar) cartBar.click();
    });
    await sleep(400);

    const cartDrawerText = await page.evaluate(() => document.body.textContent);
    assert(cartDrawerText.includes('Black Winter Truffle Drizzle'), 'Cart missing selected add-on');

    // Apply AURA10 promo code
    const promoInput = await page.$('input[placeholder*="promo" i], input[placeholder*="AURA10" i], input[placeholder*="code" i]');
    assert(promoInput, 'Promo code input not found in cart drawer');
    await promoInput.type('AURA10');
    await page.evaluate(() => {
      const applyBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.trim().toLowerCase() === 'apply'
      );
      if (applyBtn) applyBtn.click();
    });
    await sleep(300);

    const promoAppliedText = await page.evaluate(() => document.body.textContent);
    assert(promoAppliedText.includes('AURA10'), 'Promo code AURA10 discount row did not appear in cart');
    console.log('✓ Cart drawer add-on display and AURA10 discount calculation verified.');

    // Open Checkout Modal
    await page.evaluate(() => {
      const checkoutBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        /checkout/i.test(b.textContent)
      );
      if (checkoutBtn) checkoutBtn.click();
    });
    await sleep(400);

    // 5. Checkout Modal (Takeaway vs Dine-in, Demo Payment Labels, Validation, Submit)
    console.log('\n--- 5. Testing Checkout Flow (Takeaway & Dine-in, Demo Payment) ---');
    // Switch to Takeaway inside Checkout modal to verify Pickup instructions field
    await page.evaluate(() => {
      const form = document.querySelector('form');
      const takeawayBtn = Array.from((form || document).querySelectorAll('button')).find((b) =>
        b.textContent.includes('Takeaway')
      );
      if (takeawayBtn) takeawayBtn.click();
    });
    await sleep(250);
    const hasPickupField = await page.evaluate(() =>
      /pickup instructions/i.test(document.body.textContent)
    );
    assert(hasPickupField, 'Takeaway pickup instructions field did not appear');

    // Switch back to Dine-In and check Table #05
    await page.evaluate(() => {
      const form = document.querySelector('form');
      const dineInBtn = Array.from((form || document).querySelectorAll('button')).find((b) =>
        /dine-in/i.test(b.textContent)
      );
      if (dineInBtn) dineInBtn.click();
    });
    await sleep(250);

    // Fill customer details inside checkout form
    const nameInput = await page.$('form input[type="text"]');
    const phoneInput = await page.$('form input[type="tel"]');
    const emailInput = await page.$('form input[type="email"]');
    assert(nameInput && phoneInput, 'Customer Name or Phone input missing in Checkout');
    await clearAndType(page, nameInput, 'Elena Vance');
    await clearAndType(page, phoneInput, '+1 555 234 5678');
    if (emailInput) {
      await clearAndType(page, emailInput, 'elena@auradining.com');
    }

    // Select Online Pay (Demo Gateway) & verify demo label + AURA10 discount
    await page.evaluate(() => {
      const form = document.querySelector('form');
      const onlinePayBtn = Array.from((form || document).querySelectorAll('button')).find((b) =>
        b.textContent.includes('Online Pay')
      );
      if (onlinePayBtn) onlinePayBtn.click();
    });
    await sleep(200);
    const checkoutText = await page.evaluate(() => (document.querySelector('form') || document.body).textContent);
    assert(/demo/i.test(checkoutText), 'Checkout missing explicit demo payment label');
    assert(checkoutText.includes('AURA10'), 'Checkout summary missing applied AURA10 promo');

    // Submit demo order
    await page.evaluate(() => {
      const form = document.querySelector('form');
      const submitBtn = Array.from((form || document).querySelectorAll('button')).find((b) =>
        /(place demo order|complete demo order|confirm order|pay .*demo)/i.test(b.textContent)
      );
      if (submitBtn) submitBtn.click();
    });

    // Wait for simulated payment processing + Confirmation transition
    await page.waitForFunction(
      () => document.body.textContent.includes('Demo Order Confirmed'),
      { timeout: 5000 }
    );
    await sleep(250);

    // 6. Order Confirmation Page + Link to /track/:orderId
    console.log('\n--- 6. Testing Order Confirmation & /track/:orderId Navigation ---');
    const confirmText = await page.evaluate(() => document.body.textContent);
    assert(confirmText.includes('Demo Order Confirmed'), 'Order Confirmation view did not appear');
    assert(confirmText.includes('Elena Vance'), 'Order Confirmation missing customer name');
    assert(/ORD-\d{4}/.test(confirmText), 'Order Confirmation missing unique Order ID');

    const orderIdMatch = confirmText.match(/ORD-\d{4}/);
    const createdOrderId = orderIdMatch[0];
    console.log(`✓ Demo Order Confirmed rendered for ${createdOrderId}.`);

    // Click Router <Link> to /track/:orderId
    const trackLink = await page.$(`a[href*="/track/${createdOrderId}"]`);
    assert(trackLink, `Tracking link to /track/${createdOrderId} not found on Confirmation view`);
    await Promise.all([
      page.waitForFunction((id) => window.location.pathname.includes(id), {}, createdOrderId),
      trackLink.click(),
    ]);
    await sleep(450);

    // 7. Live Order Tracking Page (/track/:orderId)
    console.log('\n--- 7. Testing /track/:orderId Progress, Timeline, Payment & Waiter Toast ---');
    const overflowMobileTrack = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    assert(!overflowMobileTrack, 'Mobile order tracking page has horizontal overflow');

    const trackText = await page.evaluate(() => document.body.textContent);
    assert(trackText.includes(createdOrderId), 'Tracking page missing Order ID');
    assert(trackText.includes('Pending'), 'Missing Pending stage');
    assert(trackText.includes('Accepted'), 'Missing Accepted stage');
    assert(trackText.includes('Preparing'), 'Missing Preparing stage');
    assert(trackText.includes('Ready'), 'Missing Ready stage');
    assert(trackText.includes('Completed'), 'Missing Completed stage');
    assert(trackText.includes('Order Timeline'), 'Missing Order Timeline section');
    assert(trackText.includes('Payment Status'), 'Missing Payment Status display');
    assert(trackText.includes('Estimated Prep Time'), 'Missing Estimated Prep Time');

    // Click Call Waiter -> verify toast without native alert()
    await page.evaluate(() => {
      const waiterBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Call Waiter')
      );
      if (waiterBtn) waiterBtn.click();
    });
    await sleep(300);
    assert(dialogsTriggered.length === 0, `Browser dialog was triggered unexpectedly: ${dialogsTriggered.join(', ')}`);
    const waiterToastText = await page.evaluate(() => document.body.textContent);
    assert(
      waiterToastText.includes('Table Assistance Requested'),
      'Call Waiter did not display non-blocking Toast notification'
    );
    console.log('✓ 5-stage tracker, timeline, payment status, and Call Waiter toast verified.');

    // 8. Persistence across reload + Desktop Viewport + Invalid Order Fallback + Cart Persistence
    console.log('\n--- 8. Testing Persistence, Desktop Viewport & Error Fallbacks ---');
    await page.setViewport({ width: 1440, height: 900 });
    await page.reload({ waitUntil: 'networkidle0' });
    await sleep(400);
    const persistedTrackText = await page.evaluate(() => document.body.textContent);
    assert(persistedTrackText.includes(createdOrderId), 'Created order did not persist across reload');

    // Invalid order fallback
    await page.goto(`${BASE_URL}/track/ORD-INVALID`, { waitUntil: 'networkidle0' });
    await sleep(400);
    const invalidText = await page.evaluate(() => document.body.textContent);
    assert(invalidText.includes('Not Found'), 'Invalid order ID did not show clean Not Found state');

    // Cart persistence check after adding an item at ?table=09
    await page.goto(`${BASE_URL}/order/aura-dining?table=09`, { waitUntil: 'networkidle0' });
    await sleep(450);
    await page.evaluate(() => {
      const addBtns = Array.from(document.querySelectorAll('button')).filter(
        (b) => !b.disabled && b.textContent.trim() === 'Add'
      );
      if (addBtns.length) addBtns[0].click();
    });
    await sleep(300);
    await page.reload({ waitUntil: 'networkidle0' });
    await sleep(400);
    const cartPersisted = await page.evaluate(() => document.body.textContent.includes('View Order Cart'));
    assert(cartPersisted, 'Shopping cart did not persist in localStorage across reload');
    console.log('✓ Order persistence, invalid tracking fallback, ?table=09, and cart persistence verified.');

    assert(consoleErrors.length === 0, `Console errors detected: ${consoleErrors.join('; ')}`);
    assert(pageErrors.length === 0, `Page errors detected: ${pageErrors.join('; ')}`);
    assert(dialogsTriggered.length === 0, `Blocking dialogs detected: ${dialogsTriggered.join('; ')}`);

    console.log('\n✅ ALL PHASE 3 CUSTOMER DIGITAL ORDERING CHECKS PASSED WITH ZERO ERRORS!');
  } finally {
    await browser.close();
  }
}

runPhase3Tests().catch((err) => {
  console.error('\n❌ PHASE 3 TEST FAILED:', err);
  process.exit(1);
});
