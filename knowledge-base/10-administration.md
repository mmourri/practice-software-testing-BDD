# 10 — Administration (Back Office)

[← Back to index](README.md)

> ⚠️ **Verification status:** 📄 **Documented / expected only.** The admin area was **not**
> exercised during the scan. This document lists the back-office functions implied by the
> customer-facing features and the site documentation. Confirm each item by signing in as the admin.

## 1. Overview

Administrators run the shop: they maintain the catalog, follow orders, manage users,
answer messages and look at sales reports.

## 2. Actors

| Actor | Interaction |
|---|---|
| Administrator | All functions below |

## 3. Expected functions 📄

| Area | Business functions | Linked customer domain |
|---|---|---|
| **Dashboard** | Overview of shop activity | — |
| **Brands** | Create, edit, delete brands | [01-product-catalog.md](01-product-catalog.md) |
| **Categories** | Create, edit, delete categories and sub-categories | [01-product-catalog.md](01-product-catalog.md) |
| **Products** | Create, edit, delete products: price, stock, CO₂ rating, eco flag, rental flag, specs, image | [01-product-catalog.md](01-product-catalog.md), [04-rentals.md](04-rentals.md) |
| **Orders** | View orders and invoices, change order status | [06-checkout-and-orders.md](06-checkout-and-orders.md) |
| **Users** | View and manage customers, **unlock locked accounts** | [08-customer-accounts-and-security.md](08-customer-accounts-and-security.md) |
| **Messages** | Read and reply to contact messages | [09-customer-service.md](09-customer-service.md) |
| **Reports** | Sales statistics (for example sales per country or year, top products) | — |
| **Settings** | Shop-wide settings | — |

## 4. Business rules (expected)

| ID | Rule | Status |
|---|---|---|
| BR-10-01 | Only users with the **admin** role can open the back office. | 📄 |
| BR-10-02 | Only an administrator can **unlock** an account locked by failed sign-ins. | ✅ (stated in the lockout message) |
| BR-10-03 | A category or brand that still has products **cannot be deleted** (or the products must be moved first). | ❓ Expected, confirm |
| BR-10-04 | Product changes (price, stock) show at once in the shop. | ❓ Expected, confirm |
| BR-10-05 | Changing an order status is visible to the customer ("Status of my order"). | ❓ Expected, confirm |
| BR-10-06 | A reply to a contact message appears in the customer's Messages. | 📄 |

## 5. Acceptance criteria (to confirm)

- **AC-10-01** Given a customer account, when it opens an admin page, then access is refused.
- **AC-10-02** Given a locked account, when the admin unlocks it, then the customer can sign in again.
- **AC-10-03** Given a product price change by the admin, when a shopper opens the product, then the new price is shown.
- **AC-10-04** Given a brand with products, when the admin tries to delete it, then the deletion is refused with a clear message.

## 6. Open questions ❓

- Which order statuses exist, and which transitions are allowed?
- Are there admin roles with fewer rights?
- Are admin changes logged (who changed what, when)?
