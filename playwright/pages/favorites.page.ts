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
