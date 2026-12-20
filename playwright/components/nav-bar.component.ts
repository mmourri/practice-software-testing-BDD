import type { Locator, Page } from '@playwright/test'

/** Top navigation bar, shown on every page. */
export class NavBarComponent {
  readonly homeLink: Locator = this.page.getByTestId('nav-home')
  readonly signInLink: Locator = this.page.getByTestId('nav-sign-in')
  // Only shown when signed in; its text is the user's full name.
  readonly userMenu: Locator = this.page.getByTestId('nav-menu')

  constructor(private readonly page: Page) {}
}
