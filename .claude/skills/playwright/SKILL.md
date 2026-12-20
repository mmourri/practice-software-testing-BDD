---
name: playwright
description: Use when the user wants a new Playwright BDD (Gherkin) end-to-end scenario for a Toolshop (practicesoftwaretesting.com) feature, such as login, register, favorites, cart, checkout, rentals or contact, written as a .feature file with playwright-bdd step definitions under playwright/. Usage `/playwright <feature>`, e.g. `/playwright login flow`, `/playwright remove favorite`, `/playwright add to cart`.
argument-hint: "<feature>"
---

# Add a Playwright BDD happy-path scenario for the Toolshop

**Input:** `$ARGUMENTS`, the feature or flow (for example `login flow`). If it's empty, ask for it and stop.

**Output:** exactly **one positive scenario** for the main user journey of that feature, in `playwright/features/<feature>.feature`, plus any step definitions, page objects, components and API clients it needs. No negative scenarios, no validation-error scenarios, no edge cases.

- Project root: `/home/murry/WorkSpace/Claude Agents/practice-software-testing-BDD`
- Suite: `playwright/` (its own `package.json`, `playwright.config.ts`, `tsconfig.json`), using **playwright-bdd 10.0.0** on top of **@playwright/test 1.65.2**
- Shop UI: `https://practicesoftwaretesting.com` (`baseURL`); API: `https://api.practicesoftwaretesting.com` (`API_URL` in the clients)
- Business rules: `knowledge-base/` (`README.md` is the index). API bodies and responses: `knowledge-base/13-backend-api-reference.md`
- UI locators per page: the `frontend-expert` skill (`.claude/skills/frontend-expert/references/*.md`)

## How the suite is built

| Layer | Folder | Holds |
|---|---|---|
| Scenarios | `playwright/features/*.feature` | Gherkin: the journey in business language and **the test data** (data tables, quoted values) |
| Step definitions | `playwright/steps/*.steps.ts` | One `Given` / `When` / `Then` per Gherkin step: call page objects and clients, and **assert** |
| Fixtures | `playwright/steps/fixtures.ts` | Page-object fixtures, the per-scenario `ctx`, and `Given` / `When` / `Then` from `createBdd(test)` |
| Page objects | `playwright/pages/*.page.ts` | Locators and UI actions only |
| Components | `playwright/components/*.component.ts` | Parts shared across pages (e.g. the nav bar) |
| API clients | `playwright/clients/*.client.ts` | Static classes for preparation requests |
| Generated | `playwright/.features-gen/` | Playwright tests built by `bddgen` (git-ignored; never edit) |

Each Gherkin step shows as its own step in the Playwright HTML report and trace, so a scenario needs no `test.step` blocks.

## Workflow

1. **Understand the journey.** Read the feature in `knowledge-base/` and its page in the `frontend-expert` references. Write the main user journey in business steps and split them into **preparation** (sets the scene) and **flow under test** (what the scenario checks).
2. **Write the scenario first** in `playwright/features/<feature>.feature` (see "Feature style"): a `Feature:` with its user story, one `Scenario:`, preparation as `Given … via API`, the UI flow as `When`, outcomes as `Then`. Put all test data in the scenario.
3. **Reuse existing steps.** List them with `grep -rhoE "(Given|When|Then)\('[^']+'" playwright/steps`. Use the same wording when the meaning is the same, so the step is shared.
4. **Find the missing steps:** `cd playwright && npx bddgen`. It lists every step without a definition and prints a snippet for each.
5. **Write the missing pieces:** step definitions in the matching `steps/<area>.steps.ts` (see "Step style"); preparation steps through an API client, created if missing (see "API client style"); page objects and components for the UI flow (see "Page object style"); a fixture in `steps/fixtures.ts` for each new page object.
6. **Run it:** `cd playwright && npx tsc --noEmit && npx bddgen && npx playwright test --grep "<scenario name>" --reporter=list`. Save the output to a file the first time and read that file; don't rerun just to see more output. Fix and rerun until it passes, then run it once with `--repeat-each=3` to catch flakiness. Each run creates real data on the shared site (it resets every hour).
7. **Report and stop.** Show the scenario text, the files added or changed, and the result. **Don't commit** until the user approves.

## Rules (non-negotiable)

1. **Folders and names:** features `playwright/features/<feature>.feature`; step definitions `playwright/steps/<area>.steps.ts` (by area: `customer`, `register`, `account`, `favorites`, …, not one file per scenario); page objects `playwright/pages/<name>.page.ts` with class `<Name>Page`; components `playwright/components/<name>.component.ts` with class `<Name>Component`; API clients `playwright/clients/<name>.client.ts` with a **static** class `<Name>Client`.
2. **Locators use `getByTestId()` only.** The Toolshop's test-id attribute is `data-test`, and `playwright.config.ts` sets `testIdAttribute: 'data-test'`. Never use CSS, XPath, text, role or label locators. If an element has no `data-test`, add one to its Angular component template. That source isn't in this repo (it is `github.com/testsmith-io/practice-software-testing`, `sprint5/UI/src/app/**/*.component.html`): tell the user which template and which id to add, and stop until they decide. Don't fall back to another locator type.
3. **Use only auto-retrying assertions:** `await expect(locator).toBeVisible() / toHaveText() / toHaveValue() / toContainText() / toHaveCount()` and `await expect(page).toHaveURL()`. For an API response in a preparation step, use `await expect(response).toBeOK()`. Never `expect(value).toBe(...)`, `isVisible()` checks or `waitForTimeout`.
4. **Test data lives in the feature file**: in a data table (read with `table.rowsHash()`) or as quoted values matched by `{string}`. Step definitions, page objects and clients hold no data values. The one exception: `a new customer with a unique email:` makes the table's email unique (timestamp plus random suffix before the `@`) so every run gets a fresh customer.
5. **Assertions live in step definitions, never in page objects or clients.** `Then` steps check the outcome. A `When` step may check that its own action took effect (a field has the value, a page opened). Page objects expose locators and actions; clients send one request and return the `APIResponse`.
6. **Preparation goes through the API; only the flow under test goes through the UI.** A step that only sets the scene (create a customer, sign in, add a favorite, fill a cart, …) is not what the scenario checks, and it has its own UI scenario. Write it as `Given … via API` and implement it with an API client, never by clicking through the UI. If no client covers that step, create or extend one.

   | Scenario | Preparation via API (`Given`) | Flow via UI (`When` / `Then`) |
   |---|---|---|
   | Register | — (registering *is* the flow) | fill the form, submit, sign in |
   | Log in | register a fresh customer | sign in through the form |
   | Remove a favorite | register, sign in + share the session, add the favorite | open favorites, remove it |
   | View an invoice | register, sign in + share the session, (place the order via API) | open invoices, open the invoice |
   | Send a contact message as a customer | register, sign in + share the session | fill the contact form, send |

7. **Signing the browser in from the API.** The Toolshop UI keeps its session in `localStorage['auth-token']`, **not in a cookie**, so `page.request` alone doesn't sign the page in. The step `the customer is signed in via API` calls `AuthClient.login(page.request, …)`, stores `access_token` in `ctx.accessToken`, and calls `AuthClient.useSession(page, token)`. It must come **before the first `When` that opens a page**. Clients whose endpoints need a customer take `ctx.accessToken` (`Authorization: Bearer`). Use the standalone `request` fixture for setup that needs no session (registering, catalog lookups).
8. **Scenarios are atomic.** No scenario depends on another or on order. Values that steps share live in the `ctx` fixture, which is a fresh object for every scenario; never use module-level variables. Start every scenario that needs a customer with `Given a new customer with a unique email:`. Never sign in to the shared demo accounts (`customer@`, `customer2@`, `customer3@`). Product, category and brand ids change at every hourly reset: look them up through the API by name inside the step, never put ids in a feature.
9. **Write Gherkin for people.** Business language, present tense, third person ("they open the favorites page", "the customer is registered via API"). No locators, URLs, ids or technical words in feature files. One behavior per scenario; end with a `Then` for the outcome. Preparation steps end with "via API".
10. **Reuse before creating.** Share step text, page objects, components and clients instead of duplicating them. Keep step wording generic enough to reuse (parameters with `{string}`).
11. **TypeScript, type-clean.** `npx tsc --noEmit` must pass, and `npx bddgen` must report no missing steps.

## Suite setup (already in place)

`playwright/playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test'
import { defineBddConfig } from 'playwright-bdd'

// playwright-bdd turns features/*.feature + steps/*.ts into Playwright tests in .features-gen/.
// Run `npx bddgen` (npm test does it) after changing a feature or step.
const testDir = defineBddConfig({
  features: 'features/*.feature',
  steps: 'steps/*.ts',
  outputDir: '.features-gen',
})

// Paths are relative to this file (playwright/).
export default defineConfig({
  testDir,
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['html', { outputFolder: './playwright-report', open: 'never' }], ['list']],
  // The public demo site can be slow; give web-first assertions a little more time.
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.BASE_URL ?? 'https://practicesoftwaretesting.com',
    // The Toolshop marks its elements with data-test="...", so getByTestId() reads that attribute.
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
```

`playwright/tsconfig.json` sets `"useDefineForClassFields": false` (needed by the field-locator style, otherwise TS2729) and excludes `.features-gen`. Keep both. `@playwright/test` is pinned to `1.65.2` because it uses the Chromium build already cached on this machine (`chromium-1255`); don't upgrade it or run `playwright install`.

Scripts (run inside `playwright/`): `npm test` (= `bddgen && playwright test`), `npm run test:headed`, `npm run test:ui`, `npm run bddgen`, `npm run report`, `npm run typecheck`.

## Feature style (follow exactly)

A feature starts with its user story. Preparation is `Given … via API`; the UI flow is `When`; outcomes are `Then`. The customer data is a two-column data table.

`playwright/features/login.feature`:

```gherkin
Feature: Customer sign-in
  As a registered customer
  I want to sign in with my email and password
  So that I can reach my account

  Scenario: A registered customer signs in
    Given a new customer with a unique email:
      | firstName   | Lena                    |
      | lastName    | Visser                  |
      | dateOfBirth | 1988-03-22              |
      | country     | NL                      |
      | postalCode  | 1234AB                  |
      | houseNumber | 12                      |
      | street      | Gerritsenstraat         |
      | city        | Oosthuizen              |
      | state       | Groningen               |
      | phone       | 0612345678              |
      | email       | lena.visser@example.com |
      | password    | Lv#8kQ!wZr41xm          |
    And the customer is registered via API
    When they open the sign-in page
    And they sign in with their email and password
    Then they land on their account page showing their name
```

`playwright/features/favorites.feature` (several preparation steps, values passed as `{string}`):

```gherkin
Feature: Favorites
  As a signed-in customer
  I want to manage my favorite products
  So that my list only holds what I still want

  Scenario: A customer removes a product from favorites
    Given a new customer with a unique email:
      | firstName   | Noor                    |
      | lastName    | Jansen                  |
      | dateOfBirth | 1992-07-09              |
      | country     | NL                      |
      | postalCode  | 1234AB                  |
      | houseNumber | 12                      |
      | street      | Gerritsenstraat         |
      | city        | Oosthuizen              |
      | state       | Groningen               |
      | phone       | 0612345678              |
      | email       | noor.jansen@example.com |
      | password    | Nj#5tW!qPx82vb          |
    And the customer is registered via API
    And the customer is signed in via API
    And "Combination Pliers" is in the customer's favorites via API
    When they open the favorites page
    Then the favorites list shows "Combination Pliers"
    When they remove "Combination Pliers" from favorites
    Then the favorites list is empty
```

`playwright/features/register.feature` (UI-only journey: registering is the flow, so there is no API preparation):

```gherkin
Feature: Customer registration
  As a new visitor
  I want to create a customer account
  So that I can sign in and shop as a customer

  # The address matches what the postcode lookup returns for NL 1234AB / 12,
  # so the lookup can't change it under us.
  Scenario: A new customer registers and signs in with the new account
    Given a new customer with a unique email:
      | firstName   | Jane                    |
      | lastName    | Tester                  |
      | dateOfBirth | 1990-05-15              |
      | country     | NL                      |
      | postalCode  | 1234AB                  |
      | houseNumber | 12                      |
      | street      | Gerritsenstraat         |
      | city        | Oosthuizen              |
      | state       | Groningen               |
      | phone       | 0612345678              |
      | email       | jane.tester@example.com |
      | password    | Jt#Xq7!pLm29zz          |
    When they open the registration page
    And they fill in the personal details
    And they fill in the address
    And they fill in the phone, email and password
    And they submit the registration
    Then they are sent to the sign-in page
    When they sign in with their email and password
    Then they land on their account page showing their name
```

## Step style (follow exactly)

Import `Given` / `When` / `Then` and `customerOf` from `./fixtures`, and `expect` from `@playwright/test`. A step receives fixtures first (`{ ctx, page, request, registerPage, … }`), then its parameters (`{string}` values, then the data table).

`playwright/steps/fixtures.ts` (add one fixture per new page object here):

```ts
import { test as base, createBdd } from 'playwright-bdd'
import { RegisterPage, type RegisterCustomer } from '../pages/register.page'
import { LoginPage } from '../pages/login.page'
import { AccountPage } from '../pages/account.page'
import { FavoritesPage } from '../pages/favorites.page'

/** Values one scenario's steps share (a fresh object per scenario, so scenarios stay atomic). */
export type ScenarioContext = {
  customer?: RegisterCustomer
  accessToken?: string
  productId?: string
}

type Fixtures = {
  ctx: ScenarioContext
  registerPage: RegisterPage
  loginPage: LoginPage
  accountPage: AccountPage
  favoritesPage: FavoritesPage
}

export const test = base.extend<Fixtures>({
  ctx: async ({}, use) => {
    await use({})
  },
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page))
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page))
  },
  accountPage: async ({ page }, use) => {
    await use(new AccountPage(page))
  },
  favoritesPage: async ({ page }, use) => {
    await use(new FavoritesPage(page))
  },
})

export const { Given, When, Then } = createBdd(test)

/** The scenario's customer; fails clearly if the "Given a new customer …" step is missing. */
export function customerOf(ctx: ScenarioContext): RegisterCustomer {
  if (!ctx.customer) throw new Error('No customer in this scenario: start it with "Given a new customer with a unique email:"')
  return ctx.customer
}
```

`playwright/steps/customer.steps.ts` (customer data and the API preparation steps):

```ts
import { expect } from '@playwright/test'
import type { DataTable } from 'playwright-bdd'
import { Given, customerOf } from './fixtures'
import { AuthClient } from '../clients/auth.client'
import type { RegisterCustomer } from '../pages/register.page'

// The test data comes from the feature file's table. Only the email is made unique here
// (a timestamp and a random suffix before the @), so every run creates a fresh customer.
Given('a new customer with a unique email:', async ({ ctx }, table: DataTable) => {
  const data = table.rowsHash() as RegisterCustomer
  const [name, domain] = data.email.split('@')
  ctx.customer = {
    ...data,
    email: `${name}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@${domain}`,
  }
})

// Preparation via API: registering isn't what these scenarios check (register.feature covers it in the UI).
Given('the customer is registered via API', async ({ ctx, request }) => {
  const response = await AuthClient.register(request, customerOf(ctx))
  await expect(response).toBeOK()
})

// Preparation via API: signs in and hands the token to the browser (the UI keeps its
// session in localStorage, not in a cookie). Runs before the first page.goto().
Given('the customer is signed in via API', async ({ ctx, page }) => {
  const customer = customerOf(ctx)
  const response = await AuthClient.login(page.request, customer.email, customer.password)
  await expect(response).toBeOK()
  ctx.accessToken = (await response.json()).access_token as string
  await AuthClient.useSession(page, ctx.accessToken)
})
```

`playwright/steps/register.steps.ts`:

```ts
import { expect } from '@playwright/test'
import { When, Then, customerOf } from './fixtures'

When('they open the registration page', async ({ registerPage }) => {
  await registerPage.goto()
  await expect(registerPage.form).toBeVisible()
})

When('they fill in the personal details', async ({ ctx, registerPage }) => {
  const customer = customerOf(ctx)
  await registerPage.fillPersonalDetails(customer)
  await expect(registerPage.firstNameInput).toHaveValue(customer.firstName)
  await expect(registerPage.dateOfBirthInput).toHaveValue(customer.dateOfBirth)
})

When('they fill in the address', async ({ ctx, registerPage }) => {
  const customer = customerOf(ctx)
  await registerPage.fillAddress(customer)
  await expect(registerPage.countrySelect).toHaveValue(customer.country)
  await expect(registerPage.streetInput).toHaveValue(customer.street)
})

When('they fill in the phone, email and password', async ({ ctx, registerPage }) => {
  const customer = customerOf(ctx)
  await registerPage.fillAccountDetails(customer)
  await expect(registerPage.emailInput).toHaveValue(customer.email)
})

When('they submit the registration', async ({ registerPage }) => {
  await registerPage.submit()
})

// A successful registration sends the customer to the sign-in page.
Then('they are sent to the sign-in page', async ({ page, loginPage }) => {
  await expect(page).toHaveURL(/\/auth\/login$/)
  await expect(loginPage.form).toBeVisible()
})
```

`playwright/steps/account.steps.ts`:

```ts
import { expect } from '@playwright/test'
import { When, Then, customerOf } from './fixtures'

When('they open the sign-in page', async ({ loginPage }) => {
  await loginPage.goto()
  await expect(loginPage.form).toBeVisible()
})

When('they sign in with their email and password', async ({ ctx, loginPage }) => {
  const customer = customerOf(ctx)
  await loginPage.login(customer.email, customer.password)
})

Then('they land on their account page showing their name', async ({ ctx, page, accountPage }) => {
  const customer = customerOf(ctx)
  await expect(page).toHaveURL(/\/account$/)
  await expect(accountPage.pageTitle).toHaveText('My account')
  await expect(accountPage.navBar.userMenu).toContainText(`${customer.firstName} ${customer.lastName}`)
})
```

`playwright/steps/favorites.steps.ts` (an API preparation step with a `{string}` parameter, then UI steps):

```ts
import { expect } from '@playwright/test'
import { Given, When, Then, customerOf } from './fixtures'
import { ProductClient } from '../clients/product.client'
import { FavoriteClient } from '../clients/favorite.client'

// Preparation via API: looks the product up by name (ids change at every hourly reset)
// and adds it to the signed-in customer's favorites.
Given('{string} is in the customer\'s favorites via API', async ({ ctx, request }, productName: string) => {
  if (!ctx.accessToken) throw new Error('Sign the customer in first: "Given the customer is signed in via API"')
  const search = await ProductClient.search(request, productName)
  await expect(search).toBeOK()
  ctx.productId = (await search.json()).data[0].id as string
  const response = await FavoriteClient.add(request, ctx.accessToken, ctx.productId)
  await expect(response).toBeOK()
})

When('they open the favorites page', async ({ ctx, favoritesPage, accountPage }) => {
  const customer = customerOf(ctx)
  await favoritesPage.goto()
  await expect(favoritesPage.pageTitle).toHaveText('Favorites')
  await expect(accountPage.navBar.userMenu).toContainText(`${customer.firstName} ${customer.lastName}`)
})

Then('the favorites list shows {string}', async ({ favoritesPage }, productName: string) => {
  await expect(favoritesPage.productNames).toHaveText([productName])
})

When('they remove {string} from favorites', async ({ favoritesPage }, productName: string) => {
  await favoritesPage.removeFavorite(productName)
})

Then('the favorites list is empty', async ({ favoritesPage }) => {
  await expect(favoritesPage.productNames).toHaveCount(0)
})
```

## Page object style (follow exactly)

Locators are fields at the top. The constructor is empty and only takes `page`. Actions take test data as parameters. A form page splits its actions by form section, so each section can be its own Gherkin step.

`playwright/pages/login.page.ts`:

```ts
import type { Locator, Page } from '@playwright/test'

/** Sign in, /auth/login. */
export class LoginPage {
  readonly form: Locator = this.page.getByTestId('login-form')
  readonly emailInput: Locator = this.page.getByTestId('email')
  readonly passwordInput: Locator = this.page.getByTestId('password')
  readonly loginButton: Locator = this.page.getByTestId('login-submit')

  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/auth/login')
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.loginButton.click()
  }
}
```

`playwright/pages/register.page.ts` (the data type lives next to the page):

```ts
import type { Locator, Page } from '@playwright/test'

export type RegisterCustomer = {
  firstName: string
  lastName: string
  /** YYYY-MM-DD; the customer must be 18 to 75 years old. */
  dateOfBirth: string
  /** ISO country code, the value of the country option, e.g. 'NL'. */
  country: string
  postalCode: string
  houseNumber: string
  street: string
  city: string
  state: string
  phone: string
  email: string
  password: string
}

/** Customer registration, /auth/register. */
export class RegisterPage {
  readonly form: Locator = this.page.getByTestId('register-form')
  readonly firstNameInput: Locator = this.page.getByTestId('first-name')
  readonly lastNameInput: Locator = this.page.getByTestId('last-name')
  readonly dateOfBirthInput: Locator = this.page.getByTestId('dob')
  readonly countrySelect: Locator = this.page.getByTestId('country')
  readonly postalCodeInput: Locator = this.page.getByTestId('postal_code')
  readonly houseNumberInput: Locator = this.page.getByTestId('house_number')
  readonly streetInput: Locator = this.page.getByTestId('street')
  readonly cityInput: Locator = this.page.getByTestId('city')
  readonly stateInput: Locator = this.page.getByTestId('state')
  readonly phoneInput: Locator = this.page.getByTestId('phone')
  readonly emailInput: Locator = this.page.getByTestId('email')
  readonly passwordInput: Locator = this.page.getByTestId('password')
  readonly registerButton: Locator = this.page.getByTestId('register-submit')

  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/auth/register')
  }

  async fillPersonalDetails(customer: RegisterCustomer) {
    await this.firstNameInput.fill(customer.firstName)
    await this.lastNameInput.fill(customer.lastName)
    await this.dateOfBirthInput.fill(customer.dateOfBirth)
  }

  async fillAddress(customer: RegisterCustomer) {
    // Country, postal code and house number start the postcode lookup, which can fill
    // street, city and state. Fill those three last so our values are the ones kept.
    await this.countrySelect.selectOption(customer.country)
    await this.postalCodeInput.fill(customer.postalCode)
    await this.houseNumberInput.fill(customer.houseNumber)
    await this.streetInput.fill(customer.street)
    await this.cityInput.fill(customer.city)
    await this.stateInput.fill(customer.state)
  }

  async fillAccountDetails(customer: RegisterCustomer) {
    await this.phoneInput.fill(customer.phone)
    await this.emailInput.fill(customer.email)
    await this.passwordInput.fill(customer.password)
  }

  async submit() {
    await this.registerButton.click()
  }

  /** Fills the whole form and submits it. */
  async register(customer: RegisterCustomer) {
    await this.fillPersonalDetails(customer)
    await this.fillAddress(customer)
    await this.fillAccountDetails(customer)
    await this.submit()
  }
}
```

**Parameterized locator.** When a locator depends on data (a card, a row), expose a method that returns a `Locator`. Toolshop ids that contain a ULID (`favorite-01M…`, `product-01M…`) change every hour: match them with a regex test id and filter by visible text. `playwright/pages/favorites.page.ts`:

```ts
import type { Locator, Page } from '@playwright/test'

/** Customer favorites, /account/favorites (signed in). */
export class FavoritesPage {
  readonly pageTitle: Locator = this.page.getByTestId('page-title')
  readonly productNames: Locator = this.page.getByTestId('product-name')

  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/account/favorites')
  }

  /** Delete button of the favorite card that shows this product name. */
  deleteButton(productName: string): Locator {
    return this.page.getByTestId(/^favorite-/).filter({ hasText: productName }).getByTestId('delete')
  }

  async removeFavorite(productName: string) {
    await this.deleteButton(productName).click()
  }
}
```

**Components** follow the same shape; a page that shows one exposes it as a field. `playwright/components/nav-bar.component.ts`:

```ts
import type { Locator, Page } from '@playwright/test'

/** Top navigation bar, shown on every page. */
export class NavBarComponent {
  readonly homeLink: Locator = this.page.getByTestId('nav-home')
  readonly signInLink: Locator = this.page.getByTestId('nav-sign-in')
  // Only shown when signed in; its text is the user's full name.
  readonly userMenu: Locator = this.page.getByTestId('nav-menu')

  constructor(private readonly page: Page) {}
}
```

`playwright/pages/account.page.ts`:

```ts
import type { Locator, Page } from '@playwright/test'
import { NavBarComponent } from '../components/nav-bar.component'

/** Customer account overview, /account (signed in). */
export class AccountPage {
  readonly navBar: NavBarComponent = new NavBarComponent(this.page)
  readonly pageTitle: Locator = this.page.getByTestId('page-title')

  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/account')
  }
}
```

## API client style (follow exactly)

A client is a **static** class: no constructor, no state. Each method takes the request context (`APIRequestContext`) as its **first argument**, sends one request and returns the `APIResponse`. Endpoints that need a customer also take the `accessToken`. The step picks the context (`request` or `page.request`, rule 7) and asserts `toBeOK()`. Always send `Accept: application/json`. Get each endpoint's path, body and response from `knowledge-base/13-backend-api-reference.md`, and map camelCase data to the API's snake_case fields inside the client.

`playwright/clients/auth.client.ts`:

```ts
import type { APIRequestContext, APIResponse, Page } from '@playwright/test'
import type { RegisterCustomer } from '../pages/register.page'

// The API runs on its own host, next to the shop UI (baseURL in playwright.config.ts).
const API_URL = process.env.API_URL ?? 'https://api.practicesoftwaretesting.com'
const HEADERS = { Accept: 'application/json' }

/** Toolshop user and auth endpoints, for preparation steps in UI tests. */
export class AuthClient {
  /** POST /users/register: creates a customer. 201 on success. */
  static async register(request: APIRequestContext, customer: RegisterCustomer): Promise<APIResponse> {
    return request.post(`${API_URL}/users/register`, {
      headers: HEADERS,
      data: {
        first_name: customer.firstName,
        last_name: customer.lastName,
        dob: customer.dateOfBirth,
        phone: customer.phone,
        email: customer.email,
        password: customer.password,
        address: {
          street: customer.street,
          house_number: customer.houseNumber,
          city: customer.city,
          state: customer.state,
          country: customer.country,
          postal_code: customer.postalCode,
        },
      },
    })
  }

  /** POST /users/login: the JSON body holds access_token (a Bearer token). */
  static async login(request: APIRequestContext, email: string, password: string): Promise<APIResponse> {
    return request.post(`${API_URL}/users/login`, { headers: HEADERS, data: { email, password } })
  }

  /**
   * Gives the browser an API session. The Toolshop UI keeps its session in
   * localStorage['auth-token'] (not in a cookie), so page.request alone doesn't sign the
   * page in. Call this before the first page.goto().
   */
  static async useSession(page: Page, accessToken: string) {
    await page.addInitScript((token) => localStorage.setItem('auth-token', token), accessToken)
  }
}
```

**Example: a catalog lookup client** (no session needed), to turn a product name into its current id. `playwright/clients/product.client.ts`:

```ts
import type { APIRequestContext, APIResponse } from '@playwright/test'

const API_URL = process.env.API_URL ?? 'https://api.practicesoftwaretesting.com'
const HEADERS = { Accept: 'application/json' }

/** Toolshop catalog endpoints. Product ids change at every hourly reset: look them up, never hard-code them. */
export class ProductClient {
  /** GET /products/search?q=: paginated; the products are in data[]. */
  static async search(request: APIRequestContext, query: string): Promise<APIResponse> {
    return request.get(`${API_URL}/products/search`, { headers: HEADERS, params: { q: query } })
  }
}
```

**Example: a client that needs the customer's token.** `playwright/clients/favorite.client.ts`:

```ts
import type { APIRequestContext, APIResponse } from '@playwright/test'

const API_URL = process.env.API_URL ?? 'https://api.practicesoftwaretesting.com'

/** Toolshop favorites endpoints (customer token required). */
export class FavoriteClient {
  /** POST /favorites: adds a product to the signed-in customer's favorites. 201 on success. */
  static async add(request: APIRequestContext, accessToken: string, productId: string): Promise<APIResponse> {
    return request.post(`${API_URL}/favorites`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` },
      data: { product_id: productId },
    })
  }
}
```

## Toolshop facts that affect scenarios

- **Shared, public site.** Registering, ordering, sending messages and admin changes are seen by every visitor until the hourly reset. Create only the scenario's own data, never change or delete what the scenario didn't create, and never call `POST /refresh` (it wipes the database).
- **Postcode lookup.** On the register and checkout address forms, country + postal code + house number trigger a lookup that fills street, city and state. Fill those three after the lookup fields, and use the lookup's values for NL `1234AB` / `12` (`Gerritsenstraat`, `Oosthuizen`, `Groningen`).
- **Passwords** for new customers: at least 8 characters, upper and lower case, a digit and a symbol, and not in a known breach list (e.g. `Jt#Xq7!pLm29zz`).
- **Checkout** is one URL (`/checkout`) with 4 steps, and payment needs two clicks on `finish` (check, then confirm). See `frontend-expert/references/checkout.md`.
- **Toasts** (`#toast-container`) have no test id; assert on the page result instead (a count, a URL, a field value).

## How to run (tell the user)

```bash
cd playwright
npm test            # generate from the features, then run headless
npm run test:headed # watch in a browser
npm run report      # open the HTML report
```

Or use the "Playwright Test for VSCode" extension after `npx bddgen` (it runs the generated tests in `.features-gen/`). The "Cucumber (Gherkin) Full Support" extension adds step autocomplete in `.feature` files. VS Code Code Runner can't run them.
