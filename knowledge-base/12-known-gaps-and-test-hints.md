# 12 — Known Gaps, Contradictions & Test Hints

[← Back to index](README.md)

Cross-domain list of everything that looked wrong, contradictory or undefined during the
scan on 2026-12-14. Use it as a starting point for bug reports and exploratory testing.

## 1. Findings observed on the live site

| # | Domain | Finding | Severity (business) | Link |
|---|---|---|---|---|
| G-01 | Accounts | **Password rule contradiction:** help text says minimum **8** characters; error message says minimum **6**. **Resolved:** the server enforces **8**, so the "6" message is a UI defect. | Medium: wrong message (rule is now clear) | [08](08-customer-accounts-and-security.md), [backend](13-backend-api-reference.md#46-spec-vs-code-differences-and-test-notes) |
| G-02 | Accounts | A **2015** date of birth (an 11-year-old) gave **no** error on the registration form. **Resolved:** the server requires age **18 to 75** and refuses the account on submit; the form itself does not check. | Low: late feedback (rule is enforced) | [08](08-customer-accounts-and-security.md), [backend](13-backend-api-reference.md#46-spec-vs-code-differences-and-test-notes) |
| G-03 | Catalog | The **Excavator** rental is in category **"Drill"**. | Medium: wrong data | [01](01-product-catalog.md), [04](04-rentals.md) |
| G-04 | Catalog | Sub-category **"Power Tools Test2"** shown to customers on the home page. | Low: leftover test data | [01](01-product-catalog.md) |
| G-05 | Discovery | Default price slider ends at **$200**: higher-priced items may be hidden by default. | Medium | [02](02-product-discovery.md) |
| G-06 | Rentals | Price says "per hour / (Total …)" but no clear way to choose the **number of hours**. | High: core rental rule undefined | [04](04-rentals.md) |
| G-07 | Accounts | A locked account can only be unlocked by an **administrator**: no self-service. The public demo customer was locked during the scan. | Medium: support load | [08](08-customer-accounts-and-security.md) |
| G-08 | Cart | No **tax, shipping or discount** in the cart total. | Medium: pricing rules undefined | [05](05-shopping-cart.md) |
| G-09 | Customer service | Attachments must be **.txt and 0 KB**, which makes them useless. | Low: deliberate trap | [09](09-customer-service.md) |
| G-10 | Product detail | Favourites button is shown to guests, then refused with "Unauthorized…". | Low: UX | [03](03-product-detail-favourites-compare.md) |

## 2. Undefined business rules (need a decision)

| # | Question | Domain |
|---|---|---|
| Q-01 | Can an out-of-stock product be added to the cart? | Catalog / Cart |
| Q-02 | Maximum quantity per product? **Answered:** 1 to 99 per cart line; the Thor Hammer is limited to 1 ([backend](13-backend-api-reference.md#part-2--cart-api--data)). | Product detail |
| Q-03 | How many failed sign-ins lock an account? Does the lock expire? **Answered:** 3; it never expires, an admin must unlock it ([backend](13-backend-api-reference.md#part-4--users--authentication-api--data)). | Accounts |
| Q-04 | Is the guest cart merged into the customer cart on sign-in? | Cart |
| Q-05 | Is there a shipping address separate from billing? | Checkout |
| Q-06 | Which order statuses exist? **Answered:** Awaiting fulfillment, On hold, Awaiting shipment, Shipped, Completed ([backend](13-backend-api-reference.md#part-3--orders-invoices--payments-api--data)). | Orders / Admin |
| Q-07 | Buy Now Pay Later: interest, fees, minimum amount? | Payments |
| Q-08 | Gift card: balance check, partial payment? | Payments |
| Q-09 | Rentals: max duration, deposits, add-ons, availability? | Rentals |
| Q-10 | Does search look in descriptions as well as names? | Discovery |
| Q-11 | Are product texts translated in all 7 languages? | Localization |

## 3. High-value test ideas

| Area | Test idea |
|---|---|
| Discovery | Combine every filter + sort + paging; check that sorting covers all pages, not one page. |
| Discovery | Price slider boundaries: exactly $0, exactly the upper limit. |
| Cart | Rounding: many units of a price like $14.15 (check 2-decimal totals). |
| Cart | Add the same product twice: one line with summed quantity? |
| Checkout | Guest checkout with an email that already has an account. |
| Checkout | Browser back button between wizard steps. |
| Payments | Boundary values for card number, CVV, expiry, gift card, account number (see [07](07-payments.md)). |
| Accounts | Password with exactly 6, 7 and 8 characters (exposes G-01): 7 must be refused even though the message says 6. |
| Accounts | Date of birth exactly 18 and exactly 75 years ago, and one day either side (age rule, G-02). |
| Accounts | Register the same email twice; uppercase vs lowercase email. |
| Accounts | Lockout counter: how many attempts; does a success reset it? |
| Customer service | .txt 0 KB vs 1 byte; .TXT uppercase; "file.txt.exe". |
| Localization | Switch language mid-checkout; check that the cart and entered data are kept. |
| Security | Open account and admin pages while signed out. |

## 4. Not verified during the scan

- The admin back office ([10](10-administration.md)).
- Placing an order and viewing the invoice ([06](06-checkout-and-orders.md)).
- The account area: profile, favourites list, invoices, messages ([08](08-customer-accounts-and-security.md)).

Reason: the public demo customer account was locked, and no real order was placed.
Also compare with **with-bugs.practicesoftwaretesting.com**, which has bugs planted on purpose.
