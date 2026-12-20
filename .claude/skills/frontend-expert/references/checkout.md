# Cart and checkout `/checkout`

One URL, a 4-step wizard (step tabs 1 Cart, 2 Sign in, 3 Billing Address, 4 Payment at the top). You move forward only with each step's Proceed button. Reloading the page restarts at step 1; the cart itself survives (it is kept per browser session).

## Step 1: Cart

Empty cart: the text "The cart is empty. Nothing to display." and no buttons. The header cart icon (`nav-cart`) is not rendered either.

Table headers: Item | Quantity | Price | Total | (delete).

| Element (per line) | Locator | Notes |
|---|---|---|
| Product name | `product-title` | Adds " - 15%" style text when the line has a discount. Rentals show "Item for rent, price per hour" |
| Quantity | `product-quantity` (`#quantity-<cartItemId>`, number; label "Quantity for <name>") | Change it and leave the field (`fill` + `press('Tab')`): toast "Product quantity updated.". Values < 1 become 1; > 99 become 99 with toast "You can order at most 99 of this product." |
| Unit price | `product-price` ("$14.15"), discounted unit price `offer-price` | |
| Line total | `line-price` (= quantity × price), discounted `offer-price` | |
| Remove line | `a.btn-danger` in the row: `getByRole('row', { name: /Combination Pliers/ }).locator('a.btn-danger')` | Toast "Product deleted." |

Totals (bottom of the table):

| Element | Locator | Shown when |
|---|---|---|
| Subtotal | `cart-subtotal` | A discount applies |
| Combo discount | `cart-discount` ("- $x.xx") | Cart has at least one rental **and** one sale product: 15 % |
| Eco discount | `cart-eco-discount` ("- $x.xx") | More than half of the units have CO₂ rating A or B: 5 % |
| Total | `cart-total` ("$x.xx") | Always |

Buttons: `continue-shopping` ("Continue Shopping" → `/`), `proceed-1` ("Proceed to checkout" → step 2).

## Step 2: Sign in

**Signed out** — two tabs (no data-test; use roles):

| Tab | Locator | Fields |
|---|---|---|
| Sign in | `getByRole('tab', { name: 'Sign in' })` (default) | `email`, `password` (min 6 / max 40 here), `login-submit` ("Login"), links `register-link`, `forgot-password-link`; errors `email-error`, `password-error`, `login-error`; TOTP accounts get `totp-code` + `verify-totp` |
| Continue as Guest | `getByRole('tab', { name: 'Continue as Guest' })` | `guest-email` (required, email format), `guest-first-name` (required, min 2), `guest-last-name` (required, min 2), submit `guest-submit` ("Continue as Guest"); errors `guest-email-error`, `guest-first-name-error`, `guest-last-name-error` |

After signing in: text "Hello <first> <last>, you are already logged in. You can proceed to checkout." and `proceed-2`.
After guest submit: text "Continuing as guest: <first> <last> (<email>)" and `proceed-2-guest`.
**Already signed in** when entering checkout: step 2 shows the "already logged in" text and `proceed-2` directly.

Signing in here as an **admin** works, but orders are meant for customers; use a customer account.

## Step 3: Billing Address

Heading "Billing Address". Signed-in customers get their profile address pre-filled.

| Field | Locator | Rule |
|---|---|---|
| Country | `country` (select; option **values are ISO codes**, `US`, `NL`, `DE`…; first option "Your country *") | Required |
| Postal code | `postal_code` | Required, max 10 |
| House number | `house_number` | Required, max 10 |
| Street | `street` | Required, max 70 |
| City | `city` | Required, max 40 |
| State | `state` | Required, max 40 |

- Hint `postcode-lookup-hint`: "Enter country, postal code and house number. We will fill in the rest automatically."
- **Postcode lookup:** 300 ms after country + postal code + house number change, the app calls the lookup. While waiting: `postcode-lookup-loading` "Looking up your address..."; on failure: `postcode-lookup-error`. When it finds the address it fills street, city and state. It doesn't know every address: **fill street, city and state yourself if they stay empty.**
- `proceed-3` ("Proceed to checkout") is **disabled until all six fields are valid**.

## Step 4: Payment

Heading "Payment". Select `payment-method` (`#payment-method`), then fill the fields that appear:

| Option value | Label | Fields that appear (locator = data-test = id) | UI validation (message) |
|---|---|---|---|
| `bank-transfer` | Bank Transfer | `bank_name`, `account_name`, `account_number` | All required. Bank name letters and spaces ("Bank name can only contain letters and spaces."). Account name letters, digits, spaces, `. ' -`. Account number digits only ("Account number must be numeric.") |
| `cash-on-delivery` | Cash on Delivery | none | — |
| `credit-card` | Credit Card | `credit_card_number`, `expiration_date`, `cvv`, `card_holder_name` | Number `0000-0000-0000-0000` with hyphens ("Invalid card number format."). Expiry `MM/YYYY`, not in the past ("Invalid date format. Use MM/YYYY." / "Expiration date must be in the future."). CVV 3–4 digits ("CVV must be 3 or 4 digits."). Holder letters and spaces. **None of the 4 is required by the UI** |
| `buy-now-pay-later` | Buy Now Pay Later | `monthly_installments` (select: `3`, `6`, `9`, `12`) | Required ("Please select the number of monthly installments.") |
| `gift-card` | Gift Card | `gift_card_number`, `validation_code` | Required. Number exactly 16 letters/digits; code exactly 4 letters/digits |

Errors show under each field once it is touched. "Payment method is required." shows if the select is left empty after touching it.

### Finishing (two clicks on the same button)

1. `finish` shows **"Check payment"** and is **disabled until the payment form is valid**. Click it: the app validates the details with the payment service.
   - Success: `payment-success-message` "Payment was successful", and the button text changes to **"Confirm"**.
   - Failure: `payment-error-message` with the server's message; the button stays "Check payment".
2. Click `finish` again ("Confirm"): the order is created, the cart is emptied, and the page shows `#order-confirmation`: "Thanks for your order! Your invoice number is **INV-…**." The number is in `#invoice-number`. On production a course banner `course-promo` appears under it.

The order then appears for the customer under `/account/invoices` (status flow and timing: `rules-and-quirks.md`). **Placing an order writes shared data**; only do it when the user asked for a real order.

### Test data that passes

| Method | Values |
|---|---|
| Credit card | `4111-1111-1111-1111`, `12/2030`, `123`, `Jane Doe` |
| Bank transfer | `ING Bank`, `Jane Doe`, `123456789` |
| Gift card | `ABCD1234EFGH5678`, `AB12` |
| Buy now pay later | `6` |
