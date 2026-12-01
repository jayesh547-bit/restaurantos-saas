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

async function runPhase4Tests() {
  console.log('🚀 Starting RestaurantOS Phase 4 Kitchen Display System (KDS) Verification...');

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const dialogsTriggered = [];

  const attachListeners = (p) => {
    p.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    p.on('pageerror', (err) => pageErrors.push(err.toString()));
    p.on('dialog', async (dialog) => {
      dialogsTriggered.push(`${dialog.type()}: ${dialog.message()}`);
      await dialog.dismiss();
    });
  };

  try {
    // 1. Desktop KDS Page Inspection (/kitchen at 1440x900) & State Machine Transition Validation
    console.log('\n--- 1. Validating Transition Rules & Testing /kitchen 4-Column Board ---');
    const kdsPage = await browser.newPage();
    attachListeners(kdsPage);
    await kdsPage.setViewport({ width: 1440, height: 900 });
    await kdsPage.goto(`${BASE_URL}/kitchen`, { waitUntil: 'networkidle0' });
    await sleep(600);

    const transitionAudit = await kdsPage.evaluate(async () => {
      const { validateOrderTransition, orderService } = await import('/src/services/orderService.js');
      const { INITIAL_ORDERS } = await import('/src/data/mockData.js');
      const checks = [
        validateOrderTransition('pending', 'accepted').valid === true,
        validateOrderTransition('pending', 'cancelled').valid === true,
        validateOrderTransition('accepted', 'preparing').valid === true,
        validateOrderTransition('accepted', 'cancelled').valid === true,
        validateOrderTransition('preparing', 'ready').valid === true,
        validateOrderTransition('preparing', 'cancelled').valid === true,
        validateOrderTransition('ready', 'completed').valid === true,
        validateOrderTransition('pending', 'ready').valid === false,
        validateOrderTransition('pending', 'completed').valid === false,
        validateOrderTransition('ready', 'cancelled').valid === false,
        validateOrderTransition('completed', 'pending').valid === false,
        validateOrderTransition('cancelled', 'accepted').valid === false,
      ];
      const prevStored = localStorage.getItem('aura_orders_v1');
      const blocked = orderService.transitionStatus(INITIAL_ORDERS, 'ORD-9423', 'ready', null, 'Test');
      const accepted = orderService.transitionStatus(INITIAL_ORDERS, 'ORD-9423', 'accepted', null, 'Test');
      if (prevStored === null) localStorage.removeItem('aura_orders_v1');
      else localStorage.setItem('aura_orders_v1', prevStored);
      return {
        allRulesPassed: checks.every(Boolean),
        blockedCorrectly: blocked.ok === false && Boolean(blocked.error),
        validTransitionSucceeded: accepted.ok === true && accepted.updatedOrder?.orderStatus === 'accepted',
      };
    });
    assert(transitionAudit.allRulesPassed, 'One or more state machine transition rules failed');
    assert(transitionAudit.blockedCorrectly, 'orderService.transitionStatus allowed invalid jump pending -> ready');
    assert(transitionAudit.validTransitionSucceeded, 'orderService.transitionStatus failed valid pending -> accepted');
    console.log('✓ All valid and invalid order status transitions validated cleanly.');

    const desktopOverflow = await kdsPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    assert(!desktopOverflow, 'Desktop /kitchen has horizontal overflow');

    const colLabels = await kdsPage.evaluate(() =>
      Array.from(document.querySelectorAll('section[aria-label*="column"]')).map((s) =>
        s.getAttribute('aria-label')
      )
    );
    assert(colLabels.length === 4, `Expected 4 KDS columns, found ${colLabels.length}`);
    assert(colLabels.includes('New Orders column'), 'Missing New Orders column');
    assert(colLabels.includes('Accepted Orders column'), 'Missing Accepted Orders column');
    assert(colLabels.includes('Preparing Orders column'), 'Missing Preparing Orders column');
    assert(colLabels.includes('Ready Orders column'), 'Missing Ready Orders column');

    const kdsText = await kdsPage.evaluate(() => document.body.textContent);
    assert(kdsText.includes('Demo Sync'), 'Missing honest Demo Sync indicator');
    assert(kdsText.includes('ORD-9423'), 'Missing pending seeded order ORD-9423');
    assert(kdsText.includes('ORD-9422'), 'Missing accepted seeded order ORD-9422');
    assert(kdsText.includes('ORD-9421'), 'Missing preparing seeded order ORD-9421');
    assert(kdsText.includes('ORD-9420'), 'Missing ready seeded order ORD-9420');
    assert(kdsText.includes('VIP PRIORITY'), 'Missing order priority indicator');
    assert(kdsText.includes('DELAYED'), 'Missing delayed order warning indicator on overdue ticket');
    assert(kdsText.includes('Wait:') && kdsText.includes('Prep:'), 'Missing Wait/Prep timers');
    assert(kdsText.includes('Recently Completed Order Times'), 'Missing Completed Order Times bar');

    // Test Sound toggle & Fullscreen toggle
    await kdsPage.evaluate(() => {
      const soundBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        /sound on|muted/i.test(b.textContent)
      );
      if (soundBtn) soundBtn.click();
    });
    await sleep(150);
    const mutedVisible = await kdsPage.evaluate(() => document.body.textContent.includes('Muted'));
    assert(mutedVisible, 'Sound notification toggle did not switch to Muted');
    // Toggle sound back on
    await kdsPage.evaluate(() => {
      const soundBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        /muted/i.test(b.textContent)
      );
      if (soundBtn) soundBtn.click();
    });
    await sleep(150);

    await kdsPage.evaluate(() => {
      const fsBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.trim() === 'Fullscreen'
      );
      if (fsBtn) fsBtn.click();
    });
    await sleep(200);
    const fsActive = await kdsPage.evaluate(() =>
      document.body.textContent.includes('Exit Fullscreen')
    );
    assert(fsActive, 'Fullscreen mode toggle did not activate');
    await kdsPage.evaluate(() => {
      const exitBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Exit Fullscreen')
      );
      if (exitBtn) exitBtn.click();
    });
    await sleep(200);
    console.log('✓ 4 KDS columns, seeded cards, timers, delayed alerts, sound & fullscreen toggles verified.');

    // 3. Cross-Tab Real-Time Demo Sync: Customer Tab -> KDS Tab
    console.log('\n--- 3. Testing Cross-Tab Sync (Customer Order -> KDS Ticket Arrival) ---');
    const customerPage = await browser.newPage();
    attachListeners(customerPage);
    await customerPage.setViewport({ width: 1280, height: 800 });
    await customerPage.goto(`${BASE_URL}/order/aura-dining?table=11`, { waitUntil: 'domcontentloaded' });
    await sleep(700);

    await customerPage.evaluate(() => {
      const addBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => !b.disabled && b.textContent.trim() === 'Add'
      );
      if (addBtn) addBtn.click();
    });
    await sleep(250);
    await customerPage.evaluate(() => {
      const cartBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('View Order Cart')
      );
      if (cartBtn) cartBtn.click();
    });
    await sleep(300);
    await customerPage.evaluate(() => {
      const checkoutBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        /checkout/i.test(b.textContent)
      );
      if (checkoutBtn) checkoutBtn.click();
    });
    await sleep(300);

    const nameInput = await customerPage.$('form input[type="text"]');
    await clearAndType(customerPage, nameInput, 'Lucas Chef Sync');
    await customerPage.evaluate(() => {
      const submitBtn = Array.from(document.querySelectorAll('form button')).find((b) =>
        /place demo order/i.test(b.textContent)
      );
      if (submitBtn) submitBtn.click();
    });
    await customerPage.waitForFunction(
      () => document.body.textContent.includes('Demo Order Confirmed'),
      { timeout: 5000 }
    );
    const confirmText = await customerPage.evaluate(() => document.body.textContent);
    const syncedOrderId = confirmText.match(/ORD-\d{4}/)?.[0];
    assert(syncedOrderId, 'Failed to read synced Order ID from customer confirmation');
    await customerPage.close();

    // Check KDS tab automatically received the new order WITHOUT reload!
    await kdsPage.waitForFunction(
      (id) => document.body.textContent.includes(id),
      { timeout: 4000 },
      syncedOrderId
    );
    const syncedInNewCol = await kdsPage.evaluate((id) => {
      const col = document.querySelector('section[aria-label="New Orders column"]');
      const banner = document.body.textContent.includes('New Order Notification:');
      return Boolean(col && col.textContent.includes(id) && banner);
    }, syncedOrderId);
    assert(syncedInNewCol, `Order ${syncedOrderId} did not appear live in New Orders column with notification banner`);
    console.log(`✓ Cross-tab BroadcastChannel sync verified: ${syncedOrderId} appeared live on /kitchen.`);

    // Acknowledge banner & verify workflow Accept -> Start Preparing -> Mark Ready -> Mark Completed
    console.log('\n--- 4. Testing Full Kitchen Workflow Transitions + Priority + Item Check ---');
    await kdsPage.evaluate(() => {
      const ack = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.trim() === 'Acknowledge'
      );
      if (ack) ack.click();
    });
    await sleep(200);

    // Cycle priority on syncedOrderId & check off first dish item
    await kdsPage.evaluate((id) => {
      const card = document.querySelector(`article[aria-label="Order ${id}"]`);
      const priBtn = Array.from(card.querySelectorAll('button')).find((b) =>
        /normal/i.test(b.textContent.trim())
      );
      if (priBtn) priBtn.click();
      const itemCheckBtn = Array.from(card.querySelectorAll('button')).find((b) =>
        b.textContent.includes('1x')
      );
      if (itemCheckBtn) itemCheckBtn.click();
    }, syncedOrderId);
    await sleep(200);

    const priorityCycled = await kdsPage.evaluate((id) => {
      const card = document.querySelector(`article[aria-label="Order ${id}"]`);
      return card && card.textContent.includes('RUSH');
    }, syncedOrderId);
    assert(priorityCycled, 'Ticket priority indicator failed to cycle to RUSH');

    // Step A: Accept Order -> Accepted Orders column
    await kdsPage.evaluate((id) => {
      const card = document.querySelector(`article[aria-label="Order ${id}"]`);
      const btn = Array.from(card.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Accept Order')
      );
      btn.click();
    }, syncedOrderId);
    await sleep(300);
    assert(
      await kdsPage.evaluate(
        (id) => Boolean(document.querySelector('section[aria-label="Accepted Orders column"]')?.textContent.includes(id)),
        syncedOrderId
      ),
      `${syncedOrderId} did not move to Accepted Orders column`
    );

    // Step B: Start Preparing -> Preparing Orders column
    await kdsPage.evaluate((id) => {
      const card = document.querySelector(`article[aria-label="Order ${id}"]`);
      const btn = Array.from(card.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Start Preparing')
      );
      btn.click();
    }, syncedOrderId);
    await sleep(1150); // Let 1s timer tick visibly on Prep timer
    const inPreparingWithTick = await kdsPage.evaluate((id) => {
      const col = document.querySelector('section[aria-label="Preparing Orders column"]');
      const card = col?.querySelector(`article[aria-label="Order ${id}"]`);
      return Boolean(card && /Prep:\s*00:0\d/.test(card.textContent));
    }, syncedOrderId);
    assert(inPreparingWithTick, `${syncedOrderId} not in Preparing Orders with live Prep timer`);

    // Step C: Mark Ready -> Ready Orders column
    await kdsPage.evaluate((id) => {
      const card = document.querySelector(`article[aria-label="Order ${id}"]`);
      const btn = Array.from(card.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Mark Ready')
      );
      btn.click();
    }, syncedOrderId);
    await sleep(300);
    assert(
      await kdsPage.evaluate(
        (id) => Boolean(document.querySelector('section[aria-label="Ready Orders column"]')?.textContent.includes(id)),
        syncedOrderId
      ),
      `${syncedOrderId} did not move to Ready Orders column`
    );

    // Step D: Mark Completed -> Removed from Ready column & shown in Completed Order Times
    await kdsPage.evaluate((id) => {
      const card = document.querySelector(`article[aria-label="Order ${id}"]`);
      const btn = Array.from(card.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Mark Completed')
      );
      btn.click();
    }, syncedOrderId);
    await sleep(300);
    const inCompletedBar = await kdsPage.evaluate((id) => {
      const readyCol = document.querySelector('section[aria-label="Ready Orders column"]');
      const recentBar = document.querySelector('section[aria-label="Recent Completed Order Times"]');
      return Boolean(
        readyCol && !readyCol.textContent.includes(id) && recentBar && recentBar.textContent.includes(id)
      );
    }, syncedOrderId);
    assert(inCompletedBar, `${syncedOrderId} did not appear in Recent Completed Order Times after Mark Completed`);
    console.log(`✓ Complete workflow verified (${syncedOrderId}: New -> Accepted -> Preparing -> Ready -> Completed).`);

    // 5. Demo Ticket Generation & Reject Order Flow
    console.log('\n--- 5. Testing New Demo Order Creation & Reject Order Confirmation ---');
    await kdsPage.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('New Demo Order')
      );
      if (btn) btn.click();
    });
    await sleep(400);

    const newColIds = await kdsPage.evaluate(() => {
      const col = document.querySelector('section[aria-label="New Orders column"]');
      return Array.from(col.querySelectorAll('article')).map((a) =>
        a.getAttribute('aria-label')?.replace('Order ', '')
      );
    });
    const demoTicketToReject = newColIds.find((id) => id && id !== 'ORD-9423');
    assert(demoTicketToReject, 'New Demo Order button did not add a ticket to New Orders column');

    await kdsPage.evaluate((id) => {
      const card = document.querySelector(`article[aria-label="Order ${id}"]`);
      const rejectBtn = Array.from(card.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Reject Order')
      );
      rejectBtn.click();
    }, demoTicketToReject);
    await sleep(200);

    await kdsPage.evaluate((id) => {
      const card = document.querySelector(`article[aria-label="Order ${id}"]`);
      const confirmBtn = Array.from(card.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Confirm Reject')
      );
      confirmBtn.click();
    }, demoTicketToReject);
    await sleep(300);

    const rejectedGoneFromNew = await kdsPage.evaluate((id) => {
      const col = document.querySelector('section[aria-label="New Orders column"]');
      return col && !col.textContent.includes(id);
    }, demoTicketToReject);
    assert(rejectedGoneFromNew, `Rejected ticket ${demoTicketToReject} still in New Orders column`);

    // Switch to History tab & verify both completed and rejected timestamps show cleanly
    await kdsPage.evaluate(() => {
      const histBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Completed & History')
      );
      if (histBtn) histBtn.click();
    });
    await sleep(300);
    const historyText = await kdsPage.evaluate(() => document.body.textContent);
    assert(
      historyText.includes(syncedOrderId) && historyText.includes(demoTicketToReject),
      'Completed & History view missing completed or rejected orders'
    );
    await kdsPage.evaluate(() => {
      const boardBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Active KDS Board')
      );
      if (boardBtn) boardBtn.click();
    });
    await sleep(250);
    console.log(`✓ Demo ticket rejection (${demoTicketToReject}) and History timestamps verified.`);

    // 6. Tablet Responsiveness Verification (768x1024 and 1024x768)
    console.log('\n--- 6. Testing Tablet Responsiveness & Touch Ergonomics ---');
    for (const vp of [
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
    ]) {
      await kdsPage.setViewport(vp);
      await sleep(300);
      const tabletMetrics = await kdsPage.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
        const actionBtns = Array.from(document.querySelectorAll('article button')).filter((b) =>
          /Accept Order|Start Preparing|Mark Ready|Mark Completed/.test(b.textContent)
        );
        const minHeight = actionBtns.reduce(
          (min, btn) => Math.min(min, btn.getBoundingClientRect().height),
          999
        );
        return { overflow, minHeight, count: actionBtns.length };
      });
      assert(!tabletMetrics.overflow, `Horizontal overflow on tablet ${vp.width}x${vp.height}`);
      assert(
        tabletMetrics.count === 0 || tabletMetrics.minHeight >= 40,
        `Touch button too short on ${vp.width}x${vp.height}: ${tabletMetrics.minHeight}px`
      );
    }
    console.log('✓ Tablet viewports (768x1024 & 1024x768) & touch button ergonomics verified.');

    // 7. Shared Admin Data Source Verification (/dashboard/orders & /dashboard/kitchen)
    console.log('\n--- 7. Verifying Shared Data Source with Admin Orders (/dashboard/orders) ---');
    await kdsPage.setViewport({ width: 1440, height: 900 });
    await kdsPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0' });
    await sleep(350);
    await kdsPage.evaluate(() => {
      const mgrBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.trim() === 'Manager'
      );
      if (mgrBtn) mgrBtn.click();
    });
    await sleep(200);
    await kdsPage.evaluate(() => {
      const submitBtn = Array.from(document.querySelectorAll('button[type="submit"]')).find((b) =>
        b.textContent.includes('Sign In')
      );
      if (submitBtn) submitBtn.click();
    });
    await kdsPage.waitForFunction(() => window.location.pathname.includes('/dashboard'), {
      timeout: 5000,
    });
    await kdsPage.goto(`${BASE_URL}/dashboard/orders`, { waitUntil: 'networkidle0' });
    await sleep(500);
    const adminCheck = await kdsPage.evaluate((completedId, cancelledId) => {
      const text = document.body.textContent;
      return {
        hasCompleted: text.includes(completedId),
        hasCancelled: text.includes(cancelledId),
      };
    }, syncedOrderId, demoTicketToReject);
    assert(adminCheck.hasCompleted, `Admin Orders missing synced completed order ${syncedOrderId}`);
    assert(adminCheck.hasCancelled, `Admin Orders missing rejected ticket ${demoTicketToReject}`);
    console.log(`✓ Admin & Kitchen shared order store verified for ${syncedOrderId} & ${demoTicketToReject}.`);

    assert(consoleErrors.length === 0, `Console errors detected: ${consoleErrors.join('; ')}`);
    assert(pageErrors.length === 0, `Page errors detected: ${pageErrors.join('; ')}`);
    assert(dialogsTriggered.length === 0, `Native dialogs triggered unexpectedly: ${dialogsTriggered.join('; ')}`);

    console.log('\n✅ ALL PHASE 4 KITCHEN DISPLAY SYSTEM CHECKS PASSED WITH ZERO ERRORS!');
  } finally {
    await browser.close();
  }
}

runPhase4Tests().catch((err) => {
  console.error('\n❌ PHASE 4 TEST FAILED:', err);
  process.exit(1);
});
