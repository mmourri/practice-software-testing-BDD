# 02 — Product Discovery (Search, Filter, Sort, Pagination)

[← Back to index](README.md)

## 1. Overview

Product discovery covers how a shopper finds products on the home page and the category pages:
text search, filters by category, brand, price and sustainability, sorting, and page navigation.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest / Customer | Uses every discovery feature. No sign-in needed. |

## 3. Features ✅

| Feature | Description |
|---|---|
| **Search** | Free-text search on the product name |
| **Filter by category** | Check one or more main categories or sub-categories |
| **Filter by brand** | Check one or more brands |
| **Price range** | Two-handle slider. Default **$0 to $200**; the upper limit can go to **$1,100** |
| **Sustainability** | Checkbox "Show only eco-friendly products" |
| **Sort** | See the options below |
| **Pagination** | 9 products per page, with «, page numbers and » |
| **Category pages** | Menu links to Hand Tools, Power Tools, Other, Special Tools, Rentals |

### 3.1 Sort options ✅

1. Name (A – Z)
2. Name (Z – A)
3. Price (High – Low)
4. Price (Low – High)
5. CO₂ Rating (A – E)
6. CO₂ Rating (E – A)

## 4. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-02-01 | All filters **combine** (AND logic between filter types): category + brand + price + eco + search. | ✅ (feature present) |
| BR-02-02 | Selecting several values in the **same** filter type (for example 2 brands) widens the result (OR logic). | ❓ Expected, confirm |
| BR-02-03 | Sorting applies to the **filtered** result set, across all pages, not only the current page. | ❓ Expected, confirm |
| BR-02-04 | Pagination reflects the **filtered** total (for example 12 results = 2 pages). | ❓ Expected, confirm |
| BR-02-05 | The price filter includes products whose price is **on the boundary** (for example exactly $200). | ❓ Confirm inclusive bounds |
| BR-02-06 | The eco-friendly filter shows **only** products flagged eco-friendly. | ✅ (feature present) |
| BR-02-07 | Searching shows a clear result count or a "no results" message. | ❓ Confirm wording |
| BR-02-08 | CO₂ sort A–E puts the best (A) products first. | ✅ (option present) |

## 5. Acceptance criteria

- **AC-02-01** Given the home page, when I sort by "Price (Low – High)", then each product's price is greater than or equal to the previous one, across all pages.
- **AC-02-02** Given I select the brand "ForgeFlex Tools", when the list refreshes, then only ForgeFlex Tools products are shown.
- **AC-02-03** Given I check "Show only eco-friendly products", when the list refreshes, then every product shown is eco-friendly.
- **AC-02-04** Given I set the price range to $10–$20, when the list refreshes, then every price is between $10 and $20.
- **AC-02-05** Given I search for "pliers", when results show, then every product name contains "pliers" (case-insensitive).
- **AC-02-06** Given a search with no match, when results show, then a "no products found" message is displayed.

## 6. Open questions ❓

- The default price slider ends at **$200**, but rentals cost $136.50–$153.50 per hour and some products may cost more. Are higher-priced items hidden by default?
- Does search also look in descriptions, or only in names?
- Does a filter reset the page back to page 1?
