// MyHeritage smoke test — drives the experience headlessly with Playwright and
// screenshots the key flows. Run against a static server on $BASE_URL.
//
//   cd family-tree && python3 -m http.server 8080 &
//   node test/smoke.mjs
//
// Requires a Chromium executable path in $CHROME_PATH (or the Playwright
// default). playwright-core is expected on NODE_PATH.
// playwright-core is resolved from $PW_CORE (a path to the package) so the test
// can run without installing Playwright into this repo.
const _pw = await import(process.env.PW_CORE || 'playwright-core');
const chromium = _pw.chromium || (_pw.default && _pw.default.chromium);

const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const CHROME =
  process.env.CHROME_PATH ||
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const OUT = process.env.OUT_DIR || 'test';

const fail = (msg) => {
  console.error('✗ ' + msg);
  process.exitCode = 1;
};
const ok = (msg) => console.log('✓ ' + msg);

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1360, height: 850 } });

const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));

try {
  await page.goto(BASE, { waitUntil: 'load' });
  // Wait for the scene to be live.
  await page.waitForFunction('window.__ftReady === true', { timeout: 15000 });
  await page.waitForTimeout(1600); // let textures + spawn animation settle
  ok('scene booted (window.__ftReady)');

  const initial = await page.evaluate('window.__ft.state()');
  console.log('  initial state:', JSON.stringify(initial));
  if (initial.peopleCount < 35) fail(`expected full sample tree, got ${initial.peopleCount} people`);
  else ok(`loaded ${initial.peopleCount} people`);
  if (initial.nodeCount < 2) fail('root + relatives should be materialized');
  else ok(`${initial.nodeCount} nodes, ${initial.edgeCount} edges on screen`);

  await page.screenshot({ path: `${OUT}/shot-01-initial.png` });

  // Travel to a grandparent by id → lazy expansion should grow the graph.
  await page.evaluate('window.__ft.focusPerson("p1")');
  await page.waitForTimeout(1700); // fly-to + expand
  const afterA = await page.evaluate('window.__ft.state()');
  if (afterA.nodeCount <= initial.nodeCount) fail('expansion did not add nodes');
  else ok(`expansion grew scene ${initial.nodeCount} → ${afterA.nodeCount} nodes`);
  if (afterA.selected !== 'p1') fail('selection did not update to p1');
  else ok('selected p1 (Abraham Stern)');

  // Detail panel should be open with content.
  await page.waitForSelector('.panel.open', { timeout: 4000 });
  const heading = await page.textContent('.panel.open h1');
  ok(`detail panel open: "${heading.trim()}"`);
  const worldRows = await page.$$eval('.panel.open .tl-row.world', (n) => n.length);
  if (worldRows < 1) fail('no world events rendered in timeline');
  else ok(`timeline shows ${worldRows} world-history rows`);
  await page.screenshot({ path: `${OUT}/shot-02-detail.png` });

  // Add a story, then reload → it must persist (localStorage).
  await page.click('.panel.open .panel-actions .btn.primary'); // Add a story
  await page.waitForSelector('.modal textarea');
  await page.fill('.modal input[type=text]', 'A test remembrance');
  await page.fill('.modal textarea', 'This story was added by the smoke test.');
  await page.click('.modal .btn.primary'); // Save story
  await page.waitForTimeout(300);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction('window.__ftReady === true', { timeout: 15000 });
  const persisted = await page.evaluate(() => {
    const raw = localStorage.getItem('myheritage.tree.v2');
    if (!raw) return false;
    const data = JSON.parse(raw);
    const p1 = data.people.find((p) => p.id === 'p1');
    return p1 && p1.stories.some((s) => s.title === 'A test remembrance');
  });
  if (!persisted) fail('story did not persist across reload');
  else ok('story persisted to localStorage across reload');

  // Scrapbook flow — open the person again and generate a scrapbook.
  await page.evaluate('window.__ft.focusPerson("p1")');
  await page.waitForTimeout(800);
  const scrapBtn = await page.waitForSelector('.panel.open .panel-actions .btn:has-text("scrapbook")', { timeout: 4000 }).catch(() => null);
  if (scrapBtn) {
    await scrapBtn.click();
    await page.waitForSelector('.modal iframe', { timeout: 4000 });
    await page.waitForTimeout(500);
    ok('scrapbook modal generated');
    await page.screenshot({ path: `${OUT}/shot-03-scrapbook.png` });
    await page.click('.modal .btn.ghost'); // Close
  } else {
    fail('scrapbook button not found');
  }

  // Google Photos stub flow.
  await page.click('.panel.open .panel-actions .btn:has-text("Google Photos")');
  await page.waitForSelector('.modal .btn.primary:has-text("Connect")', { timeout: 4000 });
  await page.click('.modal .btn.primary:has-text("Connect")');
  await page.waitForTimeout(1000); // fake OAuth
  const albums = await page.$$eval('.modal .btn', (n) => n.map((b) => b.textContent));
  if (albums.some((t) => /Reunions|Country|Kitchen/.test(t))) ok('Google Photos stub returned mock albums');
  else fail('Google Photos stub did not show albums');
  await page.screenshot({ path: `${OUT}/shot-04-googlephotos.png` });

  if (errors.length) {
    console.error('\nConsole/page errors:');
    errors.forEach((e) => console.error('  ! ' + e));
    fail(`${errors.length} console/page error(s)`);
  } else {
    ok('no console or page errors');
  }
} catch (err) {
  fail('exception: ' + (err && err.stack ? err.stack : err));
} finally {
  await browser.close();
}

console.log(process.exitCode ? '\nSMOKE TEST FAILED' : '\nSMOKE TEST PASSED');
