# Shop pages: header, footer, widgets, catalog, product, rentals, comparison

Locator column: `data-test` value unless marked otherwise. `<id>` = ULID that changes hourly.

## Global layout (every page)

### Top bar and header

| Element | Locator | Notes |
|---|---|---|
| Notification bar "View the Documentation" | `notification-bar` | Links to the site's documentation (demo accounts are listed there) |
| "Testing Guide" button | role button `Testing Guide` | Opens a guide overlay |
| "🐛 Bug Hunting" button | role button `🐛 Bug Hunting` | Shown when the bug-hunting guide is enabled (it is on production) |
| Logo | `a[href="/"]` (no data-test) | Home |
| Home | `nav-home` | `/` |
| Categories dropdown | `nav-categories` | Click to open, then `nav-hand-tools` `/category/hand-tools`, `nav-power-tools` `/category/power-tools`, `nav-other` `/category/other`, `nav-special-tools` `/category/special-tools`, `nav-rentals` `/rentals` |
| Contact | `nav-contact` | `/contact` |
| Sign in | `nav-sign-in` | Only when signed out → `/auth/login` |
| User menu | `nav-menu` (text = user's full name) | Only when signed in; click to open |
| Customer menu items | `nav-my-account` `/account`, `nav-my-favorites` `/account/favorites`, `nav-my-profile` `/account/profile`, `nav-my-invoices` `/account/invoices`, `nav-my-messages` `/account/messages`, `nav-sign-out` | Role `user` only |
| Admin menu items | `nav-admin-dashboard`, `nav-admin-brands`, `nav-admin-categories`, `nav-admin-products`, `nav-admin-orders`, `nav-admin-users`, `nav-admin-messages`, `nav-admin-settings`, `nav-sign-out` | Role `admin` only |
| Admin "Reports" submenu | button `#reportsDropdown` (text "Reports") → `nav-admin-statistics`, `nav-average-month-sales`, `nav-average-week-sales` | Inside the admin menu. **Hover** `#reportsDropdown` (don't click it: a click toggles the submenu closed), then click the link. Or open the report URL directly |
| Cart icon | `nav-cart` → `/checkout`; badge `cart-quantity` = total units in cart | **Only rendered when the cart has items** |
| Language | `language-select` → `lang-de`, `lang-el`, `lang-en`, `lang-es`, `lang-fr`, `lang-nl`, `lang-tr` | Translates the UI labels (product names stay English) |

### Footer

| Element | Locator |
|---|---|
| "Learn & Explore" block (production only) | `footer-explore`, links `footer-learn-courses`, `footer-learn-spector`, `footer-learn-github` |
| Privacy Policy | link text `Privacy Policy` → `/privacy` |
| Photo credits | links "Barn Images", "Unsplash" |

### Floating widgets (bottom corners, every page)

| Widget | Locators | Behaviour |
|---|---|---|
| Chat assistant | `chat-toggle` (open) → `chat-window`, `chat-input`, `chat-send` (disabled while input is empty), `chat-file-input`, `chat-close`; suggested products `chat-product`; action buttons `chat-action-<action>` | Answers shop questions; actions can open a product, the checkout or `/account/invoices` |
| Live sales feed | `live-activity-toggle` (badge `live-activity-badge` when closed and sales arrived) → `live-activity-window`, `live-activity-status`, `live-activity-count`, `live-activity-revenue`, items `live-activity-item` (`live-activity-soldout` when stock hits 0), `live-activity-empty`, `live-activity-clear`, `live-activity-close` | Live stream of other visitors' purchases. It can overlap elements at the bottom-right; close it if a click is intercepted |

## Home `/` (product overview)

Title "Practice Software Testing - Toolshop". On production a course banner `course-promo` / `course-promo-link` shows above the grid.

### Filters column (left)

| Control | Locator | Behaviour |
|---|---|---|
| Filters toggle (small screens) | `filters` (button) | The filter panel itself is also `data-test="filters"` (`div#filters`) |
| Sort | `sort` (select) | Values: `""` (default), `name,asc` Name (A - Z), `name,desc` Name (Z - A), `price,desc` Price (High - Low), `price,asc` Price (Low - High), `co2_rating,asc` CO₂ Rating (A - E), `co2_rating,desc` CO₂ Rating (E - A). The two CO₂ options exist only while the admin setting "Display CO₂ sustainability features" is on (default on) |
| Price Range slider | `ngx-slider` (no data-test), handles `.ngx-slider-pointer-min` / `.ngx-slider-pointer-max` | Range **0–200**, default 0–200: products priced above $200 stay hidden until you move the max handle |
| Search box | `search-query` + `search-submit` ("Search"), `search-reset` ("X") | Query must be **3–40 characters**, otherwise submit does nothing. After submit: `search-caption` "Searched for:", `search-term`, `search-result-count` ("1 product found for 'x'" / "N products found for 'x'"), and the results container gets `data-test="search_completed"` |
| By category | checkboxes `category-<id>`; find by label: `getByLabel('Hammer')` | Ticking a **parent** (Hand Tools, Power Tools, Other) ticks all its sub-categories |
| By brand | checkboxes `brand-<id>`; `getByLabel('ForgeFlex Tools')` | Multi-select |
| Sustainability | `eco-friendly-filter` (checkbox "Show only eco-friendly products") | Only with the CO₂ setting on |

All filters, sort and search combine and reset the page to 1.

### Product grid

Each card is a link `a[data-test="product-<id>"]` → `/product/<id>`, containing:

| Part | Locator | When |
|---|---|---|
| Name | `product-name` (h5) | Always |
| Price | `product-price` ("$14.15"); struck through when discounted | Always |
| Discounted price | `product-discount-price` | Only with a location discount (geolocation setting) |
| CO₂ badge | `co2-rating-badge` (scale A–E, active letter highlighted) | Product has a rating and CO₂ setting on |
| ECO badge | `eco-badge` | Rating A or B, and admin setting "Display eco-friendly badge" on |
| Out of stock | `out-of-stock` "Out of stock" | `in_stock` false (card still clickable) |
| Compare toggle | `compare-btn` (inside the card; doesn't open the product) | Always; active style when selected |

- **9 products per page.** Pagination (`app-pagination`, shown when there is more than 1 page): `pagination-prev` («), page buttons by aria label `getByRole('button', { name: 'Page-2' })`, `pagination-next` (»).
- No results: `no-results` "There are no products found.".
- Rentals are **not** listed on Home; they are under `/rentals`.

### Comparison bar (bottom, Home and category pages)

Appears when ≥ 1 product is selected (`comparison-bar`), with `clear-comparison` ("Clear All") and `compare-link` ("Compare Now" → `/comparison`). Max **4** products; a 5th click is ignored. The selection survives reloads (browser storage).

## Category pages `/category/<slug>`

Slugs: `hand-tools`, `power-tools`, `other`, `special-tools`. Heading `page-title` "Category: Hand Tools". Same grid, sort, CO₂ filter, brand filter and comparison bar as Home, but **no search box and no price slider**; the category checkboxes list only that category's sub-categories. Empty category (Special Tools today): `category-empty` "There are no products found.".

## Product detail `/product/<id>`

| Element | Locator | Notes |
|---|---|---|
| Name | `product-name` (h1) | Browser title = product name |
| Price | `unit-price` (number without "$", e.g. `14.15`) | Rentals show it "per hour" |
| Discounted price | `offer-price` | Only with a discount |
| CO₂ / ECO badges | `co2-rating-badge`, `eco-badge` | Same conditions as the grid |
| Description | `product-description` (`#description`) | |
| Quantity (sale products) | `decrease-quantity` (−), `quantity` (`#quantity-input`, number), `increase-quantity` (+) | 1–**99**. Typing > 99 or pressing + at 99 shows the warning toast "You can order at most 99 of this product." Disabled when out of stock |
| Duration (rentals) | slider `ngx-slider`, current value in `#duration` ("Duration (N hour(s))") | **1–10 hours**; replaces the quantity box. The cart line quantity = hours |
| Out of stock | `out-of-stock` "Out of stock" | Sale products with stock 0 |
| Add to cart | `add-to-cart` (`#btn-add-to-cart`) | Disabled when out of stock (rentals are never disabled). Toast "Product added to shopping cart."; Thor Hammer: max 1 per cart → error toast with the server message |
| Add to favourites | `add-to-favorites` | Guest → toast "Unauthorized, can not add product to your favorite list."; customer → "Product added to your favorites list." or "Product already in your favorites list." |
| Compare | `add-to-compare` | Toggles comparison; the bar here appears from **2** selected products |
| Specifications | `specs-title`, table `product-specs`, rows `spec-row` with `spec-name`, `spec-value` (`spec-value-text` + optional `spec-unit`) | Only when the product has specs |
| Related products | heading "Related products", cards linking to `/product/<id>`, link "More information" | Same category |
| Image credits | links "Photo by …" | |

## Rentals `/rentals`

Heading `page-title` "Rentals". Cards `product-<id>` (div, click → `/product/<id>`): Excavator, Bulldozer, Crane (prices per hour). Rental detail pages use the duration slider instead of a quantity box. Rental business rules: knowledge base `04-rentals.md`.

## Comparison `/comparison`

| State | Locators |
|---|---|
| Empty | `comparison-title`, `comparison-empty` "No products selected for comparison. Add products from the overview page.", link "Browse Products" → `/` |
| With products | `comparison-table`; per product column: `remove-product` (×), `product-name` link; rows `compare-price` ("$14.15"), `compare-brand`, `compare-category`, `compare-stock` ("In Stock"/"Out of Stock"), `compare-co2`, `compare-eco`, `compare-spec` (one row per spec name), `compare-description` |
| Controls | `show-differences` (checkbox "Show differences only"; only when products have specs), `clear-comparison` ("Clear All") |

## Privacy `/privacy`

Static text, heading "Privacy Policy for Toolshop". No interactive elements.
