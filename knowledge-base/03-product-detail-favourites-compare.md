# 03 — Product Detail, Favourites & Compare

[← Back to index](README.md)

## 1. Overview

The product detail page is where a shopper decides to buy. It shows the full product
information and offers 3 actions: **add to cart**, **add to favourites** and **compare**.
It also suggests related products.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest | Views details, adds to cart, compares. **Cannot** use favourites. |
| Customer | All of the above, plus favourites. |

## 3. Page content ✅

- Name, category, brand
- Price (rentals: "per hour / (Total $X)")
- CO₂ rating scale A–E
- Description
- **Quantity selector** with − and + buttons, starting at **1**
- Buttons: **Add to cart**, **Add to favourites**, **Compare**
- **Specifications** table (material, length, weight, warranty …)
- **Related products** with "More information" links

## 4. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-03-01 | The quantity starts at **1** and can be changed with + / − or typed. | ✅ |
| BR-03-02 | Adding to cart shows the message **"Product added to shopping cart."** and updates the cart count in the header. | ✅ |
| BR-03-03 | The cart count in the header shows the **total number of items** (quantities summed), not the number of different products. | ✅ (2 × Bolt Cutters → badge "2") |
| BR-03-04 | **Favourites need a signed-in customer.** A guest gets **"Unauthorized, can not add product to your favorite list."** | ✅ |
| BR-03-05 | Related products come from the **same category** as the viewed product. | ✅ (Bolt Cutters → other Pliers) |
| BR-03-06 | Any product can be added to a **comparison** list. | ✅ (button present) |
| BR-03-07 | The quantity cannot go below **1**. | ❓ Expected, confirm |
| BR-03-08 | A product already in favourites cannot be added twice. | ❓ Expected, confirm |
| BR-03-09 | An out-of-stock product cannot be added to the cart. | ❓ Not stated |

## 5. Flows

### 5.1 Add to cart
1. Open a product.
2. Set the quantity.
3. Click **Add to cart**.
4. The confirmation message shows, and the header cart count increases by the quantity.

### 5.2 Add to favourites
1. Sign in as a customer.
2. Open a product and click **Add to favourites**.
3. The product appears in the account's **Favourites** list (see [08-customer-accounts-and-security.md](08-customer-accounts-and-security.md)).

## 6. Acceptance criteria

- **AC-03-01** Given a guest on a product page, when they click "Add to favourites", then the message "Unauthorized, can not add product to your favorite list." is shown and nothing is saved.
- **AC-03-02** Given quantity 2, when I click "Add to cart", then the cart shows that product with quantity 2.
- **AC-03-03** Given a product in category "Pliers", when the page loads, then the related products are all from "Pliers".

## 7. Open questions ❓

- Maximum quantity per product? Does it depend on stock?
- How many products can be compared at once, and which attributes are compared?
- Should the favourites button be hidden for guests instead of showing an error?
