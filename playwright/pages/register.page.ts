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
