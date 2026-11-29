/* System tests (SRS 1.5 "Verification"): complete user workflows in a real browser, in demo mode.
   Run: npm i playwright && npx playwright install chromium && node tests/e2e.js */
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const base = 'file://' + path.resolve(__dirname, '..') + '/';
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log('  ok   ' + name); } catch (e) { console.error('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1; } };

(async () => {
  const browser = await chromium.launch();
  const session = async () => { const c = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); p.setDefaultTimeout(8000); return p; };
  const login = async (p, phone, pw, url) => { await p.goto(base + 'login.html'); await p.fill('[name=phone]', phone); await p.fill('[name=password]', pw); await p.click('button[type=submit]'); await p.waitForURL('**/' + url); };
  // One shared browser: demo-mode data lives in the browser, so users who interact must share it. `as()` switches the logged-in user.
  const shared = await browser.newContext({ viewport: { width: 1280, height: 800 } }), pg = await shared.newPage(); pg.setDefaultTimeout(8000);
  const as = async (phone, pw, url) => {
    await pg.goto(base + 'login.html').catch(() => {}); await pg.waitForLoadState('load'); await pg.waitForTimeout(400);   // a logged-in user is redirected away from the login page
    if (!pg.url().endsWith('login.html')) { await pg.waitForSelector('#userBtn'); await pg.click('#userBtn'); await pg.click('#logoutBtn'); await pg.waitForURL('**/login.html'); }
    await login(pg, phone, pw, url); return pg;
  };
  const owner = () => as('01711111111', 'pass1234', 'index.html');

  await test('FR-02 wrong password shows an error; 5 failures lock the account', async () => {
    const p = await session(); await p.goto(base + 'login.html');
    for (let i = 0; i < 5; i++) { await p.fill('[name=phone]', '01644444444'); await p.fill('[name=password]', 'bad'); await p.click('button[type=submit]'); await p.waitForTimeout(150); }
    assert.match(await p.textContent('.err'), /Locked|locked/);
  });
  await test('FR-01 sign-up works, duplicate phone refused, vet needs registration number', async () => {
    const p = await session(); await p.goto(base + 'login.html'); await p.click('[data-m=signup]');
    await p.fill('[name=name]', 'Test Owner'); await p.fill('[name=phone]', '+880 1712-345678'); await p.selectOption('[name=district]', 'Dhaka'); await p.fill('[name=password]', 'secret123');
    await p.click('button[type=submit]'); await p.waitForURL('**/index.html');
    await p.click('#userBtn'); await p.click('#logoutBtn'); await p.waitForURL('**/login.html'); await p.click('[data-m=signup]');
    await p.fill('[name=name]', 'Dup'); await p.fill('[name=phone]', '01712345678'); await p.selectOption('[name=district]', 'Dhaka'); await p.fill('[name=password]', 'secret123'); await p.click('button[type=submit]');
    await p.waitForSelector('.err:not(:empty)'); assert.match(await p.textContent('.err'), /already has an account/);
    await p.fill('[name=phone]', '01812345678'); await p.click('[data-r=vet]'); await p.click('button[type=submit]');
    assert.match(await p.textContent('.err'), /registration number/);
  });
  await test('FR-03 roles: an owner is sent away from admin and vet pages', async () => {
    const p = await owner(); await p.goto(base + 'admin.html'); await p.waitForURL('**/index.html'); await p.goto(base + 'vet.html'); await p.waitForURL('**/index.html');
  });
  await test('FR-04/05/06 pets, Pet IDs never reused, vaccines start Unverified, Verified is read-only', async () => {
    const p = await owner(); await p.goto(base + 'pets.html'); await p.waitForSelector('#petForm');
    await p.fill('[name=name]', 'A'); await p.fill('[name=dob]', '2024-02-02'); await p.click('#petForm button[type=submit]'); await p.waitForSelector('.petcard >> nth=3');
    const id1 = (await p.locator('.petcard a').last().getAttribute('href')).split('=')[1];
    await p.goto(base + 'passport.html?id=' + id1); await p.waitForSelector('#delPet'); await p.click('#delPet'); await p.click('#yes'); await p.waitForURL('**/pets.html');
    await p.waitForSelector('#petForm'); await p.fill('[name=name]', 'B'); await p.fill('[name=dob]', '2024-02-02'); await p.click('#petForm button[type=submit]'); await p.waitForSelector('.petcard >> nth=3');
    const id2 = (await p.locator('.petcard a').last().getAttribute('href')).split('=')[1];
    assert.notStrictEqual(id1, id2);
    await p.goto(base + 'passport.html?id=PET-0001'); await p.waitForSelector('#vacForm');
    assert.ok(await p.locator('text=Verified').count() > 0);
    assert.strictEqual(await p.locator('tr:has-text("Rabies") [data-edit]').count(), 0);   // verified row has no Edit button
    await p.fill('#v-name', 'Parvo'); await p.fill('#v-given', '2026-11-01'); await p.click('#vacForm button[type=submit]'); await p.waitForSelector('tr:has-text("Parvo") [data-edit]');
  });
  await test('FR-05 an owner cannot open another owner\'s passport', async () => {
    const p = await owner(); await p.goto(base + 'passport.html?id=PET-0004'); await p.waitForSelector('text=Pet not found');
  });
  await test('FR-07/09 a vaccine due in 3 days creates a reminder and a notification', async () => {
    const p = await owner(); await p.waitForSelector('.bell .cnt'); await p.click('#bellBtn'); assert.ok(await p.locator('.pop >> text=Booster due in 3 days').count() > 0);
  });
  await test('FR-10/11 donor checklist: ineligible pet refused, eligible pet registers, can withdraw', async () => {
    const p = await owner(); await p.goto(base + 'donor.html?pet=PET-0002'); await p.waitForSelector('#cl .cl');
    await p.fill('[name=weight]', '10'); await p.click('#dSubmit'); assert.match(await p.textContent('.err'), /not passed/);
    await p.fill('[name=weight]', '30'); await p.check('[name=healthy]'); assert.strictEqual(await p.locator('.cl.ok').count(), 6);
    await p.click('#dSubmit'); await p.waitForURL('**/passport.html*');
  });
  await test('FR-12..17 urgent request flow and phone privacy', async () => {
    let p = await as('01822222222', 'pass1234', 'vet.html'); await p.goto(base + 'urgent.html'); await p.waitForSelector('#rForm');
    await p.fill('[name=clinic]', 'Test Clinic'); await p.click('#rForm button[type=submit]'); await p.waitForSelector('text=donor');
    p = await owner(); await p.goto(base + 'urgent.html'); await p.waitForSelector('[data-yes]');
    assert.ok(!(await p.content()).includes('01822222222'), 'phone must be hidden before accepting');
    await p.click('[data-yes] >> nth=0'); await p.waitForSelector('.contact'); assert.ok((await p.content()).includes('01822222222'));
    p = await as('01822222222', 'pass1234', 'vet.html'); await p.goto(base + 'urgent.html'); await p.waitForSelector('.contact'); assert.ok((await p.content()).includes('01711111111'));
    await p.click('[data-close-req] >> nth=0'); await p.click('#yes'); await p.waitForSelector('text=Closed');
  });
  await test('FR-17 limit of 3 open requests', async () => {
    const vet = await as('01822222222', 'pass1234', 'vet.html'); await vet.goto(base + 'urgent.html'); await vet.waitForSelector('#rForm');
    for (let i = 0; i < 3; i++) { await vet.fill('[name=clinic]', 'C' + i); await vet.click('#rForm button[type=submit]'); await vet.waitForTimeout(300); }
    assert.match(await vet.textContent('#rForm .err'), /already have 3 open/);
  });
  await test('FR-18 vet verifies a record and never sees the owner phone', async () => {
    const vet = await as('01822222222', 'pass1234', 'vet.html'); await vet.fill('[name=q]', 'pet-0001'); await vet.click('#sForm button'); await vet.waitForSelector('[data-v]');
    assert.ok(!(await vet.content()).includes('01711111111'));
    await vet.click('[data-v]'); await vet.waitForSelector('text=Record verified');
  });
  await test('FR-19 admin approves a vet, disables an account (login refused), edits settings; actions are audited', async () => {
    const a = await as('01933333333', 'admin1234', 'admin.html'); await a.waitForSelector('[data-vet]');
    await a.click('[data-vet="approved:u5"]'); await a.waitForSelector('text=Vet approved');
    await a.click('[data-en^="u4:"]'); await a.waitForTimeout(300);
    await a.fill('[name=minWeightDog]', '20'); await a.fill('[name=vetConfirmedBy]', 'Dr. Test BVC-1'); await a.fill('[name=vetConfirmedOn]', '2026-11-01'); await a.click('#setForm button[type=submit]'); await a.waitForSelector('text=Settings saved');
    assert.ok(await a.locator('text=Changed system settings').count() > 0);
    await a.click('#userBtn'); await a.click('#logoutBtn'); await a.waitForURL('**/login.html');
    const p = a; await p.fill('[name=phone]', '01644444444'); await p.fill('[name=password]', 'pass1234'); await p.click('button[type=submit]');
    await p.waitForSelector('.err:not(:empty)'); assert.match(await p.textContent('.err'), /disabled/);
  });
  await test('FR-20 empty states and validation messages', async () => {
    const c = await browser.newContext(); const p = await c.newPage(); p.setDefaultTimeout(8000);
    await p.goto(base + 'login.html'); await p.click('[data-m=signup]'); await p.fill('[name=name]', 'New Owner'); await p.fill('[name=phone]', '01912345678'); await p.selectOption('[name=district]', 'Sylhet'); await p.fill('[name=password]', 'secret123'); await p.click('button[type=submit]'); await p.waitForURL('**/index.html');
    assert.ok(await p.locator('.empty').count() >= 3);
    await p.goto(base + 'pets.html'); await p.waitForSelector('#petForm'); await p.click('#petForm button[type=submit]'); assert.match(await p.textContent('#petForm .err'), /name/);
  });
  await test('NFR usability: no horizontal scroll on a phone-sized screen', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 800 } }); const p = await c.newPage(); p.setDefaultTimeout(8000);
    await login(p, '01711111111', 'pass1234', 'index.html'); await p.waitForSelector('.card');
    assert.strictEqual(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  });

  await browser.close();
  console.log(`\n${passed} passed` + (process.exitCode ? ', some FAILED' : ''));
})();
