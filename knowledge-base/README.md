# Toolshop Knowledge Base — Business Domains

Business-only knowledge base for **Practice Software Testing – Toolshop**
(https://practicesoftwaretesting.com, version 5.0 / Sprint 5).

- **Source:** live scan of the site and its public catalog data on 2026-12-14.
- **Scope:** business logic, rules and requirements. No technology.
- **Purpose of the application:** a demo e-commerce shop built for software testing training.
  It sells tools, rents heavy machines, and contains deliberate oddities to test against.

## Domain documents

| # | Domain | File | What it covers |
|---|---|---|---|
| 01 | Product Catalog | [01-product-catalog.md](01-product-catalog.md) | Categories, brands, product attributes, stock, sustainability |
| 02 | Product Discovery | [02-product-discovery.md](02-product-discovery.md) | Search, filters, sorting, pagination |
| 03 | Product Detail, Favourites & Compare | [03-product-detail-favourites-compare.md](03-product-detail-favourites-compare.md) | Product page, quantity, favourites, comparison, related products |
| 04 | Rentals | [04-rentals.md](04-rentals.md) | Hourly machine rentals |
| 05 | Shopping Cart | [05-shopping-cart.md](05-shopping-cart.md) | Cart contents, totals, cart rules |
| 06 | Checkout & Orders | [06-checkout-and-orders.md](06-checkout-and-orders.md) | 4-step checkout, guest checkout, billing address, orders and invoices |
| 07 | Payments | [07-payments.md](07-payments.md) | 5 payment methods and their rules |
| 08 | Customer Accounts & Security | [08-customer-accounts-and-security.md](08-customer-accounts-and-security.md) | Registration, sign-in, password policy, lockout, account area |
| 09 | Customer Service | [09-customer-service.md](09-customer-service.md) | Contact form, subjects, attachments, messages |
| 10 | Administration | [10-administration.md](10-administration.md) | Back-office management (not verified hands-on) |
| 11 | Localization & Site-wide | [11-localization-and-site-wide.md](11-localization-and-site-wide.md) | Languages, navigation, chat, footer, marketing |
| 12 | Known Gaps & Test Hints | [12-known-gaps-and-test-hints.md](12-known-gaps-and-test-hints.md) | Contradictions, defects, open questions across all domains |
| 13 | Backend & API Reference | [13-backend-api-reference.md](13-backend-api-reference.md) | Technical: all API endpoints, request bodies, responses, backend rules, database tables and when they are written, one part per domain |
| 14 | Accessibility | [14-accessibility.md](14-accessibility.md) | WCAG 2.2 AA test plan (10 steps), findings from the 2026-12-20 test with priority, retest checklist |

## Actors (used in every document)

| Actor | Description |
|---|---|
| **Guest** | Visitor who is not signed in |
| **Customer** | Registered, signed-in user |
| **Administrator** | Shop staff with back-office access |

## Conventions

- **BR-xx-nn**: business rule `nn` in domain `xx` (for example `BR-05-02`).
- **AC**: acceptance criteria written as Given / When / Then.
- **Status labels:**
  - ✅ **Verified**: observed on the live site.
  - 📄 **Documented**: stated in the site's own documentation or menus, but not exercised.
  - ❓ **Open**: unclear or contradictory, needs a decision.
  - 🔧 **Backend-confirmed**: the rule is in the server code (see [13-backend-api-reference.md](13-backend-api-reference.md)), not only seen on screen.

## Hosted versions (business context)

The shop was released in 5 sprints. Each adds features:

| Version | URL |
|---|---|
| Sprint 1–4 | v1 to v4.practicesoftwaretesting.com |
| Sprint 5 (current) | practicesoftwaretesting.com |
| Sprint 5 with planted bugs | with-bugs.practicesoftwaretesting.com |

## Demo accounts (public, from the site documentation)

| Role | Email | Note |
|---|---|---|
| Administrator | admin@practicesoftwaretesting.com | Shared publicly |
| Customer | customer@practicesoftwaretesting.com | Was **locked** during the scan (too many failed attempts by other visitors) |
| Customer | customer2@practicesoftwaretesting.com | Shared publicly |
| Customer | customer3@practicesoftwaretesting.com | Shared publicly |

Passwords are listed in the site documentation: https://testsmith-io.github.io/practice-software-testing/
