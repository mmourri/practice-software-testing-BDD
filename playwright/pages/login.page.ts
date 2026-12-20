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
