# 05 — Shopping Cart

[← Back to index](README.md)

## 1. Overview

The cart holds the items a shopper plans to buy or rent. It is step 1 of checkout and
works for guests and signed-in customers alike.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest | Builds a cart without signing in |
| Customer | Same, and continues to checkout already signed in |

## 3. Cart content ✅

| Column | Meaning |
|---|---|
| Item | Product name |
| Quantity | Editable quantity |
| Price | Unit price |
| Total | Line total |
| (action) | Remove the line |

Footer: **Total** of the whole cart, plus **Continue Shopping** and **Proceed to checkout**.

## 4. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-05-01 | **Line total = quantity × unit price.** | ✅ (2 × $48.41 = $96.82) |
| BR-05-02 | **Cart total = sum of all line totals.** | ✅ |
| BR-05-03 | Adding a product already in the cart increases its quantity instead of adding a new line. | ❓ Expected, confirm |
| BR-05-04 | Changing a quantity in the cart recalculates the line and cart totals at once. | ❓ Expected, confirm |
| BR-05-05 | Removing a line updates the totals and the header cart count. | ❓ Expected, confirm |
| BR-05-06 | A guest can create and keep a cart **without signing in**. | ✅ |
| BR-05-07 | Checkout cannot start with an empty cart. | ❓ Expected, confirm |
| BR-05-08 | The cart total shows **no tax, shipping cost or discount line**. | ✅ (observed) |

## 5. Acceptance criteria

- **AC-05-01** Given 2 × Bolt Cutters at $48.41, when I open the cart, then the line total is $96.82 and the cart total is $96.82.
- **AC-05-02** Given a cart line, when I change the quantity from 2 to 3, then the line total becomes 3 × unit price.
- **AC-05-03** Given a cart with one line, when I remove it, then the cart is empty and the header count disappears or shows 0.
- **AC-05-04** Given an empty cart, when I open checkout, then I cannot proceed.

## 6. Open questions ❓

- Is the guest cart kept when the guest signs in (cart merge)?
- How long is a cart kept?
- Are taxes, shipping costs or discounts ever applied?
- How are rentals shown in the cart (hours instead of quantity)?
