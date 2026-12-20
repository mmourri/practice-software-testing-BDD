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
