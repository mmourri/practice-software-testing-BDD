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
