// Toolshop scenarios TS-01..TS-80, as printed by /functional-test on 2026-12-20.
// Each run() follows the scenario's steps; each t.step ends with the expected result as an assertion.
// writes: true = creates or changes shared data on the public site (skipped unless --allow-writes).
const fs = require('fs');
const os = require('os');
const path = require('path');

const ADMIN = ['admin@practicesoftwaretesting.com', 'welcome01'];
const C2 = ['customer2@practicesoftwaretesting.com', 'welcome01'];
const C3 = ['customer3@practicesoftwaretesting.com', 'welcome01'];
const PW = 'Jt#Xq7!pLm29zz';
const PLIERS = 'Combination Pliers';
const RENTALS = ['Excavator', 'Bulldozer', 'Crane'];
let seq = 0;
const uniq = () => `${Date.now().toString(36)}${seq++}`;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exact = (s) => new RegExp(`^\\s*${esc(s)}\\s*$`);
const money = (s) => parseFloat(String(s).replace(/[^0-9.-]/g, ''));
const chars = (n, c = 'a') => c.repeat(n);

// ---------- helpers ----------
function problems() {
  const list = [];
  return { check: (ok, msg) => { if (!ok) list.push(msg); }, done: () => { if (list.length) throw new Error(list.join('; ')); } };
}
async function waitProducts(page, action) {
  const resp = page.waitForResponse((r) => /\/products(\/search)?\?/.test(r.url()) && r.request().method() === 'GET', { timeout: 15000 }).catch(() => null);
  await action();
  await resp;
  await page.waitForTimeout(600);
}
async function home(page) {
  await page.goto('/');
  await page.getByTestId('product-name').first().waitFor();
}
async function search(page, q) {
  await waitProducts(page, async () => {
    await page.getByTestId('search-query').fill(q);
    await page.getByTestId('search-submit').click();
  });
}
async function openProduct(page, name) {
  if (RENTALS.includes(name)) {
    await page.goto('/rentals');
    await page.getByText(name, { exact: true }).first().click();
  } else {
    await home(page);
    await search(page, name);
    await page.getByTestId('product-name').filter({ hasText: exact(name) }).first().click();
  }
  await page.getByTestId('product-name').filter({ hasText: exact(name) }).waitFor();
}
async function addToCart(t, qty) {
  const { page, expect, toast } = t;
  if (qty && qty !== 1) await page.getByTestId('quantity').fill(String(qty));
  await page.getByTestId('add-to-cart').click();
  await expect(toast).toContainText('Product added to shopping cart.');
  await page.waitForTimeout(800);
}
async function cart(page) {
  await page.goto('/checkout');
  await page.getByTestId('cart-total').or(page.getByText('The cart is empty')).first().waitFor();
}
const row = (page, name) => page.getByRole('row', { name: new RegExp(esc(name)) });
async function setLineQty(page, name, qty) {
  const q = row(page, name).getByTestId('product-quantity');
  await q.fill(String(qty));
  await q.press('Tab');
  await page.waitForTimeout(1500);
}
async function pageNames(page) { return (await page.getByTestId('product-name').allInnerTexts()).map((s) => s.trim()); }
async function pagePrices(page) { return (await page.getByTestId('product-price').allInnerTexts()).map(money); }
async function allNames(page, max = 8) {
  const names = [];
  for (let i = 0; i < max; i++) {
    const n = await pageNames(page);
    names.push(...n);
    const next = page.getByTestId('pagination-next');
    if (!(await next.count())) break;
    const cls = `${await next.getAttribute('class') || ''} ${await next.locator('xpath=..').getAttribute('class') || ''}`;
    if (cls.includes('disabled')) break;
    await waitProducts(page, () => next.click());
    const n2 = await pageNames(page);
    if (n2[0] === n[0]) break;
  }
  return names;
}
async function tryLogin(page, email, password) {
  await page.goto('/auth/login');
  await page.getByTestId('email').fill(email);
  await page.getByTestId('password').fill(password);
  await page.getByTestId('login-submit').click();
  await page.getByTestId('nav-menu').or(page.getByTestId('login-error')).first().waitFor();
}
async function logout(page) {
  await page.getByTestId('nav-menu').click();
  await page.getByTestId('nav-sign-out').click();
  await page.getByTestId('nav-sign-in').waitFor();
}
async function fillRegister(page, o = {}) {
  const d = { first: 'Jane', last: 'Tester', dob: '1990-05-15', country: 'NL', postal: '1234AB', house: '12', street: 'Gerritsenstraat', city: 'Oosthuizen', state: 'Groningen', phone: '0612345678', email: `jane.${uniq()}@example.com`, password: PW, ...o };
  await page.goto('/auth/register');
  await page.getByTestId('first-name').fill(d.first);
  await page.getByTestId('last-name').fill(d.last);
  await page.getByTestId('dob').fill(d.dob);
  await page.getByTestId('country').selectOption(d.country);
  await page.getByTestId('postal_code').fill(d.postal);
  await page.getByTestId('house_number').fill(d.house);
  await page.waitForTimeout(2000); // let the postcode lookup finish before typing the address
  await page.getByTestId('street').fill(d.street);
  await page.getByTestId('city').fill(d.city);
  await page.getByTestId('state').fill(d.state);
  await page.getByTestId('phone').fill(d.phone);
  await page.getByTestId('email').fill(d.email);
  await page.getByTestId('password').fill(d.password);
  return d;
}
async function register(page, o) {
  const d = await fillRegister(page, o);
  await page.getByTestId('register-submit').click();
  await page.waitForURL(/\/auth\/login/, { timeout: 8000 }).catch(() => {});
  d.ok = /\/auth\/login/.test(page.url());
  if (!d.ok) d.error = (await page.getByTestId('register-error').innerText().catch(() => '')).trim();
  return d;
}
async function registerOk(page, o) {
  const d = await register(page, o);
  if (!d.ok) throw new Error(`Registration refused: ${d.error || 'no message'}`);
  return d;
}
async function fillAddress(page) {
  await page.getByTestId('country').selectOption('NL');
  await page.getByTestId('postal_code').fill('1234AB');
  await page.getByTestId('house_number').fill('12');
  await page.waitForTimeout(2500);
  for (const [f, v] of [['street', 'Gerritsenstraat'], ['city', 'Oosthuizen'], ['state', 'Groningen']]) {
    if (!(await page.getByTestId(f).inputValue())) await page.getByTestId(f).fill(v);
  }
}
async function guestToStep2(page) {
  await cart(page);
  await page.getByTestId('proceed-1').click();
  await page.getByRole('tab', { name: 'Continue as Guest' }).click();
}
async function guestToPayment(t, product = PLIERS) {
  const { page } = t;
  await openProduct(page, product);
  await addToCart(t);
  await guestToStep2(page);
  await page.getByTestId('guest-email').fill(`jane.guest.${uniq()}@example.com`);
  await page.getByTestId('guest-first-name').fill('Jane');
  await page.getByTestId('guest-last-name').fill('Guest');
  await page.getByTestId('guest-submit').click();
  await page.getByTestId('proceed-2-guest').click();
  await fillAddress(page);
  await page.getByTestId('proceed-3').click();
  await page.getByTestId('payment-method').waitFor();
}
async function customerToPayment(page) {
  await cart(page);
  await page.getByTestId('proceed-1').click();
  await page.getByText('you are already logged in').waitFor();
  await page.getByTestId('proceed-2').click();
  await page.getByTestId('street').waitFor();
  await page.waitForTimeout(1500);
  for (const [f, v] of [['postal_code', '1234AB'], ['house_number', '12'], ['street', 'Gerritsenstraat'], ['city', 'Oosthuizen'], ['state', 'Groningen']]) {
    if (!(await page.getByTestId(f).inputValue())) await page.getByTestId(f).fill(v);
  }
  if (!(await page.getByTestId('country').inputValue())) await page.getByTestId('country').selectOption('NL');
  await page.getByTestId('proceed-3').click();
  await page.getByTestId('payment-method').waitFor();
}
const PAY = {
  'credit-card': { credit_card_number: '4111-1111-1111-1111', expiration_date: '12/2030', cvv: '123', card_holder_name: 'Jane Guest' },
  'bank-transfer': { bank_name: 'ING Bank', account_name: 'Jane Doe', account_number: '123456789' },
  'gift-card': { gift_card_number: 'ABCD1234EFGH5678', validation_code: 'AB12' },
  'cash-on-delivery': {},
  'buy-now-pay-later': {},
};
async function choosePay(page, method, fields = PAY[method]) {
  await page.getByTestId('payment-method').selectOption(method);
  if (method === 'buy-now-pay-later') await page.getByTestId('monthly_installments').selectOption('6');
  for (const [k, v] of Object.entries(fields || {})) {
    await page.getByTestId(k).fill(v);
    await page.getByTestId(k).press('Tab');
  }
}
async function payAndConfirm(t, method) {
  const { page, expect } = t;
  await choosePay(page, method);
  await page.getByTestId('finish').click();
  await expect(page.getByTestId('payment-success-message')).toHaveText('Payment was successful');
  await page.getByTestId('finish').click();
  await expect(page.locator('#order-confirmation')).toContainText('Thanks for your order! Your invoice number is', { timeout: 20000 });
  return (await page.locator('#invoice-number').innerText()).trim();
}
async function fieldError(page, field, value, errorId = `${field}-error`) {
  await page.getByTestId(field).fill(value);
  await page.getByTestId(field).press('Tab');
  await page.waitForTimeout(300);
  const e = page.getByTestId(errorId);
  return (await e.isVisible()) ? (await e.innerText()).trim() : '';
}
async function payError(page, field, value) {
  await page.getByTestId(field).fill(value);
  await page.getByTestId(field).press('Tab');
  await page.waitForTimeout(300);
  const box = page.getByTestId(field).locator('xpath=ancestor::div[contains(@class,"mb-3") or contains(@class,"form-group")][1]');
  const txt = (await box.innerText().catch(() => '')).replace(/\s+/g, ' ');
  return { txt, disabled: await page.getByTestId('finish').isDisabled() };
}
async function adminSettings(t, fn) {
  await t.login(...ADMIN);
  await t.page.goto('/admin/settings');
  await t.page.getByTestId('settings-submit').waitFor();
  await fn(t.page);
  await t.page.getByTestId('settings-submit').click();
  await t.expect(t.page.getByText('Settings saved!')).toBeVisible();
  await logout(t.page);
}
async function adminSearch(page, entity, q) {
  await page.goto(`/admin/${entity === 'category' ? 'categories' : entity + 's'}`);
  await page.getByTestId(`${entity}-search-query`).fill(q);
  await page.getByTestId(`${entity}-search-submit`).click();
  await page.waitForTimeout(1500);
}
async function sendContact(page, { subject = 'customer-service', message = chars(60, 'm'), first, last, email } = {}) {
  await page.goto('/contact');
  if (first) {
    await page.getByTestId('first-name').fill(first);
    await page.getByTestId('last-name').fill(last);
    await page.getByTestId('email').fill(email);
  }
  await page.getByTestId('subject').selectOption(subject);
  await page.getByTestId('message').fill(message);
  await page.getByTestId('contact-submit').click();
}
function tmpFile(name, bytes) {
  const p = path.join(os.tmpdir(), `te-${name}`);
  fs.writeFileSync(p, 'x'.repeat(bytes));
  return p;
}

module.exports = [
  // ================= Register =================
  { id: 'TS-01', title: 'New customer registers successfully', writes: true, run: async (t) => {
    let d;
    await t.step('Fill all fields and register', async () => { d = await registerOk(t.page); });
    await t.step('Sign in with the new account', async () => { await t.login(d.email, d.password); await t.expect(t.page).toHaveURL(/\/account$/); t.note(`Account ${d.email}`); });
  } },
  { id: 'TS-02', title: 'Register with required fields missing', writes: false, run: async (t) => {
    const { page } = t;
    await t.step('Open register and submit the empty form', async () => {
      await page.goto('/auth/register');
      await page.getByTestId('register-submit').click();
      await page.waitForTimeout(800);
    });
    await t.step('Every field shows a required error', async () => {
      const ids = ['first-name', 'last-name', 'dob', 'country', 'postal_code', 'house_number', 'street', 'city', 'state', 'phone', 'email', 'password'];
      const missing = [];
      for (const id of ids) if (!(await page.getByTestId(`${id}-error`).isVisible())) missing.push(id);
      if (missing.length) throw new Error(`No error shown for: ${missing.join(', ')}`);
      t.expect(page.url()).toContain('/auth/register');
    });
  } },
  { id: 'TS-03', title: 'Name lengths at the limit', writes: true, run: async (t) => {
    await t.step('First name 40 and last name 20 are accepted', async () => { await registerOk(t.page, { first: chars(40, 'J'), last: chars(20, 'T') }); });
    await t.step('First name 41 is refused', async () => { const d = await register(t.page, { first: chars(41, 'J') }); if (d.ok) throw new Error('41-character first name was accepted'); });
    await t.step('Last name 21 is refused', async () => { const d = await register(t.page, { last: chars(21, 'T') }); if (d.ok) throw new Error('21-character last name was accepted'); });
  } },
  { id: 'TS-04', title: '⚠ Age outside 18–75', writes: true, run: async (t) => {
    const iso = (y, dDays = 0) => { const d = new Date(); d.setFullYear(d.getFullYear() - y); d.setDate(d.getDate() + dDays); return d.toISOString().slice(0, 10); };
    await t.step('18 minus 1 day is refused', async () => { const d = await register(t.page, { dob: iso(18, 1) }); if (d.ok) throw new Error('Under-18 customer was accepted'); t.expect(d.error).toContain('18'); });
    await t.step('Exactly 18 is accepted', async () => { await registerOk(t.page, { dob: iso(18) }); });
    await t.step('Exactly 75 is refused', async () => { const d = await register(t.page, { dob: iso(75) }); if (d.ok) throw new Error('75-year-old customer was accepted'); });
    await t.step('75 minus 1 day is accepted', async () => { await registerOk(t.page, { dob: iso(75, 1) }); });
  } },
  { id: 'TS-05', title: 'Postal code must match the country', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('Netherlands formats', async () => {
      await page.goto('/auth/register');
      await page.getByTestId('country').selectOption('NL');
      p.check(await fieldError(page, 'postal_code', '1234AB') === '', 'NL 1234AB shows an error');
      p.check(await fieldError(page, 'postal_code', '1234') !== '', 'NL 1234 shows no error');
    });
    await t.step('Poland formats', async () => {
      await page.getByTestId('country').selectOption('PL');
      p.check(await fieldError(page, 'postal_code', '12-345') === '', 'PL 12-345 shows an error');
      p.check(await fieldError(page, 'postal_code', '12345') !== '', 'PL 12345 shows no error');
      p.done();
    });
  } },
  { id: 'TS-06', title: 'Address lookup fills the address', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Enter country, postal code and house number', async () => {
      await page.goto('/auth/register');
      await page.getByTestId('country').selectOption('NL');
      await page.getByTestId('postal_code').fill('1234AB');
      await page.getByTestId('house_number').fill('12');
    });
    await t.step('Street, city and state are filled', async () => {
      await expect(page.getByTestId('street')).not.toHaveValue('', { timeout: 10000 });
      await expect(page.getByTestId('city')).not.toHaveValue('');
      await expect(page.getByTestId('state')).not.toHaveValue('');
      t.note(`Filled: ${await page.getByTestId('street').inputValue()}, ${await page.getByTestId('city').inputValue()}`);
    });
  } },
  { id: 'TS-07', title: 'Address field limits', writes: true, run: async (t) => {
    await t.step('All address fields at the maximum are accepted', async () => { await registerOk(t.page, { street: chars(70, 's'), house: chars(10, '1'), city: chars(40, 'c'), state: chars(40, 'z') }); });
    for (const [f, k, n, c] of [['street', 'street', 71, 's'], ['house_number', 'house', 11, '1'], ['city', 'city', 41, 'c'], ['state', 'state', 41, 'z']]) {
      await t.step(`${f} ${n} characters is refused`, async () => {
        const d = await register(t.page, { [k]: chars(n, c) });
        if (d.ok) throw new Error(`${f} with ${n} characters was accepted`);
      });
    }
  } },
  { id: 'TS-08', title: 'Phone accepts digits only', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('Enter each phone and leave the field', async () => {
      await page.goto('/auth/register');
      p.check(await fieldError(page, 'phone', '0612345678') === '', 'digits show an error');
      const e1 = await fieldError(page, 'phone', '+31612345678');
      p.check(e1.includes('Only numbers are allowed.'), `+31... error was "${e1}"`);
      const e2 = await fieldError(page, 'phone', '06-1234');
      p.check(e2.includes('Only numbers are allowed.'), `06-1234 error was "${e2}"`);
      p.done();
    });
  } },
  { id: 'TS-09', title: 'Email format, length and uniqueness', writes: true, run: async (t) => {
    const { page, expect } = t;
    const longEmail = (len) => { const local = `j${uniq()}`; const labels = []; let used = local.length + 1 + 4; while (used < len) { const n = Math.min(60, len - used - (labels.length ? 1 : 0)); if (n < 1) break; labels.push('d'.repeat(n)); used += n + (labels.length > 1 ? 1 : 0); } return `${local}@${labels.join('.')}.com`; };
    await t.step('Invalid format is refused', async () => { await page.goto('/auth/register'); const e = await fieldError(page, 'email', 'jane.example.com'); expect(e).not.toBe(''); });
    await t.step('Already registered email is refused', async () => { const d = await register(page, { email: C2[0] }); if (d.ok) throw new Error('Duplicate email accepted'); expect(d.error).toContain('already exists'); });
    await t.step('256 characters is accepted', async () => { const e = longEmail(256); t.note(`256-char email length ${e.length}`); await registerOk(page, { email: e }); });
    await t.step('257 characters is refused', async () => { const d = await register(page, { email: longEmail(257) }); if (d.ok) throw new Error('257-character email accepted'); });
  } },
  { id: 'TS-10', title: '⚠ Password policy', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('Weak passwords show errors', async () => {
      await page.goto('/auth/register');
      for (const [pw, what] of [['jane#test1990', 'no capital'], ['Jane#Testing', 'no number'], ['JaneTest1990', 'no symbol']]) {
        p.check(await fieldError(page, 'password', pw) !== '', `${what} (${pw}) shows no error`);
      }
      p.check(await fieldError(page, 'password', 'Jane#Test1990') === '', 'valid password shows an error');
    });
    await t.step('7 characters is refused with an 8-character message', async () => {
      const e = await fieldError(page, 'password', 'Ja#1bcd');
      p.check(e !== '', '7 characters shows no error');
      p.check(/8/.test(e), `min-length message says "${e}" (requirement: 8 characters)`);
      t.note('Breached-password check (Password1!) needs a server submit: not run');
      p.done();
    });
  } },
  { id: 'TS-11', title: '? Same email in a different case', writes: true, run: async (t) => {
    let d;
    await t.step('Register an email', async () => { d = await registerOk(t.page); });
    await t.step('Register it again in capitals', async () => {
      const d2 = await register(t.page, { email: d.email.toUpperCase() });
      t.note('Assumption: should be refused as already registered');
      if (d2.ok) throw new Error('Same email in capitals was accepted as a new account');
    });
  } },
  { id: 'TS-12', title: "Registering doesn't sign you in", writes: true, run: async (t) => {
    const { page, expect } = t;
    await t.step('Register', async () => { await registerOk(page); });
    await t.step('Header shows Sign in', async () => { await expect(page.getByTestId('nav-sign-in')).toBeVisible(); });
    await t.step('/account sends to /auth/login', async () => { await page.goto('/account'); await expect(page).toHaveURL(/\/auth\/login/); });
  } },

  // ================= Sign in and account =================
  { id: 'TS-13', title: 'Customer and admin sign in', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Customer lands on /account', async () => { await t.login(...C2); await expect(page).toHaveURL(/\/account$/); });
    await t.step('Admin lands on /admin/dashboard', async () => { await logout(page); await t.login(...ADMIN); await expect(page).toHaveURL(/\/admin\/dashboard/); });
  } },
  { id: 'TS-14', title: 'Wrong or unknown credentials', writes: true, run: async (t) => {
    const { page, expect } = t; let d;
    await t.step('Unknown email', async () => { await tryLogin(page, `nobody.${uniq()}@example.com`, PW); await expect(page.getByTestId('login-error')).toHaveText('Invalid email or password'); });
    await t.step('Wrong password on a fresh account', async () => { d = await registerOk(page); await tryLogin(page, d.email, 'Wrong#Pass1'); await expect(page.getByTestId('login-error')).toHaveText('Invalid email or password'); });
  } },
  { id: 'TS-15', title: 'Account locks after 3 failures', writes: true, run: async (t) => {
    const { page, expect } = t; let d;
    await t.step('Sign in wrongly 3 times', async () => { d = await registerOk(page); for (let i = 0; i < 3; i++) await tryLogin(page, d.email, 'Wrong#Pass1'); });
    await t.step('Correct password is refused as locked', async () => { await tryLogin(page, d.email, d.password); await expect(page.getByTestId('login-error')).toContainText('Account locked, too many failed attempts'); });
  } },
  { id: 'TS-16', title: 'Successful sign-in resets the count', writes: true, run: async (t) => {
    const { page, expect } = t; let d;
    await t.step('2 wrong tries then a correct sign-in', async () => { d = await registerOk(page); for (let i = 0; i < 2; i++) await tryLogin(page, d.email, 'Wrong#Pass1'); await tryLogin(page, d.email, d.password); await expect(page.getByTestId('nav-menu')).toBeVisible(); await logout(page); });
    await t.step('2 more wrong tries then a correct sign-in is not locked', async () => { for (let i = 0; i < 2; i++) await tryLogin(page, d.email, 'Wrong#Pass1'); await tryLogin(page, d.email, d.password); await expect(page.getByTestId('nav-menu')).toBeVisible(); });
  } },
  { id: 'TS-17', title: 'Admin unlocks a customer', writes: true, timeout: 180000, run: async (t) => {
    const { page, expect } = t; let d;
    await t.step('Lock a fresh account', async () => { d = await registerOk(page); for (let i = 0; i < 3; i++) await tryLogin(page, d.email, 'Wrong#Pass1'); await tryLogin(page, d.email, d.password); await expect(page.getByTestId('login-error')).toContainText('locked'); });
    await t.step('Admin sets failed attempts to 0', async () => {
      await t.login(...ADMIN);
      await adminSearch(page, 'user', d.email);
      await row(page, d.email).locator('[data-test^="user-edit-"]').click();
      await page.getByTestId('failed_login_attempts').fill('0');
      if (!(await page.getByTestId('enabled').isChecked())) await page.getByTestId('enabled').check();
      await page.getByTestId('user-submit').click();
      await expect(page.getByText('User saved!')).toBeVisible();
      await logout(page);
    });
    await t.step('Customer signs in', async () => { await t.login(d.email, d.password); });
  } },
  { id: 'TS-18', title: 'Pages are protected by role', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Guest opening /account goes to sign-in', async () => { await page.goto('/account'); await expect(page).toHaveURL(/\/auth\/login/); });
    await t.step('Customer opening /admin goes to sign-in', async () => { await t.login(...C2); await page.goto('/admin/dashboard'); await expect(page).toHaveURL(/\/auth\/login/); });
  } },
  { id: 'TS-19', title: 'Forgot password', writes: true, run: async (t) => {
    const { page, expect } = t; let d;
    await t.step('Known email gets a reset', async () => {
      d = await registerOk(page);
      await page.goto('/auth/forgot-password');
      await page.getByTestId('email').fill(d.email);
      await page.getByTestId('forgot-password-submit').click();
      await expect(page.getByText('Your password is successfully updated!')).toBeVisible();
    });
    await t.step('Sign in with welcome02', async () => { await t.login(d.email, 'welcome02'); await logout(page); });
    await t.step('Unknown email is refused', async () => {
      await page.goto('/auth/forgot-password');
      await page.getByTestId('email').fill(`nobody.${uniq()}@example.com`);
      await page.getByTestId('forgot-password-submit').click();
      await page.waitForTimeout(2000);
      await expect(page.getByText('Your password is successfully updated!')).toHaveCount(0);
    });
  } },
  { id: 'TS-20', title: 'Profile update', writes: true, run: async (t) => {
    const { page, expect } = t; const p = problems(); let d;
    await t.step('Change first name and save', async () => {
      d = await registerOk(page); await t.login(d.email, d.password);
      await page.goto('/account/profile');
      await expect(page.getByTestId('first-name')).toHaveValue(d.first);
      await page.getByTestId('first-name').fill('Janet');
      await page.getByTestId('update-profile-submit').click();
      await expect(page.getByText('Your profile is successfully updated!')).toBeVisible();
    });
    await t.step('Reload keeps the change', async () => { await page.reload(); await expect(page.getByTestId('first-name')).toHaveValue('Janet'); });
    await t.step('Phone limits', async () => {
      p.check(await fieldError(page, 'phone', '123456') !== '', '6-character phone shows no error');
      p.check(await fieldError(page, 'phone', '1234567') === '', '7-character phone shows an error');
      p.check(await fieldError(page, 'phone', chars(25, '1')) !== '', '25-character phone shows no error');
      p.check(await fieldError(page, 'phone', '+31 (6) 123-45.67') === '', '"+31 (6) 123-45.67" shows an error');
      p.done();
    });
  } },
  { id: 'TS-21', title: 'Change password', writes: true, run: async (t) => {
    const { page } = t; const p = problems(); let d;
    const tryChange = async (cur, nw, conf) => {
      await page.goto('/account/profile');
      await page.getByTestId('current-password').fill(cur);
      await page.getByTestId('new-password').fill(nw);
      await page.getByTestId('new-password-confirm').fill(conf);
      const btn = page.getByTestId('change-password-submit');
      if (await btn.isDisabled()) return false;
      await btn.click();
      return page.getByText('Your password is successfully updated!').waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
    };
    await t.step('Invalid changes are refused', async () => {
      d = await registerOk(page); await t.login(d.email, d.password);
      p.check(!(await tryChange('Wrong#Pass1', 'Nw#Pass2024xy', 'Nw#Pass2024xy')), 'wrong current password accepted');
      p.check(!(await tryChange(d.password, d.password, d.password)), 'same as current accepted');
      p.check(!(await tryChange(d.password, 'Nw#Pass2024xy', 'Nw#Pass2024xz')), 'mismatched confirmation accepted');
      p.check(!(await tryChange(d.password, 'weakpass', 'weakpass')), 'weak password accepted');
    });
    await t.step('Valid change succeeds', async () => { p.check(await tryChange(d.password, 'Nw#Pass2024xy', 'Nw#Pass2024xy'), 'valid change refused'); p.done(); });
  } },

  // ================= Search and filters =================
  { id: 'TS-22', title: 'Search products by name', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Search "pliers"', async () => {
      await home(page); await search(page, 'pliers');
      await expect(page.getByTestId('search-result-count')).toContainText("found for 'pliers'");
      const names = await pageNames(page);
      const bad = names.filter((n) => !/pliers/i.test(n));
      if (bad.length) throw new Error(`Not matching: ${bad.join(', ')}`);
    });
    await t.step('Search "Thor"', async () => { await search(page, 'Thor'); await expect(page.getByTestId('search-result-count')).toContainText("1 product found for 'Thor'"); });
    await t.step('Search "xyzxyz"', async () => { await search(page, 'xyzxyz'); await expect(page.getByTestId('no-results')).toHaveText('There are no products found.'); });
  } },
  { id: 'TS-23', title: 'Search query length', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    const runs = async (q) => { await home(page); await page.getByTestId('search-query').fill(q); await page.getByTestId('search-submit').click(); await page.waitForTimeout(1500); return page.getByTestId('search-caption').isVisible(); };
    await t.step('2, 3, 40 and 41 characters', async () => {
      p.check(!(await runs('pl')), '2 characters searched');
      p.check(await runs('pli'), '3 characters did not search');
      p.check(await runs(chars(40, 'x')), '40 characters did not search');
      p.check(!(await runs(chars(41, 'x'))), '41 characters searched');
      p.done();
    });
  } },
  { id: 'TS-24', title: '? Search in descriptions', writes: false, run: async (t) => {
    await t.step('Search a word only in descriptions', async () => {
      await home(t.page); await search(t.page, 'durable');
      t.note('Assumption: descriptions are not searched');
      await t.expect(t.page.getByTestId('no-results')).toBeVisible();
    });
  } },
  { id: 'TS-25', title: 'Category and brand filters', writes: false, timeout: 180000, run: async (t) => {
    const { page } = t; let hammer, pliers;
    const only = async (labels) => { await home(page); for (const l of labels) await waitProducts(page, () => page.getByLabel(l, { exact: true }).check()); return allNames(page); };
    await t.step('Each category alone', async () => { hammer = await only(['Hammer']); pliers = await only(['Pliers']); });
    await t.step('Hammer + Pliers shows either category', async () => {
      const both = await only(['Hammer', 'Pliers']);
      const want = new Set([...hammer, ...pliers]);
      if (both.length !== want.size || both.some((n) => !want.has(n))) throw new Error(`Got ${both.length}, expected ${want.size} (${hammer.length} hammer + ${pliers.length} pliers)`);
      t.note(`Hammer ${hammer.length}, Pliers ${pliers.length}, both ${both.length}`);
    });
    await t.step('Pliers + MightyCraft Hardware shows only both', async () => {
      const both = await only(['Pliers', 'MightyCraft Hardware']);
      if (!both.length || both.some((n) => !pliers.includes(n))) throw new Error(`Got: ${both.join(', ')}`);
      t.note(`Pliers + MightyCraft: ${both.join(', ')}`);
    });
  } },
  { id: 'TS-26', title: '⚠ Price range filter', writes: false, run: async (t) => {
    const { page } = t;
    await t.step('Lower the maximum', async () => {
      await home(page);
      await waitProducts(page, async () => { const h = page.locator('.ngx-slider-pointer-max'); await h.focus(); for (let i = 0; i < 8; i++) await h.press('PageDown'); });
      const max = money(await page.locator('.ngx-slider-model-high').innerText());
      const over = (await pagePrices(page)).filter((p) => p > max);
      if (over.length) throw new Error(`Prices above $${max}: ${over.join(', ')}`);
      t.note(`Max set to $${max}`);
    });
    await t.step('Raise the minimum', async () => {
      await home(page);
      await waitProducts(page, async () => { const h = page.locator('.ngx-slider-pointer-min'); await h.focus(); for (let i = 0; i < 5; i++) await h.press('PageUp'); });
      const min = money(await page.locator('.ngx-slider-model-value').first().innerText());
      const prices = await pagePrices(page);
      const under = prices.filter((p) => p < min);
      if (under.length) throw new Error(`Prices below $${min}: ${under.join(', ')}`);
      t.note(`Min set to $${min}, ${prices.length} products on page 1; default range 0–200 hides items over $200`);
    });
  } },
  { id: 'TS-27', title: 'Sort the list', writes: false, timeout: 180000, run: async (t) => {
    const { page } = t; const p = problems();
    const cmpName = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
    const sorts = [['name,asc', (a, b) => cmpName(a.n, b.n) <= 0], ['name,desc', (a, b) => cmpName(a.n, b.n) >= 0], ['price,asc', (a, b) => a.p <= b.p], ['price,desc', (a, b) => a.p >= b.p]];
    const items = async () => { const n = await pageNames(page); const pr = await pagePrices(page); return n.map((x, i) => ({ n: x, p: pr[i] })); };
    for (const [v, ok] of sorts) {
      await t.step(`Sort ${v} across pages 1 and 2`, async () => {
        await home(page);
        await waitProducts(page, () => page.getByTestId('sort').selectOption(v));
        const a = await items();
        await waitProducts(page, () => page.getByRole('button', { name: 'Page-2' }).click());
        const list = [...a, ...(await items())];
        for (let i = 1; i < list.length; i++) if (!ok(list[i - 1], list[i])) { p.check(false, `${v}: "${list[i - 1].n}" ($${list[i - 1].p}) before "${list[i].n}" ($${list[i].p})`); break; }
      });
    }
    await t.step('CO2 sort options exist', async () => {
      for (const v of ['co2_rating,asc', 'co2_rating,desc']) p.check(await page.getByTestId('sort').locator(`option[value="${v}"]`).count() === 1, `option ${v} missing`);
      t.note('CO2 order itself not checked (rating not readable from the grid)');
      p.done();
    });
  } },
  { id: 'TS-28', title: 'Pagination', writes: false, run: async (t) => {
    const { page, expect } = t; let p1;
    await t.step('Page 1 has 9 products', async () => { await home(page); p1 = await pageNames(page); expect(p1.length).toBe(9); });
    await t.step('Page 2 shows other products', async () => {
      await waitProducts(page, () => page.getByRole('button', { name: 'Page-2' }).click());
      const p2 = await pageNames(page);
      if (p2.some((n) => p1.includes(n))) throw new Error('Page 2 repeats page 1 products');
    });
    await t.step('A filter change returns to page 1', async () => {
      await waitProducts(page, () => page.getByLabel('Hand Tools', { exact: true }).check());
      const a = await pageNames(page);
      await home(page);
      await waitProducts(page, () => page.getByLabel('Hand Tools', { exact: true }).check());
      expect(a).toEqual(await pageNames(page));
    });
  } },
  { id: 'TS-29', title: 'Eco features', writes: false, timeout: 150000, run: async (t) => {
    const { page, expect } = t;
    await t.step('Eco filter keeps Wood Saw (B)', async () => { await home(page); await search(page, 'Wood Saw'); await waitProducts(page, () => page.getByTestId('eco-friendly-filter').check()); await expect(page.getByTestId('product-name').filter({ hasText: exact('Wood Saw') })).toHaveCount(1); });
    await t.step('Eco filter hides Combination Pliers (D)', async () => { await home(page); await search(page, PLIERS); await waitProducts(page, () => page.getByTestId('eco-friendly-filter').check()); await expect(page.getByTestId('product-name').filter({ hasText: exact(PLIERS) })).toHaveCount(0); });
    await t.step('Admin turns the CO2 setting off', async () => { await adminSettings(t, async (pg) => { if (await pg.getByTestId('co2-scale-toggle').isChecked()) await pg.getByTestId('co2-scale-toggle').uncheck(); }); });
    await t.step('Badges, eco filter and CO2 sort are hidden', async () => {
      await home(page);
      await expect(page.getByTestId('co2-rating-badge')).toHaveCount(0);
      await expect(page.getByTestId('eco-friendly-filter')).toHaveCount(0);
      await expect(page.getByTestId('sort').locator('option[value="co2_rating,asc"]')).toHaveCount(0);
    });
  } },
  { id: 'TS-30', title: 'Out-of-stock product', writes: false, run: async (t) => {
    await t.step('Open Long Nose Pliers', async () => { await openProduct(t.page, 'Long Nose Pliers'); });
    await t.step('Out of stock and Add to cart disabled', async () => { await t.expect(t.page.getByTestId('out-of-stock')).toHaveText(/Out of stock/); await t.expect(t.page.getByTestId('add-to-cart')).toBeDisabled(); });
  } },

  // ================= Cart and discounts =================
  { id: 'TS-31', title: 'Add products to the cart', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Add 1 x Combination Pliers', async () => { await openProduct(page, PLIERS); await addToCart(t, 1); await expect(page.getByTestId('cart-quantity')).toHaveText('1'); });
    await t.step('Add 3 more', async () => { await addToCart(t, 3); await expect(page.getByTestId('cart-quantity')).toHaveText('4'); });
    await t.step('Cart has one line with quantity 4', async () => { await cart(page); await expect(page.getByTestId('product-title')).toHaveCount(1); await expect(row(page, PLIERS).getByTestId('product-quantity')).toHaveValue('4'); });
  } },
  { id: 'TS-32', title: 'Quantity limits', writes: false, run: async (t) => {
    const { page, expect, toast } = t;
    await t.step('Product page: 100 becomes 99, 0 becomes 1', async () => {
      await openProduct(page, PLIERS);
      const q = page.getByTestId('quantity');
      await q.fill('100'); await q.press('Tab');
      await expect(toast).toContainText('You can order at most 99 of this product.');
      await expect(q).toHaveValue('99');
      await q.fill('0'); await q.press('Tab');
      await expect(q).toHaveValue('1');
    });
    await t.step('Cart: 100 becomes 99, 0 becomes 1', async () => {
      await addToCart(t, 1); await cart(page);
      await setLineQty(page, PLIERS, 100);
      await expect(toast).toContainText('You can order at most 99 of this product.');
      await expect(row(page, PLIERS).getByTestId('product-quantity')).toHaveValue('99');
      await setLineQty(page, PLIERS, 0);
      await expect(row(page, PLIERS).getByTestId('product-quantity')).toHaveValue('1');
    });
  } },
  { id: 'TS-33', title: 'Change and remove lines', writes: false, run: async (t) => {
    const { page, expect, toast } = t;
    await t.step('Cart with Pliers x 2 and Claw Hammer', async () => { await openProduct(page, PLIERS); await addToCart(t, 2); await openProduct(page, 'Claw Hammer'); await addToCart(t, 1); await cart(page); });
    await t.step('Change Pliers to 5', async () => { await setLineQty(page, PLIERS, 5); await expect(toast).toContainText('Product quantity updated.'); await expect(row(page, PLIERS).getByTestId('line-price')).toHaveText('$70.75'); });
    await t.step('Delete Claw Hammer', async () => { await row(page, 'Claw Hammer').locator('a.btn-danger').click(); await expect(toast).toContainText('Product deleted.'); });
    await t.step('Delete the last line', async () => { await row(page, PLIERS).locator('a.btn-danger').click(); await expect(page.getByText('The cart is empty. Nothing to display.')).toBeVisible(); });
  } },
  { id: 'TS-34', title: 'Only one Thor Hammer', writes: false, run: async (t) => {
    const { page, expect, toast } = t;
    await t.step('Add 1 Thor Hammer', async () => { await openProduct(page, 'Thor Hammer'); await addToCart(t, 1); });
    await t.step('Adding again is refused', async () => { await page.getByTestId('add-to-cart').click(); await expect(toast).toContainText('You can only have one Thor Hammer in the cart.'); });
    await t.step('Quantity 2 in the cart is refused', async () => { await cart(page); await setLineQty(page, 'Thor Hammer', 2); await page.reload(); await expect(row(page, 'Thor Hammer').getByTestId('product-quantity')).toHaveValue('1'); });
  } },
  { id: 'TS-35', title: 'Rental plus product discount', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Add Combination Pliers and Excavator 1 hour', async () => { await openProduct(page, PLIERS); await addToCart(t); await openProduct(page, 'Excavator'); await addToCart(t); await cart(page); });
    await t.step('15 % discount applies', async () => {
      await expect(page.getByTestId('cart-subtotal')).toHaveText('$150.65');
      await expect(page.getByTestId('cart-discount')).toContainText('22.60');
      await expect(page.getByTestId('cart-total')).toHaveText('$128.05');
    });
    await t.step('Removing the rental removes the discount', async () => { await row(page, 'Excavator').locator('a.btn-danger').click(); await page.waitForTimeout(1500); await expect(page.getByTestId('cart-discount')).toHaveCount(0); });
  } },
  { id: 'TS-36', title: 'Eco discount', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Wood Saw x 2 + Pliers x 1', async () => { await openProduct(page, 'Wood Saw'); await addToCart(t, 2); await openProduct(page, PLIERS); await addToCart(t); await cart(page); });
    await t.step('Eco discount $1.93, total $36.58', async () => { await expect(page.getByTestId('cart-eco-discount')).toContainText('1.93'); await expect(page.getByTestId('cart-total')).toHaveText('$36.58'); });
    await t.step('Exactly half A/B: no eco discount', async () => { await setLineQty(page, 'Wood Saw', 1); await expect(page.getByTestId('cart-eco-discount')).toHaveCount(0); await expect(page.getByTestId('cart-total')).toHaveText('$26.33'); });
  } },
  { id: 'TS-37', title: 'Location discount', writes: false, timeout: 150000, context: { geolocation: { latitude: 52.37, longitude: 4.89 }, permissions: ['geolocation'] }, run: async (t) => {
    const { page, expect } = t;
    await t.step('Admin enables geolocation', async () => { await adminSettings(t, async (pg) => { if (!(await pg.getByTestId('geolocation').isChecked())) await pg.getByTestId('geolocation').check(); }); });
    await t.step('Amsterdam: Bolt Cutters $38.73', async () => { await openProduct(page, 'Bolt Cutters'); await expect(page.getByTestId('offer-price')).toContainText('38.73', { timeout: 10000 }); });
    await t.step('Amsterdam: Combination Pliers normal price', async () => { await openProduct(page, PLIERS); await page.waitForTimeout(2000); await expect(page.getByTestId('offer-price')).toHaveCount(0); await expect(page.getByTestId('unit-price')).toHaveText('14.15'); });
    await t.step('Kansas: Bolt Cutters normal price', async () => { await t.ctx.setGeolocation({ latitude: 39.0, longitude: -98.0 }); await openProduct(page, 'Bolt Cutters'); await page.waitForTimeout(2000); await expect(page.getByTestId('offer-price')).toHaveCount(0); });
  } },
  { id: 'TS-38', title: 'Totals have no tax or shipping', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Add Pliers x 2 and Claw Hammer', async () => { await openProduct(page, PLIERS); await addToCart(t, 2); await openProduct(page, 'Claw Hammer'); await addToCart(t); });
    await t.step('Total $39.78, badge 3', async () => { await expect(page.getByTestId('cart-quantity')).toHaveText('3'); await cart(page); await expect(page.getByTestId('cart-total')).toHaveText('$39.78'); });
  } },
  { id: 'TS-39', title: '? Cart after signing in', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Fill the cart as a guest', async () => { await openProduct(page, PLIERS); await addToCart(t, 2); });
    await t.step('Sign in and open the cart', async () => {
      await t.login(...C2); await cart(page);
      t.note('Assumption: the guest cart is kept');
      await expect(row(page, PLIERS).getByTestId('product-quantity')).toHaveValue('2');
    });
  } },

  // ================= Rentals =================
  { id: 'TS-40', title: 'Browse rentals', writes: false, timeout: 150000, run: async (t) => {
    const { page, expect } = t;
    await t.step('Rentals page lists 3 machines per hour', async () => {
      await page.goto('/rentals');
      for (const r of RENTALS) await expect(page.getByText(r, { exact: true }).first()).toBeVisible();
    });
    await t.step('Home lists no rentals', async () => { await home(page); const names = await allNames(page); const found = names.filter((n) => RENTALS.includes(n)); if (found.length) throw new Error(`On home: ${found.join(', ')}`); });
  } },
  { id: 'TS-41', title: '⚠ Choose rental hours', writes: false, run: async (t) => {
    const { page, expect } = t;
    const setHours = async (keys) => { const h = page.locator('.ngx-slider-pointer').first(); await h.focus(); for (const k of keys) await h.press(k); };
    await t.step('3 hours = $409.50', async () => {
      await openProduct(page, 'Excavator'); await setHours(['ArrowRight', 'ArrowRight']);
      await expect(page.locator('#duration')).toContainText('3');
      await addToCart(t); await cart(page);
      expect(money(await row(page, 'Excavator').getByTestId('line-price').innerText())).toBeCloseTo(409.5, 2);
    });
    await t.step('10 hours = $1,365.00', async () => {
      await row(page, 'Excavator').locator('a.btn-danger').click(); await page.waitForTimeout(1000);
      await openProduct(page, 'Excavator'); await setHours(['End']);
      await expect(page.locator('#duration')).toContainText('10');
      await addToCart(t); await cart(page);
      expect(money(await row(page, 'Excavator').getByTestId('line-price').innerText())).toBeCloseTo(1365, 2);
    });
  } },
  { id: 'TS-42', title: '? Change hours in the cart', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('5 hours in the cart', async () => { await openProduct(page, 'Excavator'); await addToCart(t); await cart(page); await setLineQty(page, 'Excavator', 5); expect(money(await row(page, 'Excavator').getByTestId('line-price').innerText())).toBeCloseTo(682.5, 2); });
    await t.step('11 hours in the cart', async () => {
      await setLineQty(page, 'Excavator', 11);
      const v = await row(page, 'Excavator').getByTestId('product-quantity').inputValue();
      t.note(`Cart kept ${v} hours (slider stops at 10; requirement sets no maximum)`);
      expect(v).toBe('11');
    });
  } },
  { id: 'TS-43', title: 'Rentals always available', writes: false, run: async (t) => {
    for (const r of RENTALS) await t.step(`${r} can be added`, async () => { await openProduct(t.page, r); await t.expect(t.page.getByTestId('add-to-cart')).toBeEnabled(); await t.expect(t.page.getByTestId('out-of-stock')).toHaveCount(0); });
  } },
  { id: 'TS-44', title: '⚠ Rental category', writes: false, run: async (t) => {
    await t.step('Compare Excavator to read its category', async () => { await openProduct(t.page, 'Excavator'); await t.page.getByTestId('add-to-compare').click(); await t.page.goto('/comparison'); });
    await t.step('Category is a rental category', async () => {
      const c = (await t.page.getByTestId('compare-category').innerText()).replace(/\s+/g, ' ').trim();
      t.note(`Category shown: ${c}`);
      if (!/rent/i.test(c)) throw new Error(`Category is "${c}", expected a rental category`);
    });
  } },

  // ================= Checkout and payment =================
  { id: 'TS-45', title: 'Guest checkout end to end', writes: true, run: async (t) => {
    let inv;
    await t.step('Reach payment as a guest', async () => { await guestToPayment(t); });
    await t.step('Pay by card and confirm', async () => { inv = await payAndConfirm(t, 'credit-card'); t.note(`Invoice ${inv}`); });
    await t.step('Cart is empty', async () => { await t.expect(t.page.getByTestId('nav-cart')).toHaveCount(0); });
  } },
  { id: 'TS-46', title: 'Signed-in checkout', writes: true, run: async (t) => {
    const { page } = t;
    await t.step('Sign in and add a product', async () => { await t.login(...C2); await openProduct(page, PLIERS); await addToCart(t); });
    await t.step('Steps 2 and 3 are pre-filled', async () => { await customerToPayment(page); });
    await t.step('Pay by bank transfer and confirm', async () => { t.note(`Invoice ${await payAndConfirm(t, 'bank-transfer')}`); });
  } },
  { id: 'TS-47', title: 'Guest details checked', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('Open Continue as Guest', async () => { await openProduct(page, PLIERS); await addToCart(t); await guestToStep2(page); });
    await t.step('Fill each value', async () => {
      p.check(await fieldError(page, 'guest-email', '') !== '', 'empty email shows no error');
      p.check(await fieldError(page, 'guest-email', 'jane.example.com') !== '', 'invalid email shows no error');
      p.check(await fieldError(page, 'guest-first-name', 'J') !== '', '1-character first name shows no error');
      p.check(await fieldError(page, 'guest-first-name', 'Jo') === '', '"Jo" shows an error');
      p.done();
    });
  } },
  { id: 'TS-48', title: 'Billing address required and limited', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('Reach billing address with valid data', async () => {
      await openProduct(page, PLIERS); await addToCart(t); await guestToStep2(page);
      await page.getByTestId('guest-email').fill(`jane.${uniq()}@example.com`); await page.getByTestId('guest-first-name').fill('Jane'); await page.getByTestId('guest-last-name').fill('Guest');
      await page.getByTestId('guest-submit').click(); await page.getByTestId('proceed-2-guest').click();
      await fillAddress(page); await t.expect(page.getByTestId('proceed-3')).toBeEnabled();
    });
    await t.step('Empty fields and over-limit values disable Proceed', async () => {
      for (const f of ['postal_code', 'house_number', 'street', 'city', 'state']) {
        const v = await page.getByTestId(f).inputValue();
        await page.getByTestId(f).fill(''); await page.getByTestId(f).press('Tab');
        p.check(await page.getByTestId('proceed-3').isDisabled(), `empty ${f} leaves Proceed enabled`);
        await page.getByTestId(f).fill(v);
      }
      for (const [f, n] of [['street', 71], ['city', 41], ['state', 41], ['postal_code', 11], ['house_number', 11]]) {
        const v = await page.getByTestId(f).inputValue();
        await page.getByTestId(f).fill(chars(n, '1')); await page.getByTestId(f).press('Tab');
        const len = (await page.getByTestId(f).inputValue()).length;
        p.check(len < n || await page.getByTestId('proceed-3').isDisabled(), `${f} with ${n} characters leaves Proceed enabled`);
        await page.getByTestId(f).fill(v); await page.getByTestId(f).press('Tab');
      }
      p.done();
    });
  } },
  { id: 'TS-49', title: 'Pay by each method', writes: true, timeout: 420000, run: async (t) => {
    const invs = [];
    for (const m of ['credit-card', 'bank-transfer', 'cash-on-delivery', 'buy-now-pay-later', 'gift-card']) {
      await t.step(`Order with ${m}`, async () => { await guestToPayment(t); invs.push(await payAndConfirm(t, m)); });
    }
    t.note(`Invoices ${invs.join(', ')}`);
  } },
  { id: 'TS-50', title: 'Bank transfer fields checked', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('Reach payment and choose Bank Transfer', async () => { await guestToPayment(t); await page.getByTestId('payment-method').selectOption('bank-transfer'); });
    await t.step('Each invalid value is refused', async () => {
      p.check(await page.getByTestId('finish').isDisabled(), 'empty fields leave Check payment enabled');
      await choosePay(page, 'bank-transfer');
      let r = await payError(page, 'bank_name', 'ING 2'); p.check(r.txt.includes('Bank name can only contain letters and spaces.') && r.disabled, `bank name "ING 2": ${r.txt}`);
      await page.getByTestId('bank_name').fill('ING Bank');
      r = await payError(page, 'account_name', 'Jane@Doe'); p.check(r.disabled, 'account name "Jane@Doe" leaves Check payment enabled');
      await page.getByTestId('account_name').fill('Jane Doe');
      r = await payError(page, 'account_number', '1234AB'); p.check(r.txt.includes('Account number must be numeric.') && r.disabled, `account number "1234AB": ${r.txt}`);
      p.done();
    });
  } },
  { id: 'TS-51', title: '⚠ Credit card fields checked', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('Reach payment and choose Credit Card', async () => { await guestToPayment(t); await page.getByTestId('payment-method').selectOption('credit-card'); });
    await t.step('Each invalid value is refused', async () => {
      await choosePay(page, 'credit-card');
      const cases = [['credit_card_number', '4111111111111111', 'Invalid card number format.'], ['expiration_date', '11/2026', 'Expiration date must be in the future.'], ['expiration_date', '13/2030', 'Invalid date format. Use MM/YYYY.'], ['cvv', '12', 'CVV must be 3 or 4 digits.'], ['cvv', '12345', 'CVV must be 3 or 4 digits.'], ['card_holder_name', 'Jane 2', '']];
      for (const [f, v, msg] of cases) {
        const r = await payError(page, f, v);
        const msgOk = !msg || r.txt.includes(msg);
        p.check(msgOk && r.disabled, `${f} "${v}": ${msgOk ? '' : 'no message; '}${r.disabled ? '' : 'Check payment enabled'}`);
        await page.getByTestId(f).fill(PAY['credit-card'][f]); await page.getByTestId(f).press('Tab');
      }
    });
    await t.step('All fields empty', async () => {
      for (const f of Object.keys(PAY['credit-card'])) await page.getByTestId(f).fill('');
      await page.waitForTimeout(300);
      p.check(await page.getByTestId('finish').isDisabled(), 'all card fields empty leave Check payment enabled (known issue)');
      p.done();
    });
  } },
  { id: 'TS-52', title: '? Card expiring this month', writes: false, run: async (t) => {
    const { page } = t; const d = new Date(); const mm = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    await t.step('Fill the card with this month', async () => { await guestToPayment(t); await choosePay(page, 'credit-card', { ...PAY['credit-card'], expiration_date: mm }); const r = await payError(page, 'expiration_date', mm); if (r.disabled) throw new Error(`Form refuses ${mm}`); });
    await t.step('Check payment', async () => {
      await page.getByTestId('finish').click();
      await page.getByTestId('payment-success-message').or(page.getByTestId('payment-error-message')).first().waitFor();
      const ok = await page.getByTestId('payment-success-message').isVisible();
      t.note(`Form accepts ${mm}; payment check ${ok ? 'accepts' : 'refuses: ' + (await page.getByTestId('payment-error-message').innerText()).trim()} (requirement silent)`);
    });
  } },
  { id: 'TS-53', title: 'Gift card and instalments checked', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('Gift card values', async () => {
      await guestToPayment(t); await choosePay(page, 'gift-card');
      for (const v of ['ABCD1234EFGH567', 'ABCD1234EFGH56789', 'ABCD-1234-EFGH-56']) { const r = await payError(page, 'gift_card_number', v); p.check(r.disabled, `gift card "${v}" accepted`); }
      await page.getByTestId('gift_card_number').fill('ABCD1234EFGH5678');
      for (const v of ['AB1', 'AB123']) { const r = await payError(page, 'validation_code', v); p.check(r.disabled, `code "${v}" accepted`); }
    });
    await t.step('Instalments required, only 3, 6, 9, 12', async () => {
      await page.getByTestId('payment-method').selectOption('buy-now-pay-later');
      await page.waitForTimeout(300);
      p.check(await page.getByTestId('finish').isDisabled(), 'no instalments leaves Check payment enabled');
      const opts = (await page.getByTestId('monthly_installments').locator('option').evaluateAll((os) => os.map((o) => o.value))).filter(Boolean);
      p.check(opts.join(',') === '3,6,9,12', `options are ${opts.join(',')}`);
      p.done();
    });
  } },
  { id: 'TS-54', title: 'Confirm only after payment check', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Button reads Check payment and is disabled until valid', async () => {
      await guestToPayment(t); await page.getByTestId('payment-method').selectOption('credit-card');
      await expect(page.getByTestId('finish')).toBeDisabled(); await expect(page.getByTestId('finish')).toContainText('Check payment');
      await choosePay(page, 'credit-card');
    });
    await t.step('After the check it reads Confirm', async () => {
      await page.getByTestId('finish').click();
      await expect(page.getByTestId('payment-success-message')).toHaveText('Payment was successful');
      await expect(page.getByTestId('finish')).toContainText('Confirm');
      t.note('Confirm not clicked (it places a real order)');
    });
    await t.step('Reload returns to step 1 with the cart kept', async () => { await page.reload(); await expect(page.getByTestId('proceed-1')).toBeVisible(); await expect(row(page, PLIERS)).toHaveCount(1); });
  } },
  { id: 'TS-55', title: 'Order matches the cart', writes: true, timeout: 180000, run: async (t) => {
    const { page, expect } = t; let inv;
    await t.step('Cart with Pliers and Excavator 1 hour', async () => { await t.login(...C2); await openProduct(page, PLIERS); await addToCart(t); await openProduct(page, 'Excavator'); await addToCart(t); await cart(page); await expect(page.getByTestId('cart-total')).toHaveText('$128.05'); });
    await t.step('Order', async () => { await customerToPayment(page); inv = await payAndConfirm(t, 'cash-on-delivery'); });
    await t.step('Invoice total is $128.05', async () => {
      await page.goto('/account/invoices');
      await row(page, inv).getByRole('link', { name: 'Details' }).click();
      const tot = page.getByTestId('total').first();
      const v = (await tot.inputValue().catch(() => '')) || (await tot.innerText());
      expect(money(v)).toBeCloseTo(128.05, 2);
      t.note(`Invoice ${inv}`);
    });
  } },

  // ================= Favorites and comparison =================
  { id: 'TS-56', title: "⚠ Guest can't add favorites", writes: false, run: async (t) => {
    await t.step('Add to favourites as a guest', async () => { await openProduct(t.page, PLIERS); await t.page.getByTestId('add-to-favorites').click(); await t.expect(t.toast).toContainText('Unauthorized, can not add product to your favorite list.'); });
  } },
  { id: 'TS-57', title: 'Customer manages favorites', writes: true, run: async (t) => {
    const { page, expect, toast } = t;
    await t.step('Add a product', async () => { const d = await registerOk(page); await t.login(d.email, d.password); await openProduct(page, PLIERS); await page.getByTestId('add-to-favorites').click(); await expect(toast).toContainText('Product added to your favorites list.'); });
    await t.step('Add it again', async () => { await page.waitForTimeout(3000); await page.getByTestId('add-to-favorites').click(); await expect(toast).toContainText('Product already in your favorites list.'); });
    await t.step('Delete it from favorites', async () => {
      await openProduct(page, 'Claw Hammer'); await page.getByTestId('add-to-favorites').click(); await page.waitForTimeout(1000);
      await page.goto('/account/favorites'); await expect(page.locator('[data-test^="favorite-"]')).toHaveCount(2);
      await page.locator('[data-test^="favorite-"]').first().getByTestId('delete').click();
      await expect(page.locator('[data-test^="favorite-"]')).toHaveCount(1);
    });
  } },
  { id: 'TS-58', title: 'Favorites are personal', writes: true, run: async (t) => {
    const { page, expect } = t;
    await t.step('Customer A adds a favorite', async () => { const a = await registerOk(page); await t.login(a.email, a.password); await openProduct(page, 'Claw Hammer'); await page.getByTestId('add-to-favorites').click(); await page.waitForTimeout(1000); await logout(page); });
    await t.step('Customer B does not see it', async () => { const b = await registerOk(page); await t.login(b.email, b.password); await page.goto('/account/favorites'); await expect(page.getByText('There are no favorites yet.')).toBeVisible(); });
  } },
  { id: 'TS-59', title: 'Compare up to 4 products', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Toggle compare on 5 products', async () => { await home(page); const b = page.getByTestId('compare-btn'); for (let i = 0; i < 5; i++) { await b.nth(i).click(); await page.waitForTimeout(300); } await expect(page.getByTestId('comparison-bar')).toBeVisible(); });
    await t.step('Comparison shows 4 products', async () => {
      await page.getByTestId('compare-link').click();
      await expect(page.getByTestId('remove-product')).toHaveCount(4);
      for (const r of ['compare-price', 'compare-brand', 'compare-stock']) await expect(page.getByTestId(r).first()).toBeVisible();
    });
  } },
  { id: 'TS-60', title: 'Manage the comparison', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Select 2 and open the comparison', async () => { await home(page); await page.getByTestId('compare-btn').nth(0).click(); await page.getByTestId('compare-btn').nth(1).click(); await page.goto('/comparison'); await expect(page.getByTestId('remove-product')).toHaveCount(2); });
    await t.step('Remove one', async () => { await page.getByTestId('remove-product').first().click(); await expect(page.getByTestId('remove-product')).toHaveCount(1); });
    await t.step('Reload keeps the selection', async () => { await page.reload(); await expect(page.getByTestId('remove-product')).toHaveCount(1); });
    await t.step('Clear All shows the empty message', async () => { await page.getByTestId('clear-comparison').click(); await expect(page.getByTestId('comparison-empty')).toBeVisible(); });
  } },

  // ================= Contact =================
  { id: 'TS-61', title: 'Guest and customer send a message', writes: true, run: async (t) => {
    const { page, expect } = t; const ok = 'Thanks for your message! We will contact you shortly.';
    await t.step('Guest sends', async () => { await sendContact(page, { first: 'Jane', last: `Guest${uniq()}`, email: `jane.${uniq()}@example.com` }); await expect(page.getByText(ok)).toBeVisible(); });
    await t.step('Customer sends without name and email', async () => { await t.login(...C2); await page.goto('/contact'); await expect(page.getByTestId('first-name')).toHaveCount(0); await sendContact(page); await expect(page.getByText(ok)).toBeVisible(); });
  } },
  { id: 'TS-62', title: 'Required fields', writes: false, run: async (t) => {
    const { page } = t;
    await t.step('Send the empty form', async () => { await page.goto('/contact'); await page.getByTestId('contact-submit').click(); await page.waitForTimeout(800); });
    await t.step('Each field shows its error', async () => {
      const missing = [];
      for (const id of ['first-name', 'last-name', 'email', 'subject', 'message']) if (!(await page.getByTestId(`${id}-error`).isVisible())) missing.push(id);
      const e = await fieldError(page, 'email', 'jane.example.com');
      if (!e) missing.push('email format');
      if (missing.length) throw new Error(`No error for: ${missing.join(', ')}`);
    });
  } },
  { id: 'TS-63', title: '⚠ Message length', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    await t.step('49 characters is refused', async () => { await page.goto('/contact'); const e = await fieldError(page, 'message', chars(49, 'm')); p.check(e.includes('Message must be minimal 50 characters'), `49 chars: "${e}"`); });
    await t.step('50 and 250 characters show no error', async () => { p.check(await fieldError(page, 'message', chars(50, 'm')) === '', '50 chars shows an error'); p.check(await fieldError(page, 'message', chars(250, 'm')) === '', '250 chars shows an error'); });
    await t.step('251 characters is refused before Send', async () => {
      const e = await fieldError(page, 'message', chars(251, 'm'));
      t.note('Sending 50/250 needs --allow-writes; not sent');
      p.check(e !== '', '251 characters shows no error before Send (known issue)');
      p.done();
    });
  } },
  { id: 'TS-64', title: '⚠ Attachment rules', writes: false, run: async (t) => {
    const { page } = t; const p = problems();
    const attach = async (file) => { await page.getByTestId('attachment').setInputFiles(file); await page.waitForTimeout(500); const e = page.getByTestId('attachment-error'); return (await e.isVisible()) ? (await e.innerText()).trim() : ''; };
    await t.step('Attach each file', async () => {
      await page.goto('/contact');
      p.check(await attach(tmpFile('empty.txt', 0)) === '', 'empty.txt shows an error');
      const e1 = await attach(tmpFile('note.txt', 1024)); p.check(e1.includes('File should be empty.'), `note.txt 1 KB: "${e1}"`);
      const e2 = await attach(tmpFile('empty.pdf', 0)); p.check(e2.includes('File should have a txt extension.'), `empty.pdf: "${e2}"`);
      t.note('Not sent (sending needs --allow-writes)');
      p.done();
    });
  } },
  { id: 'TS-65', title: 'Message follow-up', writes: true, timeout: 200000, run: async (t) => {
    const { page, expect } = t; let d; const reply = `Reply ${uniq()} from the shop team`;
    await t.step('Customer sends a message', async () => { d = await registerOk(page, { last: `Msg${uniq()}` }); await t.login(d.email, d.password); await sendContact(page); await expect(page.getByText('Thanks for your message!')).toBeVisible(); await logout(page); });
    await t.step('Admin replies and sets IN_PROGRESS', async () => {
      await t.login(...ADMIN); await page.goto('/admin/messages');
      await row(page, d.last).locator('[data-test^="message-details-"]').first().click();
      await page.getByTestId('message').fill(reply); await page.getByTestId('reply-submit').click(); await page.waitForTimeout(1500);
      await page.getByTestId('status').selectOption('IN_PROGRESS'); await page.waitForTimeout(1500);
      await logout(page);
    });
    await t.step('Customer sees the reply and status', async () => {
      await t.login(d.email, d.password); await page.goto('/account/messages');
      await expect(page.getByRole('row').filter({ hasText: 'IN_PROGRESS' })).toHaveCount(1);
      await page.getByRole('link', { name: 'Details' }).first().click();
      await expect(page.getByText(reply)).toBeVisible();
    });
  } },

  // ================= Orders and invoices =================
  { id: 'TS-66', title: 'Invoice list and detail', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Open My invoices', async () => { await t.login(...C2); await page.goto('/account/invoices'); await expect(page.getByRole('link', { name: 'Details' }).first()).toBeVisible(); });
    await t.step('Open Details', async () => {
      await page.getByRole('link', { name: 'Details' }).first().click();
      for (const f of ['invoice-number', 'invoice-date', 'total', 'street', 'payment-method']) await expect(page.getByTestId(f).first()).toBeVisible();
      t.note(`Invoice ${await page.getByTestId('invoice-number').inputValue().catch(() => '')}`);
    });
  } },
  { id: 'TS-67', title: 'Customers see only their own invoices', writes: false, run: async (t) => {
    const { page } = t; let inv;
    await t.step('Note a customer2 invoice', async () => { await t.login(...C2); await page.goto('/account/invoices'); inv = (await page.getByRole('cell').filter({ hasText: /^INV-/ }).first().innerText()).trim(); await logout(page); });
    await t.step('customer3 does not see it', async () => { await t.login(...C3); await page.goto('/account/invoices'); await page.waitForTimeout(2000); const n = await page.getByRole('cell', { name: inv, exact: true }).count(); t.note(`customer2 invoice ${inv}`); if (n) throw new Error(`customer3 sees ${inv}`); });
  } },
  { id: 'TS-68', title: 'Invoice PDF', writes: true, timeout: 300000, run: async (t) => {
    const { page, expect } = t; let inv;
    await t.step('Order and open the invoice right away', async () => { await t.login(...C2); await openProduct(page, PLIERS); await addToCart(t); await customerToPayment(page); inv = await payAndConfirm(t, 'cash-on-delivery'); await page.goto('/account/invoices'); await row(page, inv).getByRole('link', { name: 'Details' }).click(); await expect(page.getByTestId('download-invoice')).toBeDisabled(); });
    await t.step('Download becomes enabled', async () => {
      for (let i = 0; i < 12; i++) { await page.waitForTimeout(10000); await page.reload(); if (await page.getByTestId('download-invoice').isEnabled()) return; }
      throw new Error('Download PDF still disabled after 2 minutes');
    });
  } },
  { id: 'TS-69', title: 'Order status moves forward', writes: true, run: async (t) => { t.skip('Needs about 30 minutes of waiting for the 10-minute status job: run by hand'); } },
  { id: 'TS-70', title: 'Reports count completed orders', writes: true, run: async (t) => { t.skip('Needs a COMPLETED order (about 30 minutes): run by hand'); } },
  { id: 'TS-71', title: '⚠ Ordering more than the stock', writes: true, timeout: 200000, run: async (t) => {
    const { page } = t; let stock; const product = 'Claw Hammer';
    const readStock = async () => { await t.login(...ADMIN); await adminSearch(page, 'product', product); const cells = await row(page, product).first().getByRole('cell').allInnerTexts(); await logout(page); return parseInt(cells[2], 10); };
    await t.step('Read the stock as admin', async () => { stock = await readStock(); t.note(`Stock ${stock}`); if (!(stock > 0 && stock < 99)) t.skip(`Stock ${stock} can't be exceeded within the 99 limit`); });
    await t.step('Order stock + 1', async () => {
      await openProduct(page, product); await addToCart(t, stock + 1); await guestToStep2(page);
      await page.getByTestId('guest-email').fill(`jane.${uniq()}@example.com`); await page.getByTestId('guest-first-name').fill('Jane'); await page.getByTestId('guest-last-name').fill('Guest');
      await page.getByTestId('guest-submit').click(); await page.getByTestId('proceed-2-guest').click(); await fillAddress(page); await page.getByTestId('proceed-3').click();
      await choosePay(page, 'cash-on-delivery'); await page.getByTestId('finish').click(); await page.waitForTimeout(2000); await page.getByTestId('finish').click(); await page.waitForTimeout(4000);
      if (await page.locator('#order-confirmation').isVisible()) { const after = await readStock(); throw new Error(`Order accepted; stock went from ${stock} to ${after}`); }
    });
  } },

  // ================= Admin =================
  { id: 'TS-72', title: 'Manage brands', writes: true, timeout: 180000, run: async (t) => {
    const { page, expect, toast } = t; const u = uniq(); const slug = `test-brand-${u}`;
    const add = async (name, s) => { await page.goto('/admin/brands/add'); await page.getByTestId('name').fill(name); await page.getByTestId('slug').fill(s); await page.getByTestId('brand-submit').click(); await page.waitForTimeout(1500); return page.getByTestId('brand-saved').isVisible(); };
    await t.step('Add a brand', async () => { await t.login(...ADMIN); if (!(await add(`Test Brand ${u}`, slug))) throw new Error('Brand not saved'); });
    await t.step('Duplicate and invalid slugs are refused', async () => { if (await add(`Test Brand ${u}b`, slug)) throw new Error('Duplicate slug saved'); if (await add(`Test Brand ${u}c`, 'Test Brand')) throw new Error('Invalid slug saved'); });
    await t.step('Edit the brand', async () => { await adminSearch(page, 'brand', slug); await row(page, slug).locator('[data-test$="-edit"]').click(); await page.getByTestId('name').fill(`Test Brand ${u} edited`); await page.getByTestId('brand-submit').click(); await expect(page.getByTestId('brand-saved')).toBeVisible(); });
    await t.step('Delete the brand', async () => { await adminSearch(page, 'brand', slug); await row(page, slug).locator('[data-test$="-delete"]').click(); await expect(toast).toContainText('Brand deleted.'); });
  } },
  { id: 'TS-73', title: "Records in use can't be deleted", writes: true, timeout: 200000, run: async (t) => {
    const { page } = t; const p = problems();
    const attempt = async (entity, q, delSel, rowText) => {
      await adminSearch(page, entity, q);
      const r = page.getByRole('row').filter({ has: page.getByRole('cell', { name: rowText, exact: true }) }).first();
      await r.locator(delSel).click(); await page.waitForTimeout(2000);
      await adminSearch(page, entity, q);
      p.check(await page.getByRole('cell', { name: rowText, exact: true }).count() > 0, `${entity} "${rowText}" was deleted`);
    };
    await t.step('Try to delete in-use records', async () => {
      await t.login(...ADMIN);
      await attempt('brand', 'ForgeFlex', '[data-test$="-delete"]', 'ForgeFlex Tools');
      await attempt('category', 'Hammer', '[data-test^="category-delete-"]', 'Hammer');
      await attempt('product', PLIERS, '[data-test^="product-delete-"]', PLIERS);
      await attempt('user', 'customer2', '[data-test^="user-delete-"]', C2[0]);
      p.done();
    });
  } },
  { id: 'TS-74', title: 'Manage categories', writes: true, timeout: 180000, run: async (t) => {
    const { page, expect } = t; const u = uniq(); const sub = `Test Sub ${u}`;
    const add = async (name, parent) => { await page.goto('/admin/categories/add'); if (parent) await page.getByTestId('parent-id').selectOption({ label: parent }); await page.getByTestId('name').fill(name); await page.getByTestId('slug').fill(name.toLowerCase().replace(/\s+/g, '-')); await page.getByTestId('category-submit').click(); await expect(page.getByText('Category saved!')).toBeVisible(); };
    await t.step('Add a main category and a sub-category under Hand Tools', async () => { await t.login(...ADMIN); await add(`Test Cat ${u}`); await add(sub, 'Hand Tools'); });
    await t.step('Sub-category shows in the shop filters', async () => { await home(page); await expect(page.getByLabel(sub, { exact: true })).toBeVisible(); });
    await t.step('Clean up', async () => { for (const n of [sub, `Test Cat ${u}`]) { await adminSearch(page, 'category', n); await page.getByRole('row').filter({ hasText: n }).first().locator('[data-test^="category-delete-"]').click(); await page.waitForTimeout(1500); } });
  } },
  { id: 'TS-75', title: 'Manage products', writes: true, timeout: 240000, run: async (t) => {
    const { page, expect } = t; const u = uniq(); const name = `Test Product ${u}`; const created = [];
    const fill = async (o) => { await page.goto('/admin/products/add'); await page.getByTestId('name').fill(o.name); await page.getByTestId('description').fill('Test product created by the test executor.'); if (o.stock !== undefined) await page.getByTestId('stock').fill(String(o.stock)); await page.getByTestId('price').fill(String(o.price)); if (o.rental) await page.getByTestId('rental').check(); for (const s of ['brand-id', 'category-id', 'product-image-id']) await page.getByTestId(s).selectOption({ index: 1 }); await page.getByTestId('product-submit').click(); return page.getByText('Product saved!').waitFor({ timeout: 5000 }).then(() => true).catch(() => false); };
    await t.step('Add a product', async () => { await t.login(...ADMIN); if (!(await fill({ name, stock: 10, price: 9.99 }))) throw new Error('Product not saved'); created.push(name); });
    await t.step('It is listed in the shop at $9.99', async () => { await home(page); await search(page, name); await expect(page.getByTestId('product-price').first()).toHaveText('$9.99'); });
    await t.step('Edit the price to 12.50', async () => { await adminSearch(page, 'product', name); await row(page, name).locator('[data-test^="product-edit-"]').click(); await page.getByTestId('price').fill('12.50'); await page.getByTestId('product-submit').click(); await expect(page.getByText('Product saved!')).toBeVisible(); await home(page); await search(page, name); await expect(page.getByTestId('product-price').first()).toHaveText('$12.50'); });
    await t.step('Rental without stock is saved; name 121 is refused', async () => {
      const rn = `Test Rental ${u}`; if (!(await fill({ name: rn, price: 50, rental: true }))) throw new Error('Rental without stock refused'); created.push(rn);
      const long = `T${u}`.padEnd(121, 'x'); if (await fill({ name: long, stock: 1, price: 1 })) { created.push(long); throw new Error('121-character name saved'); }
    });
    await t.step('Clean up', async () => { for (const n of created) { await adminSearch(page, 'product', n.slice(0, 30)); await row(page, n.slice(0, 30)).first().locator('[data-test^="product-delete-"]').click().catch(() => {}); await page.waitForTimeout(1500); } });
  } },
  { id: 'TS-76', title: 'Order status changes', writes: true, timeout: 240000, run: async (t) => {
    const { page, expect } = t; let inv; const p = problems();
    await t.step('Place an order to change', async () => { await guestToPayment(t); inv = await payAndConfirm(t, 'cash-on-delivery'); t.note(`Invoice ${inv}`); });
    await t.step('Admin opens it and sets ON_HOLD', async () => { await t.login(...ADMIN); await adminSearch(page, 'order', inv); await row(page, inv).locator('[data-test^="order-edit-"]').click(); await page.getByTestId('order-status').selectOption('ON_HOLD'); await page.getByTestId('update-status-submit').click(); await expect(page.getByText('Status updated!')).toBeVisible(); });
    await t.step('Earlier statuses are disabled; message 5–50', async () => {
      await page.reload();
      p.check(await page.getByTestId('order-status').locator('option[value="AWAITING_FULFILLMENT"]').isDisabled(), 'AWAITING_FULFILLMENT still selectable');
      const save = async (msg) => { await page.getByTestId('status-message').fill(msg); await page.getByTestId('order-status').selectOption('SHIPPED'); await page.getByTestId('update-status-submit').click(); return page.getByText('Status updated!').waitFor({ timeout: 4000 }).then(() => true).catch(() => false); };
      p.check(!(await save('abcd')), '4-character message accepted');
      await page.reload(); p.check(!(await save(chars(51, 'm'))), '51-character message accepted');
      await page.reload(); p.check(await save('Shipped today'), 'valid message refused');
      p.done();
    });
  } },
  { id: 'TS-77', title: 'Manage users', writes: true, timeout: 200000, run: async (t) => {
    const { page, expect } = t; const email = `jane.admin.${uniq()}@example.com`;
    await t.step('Admin adds a user', async () => {
      await t.login(...ADMIN); await page.goto('/admin/users/add');
      for (const [f, v] of [['first-name', 'Jane'], ['last-name', 'Added'], ['dob', '1990-05-15'], ['street', 'Main Street 1'], ['postal_code', '1234AB'], ['city', 'Amsterdam'], ['state', 'Noord-Holland'], ['phone', '0612345678'], ['email', email], ['password', PW]]) await page.getByTestId(f).fill(v);
      await page.getByTestId('country').selectOption('NL'); await page.getByTestId('user-submit').click();
      await expect(page.getByText('User saved!')).toBeVisible(); await logout(page);
    });
    await t.step('New user signs in', async () => { await t.login(email, PW); await logout(page); });
    await t.step('Disabled user gets "Account disabled"', async () => {
      await t.login(...ADMIN); await adminSearch(page, 'user', email); await row(page, email).locator('[data-test^="user-edit-"]').click();
      await page.getByTestId('enabled').uncheck(); await page.getByTestId('user-submit').click(); await expect(page.getByText('User saved!')).toBeVisible(); await logout(page);
      await tryLogin(page, email, PW); await expect(page.getByTestId('login-error')).toContainText('Account disabled');
      t.note('Unlocking is covered by TS-17');
    });
  } },
  { id: 'TS-78', title: 'Manage messages', writes: true, timeout: 150000, run: async (t) => {
    const { page, expect } = t; const last = `Msg${uniq()}`;
    await t.step('Send a message to manage', async () => { await sendContact(page, { first: 'Jane', last, email: `jane.${uniq()}@example.com` }); await expect(page.getByText('Thanks for your message!')).toBeVisible(); });
    await t.step('Status change saves at once', async () => {
      await t.login(...ADMIN); await page.goto('/admin/messages');
      await row(page, last).locator('[data-test^="message-details-"]').first().click();
      await page.getByTestId('status').selectOption('IN_PROGRESS'); await page.waitForTimeout(1500);
      await page.reload(); await expect(page.getByTestId('status')).toHaveValue('IN_PROGRESS');
      t.note('"No new status selected." not checked: re-picking the same value fires no change in a browser');
    });
  } },
  { id: 'TS-79', title: 'Settings per browser', writes: false, timeout: 150000, run: async (t) => {
    const { page, expect } = t;
    await t.step('Admin turns CO2 off in this browser', async () => { await adminSettings(t, async (pg) => { if (await pg.getByTestId('co2-scale-toggle').isChecked()) await pg.getByTestId('co2-scale-toggle').uncheck(); }); await home(page); await expect(page.getByTestId('co2-rating-badge')).toHaveCount(0); });
    await t.step('Another browser still shows CO2', async () => {
      const other = await t.ctx.browser().newContext({ baseURL: t.base }); const p2 = await other.newPage();
      await home(p2); await expect(p2.getByTestId('co2-rating-badge').first()).toBeVisible(); await other.close();
    });
    await t.step('Clear storage restores defaults', async () => {
      await t.login(...ADMIN); await page.goto('/admin/settings'); await page.getByTestId('clear-storage').click(); await page.waitForTimeout(1000);
      await home(page); await expect(page.getByTestId('co2-rating-badge').first()).toBeVisible();
    });
  } },
  { id: 'TS-80', title: '⚠ Sales reports', writes: false, run: async (t) => {
    const { page, expect } = t;
    await t.step('Statistics shows 4 tables', async () => { await t.login(...ADMIN); await page.goto('/admin/reports/statistics'); await expect(page.getByTestId('page-title')).toContainText('Statistics'); await expect(page.locator('table')).toHaveCount(4, { timeout: 15000 }); });
    await t.step('Average sales lets you pick the current year', async () => {
      await page.goto('/admin/reports/average-sales-per-month');
      const years = await page.getByTestId('year').locator('option').allInnerTexts();
      const cur = String(new Date().getFullYear());
      t.note(`Years offered: ${years.map((y) => y.trim()).filter(Boolean).join(', ')}`);
      if (!years.some((y) => y.trim() === cur)) throw new Error(`Current year ${cur} can't be chosen`);
    });
  } },
];
