# Admin area `/admin/...`

Sign in as `admin@practicesoftwaretesting.com` / `welcome01` (never locked). Every admin route redirects to `/auth/login` without an admin session. Navigation is the header `nav-menu` (see `shop-pages.md`): `nav-admin-dashboard`, `nav-admin-brands`, `nav-admin-categories`, `nav-admin-products`, `nav-admin-orders`, `nav-admin-users`, `nav-admin-messages`, `nav-admin-settings`, Reports submenu: **hover** `#reportsDropdown` (a click toggles it closed), then click `nav-admin-statistics`, `nav-average-month-sales` or `nav-average-week-sales`; or open the report URL directly.

**Everything here writes shared data.** List "Delete" buttons delete **immediately, with no confirmation** (toast "Brand deleted." etc.; a record still in use gives an error toast). Changing a message status saves **as soon as you pick it**. Only save, delete or change status when the user asked for exactly that.

## Common list pattern (brands, categories, products, orders, users)

| Part | Locator pattern |
|---|---|
| Heading | `page-title` |
| Search form | `<entity>-search-form`: `<entity>-search-query`, `<entity>-search-submit` ("Search"; needs a non-empty query), `<entity>-search-reset` ("Reset") — entity = `brand`, `category`, `product`, `order`, `user` |
| Add button | `<entity>-add` ("Add Brand" …) → `/admin/<entities>/add` (not for orders) |
| Row | find by text: `getByRole('row', { name: /ForgeFlex Tools/ })` |
| Edit / Delete per row | see each section (ids change hourly; scope them to the row) |
| Pagination | `pagination-prev`, `getByRole('button', { name: 'Page-2' })`, `pagination-next` (products, orders, users) |

Common form pattern: fields below, submit `<entity>-submit` ("Save"), `back` ("Back"), green alert "<Entity> saved!" (orders: "Status updated!", settings: "Settings saved!") or a red alert with the server error. Edit pages show a read-only `id` field.

## Dashboard `/admin/dashboard`

Heading `page-title` "Sales over the years" (chart), then "Latest orders" table: Invoice Number, Billing Address, Invoice Date, Status, Total, link **"Edit"** → `/admin/orders/edit/<id>`; pagination.

## Brands `/admin/brands`

| Page | Locators |
|---|---|
| List | table Id, Name, Slug; row `brand-<id>`; `brand-<id>-edit` (link "Edit"), `brand-<id>-delete` (button "Delete") |
| Add / Edit `/admin/brands/add`, `/admin/brands/edit/<id>` | form `brand-form`; `page-title` "Add Brand"/"Edit Brand"; `name` (required, `name-error` "Name is required"), `slug` (required, lowercase letters, digits and hyphens only, `slug-error`); `brand-submit`; alerts `brand-saved` "Brand saved!", `brand-error` |

## Categories `/admin/categories`

| Page | Locators |
|---|---|
| List | table Id, Parent_id, Name, Slug; row `category-<id>`; `category-edit-<id>`, `category-delete-<id>` |
| Add / Edit | `page-title` "Add Category"/"Edit Category"; `parent-id` (select of categories; empty = top level), `name` (required), `slug` (required, `^[a-z0-9-]+$`); `category-submit` |

## Products `/admin/products`

| Page | Locators |
|---|---|
| List | table Id, Name, Stock, Price; `product-edit-<id>`, `product-delete-<id>`; pagination |
| Add / Edit | `page-title` "Add Product"/"Edit Product"; `name`, `description` (textarea), `stock`, `price` (all required; stock not required for rentals), `location-offer` (checkbox "Location offer"), `rental` (checkbox "Item for rent"), `co2-rating` (select: "" None, `A`–`E`), `brand-id`, `category-id`, `product-image-id` (all required selects; choosing an image shows its credits); `product-submit`; alert "Product saved!" |
| Specifications (edit only) | table `specs-table` (Name, Value, Unit); new row inputs `spec-name` (e.g. Weight), `spec-value` (e.g. 1.5), `spec-unit` (e.g. kg) + `add-spec` ("+"); per spec `delete-spec` (×). Specs save immediately |

## Orders `/admin/orders`

| Page | Locators |
|---|---|
| List | heading "Order"; table Invoice Number, Billing Address, Invoice Date, Status, Total; `order-edit-<id>` ("Edit"); search/pagination; **no Add** |
| Edit `/admin/orders/edit/<id>` | `back`; General Information `invoice-number`, `invoice-date`, `invoice-total` (+ subtotal/discount when discounted); `order-status` (select) + `update-status-submit` ("Update status"); `status-message` (text, shown when status is ON_HOLD or a message exists; 5–50 characters on the server); Billing Address `street`, `postal_code`, `city`, `state`, `country`; Payment Information `payment-method` + details; Products table Quantity, Product, Price, Total |

Order statuses in order: `AWAITING_FULFILLMENT`, `ON_HOLD`, `AWAITING_SHIPMENT`, `SHIPPED`, `COMPLETED`. Options **at or before the current status are disabled**: status only moves forward. A background job also moves orders forward every 10 minutes (bank transfer → ON_HOLD).

## Users `/admin/users`

| Page | Locators |
|---|---|
| List | table Id, Name, Email; `user-edit-<id>`, `user-delete-<id>`; search/pagination |
| Add / Edit | `page-title` "Add User"/"Edit User"; `first-name`, `last-name`, `dob` (**date picker**, type date), `street`, `postal_code`, `city`, `state`, `country` (select, ISO codes), `phone`, `email` (required, email pattern), `enabled` (checkbox), `failed_login_attempts` (number), `password` (**add only**, 6–40 characters); `user-submit` |

Unlocking a locked customer: edit the user, set `failed_login_attempts` to `0`, make sure `enabled` is checked, Save.

## Messages `/admin/messages`

| Page | Locators |
|---|---|
| List | table Name, Subject, Status, Date; `message-details-<id>` ("Details") |
| Detail `/admin/messages/<id>` | `back`; message text with date and sender email; `status` (select NEW → IN_PROGRESS → RESOLVED; earlier statuses disabled; **saves on change**, picking the same status shows "No new status selected."); "Replies" list; reply `message` (textarea) + `reply-submit` ("Reply") |

## Settings `/admin/settings`

Heading `page-title` "Settings". These settings are stored in **this browser's localStorage only** (keys `PAYMENT_ENDPOINT`, `RETRIEVE_GEOLOCATION`, `CO2_SCALE_ENABLED`, `ECO_BADGE_ENABLED`), so they affect only the browser that saved them, not other visitors.

| Setting | Locator | Effect |
|---|---|---|
| Payment endpoint | `payment-endpoint` (text) | The checkout's "Check payment" calls this URL instead of the API's `/payment/check` |
| Retrieve geolocation | `geolocation` (checkbox) | The browser asks for location; near New York, Mumbai, Tokyo, Amsterdam or London, location-offer products get discounted prices |
| Display CO₂ sustainability features | `co2-scale-toggle` (checkbox, default on) | Off hides CO₂ badges, the eco-friendly filter and the CO₂ sort options |
| Display eco-friendly badge | `eco-badge-toggle` (checkbox, default on; only while CO₂ is on) | Shows the green ECO badge on A/B products |
| Postcode lookup mock URL | `postcode-lookup-url` | **Not shown on production** |

Buttons: `settings-submit` ("Save" → "Settings saved!"), `clear-storage` ("Clear storage", removes these keys), `back` → dashboard.

## Reports

| Page | Locators |
|---|---|
| Statistics `/admin/reports/statistics` | `page-title` "Statistics"; 4 tables: Top 10 Best Selling Categories (Category Name, Total Earned), Top 10 Most Purchased Products (Product Name, Amount), Customers By Country (Country, Amount), Total Sales Per Country (Country, Total Earned) |
| Average sales per month / per week | `page-title`; `year` (select **2018–2025 only**: the current year can't be chosen); chart |

Reports count only **COMPLETED** orders.
