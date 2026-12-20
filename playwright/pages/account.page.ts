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
