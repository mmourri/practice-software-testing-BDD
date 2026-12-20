# 01 — Product Catalog

[← Back to index](README.md)

## 1. Overview

The catalog is the list of everything the shop sells or rents: hand tools, power tools,
workshop gear and heavy machines. Every product belongs to one category and one brand,
and carries business information about price, stock and environmental impact.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest / Customer | Views the catalog |
| Administrator | Maintains products, categories and brands (see [10-administration.md](10-administration.md)) |

## 3. Catalog size and structure ✅

- **50 products** in total.
- Shown **9 products per page**, so **6 pages** without filters.

### 3.1 Category tree (2 levels) ✅

| Main category | Sub-categories |
|---|---|
| **Hand Tools** | Hammer, Hand Saw, Wrench, Screwdriver, Pliers, Chisels, Measures |
| **Power Tools** | Grinder, Sander, Saw, Drill |
| **Other** | Tool Belts, Storage Solutions, Workbench, Safety Gear, Fasteners |

Also in the top menu:

- **Special Tools**: its own landing page.
- **Rentals**: hourly machine rentals (see [04-rentals.md](04-rentals.md)).

### 3.2 Brands ✅

| Brand |
|---|
| ForgeFlex Tools |
| MightyCraft Hardware |

## 4. Product attributes ✅

| Attribute | Business meaning | Example |
|---|---|---|
| Name | Display name | Bolt Cutters |
| Description | Long marketing text | "Heavy-duty bolt cutters engineered to…" |
| Price | US dollars, 2 decimals | $48.41 |
| Category | Exactly one sub-category | Pliers |
| Brand | Exactly one brand | MightyCraft Hardware |
| In stock | Whether the product can be bought now | Yes / No |
| CO₂ rating | Environmental impact grade **A (best) to E (worst)** | D |
| Eco-friendly | Marks a sustainable product | Yes / No |
| Location offer | Product is part of a location-based offer | Yes / No |
| Rental | Product is rented per hour, not sold | Yes / No |
| Specifications | Key / value table | Material: Hardened Steel, Warranty: 3 years |
| Image | Product photo with photographer credit | — |

## 5. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-01-01 | Every product belongs to exactly **one category** and **one brand**. | ✅ |
| BR-01-02 | Prices are shown in **US dollars** with **2 decimals**. | ✅ |
| BR-01-03 | A product that is not in stock shows the label **"Out of stock"** on the product list. | ✅ |
| BR-01-04 | Every product has a **CO₂ rating from A to E**, shown as a scale on the product page. | ✅ |
| BR-01-05 | Products can be flagged **eco-friendly**; this flag drives a dedicated filter. | ✅ |
| BR-01-06 | Rental products are priced **per hour** and are shown in the Rentals section. | ✅ |
| BR-01-07 | Specifications may include a **warranty period**, which links to the Warranty subject in customer service. | ✅ |
| BR-01-08 | Categories have **two levels**: a main category and its sub-categories. | ✅ |

## 6. Acceptance criteria

- **AC-01-01** Given a product is out of stock, when it appears on the product list, then the label "Out of stock" is shown with its price.
- **AC-01-02** Given any product, when its page opens, then its category, brand, price, CO₂ scale, description and specifications are shown.
- **AC-01-03** Given the catalog without filters, when the list loads, then 9 products are shown per page across 6 pages.

## 7. Open questions ❓

- Can an out-of-stock product still be added to the cart? (Business rule not stated.)
- What does a "location offer" mean for the customer (price, availability, region)? Not explained on the site.
- How is the CO₂ rating decided, and who sets it?
- A sub-category **"Power Tools Test2"** appears on the home page. It looks like leftover test data.
- The **Excavator** rental is listed under category **"Drill"**: a probable data error.

See [12-known-gaps-and-test-hints.md](12-known-gaps-and-test-hints.md).
