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
