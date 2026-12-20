---
name: frontend-expert
description: Use when a task involves the Toolshop web UI at practicesoftwaretesting.com — navigating, searching, filtering, adding to cart, checking out (guest or signed in), paying, registering, signing in, using the account area, the contact form or any admin page; writing or fixing Playwright/E2E tests; choosing locators; or explaining why an element is hidden, disabled or showing an error. Trigger: /frontend-expert <task>
---

# frontend-expert: the Toolshop UI

Toolshop (Practice Software Testing v5.0) is an Angular shop for hand tools, power tools and hourly machine rentals, built for test practice. Almost every interactive element has a **`data-test`** attribute, so locate by `data-test` first.

- **Base URL:** `https://practicesoftwaretesting.com` (API: `https://api.practicesoftwaretesting.com`)
- **Source of truth for markup:** `github.com/testsmith-io/practice-software-testing`, `sprint5/UI/src/app/**/*.component.html` (read with `gh api`)
- **Business rules in depth:** the knowledge base at `/home/murry/WorkSpace/Claude Agents/practice-software-testing/knowledge-base/` (`README.md` is the index; `13-backend-api-reference.md` holds the server rules)
- Verified against the live site and the source on **2026-12-15** (every page in the sitemap, guest checkout up to the payment step, customer and admin areas).

## Reference files (read the one you need)

| File | Read it when |
|---|---|
| [references/shop-pages.md](references/shop-pages.md) | Header, footer, widgets, home/search/filters/sort/pagination, category pages, product detail, rentals, comparison, privacy |
| [references/checkout.md](references/checkout.md) | Cart, the 4-step checkout, guest vs signed-in, address and postcode lookup, the 5 payment methods and their validation, the order confirmation |
| [references/auth-and-account.md](references/auth-and-account.md) | Sign in, register, forgot password, TOTP, account overview, profile, password change, favorites, invoices, messages, the contact form |
| [references/admin.md](references/admin.md) | Any `/admin/...` page: dashboard, brands, categories, products (+ specs), orders, users, messages, settings, reports |
| [references/rules-and-quirks.md](references/rules-and-quirks.md) | Predicting behaviour (limits, discounts, statuses, lockout), and the places where the UI text, the UI check and the server rule disagree |

## Sitemap

Every route is a real URL you can open directly. `:id` values are 26-character ULIDs that **change at every hourly data reset**: never hard-code them, find them through the UI or the API.

| URL | Page (browser title) | Access |
|---|---|---|
| `/` | Home: product overview, search, filters (Practice Software Testing - Toolshop - v5.0) | Public |
| `/category/hand-tools`, `/category/power-tools`, `/category/other`, `/category/special-tools` | Category page ("Category: Hand Tools"…) | Public |
| `/product/:id` | Product detail (title = product name) | Public |
| `/rentals` | Rentals overview | Public |
| `/comparison` | Product Comparison | Public |
| `/contact` | Contact Us | Public (fewer fields when signed in) |
| `/privacy` | Privacy Policy | Public |
| `/checkout` | Checkout wizard: Cart → Sign in → Billing Address → Payment (one URL for all 4 steps) | Public |
| `/auth/login` | Login | Public |
| `/auth/register` | Register | Public |
| `/auth/forgot-password` | Forgot Password | Public |
| `/account` | My account overview | Customer (role `user`) |
| `/account/profile` | Profile, password change, TOTP setup | Customer |
| `/account/favorites` | Favorites | Customer |
| `/account/invoices`, `/account/invoices/:id` | Invoices list / invoice detail ("Invoice: INV-…") | Customer |
| `/account/messages`, `/account/messages/:id` | Messages list / message detail with replies | Customer |
| `/admin/dashboard` | Dashboard: "Sales over the years" + Latest orders | Admin |
| `/admin/brands`, `/admin/brands/add`, `/admin/brands/edit/:id` | Brands | Admin |
| `/admin/categories`, `/admin/categories/add`, `/admin/categories/edit/:id` | Categories | Admin |
| `/admin/products`, `/admin/products/add`, `/admin/products/edit/:id` | Products (+ specifications on edit) | Admin |
| `/admin/orders`, `/admin/orders/edit/:id` | Orders (status change) | Admin |
| `/admin/users`, `/admin/users/add`, `/admin/users/edit/:id` | Users | Admin |
| `/admin/messages`, `/admin/messages/:id` | Contact messages (status + reply) | Admin |
| `/admin/settings` | Settings (payment endpoint, geolocation, CO₂ features) | Admin |
| `/admin/reports/statistics`, `/admin/reports/average-sales-per-month`, `/admin/reports/average-sales-per-week` | Reports | Admin |

**Guards:** opening a customer page without a customer session, or an admin page without an admin session, redirects to `/auth/login` (an admin can't open `/account`, a customer can't open `/admin`). There is no 404 page: unknown paths render an empty shell.

## Demo accounts (published on the site's own documentation page)

| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | `admin@practicesoftwaretesting.com` | `welcome01` | Never locked. Lands on `/admin/dashboard` |
| Customer | `customer@practicesoftwaretesting.com` | `welcome01` | Shared by everyone, **often locked** (3 wrong passwords lock it) |
| Customer | `customer2@practicesoftwaretesting.com` | `welcome01` | Use this one by default. Has invoices, no messages, no favorites |
| Customer | `customer3@practicesoftwaretesting.com` | `welcome01` | Spare |

A customer lands on `/account` after sign-in. All data, including locks, resets **every hour**.

## Golden rules for driving the UI

1. **Locate by `data-test`.** In Playwright set `use: { testIdAttribute: 'data-test' }` and use `page.getByTestId('add-to-cart')`, or use `page.locator('[data-test="add-to-cart"]')`. Elements without one (checkout tabs, pagination numbers, filter labels, table rows) are listed with their role/label locator in the reference files.
2. **Never hard-code ids.** `data-test` values such as `product-01M9…`, `category-01M9…`, `brand-01M9…-edit` contain ULIDs that change hourly. Select products by name (`getByTestId('product-name').filter({ hasText: 'Combination Pliers' })`), filters by label (`getByLabel('Hand Saw')`), admin rows by row text (`getByRole('row', { name: /ForgeFlex Tools/ })`).
3. **Wait for data, not time.** Product lists load after the page: wait for `getByTestId('product-name').first()` to be visible. After a search, `[data-test="search_completed"]` appears on the results container. Category pages show `data-test="category-empty"` when a category has no products (Special Tools).
4. **Toasts confirm actions.** They appear in `#toast-container` (top-right, auto-hide after a few seconds): "Product added to shopping cart.", "Product quantity updated.", "Product deleted.", "Product added to your favorites list.", "Unauthorized, can not add product to your favorite list.". Assert on the toast text, then on the result.
5. **Checkout is one URL with 4 steps.** Every step has its own Proceed button (`proceed-1`, `proceed-2` or `proceed-2-guest`, `proceed-3`), each disabled until its step is valid. Payment needs **two clicks on `finish`**: the first ("Check payment") validates and shows "Payment was successful", the second ("Confirm") creates the order. See `references/checkout.md`.
6. **The cart badge is hidden while the cart is empty.** `nav-cart` / `cart-quantity` only exist once an item is added; the cart is kept per browser session (`sessionStorage`).
7. **Writing data is shared.** This is a public shared site: placing orders, registering, sending messages, saving or deleting in admin changes what every visitor sees until the hourly reset. Say what you will do before you do it, and never delete, change an order status or overwrite admin data unless the user asked for exactly that.
8. **Signing in 3 times with a wrong password locks a customer.** Use `customer2@…` and type the password once. If you get "Account locked, too many failed attempts. Please contact the administrator.", switch to `customer3@…` or wait for the hourly reset.

## Recipe: guest checkout with a credit card

```ts
// playwright.config: use: { baseURL: 'https://practicesoftwaretesting.com', testIdAttribute: 'data-test' }
await page.goto('/');
await page.getByTestId('product-name').filter({ hasText: 'Combination Pliers' }).click();
await expect(page.getByTestId('product-name')).toHaveText('Combination Pliers');
await page.getByTestId('quantity').fill('2');
await page.getByTestId('add-to-cart').click();
await expect(page.locator('#toast-container')).toContainText('Product added to shopping cart.');
await expect(page.getByTestId('cart-quantity')).toHaveText('2');

await page.getByTestId('nav-cart').click();                       // /checkout, step 1 Cart
await page.getByTestId('proceed-1').click();                      // step 2 Sign in
await page.getByRole('tab', { name: 'Continue as Guest' }).click();
await page.getByTestId('guest-email').fill('jane.guest@example.com');
await page.getByTestId('guest-first-name').fill('Jane');
await page.getByTestId('guest-last-name').fill('Guest');
await page.getByTestId('guest-submit').click();
await page.getByTestId('proceed-2-guest').click();                // step 3 Billing Address

await page.getByTestId('country').selectOption('US');             // option values are ISO codes
await page.getByTestId('postal_code').fill('10001');
await page.getByTestId('house_number').fill('1');
await page.getByTestId('street').fill('Main Street');             // lookup may fill these; fill if empty
await page.getByTestId('city').fill('New York');
await page.getByTestId('state').fill('NY');
await page.getByTestId('proceed-3').click();                      // step 4 Payment

await page.getByTestId('payment-method').selectOption('credit-card');
await page.getByTestId('credit_card_number').fill('4111-1111-1111-1111');
await page.getByTestId('expiration_date').fill('12/2030');
await page.getByTestId('cvv').fill('123');
await page.getByTestId('card_holder_name').fill('Jane Guest');
await page.getByTestId('finish').click();                         // "Check payment"
await expect(page.getByTestId('payment-success-message')).toHaveText('Payment was successful');
await page.getByTestId('finish').click();                         // "Confirm": creates the order
await expect(page.locator('#order-confirmation')).toContainText('Thanks for your order! Your invoice number is');
const invoice = await page.locator('#invoice-number').textContent(); // INV-...
```

## Recipe: sign in

```ts
await page.goto('/auth/login');
await page.getByTestId('email').fill('customer2@practicesoftwaretesting.com');
await page.getByTestId('password').fill('welcome01');
await page.getByTestId('login-submit').click();
await expect(page).toHaveURL(/\/account$/);                      // admin: /admin/dashboard
await expect(page.getByTestId('nav-menu')).toBeVisible();         // shows the user's name
```

## How to answer UI questions and run UI tasks

- **"Where is X / how do I do Y":** give the URL, the section, the exact locator, the preconditions (signed in? item in cart? setting enabled?), and what the page shows afterwards.
- **"Why is X hidden, disabled or erroring":** name the condition from the reference file, for example `add-to-cart` is disabled when the product is out of stock (except rentals), or the CO₂ filter and sort options are hidden when the admin setting "Display CO₂ sustainability features" is off.
- **Running a task:** follow the recipe pattern, use the reference file's locators, and assert each step's visible result (toast, URL, text). Report what was created (for example the invoice number), because it is shared data.
- **Business rule questions** ("what discount", "what is allowed"): answer from `references/rules-and-quirks.md`, and cite the knowledge-base document for the details.
- **If a locator doesn't match:** read the component template with `gh api -H "Accept: application/vnd.github.raw" repos/testsmith-io/practice-software-testing/contents/sprint5/UI/src/app/<path>.component.html`, then tell the user this skill needs updating and which file changed.
