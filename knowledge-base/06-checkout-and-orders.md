# 06 — Checkout & Orders

[← Back to index](README.md)

## 1. Overview

Checkout turns a cart into an order. It is a **4-step wizard**:

```
1. CART  →  2. SIGN IN  →  3. BILLING ADDRESS  →  4. PAYMENT
```

A successful checkout creates an **order** and an **invoice**.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest | Checks out as a guest (email + name) |
| Customer | Checks out signed in; sees the order and invoice in the account afterwards |

## 3. Steps

### Step 1 — Cart ✅
See [05-shopping-cart.md](05-shopping-cart.md). Button: **Proceed to checkout**.

### Step 2 — Sign in ✅
Two tabs:

| Option | Required data |
|---|---|
| **Sign in** | Email address *, password * |
| **Continue as Guest** | Email, first name, last name |

Links: "Register your account", "Forgot your Password?".
After guest details are entered, the page confirms: **"Continuing as guest: [First Last] ([email])"**.

### Step 3 — Billing address ✅
Fields: country, postal code, house number, street, city, state.
**249 countries** are available.

### Step 4 — Payment ✅
Choose one of 5 payment methods. See [07-payments.md](07-payments.md).

## 4. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-06-01 | Checkout has 4 steps in a fixed order; a step cannot be skipped. | ✅ (wizard) |
| BR-06-02 | **Guest checkout is allowed**; a guest gives email, first name and last name. | ✅ |
| BR-06-03 | Signing in during checkout continues the same checkout. | ✅ (flow present) |
| BR-06-04 | A signed-in customer's billing address is **pre-filled** from their profile. | ❓ Expected, confirm |
| BR-06-05 | All billing address fields are required. | ❓ Expected (same as registration) |
| BR-06-06 | A payment method must be chosen before the order can be confirmed. | ✅ ("Choose your payment method") |
| BR-06-07 | A successful payment creates an **order** and an **invoice**. | 📄 Documented |
| BR-06-08 | A signed-in customer sees past orders and **invoices** in their account. | 📄 Documented |
| BR-06-09 | A locked account cannot sign in during checkout, but the shopper can still **continue as guest**. | ✅ (observed) |

## 5. Acceptance criteria

- **AC-06-01** Given a cart with items, when I choose "Continue as Guest" and enter a valid email, first and last name, then I see "Continuing as guest: …" and can go to the billing address.
- **AC-06-02** Given the billing step, when a required field is empty, then I cannot continue to payment.
- **AC-06-03** Given valid payment details, when I confirm, then an order is created and a confirmation (with invoice number) is shown.
- **AC-06-04** Given a signed-in customer who placed an order, when they open their invoices, then the new invoice is listed with the correct total.

## 6. Order and invoice (business view) 📄

An invoice is expected to hold: invoice number, date, billing address, line items
(product, quantity, unit price, line total), total, and payment method.
These were **not verified** because no order was placed during the scan.

## 7. Open questions ❓

- Is a **shipping address** separate from the billing address? Only billing was seen.
- Can a guest see their order later (by email)?
- Are order statuses defined (for example new, paid, shipped, completed, cancelled)? The contact subject "Status of my order" suggests yes.
- Is a confirmation email sent?
- Can an order be cancelled or returned online? (The "Return" contact subject suggests returns go through customer service.)
