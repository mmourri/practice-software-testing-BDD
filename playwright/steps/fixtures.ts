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
