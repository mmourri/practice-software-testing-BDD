# Business rules seen in the UI, and where UI and server disagree

Knowledge base (details and sources): `/home/murry/WorkSpace/Claude Agents/practice-software-testing/knowledge-base/`. File numbers below refer to it.

## Rules that drive what the UI shows or allows

| Area | Rule | Where it shows | KB |
|---|---|---|---|
| Data | All data (products, orders, users, locks, ids) **resets every hour** | Ids in `data-test` change | 13 Part 0 |
| Catalog | 9 products per page; Home price slider 0–200; search 3–40 characters | Home | 02 |
| Catalog | CO₂ rating A–E; ECO badge for A/B; both depend on the admin settings (on by default, per browser) | Grid, detail, comparison | 01 |
| Stock | Sale products with stock 0 show "Out of stock" and can't be added; **rentals are never out of stock** | Detail | 01 |
| Quantity | 1–99 per product line (detail page and cart); the server also refuses outside 1–99 | Detail, cart | 05, 13 Part 2 |
| Thor Hammer | At most **1 per cart** (server): "You can only have one Thor Hammer in the cart." | Toast on add | 13 Part 2 |
| Rentals | Priced per hour; duration slider 1–10 hours on the detail page; cart quantity = hours | Detail, cart | 04 |
| Comparison | Max 4 products; bar from 1 (grid) or 2 (detail) | Grid, detail | 03 |
| Favorites | Need a signed-in customer; one entry per product | Detail toasts | 03 |
| Discounts | **15 %** when the cart has a rental and a sale product; **5 % eco** when more than half the units are rated A/B; **location** 5–25 % (New York 5, Mumbai 10, Tokyo 15, Amsterdam 20, London 25, within ±2°) on location-offer products when the geolocation setting is on | Cart totals, invoice | 05, 13 Part 2 |
| Checkout | Guest needs email + first and last name (min 2); billing address 6 fields; payment rules per method | Checkout | 06, 07 |
| Orders | After ordering: AWAITING_FULFILLMENT → AWAITING_SHIPMENT → SHIPPED → COMPLETED, moved automatically every 10 minutes; **bank transfer stops at ON_HOLD**. Invoice PDF generated within about a minute | Account invoices, admin orders | 06, 13 Part 3 |
| Reports | Count only COMPLETED orders | Admin reports | 13 Part 7 |
| Accounts | Email unique; password min 8 with upper, lower, number, symbol, not breached; age 18–75 | Register, profile | 08 |
| Sign-in | **3** wrong passwords lock a customer (admins never); only an admin or the hourly reset unlocks | Login | 08 |
| Forgot password | Sets the password to `welcome02` | Forgot password | 13 Part 4 |
| Contact | Subject required; message ≥ 50 characters; attachment `.txt` and 0 bytes | Contact | 09 |
| Messages | Status NEW → IN_PROGRESS → RESOLVED, forward only, set by admins | Admin messages | 09, 13 Part 6 |

## Where the UI text, the UI check and the server disagree

Write tests against the **server rule** (it is what really decides), and expect the UI quirk.

| # | Place | UI says or does | Real rule | KB |
|---|---|---|---|---|
| Q1 | Register password error | "Password must be minimal 6 characters long." | Min **8** (the UI check itself also uses 8; only the message is wrong) | G-01 in 12 |
| Q2 | Register date of birth | Any valid `YYYY-MM-DD` passes the form | Server refuses under 18 or over 75 after submit (`register-error`) | G-02 in 12 |
| Q3 | Login vs checkout login | `/auth/login` accepts passwords of 3+ characters, the checkout sign-in tab 6+ | Server checks the real password | — |
| Q4 | Credit card fields | Not required by the UI (only format-checked when filled) | `/payment/check` validates the details | 07, D-03-03 |
| Q5 | Buy now pay later | UI offers 3, 6, 9, 12 | Server accepts any number | D-03-04 |
| Q6 | Phone | Register: digits only. Profile: `+`, digits, spaces, `( ) . -`, 7–24 | Server: max 24 characters | 08 |
| Q7 | Favorites button | Shown to guests, then refused with a toast | Needs sign-in | G-10 in 12 |
| Q8 | Contact attachment | Help says txt and 0 KB | Any non-empty file is refused, so only empty `.txt` files work | G-09 in 12 |
| Q9 | Admin deletes and message status | No confirmation; status saves on change | — | 10 |
| Q10 | Average sales reports | Year select ends at 2025 | Current year can't be viewed | — |
| Q11 | Rental duration | The detail page has a **1–10 hour slider** (`#duration` shows the value) | Knowledge-base finding G-06 says there is no way to choose hours; the slider exists | G-06 in 12 |
| Q12 | Stock | No stock check when ordering | Ordering more than the stock makes it negative | D-03-06 |
