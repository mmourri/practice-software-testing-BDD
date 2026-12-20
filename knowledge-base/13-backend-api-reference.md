# 13 — Backend & API Reference

[← Back to index](README.md)

One document for the whole Toolshop backend: every API endpoint, request body and response, the business rules the server enforces, and the database tables behind each domain, including **when each table is written**. Part 0 covers what all domains share; Parts 1–8 cover one domain each.

## Contents

- [Part 0 — Common: environments, authentication, conventions, jobs and database overview](#part-0--common-environments-authentication-conventions-jobs-and-database-overview)
- [Part 1 — Catalog API & Data (Brands, Categories, Products, Specs, Images)](#part-1--catalog-api--data-brands-categories-products-specs-images)
- [Part 2 — Cart API & Data](#part-2--cart-api--data)
- [Part 3 — Orders, Invoices & Payments API & Data](#part-3--orders-invoices--payments-api--data)
- [Part 4 — Users & Authentication API & Data](#part-4--users--authentication-api--data)
- [Part 5 — Favorites API & Data](#part-5--favorites-api--data)
- [Part 6 — Contact Messages API & Data](#part-6--contact-messages-api--data)
- [Part 7 — Reports & Live Sales API](#part-7--reports--live-sales-api)
- [Part 8 — System & Utilities API & Data](#part-8--system--utilities-api--data)


## Part 0 — Common: environments, authentication, conventions, jobs and database overview

Technical reference for the **Toolshop API** (Practice Software Testing, version 5.0 / Sprint 5):
every endpoint, request body, response, business rule enforced by the backend, and the
database tables behind each domain, including **when each table is written**.

- **Sources** (gathered 2026-12-14):
  - Official OpenAPI spec: `https://api.practicesoftwaretesting.com/docs?api-docs.json` (OpenAPI 3.2, "Toolshop API 5.0.0").
  - Public source code: `github.com/testsmith-io/practice-software-testing`, folder `sprint5/API` (routes, controllers, services, jobs, migrations).
  - Live calls to public, read-only endpoints.
- **Endpoint sections are generated from the spec**, so field names, types and status codes match it exactly.
  Where the **code behaves differently from the spec**, the domain part says so in a "Spec vs code" section.

### Domain parts

| # | Domain | File | Endpoints | Tables |
|---|---|---|---|---|
| 01 | Catalog (brands, categories, products, specs, images) | [Part 1](#part-1--catalog-api--data-brands-categories-products-specs-images) | 30 | `brands`, `categories`, `products`, `product_images`, `product_specs` |
| 02 | Cart | [Part 2](#part-2--cart-api--data) | 6 | `carts`, `cart_items` |
| 03 | Orders, Invoices & Payments | [Part 3](#part-3--orders-invoices--payments-api--data) | 11 | `invoices`, `invoice_items`, `payments`, 5 × `payment_*_details`, `downloads` |
| 04 | Users & Authentication | [Part 4](#part-4--users--authentication-api--data) | 15 (+4 not in spec) | `users` |
| 05 | Favorites | [Part 5](#part-5--favorites-api--data) | 4 | `favorites` |
| 06 | Contact Messages | [Part 6](#part-6--contact-messages-api--data) | 6 | `contact_requests`, `contact_request_replies` |
| 07 | Reports & Live Sales | [Part 7](#part-7--reports--live-sales-api) | 8 | reads only |
| 08 | System & Utilities | [Part 8](#part-8--system--utilities-api--data) | 1 (+2 not in spec) | `jobs`, `failed_jobs`, `jobs_information`, `cache`, `cache_locks` |

---

### 0.1 Environments

| Environment | API base URL | Swagger UI |
|---|---|---|
| Sprint 5 (current) | `https://api.practicesoftwaretesting.com` | `/api/documentation` |
| Sprint 5 with planted bugs | `https://api-with-bugs.practicesoftwaretesting.com` | `/api/documentation` |
| Sprint 1–4 | `https://api-v1` … `api-v4.practicesoftwaretesting.com` | `/api/documentation` |
| Local (Docker) | `http://localhost:8091` | `/api/documentation` |

`GET /status` → `{"version":"5.0","environment":"production","app_name":"Toolshop"}`

> ⚠️ **The production database is wiped and reseeded every hour** (scheduled `migrate:fresh --seed`).
> All IDs (products, users, carts, invoices) change after each reset. Never hard-code IDs in tests:
> look them up first (for example `GET /products/search?q=…`).

### 0.2 Authentication

1. `POST /users/login` with `{"email","password"}` → `{"access_token","token_type":"Bearer","expires_in":…}`.
2. Send `Authorization: Bearer <access_token>` on protected calls.
3. `GET /users/refresh` → a new token; `GET /users/logout` → invalidates the token.
4. If the user has TOTP (2-factor) enabled, login returns `{"message":"TOTP required","requires_totp":true,"access_token":…}`
   and the final token comes from `POST /totp/login/totp` (see [04](#part-4--users--authentication-api--data)).

#### Access levels used in this reference

| Label | Meaning |
|---|---|
| 🌐 Public | No token needed |
| 🔑 Signed-in user | Any valid token (role `user` or `admin`). Data is often **scoped**: a customer sees only their own records |
| 🛡️ Admin only | Token with role `admin`. Other roles are refused |

> Access levels come from the **controllers' middleware in the source code**, not from the spec.
> The spec's lock icons are incomplete. Notably, **creating and updating brands, categories and
> products needs no token at all**; only deleting them is admin-only.

### 0.3 Conventions

| Topic | Rule |
|---|---|
| IDs | 26-character **ULIDs**, for example `01M9VT9RDFMBY58DWEQ6WPB7DA` |
| Format | JSON in and out (`Content-Type: application/json`) |
| Pagination | Lists return `{current_page, data[], from, last_page, per_page, to, total}`. Products: `per_page` = 9. Use `?page=N` |
| Validation error | `422` with field → messages, for example `{"email":["The email field is required."]}` |
| Not found | `404 {"message":"Requested item not found"}` or `{"message":"Resource not found"}` |
| Wrong method | `405 {"message":"Method is not allowed for the requested route"}` |
| Not signed in | `401 {"message":"Unauthorized"}` |
| In use elsewhere | `409 {"success":false,"message":"Seems like this brand is used elsewhere."}` (brands, categories, products, users) |
| Update result | `PUT`/`PATCH` usually return `{"success":true}` |
| Delete result | `204 No Content` |
| HTTP `QUERY` method | Search and list endpoints also accept the `QUERY` method with the filters in the body |
| `OPTIONS` | Every route answers `204` with an `Allow` header listing its methods |
| Caching | Public catalog `GET`s send `Cache-Control: public, max-age=120` with an ETag |
| Rate limits | `POST /refresh`: 1 per 5 minutes. Reports: throttled |

### 0.4 Endpoints that exist in the code but not in the spec

| Endpoint | Access | Purpose | Domain |
|---|---|---|---|
| `GET /status` | 🌐 | Version and environment | [08](#part-8--system--utilities-api--data) |
| `POST /refresh` | 🌐 | **Wipes and reseeds the whole database**; 1 call per 5 min; `429` if a refresh is already running | [08](#part-8--system--utilities-api--data) |
| `GET /auth/social-login` | 🌐 | Start Google / GitHub login | [04](#part-4--users--authentication-api--data) |
| `GET /auth/cb/google`, `GET /auth/cb/github` | 🌐 | Social login callbacks | [04](#part-4--users--authentication-api--data) |
| `POST /totp/login/totp` | 🌐 (with the temporary token) | Second step of a TOTP login | [04](#part-4--users--authentication-api--data) |

### 0.5 Background jobs and schedule

| When | Job | What it does | Tables written |
|---|---|---|---|
| Every **hour** (production only) | `migrate:fresh --seed` | Drops and rebuilds every table, loads the demo data | **all tables** |
| Every hour (production only) | `invoice:remove` | Deletes all invoice PDFs and empties `downloads` | `downloads` |
| Every hour (production only) | `cache:clear` | Clears the cache | `cache` |
| Every **minute** | `invoice:generate` | For each invoice without a PDF: adds a `downloads` row (`INITIATED`) and queues `CreateInvoicePDF` | `downloads`, `jobs` |
| Every minute | `queue:work --stop-when-empty` | Runs queued jobs (PDFs, emails, stock updates) | `jobs`, `failed_jobs`, `jobs_information`, `downloads`, `products` |
| Every **10 minutes** | `order:update` | Moves orders one step along the status lifecycle (see [03](#part-3--orders-invoices--payments-api--data)) | `invoices` |

Queued jobs:

| Job | Queued by | Effect |
|---|---|---|
| `UpdateProductInventory` | Every order line at checkout | `products.stock` − quantity |
| `SendCheckoutEmail` | Every order (customer or guest) | Sends the order confirmation email |
| `CreateInvoicePDF` | `invoice:generate` | Builds the PDF; `downloads.status` → `IN_PROGRESS` → `COMPLETED`; logs to `jobs_information` |
| Register / Contact / ForgetPassword mails | Registration, contact message, password reset | Emails only |

### 0.6 Database overview

MariaDB. All business tables use ULID primary keys and `created_at` / `updated_at` timestamps.

#### 0.6.1 Relationships

```
brands ─────────┐
categories ─────┼──< products >── product_images
 (parent_id ↺)  │       │
                │       ├──< product_specs        (deleted with the product)
                │       ├──< cart_items >── carts
                │       ├──< favorites  >── users
                │       └──< invoice_items >── invoices >── users (nullable: guest orders)
                │                                  │
                │                                  └──< payments ──> payment_<method>_details
users ──< contact_requests ──< contact_request_replies >── users (who replied)
```

`A ──< B` means one A has many B. `invoices.user_id` is **empty for guest orders**.
`payments.payment_details_id` + `payment_details_type` point to one row in one of the 5 payment-details tables.

#### 0.6.2 Table → domain

| Table | Domain | Purpose |
|---|---|---|
| `brands` | [01](#part-1--catalog-api--data-brands-categories-products-specs-images) | Product brands |
| `categories` | [01](#part-1--catalog-api--data-brands-categories-products-specs-images) | Categories; `parent_id` builds the 2-level tree |
| `products` | [01](#part-1--catalog-api--data-brands-categories-products-specs-images) | Products and rentals, price, stock, CO₂ |
| `product_images` | [01](#part-1--catalog-api--data-brands-categories-products-specs-images) | Image file and photographer credit |
| `product_specs` | [01](#part-1--catalog-api--data-brands-categories-products-specs-images) | Specification rows (name, value, unit) |
| `carts` | [02](#part-2--cart-api--data) | One cart per shopper session; combo discount, location |
| `cart_items` | [02](#part-2--cart-api--data) | Products in a cart, quantity, location discount |
| `invoices` | [03](#part-3--orders-invoices--payments-api--data) | Orders: billing address, totals, discounts, status |
| `invoice_items` | [03](#part-3--orders-invoices--payments-api--data) | Order lines with the price at the time of the order |
| `payments` | [03](#part-3--orders-invoices--payments-api--data) | Payment method chosen for an invoice |
| `payment_bank_transfer_details` | [03](#part-3--orders-invoices--payments-api--data) | Bank name, account name, account number |
| `payment_credit_card_details` | [03](#part-3--orders-invoices--payments-api--data) | Card number, expiry, CVV, holder |
| `payment_gift_card_details` | [03](#part-3--orders-invoices--payments-api--data) | Gift card number, validation code |
| `payment_bnpl_details` | [03](#part-3--orders-invoices--payments-api--data) | Monthly instalments |
| `payment_cash_on_delivery_details` | [03](#part-3--orders-invoices--payments-api--data) | No data (ID only) |
| `downloads` | [03](#part-3--orders-invoices--payments-api--data) | Invoice PDF generation status |
| `users` | [04](#part-4--users--authentication-api--data) | Customers and admins, address, lockout, TOTP |
| `favorites` | [05](#part-5--favorites-api--data) | User ↔ product favourites |
| `contact_requests` | [06](#part-6--contact-messages-api--data) | Contact form messages and status |
| `contact_request_replies` | [06](#part-6--contact-messages-api--data) | Replies to messages |
| `jobs`, `failed_jobs`, `jobs_information` | [08](#part-8--system--utilities-api--data) | Background job queue, failures, run log |
| `cache`, `cache_locks` | [08](#part-8--system--utilities-api--data) | Cache and locks (for example the refresh lock) |

#### 0.6.3 Which action writes which table (summary)

| Action (API call) | Inserts | Updates | Deletes |
|---|---|---|---|
| Register `POST /users/register` | `users` | — | — |
| Failed login `POST /users/login` | — | `users.failed_login_attempts` +1 | — |
| Successful login | — | `users.failed_login_attempts` = 0 | — |
| Forgot password `POST /users/forgot-password` | — | `users.password` (reset to a fixed demo password) | — |
| Change password / update profile | — | `users` | — |
| Enable 2FA `POST /totp/setup`, `/totp/verify` | — | `users.totp_secret`, `totp_enabled`, `totp_verified_at` | — |
| Delete user (admin) | — | — | `users` (409 if they have orders, favourites…) |
| Create / update / delete brand, category, product, spec | the table | the table | the table (409 if in use; specs cascade with product) |
| Create cart `POST /carts` | `carts` | — | — |
| Add to cart `POST /carts/{id}` | `cart_items` (new product) | `cart_items.quantity`, `discount_percentage`; `carts.additional_discount_percentage` | — |
| Change quantity `PUT /carts/{id}/product/quantity` | — | `cart_items.quantity` | — |
| Remove product from cart | — | `carts.additional_discount_percentage` | `cart_items` |
| Delete cart `DELETE /carts/{id}` | — | — | `cart_items`, `carts` |
| Place order `POST /invoices` or `/invoices/guest` | `invoices`, `invoice_items`, `payments`, `payment_*_details`, `jobs` | `invoices` (totals); later `products.stock` − qty | — |
| Every minute (scheduler) | `downloads` (`INITIATED`) | `downloads.status`, `jobs_information` | `jobs` |
| Every 10 minutes (scheduler) | — | `invoices.status` | — |
| Change order status (`PUT /invoices/{id}/status`) | — | `invoices.status`, `status_message` | — |
| Add / remove favourite | `favorites` | — | `favorites` |
| Send contact message | `contact_requests` (`NEW`) | — | — |
| Reply to message | `contact_request_replies` | `contact_requests.status` → `IN_PROGRESS` | — |
| Set message status | — | `contact_requests.status` | — |
| Every hour (production) | everything (reseed) | — | everything |

### 0.7 How to use this reference for testing

- **Find IDs first.** The data resets every hour.
- **Respect the shared demo data.** Use your own registered users and carts; don't delete seeded data on the shared server. Use a local Docker copy for destructive tests.
- **Check business rules through the API**, which is faster than the UI: discounts, the Thor Hammer limit, lockout, validation.
- **Compare spec vs code** sections: each difference is a candidate defect or a documentation bug.

---

## Part 1 — Catalog API & Data (Brands, Categories, Products, Specs, Images)

[↑ Contents](#contents) · Business view: [01-product-catalog](01-product-catalog.md), [02-product-discovery](02-product-discovery.md), [04-rentals](04-rentals.md)

### 1.1 Overview

The catalog domain serves everything shown on the shop pages: the category tree, brands,
the product list with filters, product details, related products, specifications and images.
It also lets anyone **create and edit** catalog data; only deletion is restricted to admins.

### 1.2 Endpoint summary

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/brands` | All brands | 🌐 |
| GET | `/brands/search?q=` | Brands whose name contains `q` | 🌐 |
| GET | `/brands/{id}` | One brand | 🌐 |
| POST | `/brands` | Create a brand | 🌐 ⚠️ |
| PUT / PATCH | `/brands/{id}` | Replace / partly update a brand | 🌐 ⚠️ |
| DELETE | `/brands/{id}` | Delete a brand (409 if products use it) | 🛡️ |
| GET | `/categories/tree` | Main categories with their sub-categories (`?by_category_slug=`) | 🌐 |
| GET | `/categories` | Flat list of all categories | 🌐 |
| GET | `/categories/tree/{id}` | One category with its sub-categories | 🌐 |
| GET | `/categories/search?q=` | Categories whose name contains `q` | 🌐 |
| POST | `/categories` | Create a category (`parent_id` makes it a sub-category) | 🌐 ⚠️ |
| PUT / PATCH | `/categories/{id}` | Update a category | 🌐 ⚠️ |
| DELETE | `/categories/{id}` | Delete a category (409 if in use) | 🛡️ |
| GET | `/products` | Product list: filters, sort, paging (9 per page) | 🌐 |
| GET | `/products/search?q=` | Product search by name | 🌐 |
| GET | `/products/{id}` | Product detail | 🌐 |
| GET | `/products/{id}/related` | Up to 10 products from the same category | 🌐 |
| POST | `/products` | Create a product | 🌐 ⚠️ |
| PUT / PATCH | `/products/{id}` | Update a product | 🌐 ⚠️ |
| DELETE | `/products/{id}` | Delete a product (409 if ordered, in a cart or favourite) | 🛡️ |
| GET | `/products/{id}/specs` | Specifications of a product | 🌐 |
| GET | `/products/{id}/specs/{specId}` | One specification | 🌐 |
| POST | `/products/{id}/specs` | Add a specification | 🔑 |
| PUT | `/products/{id}/specs/{specId}` | Update a specification | 🔑 |
| DELETE | `/products/{id}/specs/{specId}` | Delete a specification | 🔑 |
| GET | `/product-specs/names` | All spec names with their distinct values (for filters) | 🌐 |
| GET | `/images` | All product images and credits | 🌐 |

⚠️ = no token needed, although the operation changes data. See §6.

### 1.3 Business rules enforced by the backend

| ID | Rule | Where |
|---|---|---|
| API-01-01 | `GET /products` returns **only sale products by default**: `is_rental` defaults to `0`. Pass `is_rental=1` (or `true`) for rentals. | ProductService |
| API-01-02 | **Filters combine with AND**; values inside one filter combine with OR: `by_category=id1,id2`, `by_brand=id1,id2`. | Product model |
| API-01-03 | `by_category_slug=<slug>` includes the category **and all its sub-categories**. | ProductService |
| API-01-04 | `q` matches **product name only** (`LIKE %q%`), not the description. | Product model |
| API-01-05 | `eco_friendly=1` keeps products with **CO₂ rating A or B**. `is_eco_friendly` in responses is computed the same way. | Product model |
| API-01-06 | `by_spec=Name:Value1\|Value2,Name2:Value` filters on specifications. | Product model |
| API-01-07 | `between=price,10,30` sets a price range; `sort=name,asc` \| `name,desc` \| `price,asc` \| `price,desc` (also `co2_rating`). | spec |
| API-01-08 | Lists are paginated **9 per page**. | ProductService |
| API-01-09 | **`in_stock`**: guests and customers get `true`/`false` (`stock > 0`); an **admin gets the real stock number**. The `stock` field itself is hidden. | Product model |
| API-01-10 | **Related products** = same category, excluding the product itself, **max 10**. | ProductService |
| API-01-11 | Product create: `name` (required, max 120), `description` (max 1250), `price` (required, numeric), `category_id`, `brand_id`, `is_location_offer`, `is_rental`, `product_image_id` (all required). `co2_rating` and `stock` are not required. | StoreProduct |
| API-01-12 | Brand / category create: `name` (required, max 120), `slug` (required, letters/digits/`-`/`_` only, max 120, **unique**: "A brand already exists with this slug."). Category `parent_id` optional. | StoreBrand / StoreCategory |
| API-01-13 | Spec: `spec_name` (required, max 100), `spec_value` (required, max 255), `spec_unit` (optional, max 30). | ProductSpecController |
| API-01-14 | Text fields reject subscript / superscript characters (custom `SubscriptSuperscriptRule`). | Requests |
| API-01-15 | Deleting a brand, category or product that is still referenced returns **409** "Seems like this … is used elsewhere." | Controllers |
| API-01-16 | Product lists and details are **cached for 5 minutes** on the server (cleared on create, update or delete) and for **120 s** in the browser. | ProductService, routes |

### 1.4 Database tables

#### `brands`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `name` | varchar(220) | required |
| `slug` | varchar(220) | required, **unique** |
| `created_at`, `updated_at` | timestamp | default now |

#### `categories`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `name` | varchar(220) | required |
| `slug` | varchar(220) | required, **unique** |
| `parent_id` | ULID | nullable, FK → `categories.id` (empty = main category) |
| `created_at`, `updated_at` | timestamp | |

#### `products`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `name` | varchar(220) | required, indexed |
| `description` | text | nullable |
| `stock` | bigint | nullable; decreased by each order |
| `price` | decimal(10,2) | required, indexed |
| `is_location_offer` | boolean | required |
| `is_rental` | boolean | required, indexed |
| `co2_rating` | char(1) | nullable, `A`–`E`, indexed |
| `brand_id` | ULID | FK → `brands.id` |
| `category_id` | ULID | FK → `categories.id` |
| `product_image_id` | ULID | nullable, FK → `product_images.id` |
| `created_at`, `updated_at` | timestamp | |

Computed in responses (not stored): `in_stock`, `is_eco_friendly`.

#### `product_images`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `by_name`, `by_url` | varchar(220) | photographer name and link, nullable |
| `source_name`, `source_url` | varchar(220) | image source (for example Unsplash), nullable |
| `file_name` | varchar(220) | image file, nullable |
| `title` | varchar(220) | nullable |

#### `product_specs` (added 2026-04)
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `product_id` | ULID | FK → `products.id`, **ON DELETE CASCADE** |
| `spec_name` | varchar(100) | required |
| `spec_value` | varchar(255) | required |
| `spec_unit` | varchar(30) | nullable (for example `mm`, `g`) |

### 1.5 When these tables are written

| Table | Insert | Update | Delete |
|---|---|---|---|
| `brands` | `POST /brands`; hourly reseed | `PUT`/`PATCH /brands/{id}` | `DELETE /brands/{id}` (admin) |
| `categories` | `POST /categories`; reseed | `PUT`/`PATCH /categories/{id}` | `DELETE /categories/{id}` (admin) |
| `products` | `POST /products`; reseed | `PUT`/`PATCH /products/{id}`; **`stock` − quantity after every order** (queued job `UpdateProductInventory`) | `DELETE /products/{id}` (admin) |
| `product_specs` | `POST /products/{id}/specs`; reseed | `PUT /products/{id}/specs/{specId}` | `DELETE …/specs/{specId}`; automatically with its product |
| `product_images` | reseed only (no API to create) | — | reseed only |

### 1.6 Spec vs code differences and test notes

| # | Observation | Impact |
|---|---|---|
| D-01-01 | `POST`, `PUT`, `PATCH` on brands, categories and products need **no token**. Anyone can change the shared catalog. | Security finding (deliberate in a training app). Test on a local copy. |
| D-01-02 | Adding, changing or deleting product specifications (`/products/{id}/specs`) needs a signed-in user of **any** role, not an admin. | Customers can edit product specifications. |
| D-01-03 | `stock` cannot be set through the documented product request rules, yet it is decreased by orders. | Stock may go negative (no check before ordering). |
| D-01-04 | Search is by name only; the shop UI does not say so. | Matches business question Q-10. |
| D-01-05 | Data resets hourly: product IDs in old tests will 404. | Always look IDs up first. |

---

### 1.7 Endpoint reference (generated from the OpenAPI spec)

#### Brand endpoints

##### `GET /brands`

**Retrieve all brands**

- **Access:** 🌐 Public (no token)

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].id` | string |  |
| `[].name` | string | new brand |
| `[].slug` | string | new-brand |

</details>

---

##### `POST /brands`

**Store new brand**

- **Access:** 🌐 Public (no token)

**Request body** (`application/json`, schema `BrandRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  | new brand |  |
| `slug` | string |  |  | new-brand | URL part, words separated by hyphen |

Example request:

```json
{
  "name": "new brand",
  "slug": "new-brand"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `201` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 201 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string |  |
| `name` | string | new brand |
| `slug` | string | new-brand |

</details>

---

##### `GET /brands/search`

**Retrieve specific brands matching the search query** — Search is performed on the `name` column

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `q` | query | string | yes | A query phrase |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].id` | string |  |
| `[].name` | string | new brand |
| `[].slug` | string | new-brand |

</details>

---

##### `GET /brands/{brandId}`

**Retrieve specific brand**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `brandId` | path | string | yes | The brandId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string |  |
| `name` | string | new brand |
| `slug` | string | new-brand |

</details>

---

##### `PUT /brands/{brandId}`

**Update specific brand**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `brandId` | path | string | yes | The brandId parameter in path | 1 |

**Request body** (`application/json`, schema `BrandRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  | new brand |  |
| `slug` | string |  |  | new-brand | URL part, words separated by hyphen |

Example request:

```json
{
  "name": "new brand",
  "slug": "new-brand"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `PATCH /brands/{brandId}`

**Partially update specific brand**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `brandId` | path | string | yes | The brandId parameter in path | 1 |

**Request body** (`application/json`, schema `BrandRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  | new brand |  |
| `slug` | string |  |  | new-brand | URL part, words separated by hyphen |

Example request:

```json
{
  "name": "new brand",
  "slug": "new-brand"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `DELETE /brands/{brandId}`

**Delete specific brand** — Admin role is required to delete a specific brand

- **Access:** 🛡️ Admin only

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `brandId` | path | string | yes | The brandId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `204` | Successful operation |
| `401` | Returns when user is not authenticated |
| `403` | Forbidden |
| `404` | Returns when the resource is not found |
| `409` | Returns when the entity is used elsewhere |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

---

#### Category endpoints

##### `GET /categories`

**Retrieve all categories**

- **Access:** 🌐 Public (no token)

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].id` | string |  |
| `[].parent_id` | string/null |  |
| `[].name` | string | new category |
| `[].slug` | string | new-category |
| `[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].id` | string |  |
| `[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].name` | string | new category |
| `[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].sub_categories[].id` | string |  |
| `[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].sub_categories[].name` | string | new category |
| `[].sub_categories[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `[].sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `[].sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |

</details>

---

##### `POST /categories`

**Store new category**

- **Access:** 🌐 Public (no token)

**Request body** (`application/json`, schema `CategoryRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  | new category |  |
| `slug` | string |  |  | new-category | URL part, words separated by hyphen |
| `parent_id` | string/null |  |  |  |  |

Example request:

```json
{
  "name": "new category",
  "slug": "new-category",
  "parent_id": "string"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `201` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 201 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string |  |
| `parent_id` | string/null |  |
| `name` | string | new category |
| `slug` | string | new-category |
| `sub_categories` | array of object (CategoryResponse) |  |
| `sub_categories[].id` | string |  |
| `sub_categories[].parent_id` | string/null |  |
| `sub_categories[].name` | string | new category |
| `sub_categories[].slug` | string | new-category |
| `sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `sub_categories[].sub_categories[].id` | string |  |
| `sub_categories[].sub_categories[].parent_id` | string/null |  |
| `sub_categories[].sub_categories[].name` | string | new category |
| `sub_categories[].sub_categories[].slug` | string | new-category |
| `sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |

</details>

---

##### `GET /categories/search`

**Retrieve specific categories matching the search query** — Search is performed on the `name` column

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `q` | query | string | yes | A query phrase |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].id` | string |  |
| `[].parent_id` | string/null |  |
| `[].name` | string | new category |
| `[].slug` | string | new-category |
| `[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].id` | string |  |
| `[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].name` | string | new category |
| `[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].sub_categories[].id` | string |  |
| `[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].sub_categories[].name` | string | new category |
| `[].sub_categories[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `[].sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `[].sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |

</details>

---

##### `GET /categories/tree`

**Retrieve all categories (including subcategories)**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `by_category_slug` | query | string |  | Parent category slug |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].id` | string |  |
| `[].parent_id` | string/null |  |
| `[].name` | string | new category |
| `[].slug` | string | new-category |
| `[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].id` | string |  |
| `[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].name` | string | new category |
| `[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].sub_categories[].id` | string |  |
| `[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].sub_categories[].name` | string | new category |
| `[].sub_categories[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `[].sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `[].sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `[].sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `[].sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |

</details>

---

##### `GET /categories/tree/{categoryId}`

**Retrieve specific category (including subcategories)**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `categoryId` | path | string | yes | The categoryId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string |  |
| `parent_id` | string/null |  |
| `name` | string | new category |
| `slug` | string | new-category |
| `sub_categories` | array of object (CategoryResponse) |  |
| `sub_categories[].id` | string |  |
| `sub_categories[].parent_id` | string/null |  |
| `sub_categories[].name` | string | new category |
| `sub_categories[].slug` | string | new-category |
| `sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `sub_categories[].sub_categories[].id` | string |  |
| `sub_categories[].sub_categories[].parent_id` | string/null |  |
| `sub_categories[].sub_categories[].name` | string | new category |
| `sub_categories[].sub_categories[].slug` | string | new-category |
| `sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `sub_categories[].sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |

</details>

---

##### `PUT /categories/{categoryId}`

**Update specific category**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `categoryId` | path | string | yes | The categoryId parameter in path | 1 |

**Request body** (`application/json`, schema `CategoryRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  | new category |  |
| `slug` | string |  |  | new-category | URL part, words separated by hyphen |
| `parent_id` | string/null |  |  |  |  |

Example request:

```json
{
  "name": "new category",
  "slug": "new-category",
  "parent_id": "string"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `PATCH /categories/{categoryId}`

**Partially update specific category**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `categoryId` | path | string | yes | The categoryId parameter in path | 1 |

**Request body** (`application/json`, schema `CategoryRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  | new category |  |
| `slug` | string |  |  | new-category | URL part, words separated by hyphen |
| `parent_id` | string/null |  |  |  |  |

Example request:

```json
{
  "name": "new category",
  "slug": "new-category",
  "parent_id": "string"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `DELETE /categories/{categoryId}`

**Delete specific category** — Admin role is required to delete a specific category

- **Access:** 🛡️ Admin only

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `categoryId` | path | string | yes | The categoryId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `204` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `409` | Returns when the entity is used elsewhere |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

---

#### Image endpoints

##### `GET /images`

**Retrieve all images**

- **Access:** 🌐 Public (no token)

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].by_name` | string |  |
| `[].by_url` | string |  |
| `[].source_name` | string |  |
| `[].source_url` | string |  |
| `[].file_name` | string |  |
| `[].title` | string |  |
| `[].id` | string |  |

</details>

---

#### Product endpoints

##### `GET /products`

**Retrieve all products**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `by_brand` | query | string |  | Id of brand |  |
| `by_category` | query | string |  | Id of category |  |
| `is_rental` | query | string |  | Indication if we like to retrieve rentals products |  |
| `between` | query | string |  | Can be used to define a price range, like: price,10,30 |  |
| `sort` | query | string |  | Can be used to sort based on specific column value, like: name,asc OR name,desc OR price,asc OR price,desc |  |
| `page` | query | integer |  | pagenumber |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `current_page` | integer | 1 |
| `data` | array of object (ProductResponse) |  |
| `data[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].name` | string | new brand |
| `data[].description` | string | Lorum ipsum |
| `data[].price` | number | 9.99 |
| `data[].is_location_offer` | boolean | 1 |
| `data[].is_rental` | boolean | 0 |
| `data[].in_stock` | boolean | 0 |
| `data[].co2_rating` | string | A |
| `data[].is_eco_friendly` | boolean | True |
| `data[].brand` | object (BrandResponse) |  |
| `data[].brand.id` | string |  |
| `data[].brand.name` | string | new brand |
| `data[].brand.slug` | string | new-brand |
| `data[].category` | object (CategoryResponse) |  |
| `data[].category.id` | string |  |
| `data[].category.parent_id` | string/null |  |
| `data[].category.name` | string | new category |
| `data[].category.slug` | string | new-category |
| `data[].category.sub_categories` | array of object (CategoryResponse) |  |
| `data[].category.sub_categories[].id` | string |  |
| `data[].category.sub_categories[].parent_id` | string/null |  |
| `data[].category.sub_categories[].name` | string | new category |
| `data[].category.sub_categories[].slug` | string | new-category |
| `data[].category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `data[].category.sub_categories[].sub_categories[].id` | string |  |
| `data[].category.sub_categories[].sub_categories[].parent_id` | string/null |  |
| `data[].category.sub_categories[].sub_categories[].name` | string | new category |
| `data[].category.sub_categories[].sub_categories[].slug` | string | new-category |
| `data[].category.sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `data[].product_image` | object (ImageResponse) |  |
| `data[].product_image.by_name` | string |  |
| `data[].product_image.by_url` | string |  |
| `data[].product_image.source_name` | string |  |
| `data[].product_image.source_url` | string |  |
| `data[].product_image.file_name` | string |  |
| `data[].product_image.title` | string |  |
| `data[].product_image.id` | string |  |
| `from` | integer | 1 |
| `last_page` | integer | 1 |
| `per_page` | integer | 1 |
| `to` | integer | 1 |
| `total` | integer | 1 |

</details>

---

##### `POST /products`

**Store new product**

- **Access:** 🌐 Public (no token)

**Request body** (`application/json`, schema `ProductRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  |  |  |
| `description` | string |  |  |  |  |
| `price` | number |  |  | 1.99 |  |
| `category_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `brand_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `product_image_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `is_location_offer` | boolean |  |  | 1 |  |
| `is_rental` | boolean |  |  | 0 |  |
| `co2_rating` | string |  |  | A |  |

Example request:

```json
{
  "name": "string",
  "description": "string",
  "price": 1.99,
  "category_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "brand_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "product_image_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "is_location_offer": 1,
  "is_rental": 0,
  "co2_rating": "A"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `name` | string | new brand |
| `description` | string | Lorum ipsum |
| `price` | number | 9.99 |
| `is_location_offer` | boolean | 1 |
| `is_rental` | boolean | 0 |
| `in_stock` | boolean | 0 |
| `co2_rating` | string | A |
| `is_eco_friendly` | boolean | True |
| `brand` | object (BrandResponse) |  |
| `brand.id` | string |  |
| `brand.name` | string | new brand |
| `brand.slug` | string | new-brand |
| `category` | object (CategoryResponse) |  |
| `category.id` | string |  |
| `category.parent_id` | string/null |  |
| `category.name` | string | new category |
| `category.slug` | string | new-category |
| `category.sub_categories` | array of object (CategoryResponse) |  |
| `category.sub_categories[].id` | string |  |
| `category.sub_categories[].parent_id` | string/null |  |
| `category.sub_categories[].name` | string | new category |
| `category.sub_categories[].slug` | string | new-category |
| `category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `category.sub_categories[].sub_categories[].id` | string |  |
| `category.sub_categories[].sub_categories[].parent_id` | string/null |  |
| `category.sub_categories[].sub_categories[].name` | string | new category |
| `category.sub_categories[].sub_categories[].slug` | string | new-category |
| `category.sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `category.sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `category.sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `category.sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `category.sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `category.sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `product_image` | object (ImageResponse) |  |
| `product_image.by_name` | string |  |
| `product_image.by_url` | string |  |
| `product_image.source_name` | string |  |
| `product_image.source_url` | string |  |
| `product_image.file_name` | string |  |
| `product_image.title` | string |  |
| `product_image.id` | string |  |

</details>

---

##### `GET /products/search`

**Retrieve specific products matching the search query** — Search is performed on the `name` column

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `q` | query | string | yes | A query phrase |  |
| `page` | query | integer |  | pagenumber |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `current_page` | integer | 1 |
| `data` | array of object (ProductResponse) |  |
| `data[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].name` | string | new brand |
| `data[].description` | string | Lorum ipsum |
| `data[].price` | number | 9.99 |
| `data[].is_location_offer` | boolean | 1 |
| `data[].is_rental` | boolean | 0 |
| `data[].in_stock` | boolean | 0 |
| `data[].co2_rating` | string | A |
| `data[].is_eco_friendly` | boolean | True |
| `data[].brand` | object (BrandResponse) |  |
| `data[].brand.id` | string |  |
| `data[].brand.name` | string | new brand |
| `data[].brand.slug` | string | new-brand |
| `data[].category` | object (CategoryResponse) |  |
| `data[].category.id` | string |  |
| `data[].category.parent_id` | string/null |  |
| `data[].category.name` | string | new category |
| `data[].category.slug` | string | new-category |
| `data[].category.sub_categories` | array of object (CategoryResponse) |  |
| `data[].category.sub_categories[].id` | string |  |
| `data[].category.sub_categories[].parent_id` | string/null |  |
| `data[].category.sub_categories[].name` | string | new category |
| `data[].category.sub_categories[].slug` | string | new-category |
| `data[].category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `data[].category.sub_categories[].sub_categories[].id` | string |  |
| `data[].category.sub_categories[].sub_categories[].parent_id` | string/null |  |
| `data[].category.sub_categories[].sub_categories[].name` | string | new category |
| `data[].category.sub_categories[].sub_categories[].slug` | string | new-category |
| `data[].category.sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `data[].product_image` | object (ImageResponse) |  |
| `data[].product_image.by_name` | string |  |
| `data[].product_image.by_url` | string |  |
| `data[].product_image.source_name` | string |  |
| `data[].product_image.source_url` | string |  |
| `data[].product_image.file_name` | string |  |
| `data[].product_image.title` | string |  |
| `data[].product_image.id` | string |  |
| `from` | integer | 1 |
| `last_page` | integer | 1 |
| `per_page` | integer | 1 |
| `to` | integer | 1 |
| `total` | integer | 1 |

</details>

---

##### `GET /products/{productId}`

**Retrieve specific product**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes | The productId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `name` | string | new brand |
| `description` | string | Lorum ipsum |
| `price` | number | 9.99 |
| `is_location_offer` | boolean | 1 |
| `is_rental` | boolean | 0 |
| `in_stock` | boolean | 0 |
| `co2_rating` | string | A |
| `is_eco_friendly` | boolean | True |
| `brand` | object (BrandResponse) |  |
| `brand.id` | string |  |
| `brand.name` | string | new brand |
| `brand.slug` | string | new-brand |
| `category` | object (CategoryResponse) |  |
| `category.id` | string |  |
| `category.parent_id` | string/null |  |
| `category.name` | string | new category |
| `category.slug` | string | new-category |
| `category.sub_categories` | array of object (CategoryResponse) |  |
| `category.sub_categories[].id` | string |  |
| `category.sub_categories[].parent_id` | string/null |  |
| `category.sub_categories[].name` | string | new category |
| `category.sub_categories[].slug` | string | new-category |
| `category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `category.sub_categories[].sub_categories[].id` | string |  |
| `category.sub_categories[].sub_categories[].parent_id` | string/null |  |
| `category.sub_categories[].sub_categories[].name` | string | new category |
| `category.sub_categories[].sub_categories[].slug` | string | new-category |
| `category.sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `category.sub_categories[].sub_categories[].sub_categories[].id` | string |  |
| `category.sub_categories[].sub_categories[].sub_categories[].parent_id` | string/null |  |
| `category.sub_categories[].sub_categories[].sub_categories[].name` | string | new category |
| `category.sub_categories[].sub_categories[].sub_categories[].slug` | string | new-category |
| `category.sub_categories[].sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `product_image` | object (ImageResponse) |  |
| `product_image.by_name` | string |  |
| `product_image.by_url` | string |  |
| `product_image.source_name` | string |  |
| `product_image.source_url` | string |  |
| `product_image.file_name` | string |  |
| `product_image.title` | string |  |
| `product_image.id` | string |  |

</details>

---

##### `PUT /products/{productId}`

**Update specific product**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes | The productId parameter in path |  |

**Request body** (`application/json`, schema `ProductRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  |  |  |
| `description` | string |  |  |  |  |
| `price` | number |  |  | 1.99 |  |
| `category_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `brand_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `product_image_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `is_location_offer` | boolean |  |  | 1 |  |
| `is_rental` | boolean |  |  | 0 |  |
| `co2_rating` | string |  |  | A |  |

Example request:

```json
{
  "name": "string",
  "description": "string",
  "price": 1.99,
  "category_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "brand_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "product_image_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "is_location_offer": 1,
  "is_rental": 0,
  "co2_rating": "A"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `PATCH /products/{productId}`

**Partially update specific product**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes | The productId parameter in path |  |

**Request body** (`application/json`, schema `ProductRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  |  |  |  |
| `description` | string |  |  |  |  |
| `price` | number |  |  | 1.99 |  |
| `category_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `brand_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `product_image_id` | string |  |  | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |  |
| `is_location_offer` | boolean |  |  | 1 |  |
| `is_rental` | boolean |  |  | 0 |  |
| `co2_rating` | string |  |  | A |  |

Example request:

```json
{
  "name": "string",
  "description": "string",
  "price": 1.99,
  "category_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "brand_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "product_image_id": "01JFG8Q5XKZJY4BEYQ87PC2Q1Y",
  "is_location_offer": 1,
  "is_rental": 0,
  "co2_rating": "A"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `DELETE /products/{productId}`

**Delete specific product** — Admin role is required to delete a specific product

- **Access:** 🛡️ Admin only

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes | The productId parameter in path |  |

**Responses**

| Status | Meaning |
|---|---|
| `204` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `409` | Returns when the entity is used elsewhere |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

---

##### `GET /products/{productId}/related`

**Retrieve related products**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes | The productId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `[].name` | string | new brand |
| `[].description` | string | Lorum ipsum |
| `[].price` | number | 9.99 |
| `[].is_location_offer` | boolean | 1 |
| `[].is_rental` | boolean | 0 |
| `[].in_stock` | boolean | 0 |
| `[].co2_rating` | string | A |
| `[].is_eco_friendly` | boolean | True |
| `[].brand` | object (BrandResponse) |  |
| `[].brand.id` | string |  |
| `[].brand.name` | string | new brand |
| `[].brand.slug` | string | new-brand |
| `[].category` | object (CategoryResponse) |  |
| `[].category.id` | string |  |
| `[].category.parent_id` | string/null |  |
| `[].category.name` | string | new category |
| `[].category.slug` | string | new-category |
| `[].category.sub_categories` | array of object (CategoryResponse) |  |
| `[].category.sub_categories[].id` | string |  |
| `[].category.sub_categories[].parent_id` | string/null |  |
| `[].category.sub_categories[].name` | string | new category |
| `[].category.sub_categories[].slug` | string | new-category |
| `[].category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].category.sub_categories[].sub_categories[].id` | string |  |
| `[].category.sub_categories[].sub_categories[].parent_id` | string/null |  |
| `[].category.sub_categories[].sub_categories[].name` | string | new category |
| `[].category.sub_categories[].sub_categories[].slug` | string | new-category |
| `[].category.sub_categories[].sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].product_image` | object (ImageResponse) |  |
| `[].product_image.by_name` | string |  |
| `[].product_image.by_url` | string |  |
| `[].product_image.source_name` | string |  |
| `[].product_image.source_url` | string |  |
| `[].product_image.file_name` | string |  |
| `[].product_image.title` | string |  |
| `[].product_image.id` | string |  |

</details>

---

#### Product Spec endpoints

##### `GET /product-specs/names`

**Retrieve all distinct spec names with their values**

- **Access:** 🌐 Public (no token)

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |

---

##### `GET /products/{productId}/specs`

**Retrieve specs for a product**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes |  |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].id` | string |  |
| `[].product_id` | string |  |
| `[].spec_name` | string |  |
| `[].spec_value` | string |  |
| `[].spec_unit` | string/null |  |

</details>

---

##### `POST /products/{productId}/specs`

**Add a spec to a product**

- **Access:** 🔑 Signed-in user (any role)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes |  |  |

**Request body** (`application/json`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `spec_name` | string | yes |  | Weight |  |
| `spec_value` | string | yes |  | 1.5 |  |
| `spec_unit` | string/null |  |  | kg |  |

Example request:

```json
{
  "spec_name": "Weight",
  "spec_value": "1.5",
  "spec_unit": "kg"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `201` | Spec created |
| `401` | Returns when user is not authenticated |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 201 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string |  |
| `product_id` | string |  |
| `spec_name` | string |  |
| `spec_value` | string |  |
| `spec_unit` | string/null |  |

</details>

---

##### `GET /products/{productId}/specs/{specId}`

**Retrieve a specific spec**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes |  |  |
| `specId` | path | string | yes |  |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string |  |
| `product_id` | string |  |
| `spec_name` | string |  |
| `spec_value` | string |  |
| `spec_unit` | string/null |  |

</details>

---

##### `PUT /products/{productId}/specs/{specId}`

**Update a spec**

- **Access:** 🔑 Signed-in user (any role)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes |  |  |
| `specId` | path | string | yes |  |  |

**Request body** (`application/json`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `spec_name` | string |  |  |  |  |
| `spec_value` | string |  |  |  |  |
| `spec_unit` | string/null |  |  |  |  |

Example request:

```json
{
  "spec_name": "string",
  "spec_value": "string",
  "spec_unit": "string"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `DELETE /products/{productId}/specs/{specId}`

**Delete a spec**

- **Access:** 🔑 Signed-in user (any role)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `productId` | path | string | yes |  |  |
| `specId` | path | string | yes |  |  |

**Responses**

| Status | Meaning |
|---|---|
| `204` | Successful operation |
| `401` | Returns when user is not authenticated |

---

---

## Part 2 — Cart API & Data

[↑ Contents](#contents) · Business view: [05-shopping-cart](05-shopping-cart.md)

### 2.1 Overview

A cart is created anonymously (no token) and identified only by its ID. The shop keeps the
cart ID in the browser. Items are added, changed and removed by cart ID. At checkout the
cart ID is sent to the invoice endpoint, which turns the cart lines into order lines.

Two discounts live on the cart:
- **Combo discount 15 %**: when the cart holds at least one **rental** and at least one **sale product**.
- **Location discount 5–25 %**: when the cart was created with coordinates near one of 5 cities.

### 2.2 Endpoint summary

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/carts` | Create an empty cart → `201 {"id":"<cartId>"}` | 🌐 |
| POST | `/carts/{id}` | Add a product (or increase its quantity) | 🌐 |
| GET | `/carts/{id}` | Cart with its items, products and discounted prices | 🌐 |
| PUT | `/carts/{id}/product/quantity` | Set a product's quantity | 🌐 |
| DELETE | `/carts/{cartId}/product/{productId}` | Remove one product → `204` | 🌐 |
| DELETE | `/carts/{cartId}` | Delete the cart and its items → `204` | 🌐 |

### 2.3 Business rules enforced by the backend

| ID | Rule | Response when broken |
|---|---|---|
| API-02-01 | `product_id` is required and must exist. | `422` |
| API-02-02 | `quantity` is required, a whole number **from 1 to 99** (add and update). | `422` |
| API-02-03 | Adding a product already in the cart **adds to its quantity** (one line per product). | — |
| API-02-04 | **"Thor Hammer": maximum 1 per cart.** Adding it twice, adding quantity > 1, or updating to > 1 fails. | `400 {"message":"You can only have one Thor Hammer in the cart."}` |
| API-02-05 | **Combo discount:** cart has ≥ 1 rental **and** ≥ 1 non-rental → `carts.additional_discount_percentage = 15`; otherwise empty. Recalculated on every add and remove. | — |
| API-02-06 | **Location discount** (per item) when the cart has `lat`/`lng` within ±2° of: New York (41, 74) **5 %**, Mumbai (19, 73) **10 %**, Tokyo (35, 139) **15 %**, Amsterdam (52, 5) **20 %**, London (51, 0) **25 %**. Stored in `cart_items.discount_percentage`. | — |
| API-02-07 | `GET /carts/{id}` adds `discounted_price = round(price × (1 − discount % / 100), 2)` to each discounted item. | — |
| API-02-08 | Unknown cart ID. | `404 {"message":"Cart not found"}` / `"Cart doesn't exist"` / `"Cart doesnt exists"` (wording varies by endpoint) |
| API-02-09 | No owner, no expiry: anyone with the ID can read or change the cart. | — |

### 2.4 Database tables

#### `carts`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `additional_discount_percentage` | ULID-typed column ⚠️ | nullable; holds `15` or empty (combo discount) |
| `lat`, `lng` | decimal | nullable; shopper location for the location discount |
| `created_at`, `updated_at` | timestamp | |

#### `cart_items`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `cart_id` | ULID | FK → `carts.id` |
| `product_id` | ULID | FK → `products.id`, indexed |
| `quantity` | bigint | default 0 |
| `discount_percentage` | decimal | nullable; location discount |
| `created_at`, `updated_at` | timestamp | |

### 2.5 When these tables are written

| Action | `carts` | `cart_items` |
|---|---|---|
| `POST /carts` | **insert** (with `lat`/`lng` if sent) | — |
| `POST /carts/{id}` (new product) | **update** `additional_discount_percentage` | **insert** line; set `discount_percentage` if location applies |
| `POST /carts/{id}` (product already there) | **update** discount | **update** `quantity` += quantity |
| `PUT /carts/{id}/product/quantity` | — | **update** `quantity` (combo discount **not** recalculated) |
| `DELETE /carts/{cartId}/product/{productId}` | **update** discount | **delete** line |
| `DELETE /carts/{cartId}` | **delete** | **delete** all lines |
| `POST /invoices` (checkout) | read only (the cart is **not** deleted by the API) | read only |
| Hourly reseed | emptied | emptied |

### 2.6 Spec vs code differences and test notes

| # | Observation | Impact |
|---|---|---|
| D-02-01 | The location discount is applied when `isset(product.is_location_offer)`. That is true for **every** product (the flag exists even when `false`), so **all** products get the location discount, not only location offers. | Probable defect. |
| D-02-02 | The Thor Hammer branch skips the location-discount step. | Inconsistent discounts. |
| D-02-03 | `PUT …/product/quantity` does not recalculate the combo discount (add and remove do). | Usually harmless, since the mix of rental and sale items doesn't change. |
| D-02-04 | `additional_discount_percentage` is stored in a ULID-typed column, not a number column. | Schema smell. |
| D-02-05 | 404 messages differ: "Cart not found", "Cart doesn't exist", "Cart doesnt exists". | Inconsistent wording (typo). |
| D-02-06 | The checkout API does not delete or close the cart, so the same cart could be ordered twice. | Test double submission. |
| D-02-07 | The spec does not document `lat`/`lng` or the 1–99 quantity range. | Documentation gap. |

Test ideas: quantity 0, 1, 99, 100, −1, 1.5, "abc"; Thor Hammer twice; rental + product → check 15 %; remove the rental → discount gone; coordinates on the ±2° boundary.

---

### 2.7 Endpoint reference (generated from the OpenAPI spec)

#### Cart endpoints

##### `POST /carts`

**Create a new cart**

- **Access:** 🌐 Public (no token)

**Responses**

| Status | Meaning |
|---|---|
| `201` | Create cartId |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 201 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string | 1234 |

</details>

---

##### `GET /carts/{cartId}`

**Retrieve specific cart**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `cartId` | path | string | yes | The cartId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string |  |

</details>

---

##### `DELETE /carts/{cartId}`

**Delete Cart**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `cartId` | path | string | yes | The cartId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `204` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `409` | Returns when the entity is used elsewhere |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

---

##### `PUT /carts/{cartId}/product/quantity`

**Update quantity of item in cart**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `cartId` | path | string | yes | Cart ID |  |

**Request body** (`application/json`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `product_id` | string | yes |  | 01HHJC7RERZ0M3VDGS6X9HM33A |  |
| `quantity` | integer | yes |  | 1 |  |

Example request:

```json
{
  "product_id": "01HHJC7RERZ0M3VDGS6X9HM33A",
  "quantity": 1
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `DELETE /carts/{cartId}/product/{productId}`

**Delete product from cart** — Delete a product from Cart

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `cartId` | path | string | yes | The cartId parameter in path | 1 |
| `productId` | path | string | yes | The cartId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `204` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `409` | Returns when the entity is used elsewhere |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

---

##### `POST /carts/{id}`

**Add item to cart**

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `id` | path | string | yes | Cart ID |  |

**Request body** (`application/json`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `product_id` | string | yes |  | 01HHJC7RERZ0M3VDGS6X9HM33A |  |
| `quantity` | integer | yes |  | 1 |  |

Example request:

```json
{
  "product_id": "01HHJC7RERZ0M3VDGS6X9HM33A",
  "quantity": 1
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Item added |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `result` | string | item added or updated |

</details>

---

---

## Part 3 — Orders, Invoices & Payments API & Data

[↑ Contents](#contents) · Business view: [06-checkout-and-orders](06-checkout-and-orders.md), [07-payments](07-payments.md)

### 3.1 Overview

In this backend **an order is an invoice**. Checkout is one call: `POST /invoices` (signed-in
customer) or `POST /invoices/guest`. That call:

1. creates the invoice with a generated number `INV-<year><sequence>`,
2. copies each cart line into `invoice_items` with the price at that moment,
3. calculates subtotal, discounts and total,
4. stores the payment method and its details,
5. queues a **stock decrease** per line and an **order confirmation email**.

A PDF of the invoice is produced in the background within about a minute, and the order
**status moves forward automatically every 10 minutes**.

`POST /payment/check` only **validates** payment details; it stores nothing.

### 3.2 Endpoint summary

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/payment/check` | Validate payment details → `{"message":"Payment was successful"}` | 🌐 |
| POST | `/invoices` | Place an order as the signed-in customer → `201` invoice | 🔑 |
| POST | `/invoices/guest` | Place an order as a guest → `201` invoice | 🌐 |
| GET | `/invoices` | Paginated list (admin: all; customer: own) | 🔑 |
| GET | `/invoices/search?q=` | Search invoices (admin: all; customer: own) | 🔑 |
| GET | `/invoices/{id}` | Invoice with lines, products and payment | 🔑 |
| PUT | `/invoices/{id}` | Replace own invoice's billing data | 🔑 (owner) |
| PATCH | `/invoices/{id}` | Partly update own invoice's billing data | 🔑 (owner) |
| PUT | `/invoices/{id}/status` | Set `status` and `status_message` | 🔑 ⚠️ any user, any invoice |
| GET | `/invoices/{invoice_number}/download-pdf-status` | PDF status: `NOT_INITIATED` (400), `INITIATED`, `IN_PROGRESS`, `COMPLETED` | 🔑 |
| GET | `/invoices/{invoice_number}/download-pdf` | Download the PDF; `404 "Document not created. Try again later."` if not ready | 🔑 |

### 3.3 Request bodies (business view)

#### 3.3.1 `POST /invoices` (customer)

```json
{
  "billing_street": "Test street 98",
  "billing_city": "Vienna",
  "billing_state": "",
  "billing_country": "Austria",
  "billing_postal_code": "1010",
  "payment_method": "credit-card",
  "payment_details": {
    "credit_card_number": "0000-0000-0000-0000",
    "expiration_date": "12/2030",
    "cvv": "123",
    "card_holder_name": "Jane Doe"
  },
  "cart_id": "<cartId>"
}
```

#### 3.3.2 `POST /invoices/guest`
Same body **plus** `guest_email` (required, valid email, max 255), `guest_first_name` and
`guest_last_name` (required, max 255).

#### 3.3.3 Validation of the order body

| Field | Rule |
|---|---|
| `billing_street` | required, max 70 |
| `billing_city` | required, max 40 |
| `billing_state` | optional, max 40 |
| `billing_country` | required, max 40; postal code must match the country's format (`AddressMatchesCountry`) |
| `billing_postal_code` | optional, max 10 |
| `payment_method` | required, one of `bank-transfer`, `cash-on-delivery`, `credit-card`, `buy-now-pay-later`, `gift-card` |
| `payment_details` | must be **present** (may be `{}`) |
| `cart_id` | required (must exist, else 404) |
| `invoice_date` | optional, `Y-m-d` |

#### 3.3.4 Payment details per method

| `payment_method` | `payment_details` fields | Rules in `/payment/check` | Checked again at order time? |
|---|---|---|---|
| `bank-transfer` | `bank_name`, `account_name`, `account_number` | bank name: letters and spaces; account name: letters, digits, space, `. ' -`; account number: **digits only**; each max 255 | ❌ |
| `cash-on-delivery` | none | — | — |
| `credit-card` | `credit_card_number`, `expiration_date`, `cvv`, `card_holder_name` | number `0000-0000-0000-0000`; expiry `MM/YYYY` **after today**; CVV 3–4 digits; holder letters and spaces | ❌ |
| `buy-now-pay-later` | `monthly_installments` | required, numeric (any number) | ❌ |
| `gift-card` | `gift_card_number`, `validation_code` | number: exactly **16 letters/digits**; code: exactly **4 letters/digits** | ✅ |

### 3.4 Business rules enforced by the backend

| ID | Rule |
|---|---|
| API-03-01 | **Invoice number** = `INV-` + current year + sequence, 14 characters (for example `INV-2026000123`). |
| API-03-02 | `invoice_items.unit_price` = product price **at order time**; `discounted_price` = `round(price × (1 − location % / 100), 2)` when a location discount applies. |
| API-03-03 | **Subtotal** = Σ quantity × (discounted price if any, else unit price). |
| API-03-04 | **Combo discount** = subtotal × cart's `additional_discount_percentage` (15 % when rentals and products are mixed, see [02](#part-2--cart-api--data)). Stored in `additional_discount_amount`. |
| API-03-05 | **Eco discount 5 %** when **more than half of the units** ordered have CO₂ rating **A or B**. Amount = (subtotal − combo discount) × 5 %. Stored in `eco_discount_percentage` / `eco_discount_amount`. |
| API-03-06 | **Total** = subtotal − combo discount − eco discount. No tax, no shipping. |
| API-03-07 | Guest orders have `user_id = null`. Their confirmation email goes to `guest_email`. |
| API-03-08 | Each order line queues `UpdateProductInventory`: `products.stock` − quantity. **No stock check** before ordering. |
| API-03-09 | A customer only sees and edits **their own** invoices; an admin sees all. |
| API-03-10 | Status values: `AWAITING_FULFILLMENT` (default), `ON_HOLD`, `AWAITING_SHIPMENT`, `SHIPPED`, `COMPLETED`. `status_message`: 5–50 characters, optional. |

#### 3.4.1 Order status lifecycle (automatic, every 10 minutes)

```
                    payment = bank-transfer
AWAITING_FULFILLMENT ───────────────────────► ON_HOLD   (stays until someone changes it)
        │
        │ any other payment method
        ▼
AWAITING_SHIPMENT ──(10 min)──► SHIPPED ──(10 min)──► COMPLETED
```

Each run moves an order **one step**. `COMPLETED` orders are the only ones counted in sales reports ([07](#part-7--reports--live-sales-api)).

#### 3.4.2 Invoice PDF lifecycle (every minute)

`NOT_INITIATED` (no row) → `INITIATED` (row added by `invoice:generate`) → `IN_PROGRESS` → `COMPLETED` (PDF downloadable).
PDFs and `downloads` rows are wiped every hour with the data reset.

### 3.5 Database tables

#### `invoices`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `user_id` | ULID | FK → `users.id`, **nullable** (guest) |
| `invoice_date` | datetime | set to now |
| `invoice_number` | varchar(70) | `INV-YYYY…` |
| `billing_street` | varchar(70) | required |
| `billing_city` | varchar(40) | required |
| `billing_state` | varchar(40) | nullable |
| `billing_country` | varchar(40) | required |
| `billing_postal_code` | varchar(10) | nullable |
| `subtotal`, `total` | decimal(20,2) | calculated |
| `additional_discount_percentage`, `additional_discount_amount` | ULID-typed columns ⚠️ | combo discount |
| `eco_discount_percentage` | decimal(5,2) | nullable (added 2025-10) |
| `eco_discount_amount` | decimal(10,2) | nullable |
| `status` | enum | see API-03-10, default `AWAITING_FULFILLMENT` |
| `status_message` | varchar(255) | nullable |
| `created_at`, `updated_at` | timestamp | |

#### `invoice_items`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `invoice_id` | ULID | FK → `invoices.id` |
| `product_id` | ULID | FK → `products.id` (product can't be deleted afterwards: 409) |
| `unit_price` | decimal(10,2) | price at order time |
| `quantity` | bigint | |
| `discount_percentage` | decimal | nullable (location discount) |
| `discounted_price` | decimal | nullable |

#### `payments`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `invoice_id` | ULID | FK → `invoices.id` |
| `payment_method` | varchar(40) | for example `credit-card` |
| `payment_details_id` | ULID | row in the matching details table |
| `payment_details_type` | varchar | which details table (model class name) |

#### Payment details tables
| Table | Columns |
|---|---|
| `payment_bank_transfer_details` | `bank_name` (70), `account_name` (70), `account_number` (40) |
| `payment_credit_card_details` | `credit_card_number` (40), `expiration_date` (10), `cvv` (10), `card_holder_name` (70) ⚠️ stored in plain text |
| `payment_gift_card_details` | `gift_card_number` (40), `validation_code` (40) |
| `payment_bnpl_details` | `monthly_installments` (40) |
| `payment_cash_on_delivery_details` | ID and timestamps only |

#### `downloads`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `name` | varchar(220) | the invoice number |
| `type` | enum | `INVOICE`, `REPORT` |
| `status` | enum | `INITIATED`, `IN_PROGRESS`, `COMPLETED` |
| `file_name` | varchar(220) | `<invoice_number>.pdf` |

### 3.6 When these tables are written

| Moment | `invoices` | `invoice_items` | `payments` + details | `downloads` | `products` |
|---|---|---|---|---|---|
| `POST /invoices` / `/invoices/guest` | **insert**, then **update** totals | **insert** one per cart line | **insert** both | — | `stock` − qty (queued, within ~1 min) |
| `PUT` / `PATCH /invoices/{id}` (owner) | **update** billing fields | — | — | — | — |
| `PUT /invoices/{id}/status` | **update** `status`, `status_message` | — | — | — | — |
| Every minute (`invoice:generate` + queue) | — | — | — | **insert** `INITIATED` → **update** `IN_PROGRESS` → `COMPLETED` | — |
| Every 10 minutes (`order:update`) | **update** `status` one step | — | — | — | — |
| Every hour (production) | reseeded | reseeded | reseeded | **emptied** (`invoice:remove`) | reseeded |
| `POST /payment/check` | — | — | — | — | — |

### 3.7 Spec vs code differences and test notes

| # | Observation | Impact |
|---|---|---|
| D-03-01 | `PUT /invoices/{id}/status` checks **neither the role nor the owner**: any signed-in user can change the status of **any** invoice. (From code reading.) | Security defect candidate. |
| D-03-02 | `PUT /invoices/{id}` passes the whole request body to the update, and `subtotal` / `total` are writable columns, so an owner can likely **overwrite their own total**. (From code reading, not tested.) | Security defect candidate. |
| D-03-03 | Only gift-card details are validated when the order is placed. Bank, card and BNPL details are validated only by `/payment/check`, which the client may skip. | Invalid card data can be stored. |
| D-03-04 | `monthly_installments` accepts any number; the UI offers only 3, 6, 9, 12. | Rule gap between UI and API. |
| D-03-05 | The spec says success is `200`; the code returns **`201 Created`**. The spec marks `billing_state` and `billing_postal_code` required; the code treats them as optional. | Documentation mismatch. |
| D-03-06 | No stock check: ordering more than the stock makes `stock` negative. | Business rule gap. |
| D-03-07 | The cart isn't closed after checkout; the same `cart_id` can be ordered again. | Double order risk. |
| D-03-08 | Card number and CVV are stored in plain text. | Unacceptable in a real shop (PCI). |
| D-03-09 | Rounding: discounts are calculated on unrounded values; check totals to the cent. | Test with many items. |

Test ideas: mix 3 A-rated + 2 E-rated units → eco 5 %; exactly 50 % eco units → **no** eco discount (rule is "more than half"); rental + product → 15 % then 5 % on the remainder; bank transfer → `ON_HOLD` after 10 min; credit card → `COMPLETED` after ~30 min.

---

### 3.8 Endpoint reference (generated from the OpenAPI spec)

#### Invoice endpoints

##### `GET /invoices`

**Retrieve all invoices** — `admin` retrieves all invoices, `user` retrieves only related invoices

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `page` | query | integer |  | pagenumber |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `current_page` | integer | 1 |
| `data` | array of object (InvoiceResponse) |  |
| `data[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].user_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoice_date` | string | 2022-10-20 09:49:45 |
| `data[].invoice_number` | string | INV-2022000002 |
| `data[].billing_street` | string |  |
| `data[].billing_city` | string |  |
| `data[].billing_country` | string |  |
| `data[].billing_state` | string |  |
| `data[].billing_postal_code` | string |  |
| `data[].additional_discount_percentage` | number |  |
| `data[].additional_discount_amount` | number |  |
| `data[].subtotal` | number |  |
| `data[].total` | number |  |
| `data[].status` | string | COMPLETED |
| `data[].status_message` | string |  |
| `data[].invoicelines` | array of object (InvoiceLineResponse) |  |
| `data[].invoicelines[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoicelines[].invoice_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoicelines[].product_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoicelines[].unit_price` | number |  |
| `data[].invoicelines[].discount_percentage` | number |  |
| `data[].invoicelines[].discounted_price` | number |  |
| `data[].invoicelines[].quantity` | integer |  |
| `data[].invoicelines[].product` | object (ProductResponse) |  |
| `data[].invoicelines[].product.id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoicelines[].product.name` | string | new brand |
| `data[].invoicelines[].product.description` | string | Lorum ipsum |
| `data[].invoicelines[].product.price` | number | 9.99 |
| `data[].invoicelines[].product.is_location_offer` | boolean | 1 |
| `data[].invoicelines[].product.is_rental` | boolean | 0 |
| `data[].invoicelines[].product.in_stock` | boolean | 0 |
| `data[].invoicelines[].product.co2_rating` | string | A |
| `data[].invoicelines[].product.is_eco_friendly` | boolean | True |
| `data[].invoicelines[].product.brand` | object (BrandResponse) |  |
| `data[].invoicelines[].product.brand.id` | string |  |
| `data[].invoicelines[].product.brand.name` | string | new brand |
| `data[].invoicelines[].product.brand.slug` | string | new-brand |
| `data[].invoicelines[].product.category` | object (CategoryResponse) |  |
| `data[].invoicelines[].product.category.id` | string |  |
| `data[].invoicelines[].product.category.parent_id` | string/null |  |
| `data[].invoicelines[].product.category.name` | string | new category |
| `data[].invoicelines[].product.category.slug` | string | new-category |
| `data[].invoicelines[].product.category.sub_categories` | array of object (CategoryResponse) |  |
| `data[].invoicelines[].product.product_image` | object (ImageResponse) |  |
| `data[].invoicelines[].product.product_image.by_name` | string |  |
| `data[].invoicelines[].product.product_image.by_url` | string |  |
| `data[].invoicelines[].product.product_image.source_name` | string |  |
| `data[].invoicelines[].product.product_image.source_url` | string |  |
| `data[].invoicelines[].product.product_image.file_name` | string |  |
| `data[].invoicelines[].product.product_image.title` | string |  |
| `data[].invoicelines[].product.product_image.id` | string |  |
| `data[].created_at` | string | 2022-08-01 08:24:56 |
| `from` | integer | 1 |
| `last_page` | integer | 1 |
| `per_page` | integer | 1 |
| `to` | integer | 1 |
| `total` | integer | 1 |

</details>

---

##### `POST /invoices`

**Store new invoice**

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Request body** (`application/json`, schema `InvoiceRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `billing_street` | string | yes |  |  |  |
| `billing_city` | string | yes |  |  |  |
| `billing_state` | string | yes |  |  |  |
| `billing_country` | string | yes |  |  |  |
| `billing_postal_code` | string | yes |  |  |  |
| `payment_method` | string | yes | one of: `bank-transfer`, `cash-on-delivery`, `credit-card`, `buy-now-pay-later`, `gift-card` |  |  |
| `cart_id` | string | yes |  |  |  |
| `payment_details` | BankTransferDetails or CreditCardDetails or GiftCardDetails or BuyNowPayLaterDetails or object | yes |  |  |  |

Example request:

```json
{
  "billing_street": "string",
  "billing_city": "string",
  "billing_state": "string",
  "billing_country": "string",
  "billing_postal_code": "string",
  "payment_method": "string",
  "cart_id": "string",
  "payment_details": {
    "bank_name": "string",
    "account_name": "string",
    "account_number": "string"
  }
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `user_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoice_date` | string | 2022-10-20 09:49:45 |
| `invoice_number` | string | INV-2022000002 |
| `billing_street` | string |  |
| `billing_city` | string |  |
| `billing_country` | string |  |
| `billing_state` | string |  |
| `billing_postal_code` | string |  |
| `additional_discount_percentage` | number |  |
| `additional_discount_amount` | number |  |
| `subtotal` | number |  |
| `total` | number |  |
| `status` | string | COMPLETED |
| `status_message` | string |  |
| `invoicelines` | array of object (InvoiceLineResponse) |  |
| `invoicelines[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].invoice_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].unit_price` | number |  |
| `invoicelines[].discount_percentage` | number |  |
| `invoicelines[].discounted_price` | number |  |
| `invoicelines[].quantity` | integer |  |
| `invoicelines[].product` | object (ProductResponse) |  |
| `invoicelines[].product.id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product.name` | string | new brand |
| `invoicelines[].product.description` | string | Lorum ipsum |
| `invoicelines[].product.price` | number | 9.99 |
| `invoicelines[].product.is_location_offer` | boolean | 1 |
| `invoicelines[].product.is_rental` | boolean | 0 |
| `invoicelines[].product.in_stock` | boolean | 0 |
| `invoicelines[].product.co2_rating` | string | A |
| `invoicelines[].product.is_eco_friendly` | boolean | True |
| `invoicelines[].product.brand` | object (BrandResponse) |  |
| `invoicelines[].product.brand.id` | string |  |
| `invoicelines[].product.brand.name` | string | new brand |
| `invoicelines[].product.brand.slug` | string | new-brand |
| `invoicelines[].product.category` | object (CategoryResponse) |  |
| `invoicelines[].product.category.id` | string |  |
| `invoicelines[].product.category.parent_id` | string/null |  |
| `invoicelines[].product.category.name` | string | new category |
| `invoicelines[].product.category.slug` | string | new-category |
| `invoicelines[].product.category.sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.category.sub_categories[].id` | string |  |
| `invoicelines[].product.category.sub_categories[].parent_id` | string/null |  |
| `invoicelines[].product.category.sub_categories[].name` | string | new category |
| `invoicelines[].product.category.sub_categories[].slug` | string | new-category |
| `invoicelines[].product.category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.product_image` | object (ImageResponse) |  |
| `invoicelines[].product.product_image.by_name` | string |  |
| `invoicelines[].product.product_image.by_url` | string |  |
| `invoicelines[].product.product_image.source_name` | string |  |
| `invoicelines[].product.product_image.source_url` | string |  |
| `invoicelines[].product.product_image.file_name` | string |  |
| `invoicelines[].product.product_image.title` | string |  |
| `invoicelines[].product.product_image.id` | string |  |
| `created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `POST /invoices/guest`

**Store new guest invoice** — Store new invoice for guest checkout

- **Access:** 🌐 Public (no token)

**Request body** (`application/json`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `billing_street` | string | yes |  |  |  |
| `billing_city` | string | yes |  |  |  |
| `billing_state` | string | yes |  |  |  |
| `billing_country` | string | yes |  |  |  |
| `billing_postal_code` | string | yes |  |  |  |
| `payment_method` | string | yes | one of: `bank-transfer`, `cash-on-delivery`, `credit-card`, `buy-now-pay-later`, `gift-card` |  |  |
| `cart_id` | string | yes |  |  |  |
| `payment_details` | BankTransferDetails or CreditCardDetails or GiftCardDetails or BuyNowPayLaterDetails or object | yes |  |  |  |
| `guest_email` | string (email) |  |  |  | Guest email address |
| `guest_first_name` | string |  |  |  | Guest first name |
| `guest_last_name` | string |  |  |  | Guest last name |

Example request:

```json
{
  "billing_street": "string",
  "billing_city": "string",
  "billing_state": "string",
  "billing_country": "string",
  "billing_postal_code": "string",
  "payment_method": "string",
  "cart_id": "string",
  "payment_details": {
    "bank_name": "string",
    "account_name": "string",
    "account_number": "string"
  },
  "guest_email": "string",
  "guest_first_name": "string",
  "guest_last_name": "string"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `user_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoice_date` | string | 2022-10-20 09:49:45 |
| `invoice_number` | string | INV-2022000002 |
| `billing_street` | string |  |
| `billing_city` | string |  |
| `billing_country` | string |  |
| `billing_state` | string |  |
| `billing_postal_code` | string |  |
| `additional_discount_percentage` | number |  |
| `additional_discount_amount` | number |  |
| `subtotal` | number |  |
| `total` | number |  |
| `status` | string | COMPLETED |
| `status_message` | string |  |
| `invoicelines` | array of object (InvoiceLineResponse) |  |
| `invoicelines[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].invoice_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].unit_price` | number |  |
| `invoicelines[].discount_percentage` | number |  |
| `invoicelines[].discounted_price` | number |  |
| `invoicelines[].quantity` | integer |  |
| `invoicelines[].product` | object (ProductResponse) |  |
| `invoicelines[].product.id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product.name` | string | new brand |
| `invoicelines[].product.description` | string | Lorum ipsum |
| `invoicelines[].product.price` | number | 9.99 |
| `invoicelines[].product.is_location_offer` | boolean | 1 |
| `invoicelines[].product.is_rental` | boolean | 0 |
| `invoicelines[].product.in_stock` | boolean | 0 |
| `invoicelines[].product.co2_rating` | string | A |
| `invoicelines[].product.is_eco_friendly` | boolean | True |
| `invoicelines[].product.brand` | object (BrandResponse) |  |
| `invoicelines[].product.brand.id` | string |  |
| `invoicelines[].product.brand.name` | string | new brand |
| `invoicelines[].product.brand.slug` | string | new-brand |
| `invoicelines[].product.category` | object (CategoryResponse) |  |
| `invoicelines[].product.category.id` | string |  |
| `invoicelines[].product.category.parent_id` | string/null |  |
| `invoicelines[].product.category.name` | string | new category |
| `invoicelines[].product.category.slug` | string | new-category |
| `invoicelines[].product.category.sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.category.sub_categories[].id` | string |  |
| `invoicelines[].product.category.sub_categories[].parent_id` | string/null |  |
| `invoicelines[].product.category.sub_categories[].name` | string | new category |
| `invoicelines[].product.category.sub_categories[].slug` | string | new-category |
| `invoicelines[].product.category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.product_image` | object (ImageResponse) |  |
| `invoicelines[].product.product_image.by_name` | string |  |
| `invoicelines[].product.product_image.by_url` | string |  |
| `invoicelines[].product.product_image.source_name` | string |  |
| `invoicelines[].product.product_image.source_url` | string |  |
| `invoicelines[].product.product_image.file_name` | string |  |
| `invoicelines[].product.product_image.title` | string |  |
| `invoicelines[].product.product_image.id` | string |  |
| `created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `GET /invoices/search`

**Retrieve specific invoices matching the search query** — Search is performed on the `invoice_number`, `billing_street` and `status` column

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `q` | query | string | yes | A query phrase |  |
| `page` | query | integer |  | pagenumber |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `current_page` | integer | 1 |
| `data` | array of object (InvoiceResponse) |  |
| `data[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].user_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoice_date` | string | 2022-10-20 09:49:45 |
| `data[].invoice_number` | string | INV-2022000002 |
| `data[].billing_street` | string |  |
| `data[].billing_city` | string |  |
| `data[].billing_country` | string |  |
| `data[].billing_state` | string |  |
| `data[].billing_postal_code` | string |  |
| `data[].additional_discount_percentage` | number |  |
| `data[].additional_discount_amount` | number |  |
| `data[].subtotal` | number |  |
| `data[].total` | number |  |
| `data[].status` | string | COMPLETED |
| `data[].status_message` | string |  |
| `data[].invoicelines` | array of object (InvoiceLineResponse) |  |
| `data[].invoicelines[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoicelines[].invoice_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoicelines[].product_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoicelines[].unit_price` | number |  |
| `data[].invoicelines[].discount_percentage` | number |  |
| `data[].invoicelines[].discounted_price` | number |  |
| `data[].invoicelines[].quantity` | integer |  |
| `data[].invoicelines[].product` | object (ProductResponse) |  |
| `data[].invoicelines[].product.id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `data[].invoicelines[].product.name` | string | new brand |
| `data[].invoicelines[].product.description` | string | Lorum ipsum |
| `data[].invoicelines[].product.price` | number | 9.99 |
| `data[].invoicelines[].product.is_location_offer` | boolean | 1 |
| `data[].invoicelines[].product.is_rental` | boolean | 0 |
| `data[].invoicelines[].product.in_stock` | boolean | 0 |
| `data[].invoicelines[].product.co2_rating` | string | A |
| `data[].invoicelines[].product.is_eco_friendly` | boolean | True |
| `data[].invoicelines[].product.brand` | object (BrandResponse) |  |
| `data[].invoicelines[].product.brand.id` | string |  |
| `data[].invoicelines[].product.brand.name` | string | new brand |
| `data[].invoicelines[].product.brand.slug` | string | new-brand |
| `data[].invoicelines[].product.category` | object (CategoryResponse) |  |
| `data[].invoicelines[].product.category.id` | string |  |
| `data[].invoicelines[].product.category.parent_id` | string/null |  |
| `data[].invoicelines[].product.category.name` | string | new category |
| `data[].invoicelines[].product.category.slug` | string | new-category |
| `data[].invoicelines[].product.category.sub_categories` | array of object (CategoryResponse) |  |
| `data[].invoicelines[].product.product_image` | object (ImageResponse) |  |
| `data[].invoicelines[].product.product_image.by_name` | string |  |
| `data[].invoicelines[].product.product_image.by_url` | string |  |
| `data[].invoicelines[].product.product_image.source_name` | string |  |
| `data[].invoicelines[].product.product_image.source_url` | string |  |
| `data[].invoicelines[].product.product_image.file_name` | string |  |
| `data[].invoicelines[].product.product_image.title` | string |  |
| `data[].invoicelines[].product.product_image.id` | string |  |
| `data[].created_at` | string | 2022-08-01 08:24:56 |
| `from` | integer | 1 |
| `last_page` | integer | 1 |
| `per_page` | integer | 1 |
| `to` | integer | 1 |
| `total` | integer | 1 |

</details>

---

##### `GET /invoices/{invoiceId}`

**Retrieve specific invoice**

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `invoiceId` | path | string | yes | The invoiceId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `user_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoice_date` | string | 2022-10-20 09:49:45 |
| `invoice_number` | string | INV-2022000002 |
| `billing_street` | string |  |
| `billing_city` | string |  |
| `billing_country` | string |  |
| `billing_state` | string |  |
| `billing_postal_code` | string |  |
| `additional_discount_percentage` | number |  |
| `additional_discount_amount` | number |  |
| `subtotal` | number |  |
| `total` | number |  |
| `status` | string | COMPLETED |
| `status_message` | string |  |
| `invoicelines` | array of object (InvoiceLineResponse) |  |
| `invoicelines[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].invoice_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].unit_price` | number |  |
| `invoicelines[].discount_percentage` | number |  |
| `invoicelines[].discounted_price` | number |  |
| `invoicelines[].quantity` | integer |  |
| `invoicelines[].product` | object (ProductResponse) |  |
| `invoicelines[].product.id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product.name` | string | new brand |
| `invoicelines[].product.description` | string | Lorum ipsum |
| `invoicelines[].product.price` | number | 9.99 |
| `invoicelines[].product.is_location_offer` | boolean | 1 |
| `invoicelines[].product.is_rental` | boolean | 0 |
| `invoicelines[].product.in_stock` | boolean | 0 |
| `invoicelines[].product.co2_rating` | string | A |
| `invoicelines[].product.is_eco_friendly` | boolean | True |
| `invoicelines[].product.brand` | object (BrandResponse) |  |
| `invoicelines[].product.brand.id` | string |  |
| `invoicelines[].product.brand.name` | string | new brand |
| `invoicelines[].product.brand.slug` | string | new-brand |
| `invoicelines[].product.category` | object (CategoryResponse) |  |
| `invoicelines[].product.category.id` | string |  |
| `invoicelines[].product.category.parent_id` | string/null |  |
| `invoicelines[].product.category.name` | string | new category |
| `invoicelines[].product.category.slug` | string | new-category |
| `invoicelines[].product.category.sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.category.sub_categories[].id` | string |  |
| `invoicelines[].product.category.sub_categories[].parent_id` | string/null |  |
| `invoicelines[].product.category.sub_categories[].name` | string | new category |
| `invoicelines[].product.category.sub_categories[].slug` | string | new-category |
| `invoicelines[].product.category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.product_image` | object (ImageResponse) |  |
| `invoicelines[].product.product_image.by_name` | string |  |
| `invoicelines[].product.product_image.by_url` | string |  |
| `invoicelines[].product.product_image.source_name` | string |  |
| `invoicelines[].product.product_image.source_url` | string |  |
| `invoicelines[].product.product_image.file_name` | string |  |
| `invoicelines[].product.product_image.title` | string |  |
| `invoicelines[].product.product_image.id` | string |  |
| `created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `PUT /invoices/{invoiceId}`

**Update specific invoice**

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `invoiceId` | path | string | yes | The invoiceId parameter in path |  |

**Request body** (`application/json`, schema `InvoiceRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `billing_street` | string | yes |  |  |  |
| `billing_city` | string | yes |  |  |  |
| `billing_state` | string | yes |  |  |  |
| `billing_country` | string | yes |  |  |  |
| `billing_postal_code` | string | yes |  |  |  |
| `payment_method` | string | yes | one of: `bank-transfer`, `cash-on-delivery`, `credit-card`, `buy-now-pay-later`, `gift-card` |  |  |
| `cart_id` | string | yes |  |  |  |
| `payment_details` | BankTransferDetails or CreditCardDetails or GiftCardDetails or BuyNowPayLaterDetails or object | yes |  |  |  |

Example request:

```json
{
  "billing_street": "string",
  "billing_city": "string",
  "billing_state": "string",
  "billing_country": "string",
  "billing_postal_code": "string",
  "payment_method": "string",
  "cart_id": "string",
  "payment_details": {
    "bank_name": "string",
    "account_name": "string",
    "account_number": "string"
  }
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `PATCH /invoices/{invoiceId}`

**Partially update specific invoice**

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `invoiceId` | path | string | yes | The invoiceId parameter in path |  |

**Request body** (`application/json`, schema `InvoiceRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `billing_street` | string | yes |  |  |  |
| `billing_city` | string | yes |  |  |  |
| `billing_state` | string | yes |  |  |  |
| `billing_country` | string | yes |  |  |  |
| `billing_postal_code` | string | yes |  |  |  |
| `payment_method` | string | yes | one of: `bank-transfer`, `cash-on-delivery`, `credit-card`, `buy-now-pay-later`, `gift-card` |  |  |
| `cart_id` | string | yes |  |  |  |
| `payment_details` | BankTransferDetails or CreditCardDetails or GiftCardDetails or BuyNowPayLaterDetails or object | yes |  |  |  |

Example request:

```json
{
  "billing_street": "string",
  "billing_city": "string",
  "billing_state": "string",
  "billing_country": "string",
  "billing_postal_code": "string",
  "payment_method": "string",
  "cart_id": "string",
  "payment_details": {
    "bank_name": "string",
    "account_name": "string",
    "account_number": "string"
  }
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `PUT /invoices/{invoiceId}/status`

**Update invoice status**

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `invoiceId` | path | string | yes | The invoiceId parameter in path |  |

**Request body** (`application/json`, schema `InvoiceStatusRequest`)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `status` | string |  | one of: `AWAITING_FULFILLMENT`, `ON_HOLD`, `AWAITING_SHIPMENT`, `SHIPPED`, `COMPLETED` |  | The status of the order |
| `status_message` | string/null |  | min length 5; max length 50 |  | A message describing the status |

Example request:

```json
{
  "status": "string",
  "status_message": "string"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `GET /invoices/{invoice_number}/download-pdf`

**Download already generated PDF of a specific invoice**

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `invoice_number` | path | string | yes | The invoice_number parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `user_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoice_date` | string | 2022-10-20 09:49:45 |
| `invoice_number` | string | INV-2022000002 |
| `billing_street` | string |  |
| `billing_city` | string |  |
| `billing_country` | string |  |
| `billing_state` | string |  |
| `billing_postal_code` | string |  |
| `additional_discount_percentage` | number |  |
| `additional_discount_amount` | number |  |
| `subtotal` | number |  |
| `total` | number |  |
| `status` | string | COMPLETED |
| `status_message` | string |  |
| `invoicelines` | array of object (InvoiceLineResponse) |  |
| `invoicelines[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].invoice_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].unit_price` | number |  |
| `invoicelines[].discount_percentage` | number |  |
| `invoicelines[].discounted_price` | number |  |
| `invoicelines[].quantity` | integer |  |
| `invoicelines[].product` | object (ProductResponse) |  |
| `invoicelines[].product.id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product.name` | string | new brand |
| `invoicelines[].product.description` | string | Lorum ipsum |
| `invoicelines[].product.price` | number | 9.99 |
| `invoicelines[].product.is_location_offer` | boolean | 1 |
| `invoicelines[].product.is_rental` | boolean | 0 |
| `invoicelines[].product.in_stock` | boolean | 0 |
| `invoicelines[].product.co2_rating` | string | A |
| `invoicelines[].product.is_eco_friendly` | boolean | True |
| `invoicelines[].product.brand` | object (BrandResponse) |  |
| `invoicelines[].product.brand.id` | string |  |
| `invoicelines[].product.brand.name` | string | new brand |
| `invoicelines[].product.brand.slug` | string | new-brand |
| `invoicelines[].product.category` | object (CategoryResponse) |  |
| `invoicelines[].product.category.id` | string |  |
| `invoicelines[].product.category.parent_id` | string/null |  |
| `invoicelines[].product.category.name` | string | new category |
| `invoicelines[].product.category.slug` | string | new-category |
| `invoicelines[].product.category.sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.category.sub_categories[].id` | string |  |
| `invoicelines[].product.category.sub_categories[].parent_id` | string/null |  |
| `invoicelines[].product.category.sub_categories[].name` | string | new category |
| `invoicelines[].product.category.sub_categories[].slug` | string | new-category |
| `invoicelines[].product.category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.product_image` | object (ImageResponse) |  |
| `invoicelines[].product.product_image.by_name` | string |  |
| `invoicelines[].product.product_image.by_url` | string |  |
| `invoicelines[].product.product_image.source_name` | string |  |
| `invoicelines[].product.product_image.source_url` | string |  |
| `invoicelines[].product.product_image.file_name` | string |  |
| `invoicelines[].product.product_image.title` | string |  |
| `invoicelines[].product.product_image.id` | string |  |
| `created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `GET /invoices/{invoice_number}/download-pdf-status`

**Retrieve the status of the PDF.** — Retrieve the status of the PDF. The status can be INITIATED, IN_PROGRESS, COMPLETED

- **Access:** 🔑 Signed-in user (any role); admin sees all invoices, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `invoice_number` | path | string | yes | The invoice_number parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `user_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoice_date` | string | 2022-10-20 09:49:45 |
| `invoice_number` | string | INV-2022000002 |
| `billing_street` | string |  |
| `billing_city` | string |  |
| `billing_country` | string |  |
| `billing_state` | string |  |
| `billing_postal_code` | string |  |
| `additional_discount_percentage` | number |  |
| `additional_discount_amount` | number |  |
| `subtotal` | number |  |
| `total` | number |  |
| `status` | string | COMPLETED |
| `status_message` | string |  |
| `invoicelines` | array of object (InvoiceLineResponse) |  |
| `invoicelines[].id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].invoice_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product_id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].unit_price` | number |  |
| `invoicelines[].discount_percentage` | number |  |
| `invoicelines[].discounted_price` | number |  |
| `invoicelines[].quantity` | integer |  |
| `invoicelines[].product` | object (ProductResponse) |  |
| `invoicelines[].product.id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `invoicelines[].product.name` | string | new brand |
| `invoicelines[].product.description` | string | Lorum ipsum |
| `invoicelines[].product.price` | number | 9.99 |
| `invoicelines[].product.is_location_offer` | boolean | 1 |
| `invoicelines[].product.is_rental` | boolean | 0 |
| `invoicelines[].product.in_stock` | boolean | 0 |
| `invoicelines[].product.co2_rating` | string | A |
| `invoicelines[].product.is_eco_friendly` | boolean | True |
| `invoicelines[].product.brand` | object (BrandResponse) |  |
| `invoicelines[].product.brand.id` | string |  |
| `invoicelines[].product.brand.name` | string | new brand |
| `invoicelines[].product.brand.slug` | string | new-brand |
| `invoicelines[].product.category` | object (CategoryResponse) |  |
| `invoicelines[].product.category.id` | string |  |
| `invoicelines[].product.category.parent_id` | string/null |  |
| `invoicelines[].product.category.name` | string | new category |
| `invoicelines[].product.category.slug` | string | new-category |
| `invoicelines[].product.category.sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.category.sub_categories[].id` | string |  |
| `invoicelines[].product.category.sub_categories[].parent_id` | string/null |  |
| `invoicelines[].product.category.sub_categories[].name` | string | new category |
| `invoicelines[].product.category.sub_categories[].slug` | string | new-category |
| `invoicelines[].product.category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `invoicelines[].product.product_image` | object (ImageResponse) |  |
| `invoicelines[].product.product_image.by_name` | string |  |
| `invoicelines[].product.product_image.by_url` | string |  |
| `invoicelines[].product.product_image.source_name` | string |  |
| `invoicelines[].product.product_image.source_url` | string |  |
| `invoicelines[].product.product_image.file_name` | string |  |
| `invoicelines[].product.product_image.title` | string |  |
| `invoicelines[].product.product_image.id` | string |  |
| `created_at` | string | 2022-08-01 08:24:56 |

</details>

---

#### Payment endpoints

##### `POST /payment/check`

**Check payment**

- **Access:** 🌐 Public (no token)

**Request body** (`application/json`, schema `PaymentRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `payment_method` | string |  | one of: `bank-transfer`, `cash-on-delivery`, `credit-card`, `buy-now-pay-later`, `gift-card` |  |  |
| `payment_details` | BankTransferDetails or CreditCardDetails or GiftCardDetails or BuyNowPayLaterDetails or object |  |  |  |  |

Example request:

```json
{
  "payment_method": "string",
  "payment_details": {
    "bank_name": "string",
    "account_name": "string",
    "account_number": "string"
  }
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `message` | string | Success status |

</details>

---

---

## Part 4 — Users & Authentication API & Data

[↑ Contents](#contents) · Business view: [08-customer-accounts-and-security](08-customer-accounts-and-security.md)

### 4.1 Overview

Covers registration, login (password, two-factor TOTP, Google / GitHub), tokens, password
change and reset, profile, and admin user management. Everything is stored in one table: `users`.
Roles: `user` (customer) and `admin`.

### 4.2 Endpoint summary

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/users/register` | Create a customer → `201` user | 🌐 |
| POST | `/users/login` | Get a token (or a TOTP challenge) | 🌐 |
| POST | `/totp/login/totp` | Second login step with a 6-digit code *(not in spec)* | 🌐 + temporary token |
| GET | `/users/refresh` | New token from the current one | 🌐 (needs a token) |
| GET | `/users/logout` | Invalidate the token | 🔑 |
| GET | `/users/me` | Current user's profile | 🔑 |
| POST | `/users/change-password` | Change own password | 🔑 |
| POST | `/users/forgot-password` | Reset a password | 🌐 |
| PUT / PATCH | `/users/{id}` | Update a profile (own; admin: anyone) | 🔑 |
| GET | `/users/{id}` | One user | 🔑 |
| GET | `/users` | All customers (role `user`), paginated | 🛡️ |
| GET | `/users/search?q=` | Search customers | 🔑 |
| DELETE | `/users/{id}` | Delete a user (409 if they have orders etc.) | 🛡️ |
| POST | `/totp/setup` | Start 2FA: returns `secret` and `qrCodeUrl` | 🔑 |
| POST | `/totp/verify` | Confirm 2FA with a code → enables it | 🔑 |
| GET | `/auth/social-login?provider=google\|github` | Redirect to Google / GitHub *(not in spec)* | 🌐 |
| GET | `/auth/cb/google`, `/auth/cb/github` | Social login callback *(not in spec)* | 🌐 |

### 4.3 Business rules enforced by the backend

#### 4.3.1 Registration (`POST /users/register`)

| Field | Rule | Error message |
|---|---|---|
| `first_name` | required, max 40 | |
| `last_name` | required, max 20 | |
| `email` | required, max 256, **unique** | "A customer with this email address already exists." |
| `password` | required, **min 8, upper + lower case, a number, a symbol, and not found in known data breaches** (`uncompromised`) | |
| `dob` | `Y-m-d`; customer must be **18 to 75 years old** | "Customer must be 18 years old." / "Customer must be younger than 75 years old." |
| `phone` | max 24 | |
| `address.street` (70), `address.house_number` (10), `address.city` (40), `address.state` (40), `address.country` (40), `address.postal_code` (10) | optional in the API; postal code checked against the country format | |

- The role is always forced to `user`. A welcome email is queued.
- All text fields reject subscript / superscript characters.

#### 4.3.2 Login (`POST /users/login`)

| Situation | Status | Body |
|---|---|---|
| Correct credentials | `200` | `{"access_token","token_type":"Bearer","expires_in"}` |
| TOTP enabled | `200` | `{"message":"TOTP required","requires_totp":true,"access_token":"<temporary>"}` |
| Wrong password | `401` | `{"error":"Unauthorized"}`; `failed_login_attempts` + 1 |
| **3 failed attempts** reached (customers only) | `423 Locked` | `{"error":"Account locked, too many failed attempts. Please contact the administrator."}` |
| `enabled = false` | `403` | `{"error":"Account disabled"}` |

- **Lockout limit = 3.** Admins are **never** locked.
- A successful login resets `failed_login_attempts` to 0.
- A locked account stays locked until an admin changes the user (no timer).

#### 4.3.3 Passwords

| Endpoint | Rule |
|---|---|
| `POST /users/change-password` | Body `current_password`, `new_password`, `new_password_confirmation`. New password: same policy as registration, must be confirmed, must differ from the current one. Errors: `400` "Your current password does not matches with the password." / "New Password cannot be same as your current password." |
| `POST /users/forgot-password` | Body `email` (must exist). **Sets the password to the fixed value `welcome02`** (demo behaviour) and emails the user. |

#### 4.3.4 Profile update and admin rules

- A customer can update **only their own** record → otherwise `403` "You can only update your own data."
- Only an admin can change `role` → otherwise `403` "Only admins can update the role."
- The password can't be changed through `PUT` / `PATCH` (it is removed from the data).
- `GET /users` and `DELETE /users/{id}`: admin only. `GET /users` lists role `user` only.
- Deleting a user who still has invoices, favourites or messages → `409` "Seems like this customer is used elsewhere."

#### 4.3.5 Two-factor authentication (TOTP)

1. `POST /totp/setup` → `{"secret","qrCodeUrl"}`; stores `totp_secret`. Fails with `400` "TOTP already enabled", or `403` "TOTP cannot be set up for this account" for the shared demo accounts `customer@…` and `admin@…`.
2. `POST /totp/verify` with a 6-digit `totp` code → sets `totp_enabled = true`, `totp_verified_at = now`. Wrong code → `400` "Invalid TOTP".
3. Next logins need `POST /totp/login/totp` with `access_token` (temporary) and `totp`. Wrong code → `401` "Invalid TOTP".

#### 4.3.6 Social login (Google / GitHub)

The first social login **creates a user** with `provider` (`google` / `github`), `uid`, role `user` and no password, then signs them in.

### 4.4 Database table `users`

| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `uid` | varchar | nullable; social account ID |
| `provider` | varchar | nullable; `google`, `github` |
| `first_name` | varchar(40) | required |
| `last_name` | varchar(20) | required |
| `street` | varchar(70) | nullable |
| `house_number` | varchar(10) | nullable (added 2026-04) |
| `city`, `state`, `country` | varchar(40) | nullable |
| `postal_code` | varchar(10) | nullable |
| `phone` | varchar(24) | nullable |
| `dob` | date | nullable |
| `email` | varchar(256) | **unique**, indexed |
| `password` | varchar | nullable (social users); hashed |
| `role` | varchar | `user` or `admin` |
| `enabled` | boolean | default `true` |
| `failed_login_attempts` | int | default 0; lockout counter |
| `totp_secret` | varchar | nullable |
| `totp_enabled` | boolean | default `false` |
| `totp_verified_at` | timestamp | nullable |
| `created_at`, `updated_at` | timestamp | |

Seeded users (reset hourly): 1 admin and 3 customers (see the [index](README.md)).

### 4.5 When the `users` table is written

| Action | Change |
|---|---|
| `POST /users/register` | **insert** (role `user`, password hashed) |
| First social login | **insert** (`provider`, `uid`, no password) |
| `POST /users/login` with a wrong password | **update** `failed_login_attempts` + 1 (stops at 3; not for admins) |
| `POST /users/login` success | **update** `failed_login_attempts` = 0 |
| `POST /users/forgot-password` | **update** `password` = hash of `welcome02` |
| `POST /users/change-password` | **update** `password` |
| `PUT` / `PATCH /users/{id}` | **update** profile fields (and `role` / `enabled` by an admin) |
| `POST /totp/setup` | **update** `totp_secret` |
| `POST /totp/verify` | **update** `totp_enabled`, `totp_verified_at` |
| `DELETE /users/{id}` | **delete** (blocked by FK if the user has related rows) |
| Hourly reseed | everything reset: **locked demo accounts are unlocked** |

### 4.6 Spec vs code differences and test notes

| # | Observation | Impact |
|---|---|---|
| D-04-01 | **The API enforces min 8 characters**, but the UI error says "minimal 6". The API is the real rule. | Resolves business gap G-01: the UI message is wrong. |
| D-04-02 | **The API enforces age 18–75**; the UI form shows no age error. | Resolves G-02: the rule exists server-side only. |
| D-04-03 | Lockout after **3** failures, no automatic unlock except the hourly reset. Anyone can lock the shared demo customer with 3 bad logins. | Explains why the demo account was locked during the scan. |
| D-04-04 | Forgot password sets a **known fixed password** (`welcome02`). Anyone who knows an email can reset that account to a known password. | Security defect in a real shop (deliberate here). |
| D-04-05 | `GET /users/search` and `GET /users/{id}` need only a signed-in user in the middleware; check whether a customer can read other customers' data. | Privacy test. |
| D-04-06 | `/totp/login/totp` and the social login routes are missing from the spec. | Documentation gap. |
| D-04-07 | Password `uncompromised()` checks an online breach list: `Password1!` is refused even though it meets every visible rule. | Surprising failures in tests. |

Test ideas: 2 failures then success (counter resets); 3 failures (`423`); admin with 10 failures (never locked); dob exactly 18 years ago today; customer `PATCH` with `"role":"admin"` → `403`.

---

### 4.7 Endpoint reference (generated from the OpenAPI spec)

#### TOTP endpoints

##### `POST /totp/setup`

**Setup TOTP for the authenticated user** — Generates a TOTP secret and QR code URL for the user to scan and enables TOTP setup.

- **Access:** 🔑 Signed-in user (any role)

**Responses**

| Status | Meaning |
|---|---|
| `200` | TOTP setup successful |
| `400` | TOTP already enabled or another error |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `secret` | string |  |
| `qrCodeUrl` | string |  |

</details>

---

##### `POST /totp/verify`

**Verify TOTP code for the authenticated user** — Validates the submitted TOTP code and enables TOTP if verification is successful.

- **Access:** 🔑 Signed-in user (any role)

**Request body** (`application/json`, schema `TOTPVerifyRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `access_token` | string |  |  |  | The user's access token |
| `totp` | string |  |  | 123456 | The 6-digit TOTP code |

Example request:

```json
{
  "access_token": "string",
  "totp": "123456"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | TOTP verified successfully |
| `400` | Invalid TOTP code or another error |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `message` | string | TOTP enabled successfully |

</details>

---

#### User endpoints

##### `GET /users`

**Retrieve all users**

- **Access:** 🛡️ Admin only

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `page` | query | integer |  | pagenumber |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `400` | Bad Request |
| `401` | Returns when user is not authenticated |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `current_page` | integer | 1 |
| `data` | array of object (UserResponse) |  |
| `data[].first_name` | string | John |
| `data[].last_name` | string | Doe |
| `data[].address` | object |  |
| `data[].address.street` | string | Street 1 |
| `data[].address.house_number` | string/null | 12 |
| `data[].address.city` | string | City |
| `data[].address.state` | string/null | State |
| `data[].address.country` | string | Country |
| `data[].address.postal_code` | string/null | 1234AA |
| `data[].phone` | string/null | 0987654321 |
| `data[].dob` | string | 1970-01-01 |
| `data[].email` | string | john@doe.example |
| `data[].id` | string |  |
| `data[].provider` | string/null |  |
| `data[].totp_enabled` | boolean |  |
| `data[].enabled` | boolean |  |
| `data[].failed_login_attempts` | integer/null |  |
| `data[].created_at` | string | 2022-08-01 08:24:56 |
| `from` | integer | 1 |
| `last_page` | integer | 1 |
| `per_page` | integer | 1 |
| `to` | integer | 1 |
| `total` | integer | 1 |

</details>

---

##### `POST /users/change-password`

**Change password** — Change the existing password to a new one

- **Access:** 🔑 Signed-in user (any role)

**Request body** (`application/json`, schema `ChangePasswordRequest`)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `current_password` | string |  |  | welcome01 |  |
| `new_password` | string |  |  | welcome02 |  |
| `new_password_confirmation` | string |  |  | welcome02 |  |

Example request:

```json
{
  "current_password": "welcome01",
  "new_password": "welcome02",
  "new_password_confirmation": "welcome02"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `POST /users/forgot-password`

**Request a new password** — Request a new password, it actually sets the password to `welcome02`

- **Access:** 🌐 Public (no token)

**Request body** (`application/json`, schema `ForgotPasswordRequest`)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `email` | string |  |  | customer@practicesoftwaretesting.com |  |

Example request:

```json
{
  "email": "customer@practicesoftwaretesting.com"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |
| `400` | Bad Request |
| `403` | Forbidden |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `POST /users/login`

**Login customer**

- **Access:** 🌐 Public (no token)

**Request body** (`application/json`, schema `AccountRequest`)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `email` | string | yes |  | customer@practicesoftwaretesting.com |  |
| `password` | string | yes |  | welcome01 |  |

Example request:

```json
{
  "email": "customer@practicesoftwaretesting.com",
  "password": "welcome01"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | A token |
| `400` | Invalid or expired token |
| `401` | Returns when user is not authenticated |
| `403` | Account disabled |
| `423` | Account locked, too many failed attempts |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `access_token` | string | super-secret-token |
| `token_type` | string | Bearer |
| `expires_in` | number | 120 |

</details>

---

##### `GET /users/logout`

**Logout - invalidate the token**

- **Access:** 🔑 Signed-in user (any role)

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of logout |
| `400` | Bad Request |
| `401` | Returns when user is not authenticated |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `message` | string | Successfully logged out |

</details>

---

##### `GET /users/me`

**Retrieve current customer info**

- **Access:** 🔑 Signed-in user (any role)

**Responses**

| Status | Meaning |
|---|---|
| `200` | A customer |
| `401` | Returns when user is not authenticated |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `first_name` | string | John |
| `last_name` | string | Doe |
| `address` | object |  |
| `address.street` | string | Street 1 |
| `address.house_number` | string/null | 12 |
| `address.city` | string | City |
| `address.state` | string/null | State |
| `address.country` | string | Country |
| `address.postal_code` | string/null | 1234AA |
| `phone` | string/null | 0987654321 |
| `dob` | string | 1970-01-01 |
| `email` | string | john@doe.example |
| `id` | string |  |
| `provider` | string/null |  |
| `totp_enabled` | boolean |  |
| `enabled` | boolean |  |
| `failed_login_attempts` | integer/null |  |
| `created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `GET /users/refresh`

**Retrieve a refreshed token**

- **Access:** 🌐 Public (no token)

**Responses**

| Status | Meaning |
|---|---|
| `200` | A token |
| `400` | Bad Request |
| `401` | Returns when user is not authenticated |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `access_token` | string | super-secret-token |
| `token_type` | string | Bearer |
| `expires_in` | number | 120 |

</details>

---

##### `POST /users/register`

**Store new user**

- **Access:** 🌐 Public (no token)

**Request body** (`application/json`, schema `UserRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `first_name` | string | yes | max length 40 | John |  |
| `last_name` | string | yes | max length 20 | Doe |  |
| `address` | object |  |  |  |  |
| `address.street` | string |  | max length 70 | Street 1 |  |
| `address.house_number` | string |  | max length 10 | 12 |  |
| `address.city` | string |  | max length 40 | City |  |
| `address.state` | string |  | max length 40 | State |  |
| `address.country` | string |  | max length 40 | Country |  |
| `address.postal_code` | string |  | max length 10 | 1234AA |  |
| `phone` | string |  | max length 24 | 0987654321 |  |
| `dob` | string (date) |  |  | 1970-01-01 | Must be a valid date between 18 and 75 years ago |
| `password` | string (password) | yes | min length 8 | SuperSecure@123 | Must include uppercase, lowercase, number, and symbol |
| `email` | string (email) | yes | max length 256 | john@doe.example |  |

Example request:

```json
{
  "first_name": "John",
  "last_name": "Doe",
  "address": {
    "street": "Street 1",
    "house_number": "12",
    "city": "City",
    "state": "State",
    "country": "Country",
    "postal_code": "1234AA"
  },
  "phone": "0987654321",
  "dob": "1970-01-01",
  "password": "SuperSecure@123",
  "email": "john@doe.example"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `201` | Successful operation |
| `400` | Bad Request |
| `401` | Returns when user is not authenticated |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |
| `403` | Forbidden |

<details><summary>Response 201 fields</summary>

| Field | Type | Example |
|---|---|---|
| `first_name` | string | John |
| `last_name` | string | Doe |
| `address` | object |  |
| `address.street` | string | Street 1 |
| `address.house_number` | string/null | 12 |
| `address.city` | string | City |
| `address.state` | string/null | State |
| `address.country` | string | Country |
| `address.postal_code` | string/null | 1234AA |
| `phone` | string/null | 0987654321 |
| `dob` | string | 1970-01-01 |
| `email` | string | john@doe.example |
| `id` | string |  |
| `provider` | string/null |  |
| `totp_enabled` | boolean |  |
| `enabled` | boolean |  |
| `failed_login_attempts` | integer/null |  |
| `created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `GET /users/search`

**Retrieve specific users matching the search query** — Search is performed on the `first_name`, `last_name`, or `city` column

- **Access:** 🔑 Signed-in user (any role)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `q` | query | string | yes | A query phrase |  |
| `page` | query | integer |  | pagenumber |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].first_name` | string | John |
| `[].last_name` | string | Doe |
| `[].address` | object |  |
| `[].address.street` | string | Street 1 |
| `[].address.house_number` | string/null | 12 |
| `[].address.city` | string | City |
| `[].address.state` | string/null | State |
| `[].address.country` | string | Country |
| `[].address.postal_code` | string/null | 1234AA |
| `[].phone` | string/null | 0987654321 |
| `[].dob` | string | 1970-01-01 |
| `[].email` | string | john@doe.example |
| `[].id` | string |  |
| `[].provider` | string/null |  |
| `[].totp_enabled` | boolean |  |
| `[].enabled` | boolean |  |
| `[].failed_login_attempts` | integer/null |  |
| `[].created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `GET /users/{userId}`

**Retrieve specific user**

- **Access:** 🔑 Signed-in user (any role)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `userId` | path | string | yes | The userId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `first_name` | string | John |
| `last_name` | string | Doe |
| `address` | object |  |
| `address.street` | string | Street 1 |
| `address.house_number` | string/null | 12 |
| `address.city` | string | City |
| `address.state` | string/null | State |
| `address.country` | string | Country |
| `address.postal_code` | string/null | 1234AA |
| `phone` | string/null | 0987654321 |
| `dob` | string | 1970-01-01 |
| `email` | string | john@doe.example |
| `id` | string |  |
| `provider` | string/null |  |
| `totp_enabled` | boolean |  |
| `enabled` | boolean |  |
| `failed_login_attempts` | integer/null |  |
| `created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `PUT /users/{userId}`

**Update specific user**

- **Access:** 🔑 Signed-in user (any role); a customer may only update their own record, only an admin may change `role`

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `userId` | path | string | yes | The userId parameter in path |  |

**Request body** (`application/json`, schema `UserRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `first_name` | string | yes | max length 40 | John |  |
| `last_name` | string | yes | max length 20 | Doe |  |
| `address` | object |  |  |  |  |
| `address.street` | string |  | max length 70 | Street 1 |  |
| `address.house_number` | string |  | max length 10 | 12 |  |
| `address.city` | string |  | max length 40 | City |  |
| `address.state` | string |  | max length 40 | State |  |
| `address.country` | string |  | max length 40 | Country |  |
| `address.postal_code` | string |  | max length 10 | 1234AA |  |
| `phone` | string |  | max length 24 | 0987654321 |  |
| `dob` | string (date) |  |  | 1970-01-01 | Must be a valid date between 18 and 75 years ago |
| `password` | string (password) | yes | min length 8 | SuperSecure@123 | Must include uppercase, lowercase, number, and symbol |
| `email` | string (email) | yes | max length 256 | john@doe.example |  |

Example request:

```json
{
  "first_name": "John",
  "last_name": "Doe",
  "address": {
    "street": "Street 1",
    "house_number": "12",
    "city": "City",
    "state": "State",
    "country": "Country",
    "postal_code": "1234AA"
  },
  "phone": "0987654321",
  "dob": "1970-01-01",
  "password": "SuperSecure@123",
  "email": "john@doe.example"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |
| `403` | Forbidden |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `PATCH /users/{userId}`

**Partially update specific user**

- **Access:** 🔑 Signed-in user (any role); a customer may only update their own record, only an admin may change `role`

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `userId` | path | string | yes | The userId parameter in path |  |

**Request body** (`application/json`, schema `UserRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `first_name` | string | yes | max length 40 | John |  |
| `last_name` | string | yes | max length 20 | Doe |  |
| `address` | object |  |  |  |  |
| `address.street` | string |  | max length 70 | Street 1 |  |
| `address.house_number` | string |  | max length 10 | 12 |  |
| `address.city` | string |  | max length 40 | City |  |
| `address.state` | string |  | max length 40 | State |  |
| `address.country` | string |  | max length 40 | Country |  |
| `address.postal_code` | string |  | max length 10 | 1234AA |  |
| `phone` | string |  | max length 24 | 0987654321 |  |
| `dob` | string (date) |  |  | 1970-01-01 | Must be a valid date between 18 and 75 years ago |
| `password` | string (password) | yes | min length 8 | SuperSecure@123 | Must include uppercase, lowercase, number, and symbol |
| `email` | string (email) | yes | max length 256 | john@doe.example |  |

Example request:

```json
{
  "first_name": "John",
  "last_name": "Doe",
  "address": {
    "street": "Street 1",
    "house_number": "12",
    "city": "City",
    "state": "State",
    "country": "Country",
    "postal_code": "1234AA"
  },
  "phone": "0987654321",
  "dob": "1970-01-01",
  "password": "SuperSecure@123",
  "email": "john@doe.example"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |
| `403` | Forbidden |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `DELETE /users/{userId}`

**Delete specific user** — Admin role is required to delete a specific user

- **Access:** 🛡️ Admin only

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `userId` | path | string | yes | The userId parameter in path |  |

**Responses**

| Status | Meaning |
|---|---|
| `204` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `409` | Returns when the entity is used elsewhere |
| `405` | Returns when the method is not allowed for the requested route |
| `403` | Forbidden |

---

---

## Part 5 — Favorites API & Data

[↑ Contents](#contents) · Business view: [03-product-detail-favourites-compare](03-product-detail-favourites-compare.md)

### 5.1 Overview

A signed-in customer can save products as favourites. All favourite endpoints need a token
and work only on the caller's own favourites. A guest is refused (the UI shows
"Unauthorized, can not add product to your favorite list.").

### 5.2 Endpoint summary

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/favorites` | My favourites, with product details | 🔑 |
| POST | `/favorites` | Add a product: `{"product_id":"<id>"}` | 🔑 |
| GET | `/favorites/{id}` | One of my favourites | 🔑 |
| DELETE | `/favorites/{id}` | Remove a favourite → `204` | 🔑 |

### 5.3 Business rules enforced by the backend

| ID | Rule | Response |
|---|---|---|
| API-05-01 | A token is required. | `401 {"message":"Unauthorized"}` |
| API-05-02 | `product_id` is required and must exist. | `422` |
| API-05-03 | A product can be a favourite **only once per user** (unique `user_id` + `product_id`). | `409` / `422` on a duplicate |
| API-05-04 | The `user_id` comes from the token, never from the body. | — |
| API-05-05 | A product that is someone's favourite cannot be deleted. | `409` on product delete |

### 5.4 Database table `favorites`

| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `user_id` | ULID | FK → `users.id` |
| `product_id` | ULID | FK → `products.id`, indexed |
| `created_at`, `updated_at` | timestamp | |
| — | unique (`user_id`, `product_id`) | `user_product_unique` |

### 5.5 When the table is written

| Action | Change |
|---|---|
| `POST /favorites` | **insert** |
| `DELETE /favorites/{id}` | **delete** |
| Hourly reseed | reset to the seeded favourites |

### 5.6 Test notes

- Add the same product twice → second call refused.
- Use customer A's token to read or delete customer B's favourite ID → must be refused or 404.
- Delete a product that is a favourite (admin) → `409`.

---

### 5.7 Endpoint reference (generated from the OpenAPI spec)

#### Favorite endpoints

##### `GET /favorites`

**Retrieve all favorites** — User role is required to retrieve users favorites

- **Access:** 🔑 Signed-in user (any role)

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].product_id` | string | 1234 |
| `[].user_id` | string | 1234 |
| `[].id` | string | 1234 |
| `[].product` | object (ProductResponse) |  |
| `[].product.id` | string | 01JFG8Q5XKZJY4BEYQ87PC2Q1Y |
| `[].product.name` | string | new brand |
| `[].product.description` | string | Lorum ipsum |
| `[].product.price` | number | 9.99 |
| `[].product.is_location_offer` | boolean | 1 |
| `[].product.is_rental` | boolean | 0 |
| `[].product.in_stock` | boolean | 0 |
| `[].product.co2_rating` | string | A |
| `[].product.is_eco_friendly` | boolean | True |
| `[].product.brand` | object (BrandResponse) |  |
| `[].product.brand.id` | string |  |
| `[].product.brand.name` | string | new brand |
| `[].product.brand.slug` | string | new-brand |
| `[].product.category` | object (CategoryResponse) |  |
| `[].product.category.id` | string |  |
| `[].product.category.parent_id` | string/null |  |
| `[].product.category.name` | string | new category |
| `[].product.category.slug` | string | new-category |
| `[].product.category.sub_categories` | array of object (CategoryResponse) |  |
| `[].product.category.sub_categories[].id` | string |  |
| `[].product.category.sub_categories[].parent_id` | string/null |  |
| `[].product.category.sub_categories[].name` | string | new category |
| `[].product.category.sub_categories[].slug` | string | new-category |
| `[].product.category.sub_categories[].sub_categories` | array of object (CategoryResponse) |  |
| `[].product.product_image` | object (ImageResponse) |  |
| `[].product.product_image.by_name` | string |  |
| `[].product.product_image.by_url` | string |  |
| `[].product.product_image.source_name` | string |  |
| `[].product.product_image.source_url` | string |  |
| `[].product.product_image.file_name` | string |  |
| `[].product.product_image.title` | string |  |
| `[].product.product_image.id` | string |  |

</details>

---

##### `POST /favorites`

**Store new favorite** — User role is required to store new favorite

- **Access:** 🔑 Signed-in user (any role)

**Request body** (`application/json`, schema `FavoriteRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `product_id` | string |  |  |  |  |

Example request:

```json
{
  "product_id": "string"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |
| `409` | The resource conflicts with an existing one (e.g. unique slug already taken). Body is either a field-level MessageBag (when caught by validation) or a single message (when caught by the Handler from a race / FormRequest bypass). |
| `422` | Returns when the server was not able to process the content |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `product_id` | string | 1234 |
| `user_id` | string | 1234 |
| `id` | string | 1234 |

</details>

---

##### `GET /favorites/{favoriteId}`

**Retrieve specific favorite** — User role is required to retrieve specific favorite

- **Access:** 🔑 Signed-in user (any role)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `favoriteId` | path | string | yes | The favoriteId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `product_id` | string | 1234 |
| `user_id` | string | 1234 |
| `id` | string | 1234 |

</details>

---

##### `DELETE /favorites/{favoriteId}`

**Delete specific favorite** — User role is required to delete a specific favorite

- **Access:** 🔑 Signed-in user (any role)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `favoriteId` | path | string | yes | The favoriteId parameter in path |  |

**Responses**

| Status | Meaning |
|---|---|
| `204` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `409` | Returns when the entity is used elsewhere |
| `405` | Returns when the method is not allowed for the requested route |
| `422` | Returns when the server was not able to process the content |

---

---

## Part 6 — Contact Messages API & Data

[↑ Contents](#contents) · Business view: [09-customer-service](09-customer-service.md)

### 6.1 Overview

The contact form creates a **message** (`contact_requests`). Anyone can send one; when a
token is sent, the message is linked to that user. An optional `.txt` attachment is uploaded
in a second call. Staff reply to messages; replies and status changes are kept in the database.

### 6.2 Endpoint summary

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/messages` | Send a message | 🌐 (linked to the user if a token is sent) |
| POST | `/messages/{id}/attach-file` | Attach a file (multipart field `file`) | 🌐 |
| GET | `/messages` | Paginated messages, newest first (admin: all; customer: own) | 🔑 |
| GET | `/messages/{id}` | One message with its replies | 🔑 |
| POST | `/messages/{id}/reply` | Reply → status becomes `IN_PROGRESS` | 🔑 |
| PUT | `/messages/{id}/status` | Set status `NEW` \| `IN_PROGRESS` \| `RESOLVED` | 🔑 |

### 6.3 Business rules enforced by the backend

| ID | Rule | Response |
|---|---|---|
| API-06-01 | `subject` required, max 120. `message` required, max **250**. `name` max 120. `email` valid, max 256. | `422` |
| API-06-02 | A new message always starts with status **`NEW`**. | — |
| API-06-03 | If a token is sent, `user_id` is set from it (the UI pre-fills name and email). | — |
| API-06-04 | A confirmation email is queued to the sender. | — |
| API-06-05 | Attachment checks, in this order: no file → "No file attached."; size ≠ 0 → **"Currently we only allow empty files."**; extension ≠ `txt` → "The file extension is incorrect, we only accept txt files." | `400 {"errors":[…]}` |
| API-06-06 | A reply sets the message status to **`IN_PROGRESS`** and records who replied. | — |
| API-06-07 | Status must be one of `NEW`, `IN_PROGRESS`, `RESOLVED`. | `422` |
| API-06-08 | An admin sees all messages; a customer sees only messages linked to them. | — |

#### Message status lifecycle

```
NEW ──(reply)──► IN_PROGRESS ──(PUT status)──► RESOLVED
 └──────────────(PUT status: any value)──────────┘
```

### 6.4 Database tables

#### `contact_requests`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `user_id` | ULID | nullable (guest message), indexed |
| `name` | varchar(60) | nullable ⚠️ (the API allows 120) |
| `email` | varchar(256) | nullable |
| `subject` | varchar(120) | required |
| `message` | varchar(250) | required |
| `status` | enum | `NEW` (default), `IN_PROGRESS`, `RESOLVED`, indexed |
| `created_at`, `updated_at` | timestamp | |

#### `contact_request_replies`
| Column | Type | Rules |
|---|---|---|
| `id` | ULID | primary key |
| `message_id` | ULID | FK → `contact_requests.id` |
| `user_id` | ULID | FK → `users.id` (who replied) |
| `message` | varchar(250) | required |
| `created_at`, `updated_at` | timestamp | |

### 6.5 When these tables are written

| Action | `contact_requests` | `contact_request_replies` |
|---|---|---|
| `POST /messages` | **insert** (`NEW`) | — |
| `POST /messages/{id}/attach-file` | — (file stored on disk only when valid) | — |
| `POST /messages/{id}/reply` | **update** `status` → `IN_PROGRESS` | **insert** |
| `PUT /messages/{id}/status` | **update** `status` | — |
| Hourly reseed | emptied / reseeded | emptied / reseeded |

### 6.6 Spec vs code differences and test notes

| # | Observation | Impact |
|---|---|---|
| D-06-01 | The API accepts `name` up to **120** characters, but the column holds **60**. | 61–120 characters → database error (500) or truncation. Good boundary test. |
| D-06-02 | Reply and status change need only a signed-in user, not an admin. Check whether a customer can reply to, or resolve, someone else's message. | Authorization test. |
| D-06-03 | The size check comes before the extension check, so a non-empty `.pdf` gets the size error, not the extension error. | Error-message test. |
| D-06-04 | The UI subject list (6 values) is not enforced by the API; any text up to 120 is accepted. | UI vs API rule gap. |
| D-06-05 | `message` max 250 is not shown in the UI. | Boundary test: 250 / 251. |

---

### 6.7 Endpoint reference (generated from the OpenAPI spec)

#### Contact endpoints

##### `GET /messages`

**Retrieve messages** — `admin` retrieves all messages, `user` retrieves only related messages

- **Access:** 🔑 Signed-in user (any role); admin sees all messages, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `page` | query | integer |  | pagenumber |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `current_page` | integer | 1 |
| `data` | array of ContactResponse or ContactResponseAuthenticated |  |
| `from` | integer | 1 |
| `last_page` | integer | 1 |
| `per_page` | integer | 1 |
| `to` | integer | 1 |
| `total` | integer | 1 |

</details>

---

##### `POST /messages`

**Send new contact message** — Send new contact message by mail

- **Access:** 🌐 Public (no token) (if a token is sent, the message is linked to that user)

**Request body** (`application/json`, schema `ContactRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  | max length 120 | John Doe | Sender name |
| `email` | string |  | max length 256 | john@doe.example | Required when not authenticated |
| `subject` | string | yes | max length 120 | website |  |
| `message` | string | yes | max length 250 | Something is wrong with the website. |  |

Example request:

```json
{
  "name": "John Doe",
  "email": "john@doe.example",
  "subject": "website",
  "message": "Something is wrong with the website."
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the insert |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `GET /messages/{messageId}`

**Retrieve specific message**

- **Access:** 🔑 Signed-in user (any role); admin sees all messages, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `messageId` | path | string | yes | The messageId parameter in path | 1 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

---

##### `POST /messages/{messageId}/attach-file`

**Attach file to contact message**

- **Access:** 🌐 Public (no token) (if a token is sent, the message is linked to that user)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `messageId` | path | string | yes | The messageId parameter in path | 1 |

**Request body** (`multipart/form-data`, schema `AttachFileRequest`)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `file` | string (binary) |  |  |  | File |

Example request:

```json
{
  "file": "string"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the file upload |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

##### `POST /messages/{messageId}/reply`

**Send new contact message** — Send new contact message by mail

- **Access:** 🔑 Signed-in user (any role); admin sees all messages, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `messageId` | path | string | yes | The messageId parameter in path | 1 |

**Request body** (`application/json`, schema `ContactRequest`, required)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `name` | string |  | max length 120 | John Doe | Sender name |
| `email` | string |  | max length 256 | john@doe.example | Required when not authenticated |
| `subject` | string | yes | max length 120 | website |  |
| `message` | string | yes | max length 250 | Something is wrong with the website. |  |

Example request:

```json
{
  "name": "John Doe",
  "email": "john@doe.example",
  "subject": "website",
  "message": "Something is wrong with the website."
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `message` | string | Reply message |
| `id` | string | 1 |
| `created_at` | string | 2022-08-01 08:24:56 |
| `user` | object (UserResponse) |  |
| `user.first_name` | string | John |
| `user.last_name` | string | Doe |
| `user.address` | object |  |
| `user.address.street` | string | Street 1 |
| `user.address.house_number` | string/null | 12 |
| `user.address.city` | string | City |
| `user.address.state` | string/null | State |
| `user.address.country` | string | Country |
| `user.address.postal_code` | string/null | 1234AA |
| `user.phone` | string/null | 0987654321 |
| `user.dob` | string | 1970-01-01 |
| `user.email` | string | john@doe.example |
| `user.id` | string |  |
| `user.provider` | string/null |  |
| `user.totp_enabled` | boolean |  |
| `user.enabled` | boolean |  |
| `user.failed_login_attempts` | integer/null |  |
| `user.created_at` | string | 2022-08-01 08:24:56 |

</details>

---

##### `PUT /messages/{messageId}/status`

**Set a new message status** — Set a new message status. Possible values: `NEW`, `IN_PROGRESS`, `RESOLVED`

- **Access:** 🔑 Signed-in user (any role); admin sees all messages, a customer only their own

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `messageId` | path | string | yes | The messageId parameter in path | 1 |

**Request body** (`application/json`, schema `ContactStatusRequest`)

| Field | Type | Required | Rules | Example | Description |
|---|---|---|---|---|---|
| `status` | string |  | one of: `NEW`, `ON_HOLD`, `IN_PROGRESS`, `RESOLVED` | IN_PROGRESS |  |

Example request:

```json
{
  "status": "IN_PROGRESS"
}
```

**Responses**

| Status | Meaning |
|---|---|
| `200` | Result of the update |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |
| `405` | Returns when the method is not allowed for the requested route |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `success` | boolean | True |

</details>

---

---

## Part 7 — Reports & Live Sales API

[↑ Contents](#contents) · Business view: [10-administration](10-administration.md)

### 7.1 Overview

Admin sales reports, calculated from invoices, plus a public **live sales feed**
(Server-Sent Events) used for the "Live activity" panel. This domain **only reads** data; it owns no tables.

### 7.2 Endpoint summary

| Method | Path | Returns | Access |
|---|---|---|---|
| GET | `/reports/total-sales-per-country` | `[{total_sales, billing_country}]` | 🛡️ |
| GET | `/reports/top10-purchased-products` | `[{name, count}]`: 10 products ordered most often | 🛡️ |
| GET | `/reports/top10-best-selling-categories` | `[{category_name, total_earned}]` | 🛡️ |
| GET | `/reports/total-sales-of-years?years=N` | `[{total, year}]` for the last N years | 🛡️ |
| GET | `/reports/average-sales-per-month?year=YYYY` | `[{month, average, amount}]`; `amount` = number of orders | 🛡️ |
| GET | `/reports/average-sales-per-week?year=YYYY` | `[{week, average, amount}]`; `amount` = number of orders | 🛡️ |
| GET | `/reports/customers-by-country` | `[{amount, country}]` | 🛡️ |
| GET | `/sales-stream?limit=&interval=&seed=` | Stream of simulated sale events | 🌐 |

### 7.3 Business rules

| ID | Rule |
|---|---|
| API-07-01 | Sales totals, yearly totals and monthly / weekly averages count **only `COMPLETED` invoices**. A new order shows up in reports only after the status job has moved it to `COMPLETED` (about 30 minutes; never for bank transfers, which stop at `ON_HOLD`). |
| API-07-02 | Top-10 products counts **order lines** per product name (how often a product was ordered), not the units sold. |
| API-07-03 | Top-10 categories sums `unit_price` per category, **not quantity × price**. |
| API-07-04 | Report results are **cached** on the server; new orders may appear late. |
| API-07-05 | Report endpoints are **rate-limited** (`throttle:reports`). |
| API-07-06 | Live feed: `limit` 1–50 events (default 5); `interval` 100–3000 ms (default 500); `seed` makes the sequence repeatable. Cheaper products appear more often (weight ≈ 1000 / (price + 5)). The events are **simulated**, not real orders. |

### 7.4 Tables read

| Report | Reads |
|---|---|
| Sales per country / per year / averages | `invoices` (`total`, `billing_country`, `invoice_date`, `status`) |
| Top-10 products | `invoice_items` + `products` |
| Top-10 categories | `invoice_items` + `products` + `categories` |
| Customers by country | `users` |
| Live sales feed | `products` (`id`, `name`, `price`, `stock`; first 100) |

### 7.5 Test notes

| # | Observation | Impact |
|---|---|---|
| D-07-01 | "Best selling categories" ignores quantity: 10 units at $5 count as $5. | Probable defect in the report logic. |
| D-07-02 | "Top purchased products" counts order lines, not units. | Naming is misleading. |
| D-07-03 | Bank-transfer orders never reach `COMPLETED` automatically, so they never appear in sales reports. | Business question. |
| D-07-04 | Customer token on any report → must be refused. | Authorization test. |

---

### 7.6 Endpoint reference (generated from the OpenAPI spec)

#### Report endpoints

##### `GET /reports/average-sales-per-month`

**Get average sales per month** — `Admin` role is required to get average sales per month

- **Access:** 🛡️ Admin only

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `year` | query | integer |  | Specific year | 2021 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].month` | integer | 1 |
| `[].average` | number | 2 |
| `[].amount` | number (float) | 9.99 |

</details>

---

##### `GET /reports/average-sales-per-week`

**Get average sales per week** — `Admin` role is required to get average sales per week

- **Access:** 🛡️ Admin only

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `year` | query | integer |  | Specific year | 2021 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].week` | integer | 1 |
| `[].average` | number | 2 |
| `[].amount` | number (number) | 9.99 |

</details>

---

##### `GET /reports/customers-by-country`

**Get customers by country** — `Admin` role is required to get customers by country

- **Access:** 🛡️ Admin only

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].amount` | integer | 1 |
| `[].country` | string | The Netherlands |

</details>

---

##### `GET /reports/top10-best-selling-categories`

**Get top 10 best selling categories** — `Admin` role is required to get top 10 best selling categories

- **Access:** 🛡️ Admin only

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].category_name` | string | item |
| `[].total_earned` | string | 1234 |

</details>

---

##### `GET /reports/top10-purchased-products`

**Get top 10 purchased products** — `Admin` role is required to get top 10 purchased products

- **Access:** 🛡️ Admin only

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].name` | string | item |
| `[].count` | integer | 2 |

</details>

---

##### `GET /reports/total-sales-of-years`

**Get total sales of years** — `Admin` role is required to get total sales of years

- **Access:** 🛡️ Admin only

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `years` | query | integer |  | Number of years | 2 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].year` | integer | 2022 |
| `[].total` | number | 2 |

</details>

---

##### `GET /reports/total-sales-per-country`

**Get total sales per country** — `Admin` role is required to get total sales per country

- **Access:** 🛡️ Admin only

**Responses**

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `401` | Returns when user is not authenticated |
| `404` | Returns when the resource is not found |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `[].billing_country` | string | The Netherlands |
| `[].total_sales` | string | 1234 |

</details>

---

#### Stream endpoints

##### `GET /sales-stream`

**Live sales feed over Server-Sent Events (SSE)** — Streams a finite run of simulated purchases built from real in-stock products, using the `text/event-stream` protocol. Named events are emitted in order: one `open`, then `sale` events (with an occasional `heartbeat`), then a final `end`. Each `sale` carries an incrementing SSE `id`, so a reconnecting client can send `Last-Event-ID` to resume numbering. Provide `seed` for a deterministic, repeatable sequence. The feed is modelled to feel alive: sales are **popularity-weighted** (cheaper, consumable items sell far more often than expensive ones), arrive in **bursts and lulls** rather than at a fixed rate, and are **stock-aware** - each sale draws down a per-stream stock counter (`remaining_stock`), quantities are capped to what is left, a product is retired once it hits zero (`sold_out: true`), and if everything sells out a `sold-out` event is emitted and the stream ends early. Note: Swagger UI and most API clients do not render SSE incrementally - they buffer the whole response and only show it once the stream closes, so the call appears to hang for its full duration. Consume it with an `EventSource` (browser) to see events live, or keep `limit`/`interval` small for quick manual tests.

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `limit` | query | integer |  | Maximum number of sale events to emit before closing (1-50, default 5). Fewer may be emitted if all products sell out first. | 5 |
| `interval` | query | integer |  | Base delay between events in milliseconds (100-3000, default 500). Within a burst the gaps are ~12-35% of this; between bursts ~90-260%, so the feed reads as organic rather than fixed-rate. | 500 |
| `seed` | query | integer |  | Seed the random generator for a deterministic sequence. | 42 |

**Responses**

| Status | Meaning |
|---|---|
| `200` | An SSE stream. |

---

---

## Part 8 — System & Utilities API & Data

[← Backend index](#part-0--common-environments-authentication-conventions-jobs-and-database-overview)

### 8.1 Overview

Supporting endpoints and tables: health and version, the **database reset**, the postcode
lookup used by the registration and checkout address forms, and the background job and cache tables.

### 8.2 Endpoint summary

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/status` | `{"version":"5.0","environment":"production","app_name":"Toolshop"}` *(not in spec)* | 🌐 |
| POST | `/refresh` | **Drop, recreate and reseed every table**, remove invoice PDFs, clear the cache *(not in spec)* | 🌐 |
| GET | `/postcode-lookup?country=&postcode=&house_number=` | Fill in street, city, state from a postcode | 🌐 |

### 8.3 Business rules

#### 8.3.1 `POST /refresh`

| Rule | Detail |
|---|---|
| Effect | Same as the hourly reset: **all data back to the seed**, all IDs change |
| Rate limit | 1 call per 5 minutes (`429` otherwise) |
| Concurrency | Only one at a time: `429 {"result":"refresh already in progress"}` |
| Success | `200 {"result":"refresh done"}`; failure `500 {"result":"refresh failed"}` |

> ⚠️ On the shared public server this resets the data for **every** user of the site.
> Use it only on your own local copy.

#### 8.3.2 `GET /postcode-lookup`

| Parameter | Rule |
|---|---|
| `country` | required, max 40 |
| `postcode` | required, max 10; must match the country's postal code format, else `422` "The postal code format is not valid for the selected country." |
| `house_number` | optional, max 10 |

Returns the address parts (street, city, state). `502 Bad Gateway` when the address provider fails.
This powers "Street, city and state will be filled in automatically" in the UI.

### 8.4 Database tables (technical)

| Table | Columns | Written when |
|---|---|---|
| `jobs` | `id`, `queue`, `payload`, `attempts`, `reserved_at`, `available_at`, `created_at` | **insert** when an order (stock update, email), registration, contact message or PDF job is queued; **delete** when the job runs (every minute) |
| `failed_jobs` | `id`, `uuid` (unique), `connection`, `queue`, `payload`, `exception`, `failed_at` | **insert** when a queued job fails (for example email delivery) |
| `jobs_information` | `id`, `name`, `start_time`, `end_time`, `duration_ms`, timestamps | **insert / update** when an invoice PDF job starts and ends |
| `cache` | `key` (PK), `value`, `expiration` | cached product lists (5 min), product details, categories, reports, logged-in user |
| `cache_locks` | `key` (PK), `owner`, `expiration` | the `refresh-database` lock during `POST /refresh` |

### 8.5 Schedule (reminder)

| Every | Job |
|---|---|
| minute | `invoice:generate`, `queue:work` |
| 10 minutes | `order:update` (order status lifecycle) |
| hour (production) | `migrate:fresh --seed`, `invoice:remove`, `cache:clear` |

See the [backend index](#05-background-jobs-and-schedule) for details.

### 8.6 Test notes

- `POST /refresh` is public and has no token check, so anyone can reset the shared server (rate-limited to 1 per 5 minutes).
- Postcode format per country: test valid and invalid postcodes for several countries.

---

### 8.7 Endpoint reference (generated from the OpenAPI spec)

#### Postcode endpoints

##### `GET /postcode-lookup`

**Lookup address details by postcode** — Returns street, city and state for a given country/postcode/house number. The underlying source is configurable: a local faker driver (default) or an external HTTP service (e.g. a WireMock stub) when POSTCODE_LOOKUP_DRIVER=http.

- **Access:** 🌐 Public (no token)

**Parameters**

| Name | In | Type | Required | Description | Example |
|---|---|---|---|---|---|
| `country` | query | string | yes |  |  |
| `postcode` | query | string | yes |  |  |
| `house_number` | query | string |  |  |  |

**Responses**

| Status | Meaning |
|---|---|
| `200` | Address details |
| `422` | Returns when the server was not able to process the content |
| `502` | Upstream lookup failure |

<details><summary>Response 200 fields</summary>

| Field | Type | Example |
|---|---|---|
| `street` | string |  |
| `house_number` | string |  |
| `city` | string |  |
| `state` | string |  |
| `country` | string |  |
| `postcode` | string |  |

</details>
