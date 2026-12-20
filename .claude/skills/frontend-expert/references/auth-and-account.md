# Sign in, register, account area, contact

## Login `/auth/login`

| Element | Locator | Notes |
|---|---|---|
| Form | `login-form` | Heading "Login" |
| "Sign in with Google" | role button `Sign in with Google` (production only) | Social login, leaves the site |
| Email | `email` (`#email`) | Required, email format |
| Password | `password` (`#password`, shared password component with a show/hide eye button) | Required, 3–40 characters in this form |
| Submit | `login-submit` ("Login") | |
| Links | `register-link` → `/auth/register`, `forgot-password-link` → `/auth/forgot-password` | |
| Field errors | `email-error` ("Email is required" / "Email format is invalid"), `password-error` ("Password is required" / "Password length is invalid") | Shown after submit |
| Server error | `login-error` | "Invalid email or password"; locked: "Account locked, too many failed attempts. Please contact the administrator."; disabled user: "Account disabled" |
| TOTP step | `totp-code` + `verify-totp` | Only for users with two-factor auth enabled (not the demo accounts) |

After success: customer → `/account`, admin → `/admin/dashboard`. The header then shows `nav-menu` with the full name.

## Register `/auth/register`

Form `register-form`, heading "Customer registration". All fields required.

| Field | Locator | Rule (error locator: message) |
|---|---|---|
| First name | `first-name` | `first-name-error`: "First name is required" |
| Last name | `last-name` | `last-name-error` |
| Date of Birth | `dob` (**text**, type `YYYY-MM-DD`) | `dob-error`: "Please enter a valid date in YYYY-MM-DD format." / "Date of Birth is required". Age 18–75 is checked only by the server (error in `register-error`) |
| Country | `country` (select, ISO code values; first option "Your country *") | `country-error` |
| Postal code | `postal_code` | Checked against the selected country's format: `postal_code-error` "Please enter a valid postal code for the selected country." (shown while typing) |
| House number | `house_number` | `house_number-error` |
| Street, City, State | `street`, `city`, `state` | Filled by the postcode lookup (`postcode-lookup-hint`, `postcode-lookup-loading`) when it knows the address; otherwise type them. Errors `street-error`, `city-error`, `state-error` |
| Phone | `phone` | Digits only: `phone-error` "Only numbers are allowed." |
| Email | `email` | `email-error`: "Email is required" / "Email format is invalid" |
| Password | `password` (with a strength meter: Weak → Moderate → Strong → Very Strong → Excellent) | Min 8, upper + lower case, a number, a symbol. `password-error` (the min-length message wrongly says "minimal 6 characters long") |
| Submit | `register-submit` ("Register") | |
| Server errors | `register-error` | e.g. "A customer with this email address already exists.", "Customer must be 18 years old.", or the breached-password message |

Success → redirected to `/auth/login`. **Registering creates a real shared account**: use a unique email such as `jane.<timestamp>@example.com`.

## Forgot password `/auth/forgot-password`

Form `forgot-password-form`: `email` (`email-error`), submit `forgot-password-submit` ("Set New Password"). Success alert: "Your password is successfully updated!".
**Danger:** the server sets that account's password to the fixed value `welcome02`. Never run it on the shared demo accounts.

## Account overview `/account` (customer)

Heading `page-title` "My account", text "Here you can manage your profile, favorites and orders.". Tiles: `nav-favorites` → `favorites`, `nav-profile` → `profile`, `nav-invoices` → `invoices`, `nav-messages` → `messages`.

## Profile `/account/profile`

Three forms on one page.

| Section | Locators | Notes |
|---|---|---|
| Profile | `first-name`, `last-name`, `email`, `phone`, `street`, `postal_code`, `city`, `state`, `country` (text field here, not a select), submit `update-profile-submit` ("Update Profile") | All required. Phone here allows `+`, digits, spaces, `( ) . -`, 7–24 characters. Success alert "Your profile is successfully updated!" |
| Password | `current-password`, `new-password`, `new-password-confirm`, submit `change-password-submit` ("Change Password") | New password: same policy as register, must match the confirmation, must differ from the current one. Success alert "Your password is successfully updated!". **Changing a demo account's password breaks it for everyone until the reset** |
| Two-Factor Authentication | `totp-secret` (key), QR code, `totp-code`, `verify-totp`; results `totp-error` / `totp-success` | Blocked for the demo accounts by the server; "Two-Factor Authentication already enabled." when on |

If the session has expired, the page sends you to `/auth/login`.

## Favorites `/account/favorites`

Heading `page-title` "Favorites". Empty: "There are no favorites yet. In order to add favorites, please go to the product listing and mark some products as your favorite.". Each card `favorite-<id>` with `product-name`, `product-description` (first 250 characters) and `delete` (removes it). Add favorites from a product page (`add-to-favorites`).

## Invoices `/account/invoices` and `/account/invoices/:id`

| Page | Locators |
|---|---|
| List | Heading `page-title` "Invoices"; table Invoice Number, Billing Address, Invoice Date, Total; per row link **"Details"** (`getByRole('row', { name: /INV-20260000039/ }).getByRole('link', { name: 'Details' })`); pagination `pagination-prev` / `pagination-next` |
| Detail (title "Invoice: INV-…") | `download-invoice` ("Download PDF", **disabled until the PDF is generated**, about a minute after the order); General Information `invoice-number`, `invoice-date`, `total` (also `subtotal`, discount, `eco-discount` when discounts apply); Billing Address `street`, `postal_code`, `city`, `state`, `country`; Payment Information `payment-method` + one read-only field per payment detail; Products table Quantity, Product, Price, Total (`offer-price` for discounted lines) |
| Unknown id | "This invoice doesn't exist." |

## Messages `/account/messages` and `/account/messages/:id`

| Page | Locators |
|---|---|
| List | Heading `page-title` "Messages"; empty: "There are no messages yet. Navigate to the contact form and fill out the form." (the "contact form" link `#contact-link` goes to `/contact`); table Subject, Message, Status, Date, link "Details" per row |
| Detail | `back` ("Back"), the original message, "Replies" list, reply form `message` (textarea) + `reply-submit` ("Reply") |

Messages sent from `/contact` while signed in appear here; status (NEW → IN_PROGRESS → RESOLVED) is set by an admin.

## Contact `/contact`

Heading "Contact".

| Field | Locator | Rule (error locator: message) |
|---|---|---|
| First name, Last name, Email | `first-name`, `last-name`, `email` | **Only when signed out.** Required; `first-name-error`, `last-name-error`, `email-error`. Signed in, they are replaced by "Hello <name>, please fill out this form to submit your message." |
| Subject | `subject` (select) | Required (`subject-error` "Subject is required"). Values: `customer-service`, `webmaster`, `return`, `payments`, `warranty`, `status-of-order` ("Status of my order") |
| Message | `message` (textarea) | Required, **at least 50 characters** (`message-error` "Message must be minimal 50 characters"); checked when the field loses focus |
| Attachment | `attachment` (file input) | Optional. Must be a `.txt` file **of 0 bytes** (`attachment-error` "File should have a txt extension." / "File should be empty.") |
| Submit | `contact-submit` ("Send") | |

Success: the form is replaced by "Thanks for your message! We will contact you shortly.". **Sending writes a shared message** that admins see under `/admin/messages`.
