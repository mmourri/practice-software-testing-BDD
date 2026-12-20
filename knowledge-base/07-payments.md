# 07 — Payments

[← Back to index](README.md)

## 1. Overview

Step 4 of checkout. The shopper picks one of **5 payment methods**. Each method asks for
different data and has its own validation rules. This is a simulated payment: no real money moves.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest / Customer | Chooses a method and enters the payment details |

## 3. Payment methods ✅

| # | Method | Data required | Rules shown to the shopper |
|---|---|---|---|
| 1 | **Bank Transfer** | Bank name, account name, account number | Account number exactly as on the bank statement, **no spaces or hyphens** |
| 2 | **Cash on Delivery** | None | Pay when the goods arrive |
| 3 | **Credit Card** | Card number, expiration date, CVV, card holder name | Card number: **16 digits**, format **0000-0000-0000-0000**, hyphens required. CVV: **3 or 4 digits** |
| 4 | **Buy Now Pay Later** | Number of monthly instalments | Choose **3, 6, 9 or 12** monthly instalments |
| 5 | **Gift Card** | Gift card number, validation code | Card number: **16 letters and/or digits**. Validation code: **4 characters** |

## 4. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-07-01 | Exactly **one** payment method per order. | ✅ |
| BR-07-02 | The default option is "Choose your payment method"; the order cannot be confirmed without a choice. | ✅ |
| BR-07-03 | Only the fields for the chosen method are shown and required. | ✅ |
| BR-07-04 | **Bank account number**: digits only, no spaces or hyphens. | ✅ (help text) |
| BR-07-05 | **Credit card number**: 16 digits in groups of 4 separated by hyphens. | ✅ (help text) |
| BR-07-06 | **CVV**: 3 or 4 digits. | ✅ (help text) |
| BR-07-07 | **Expiration date** must not be in the past. | ❓ Expected, confirm |
| BR-07-08 | **Buy Now Pay Later**: only 3, 6, 9 or 12 instalments. | ✅ |
| BR-07-09 | **Gift card**: 16 alphanumeric characters + a 4-character validation code. | ✅ (help text) |
| BR-07-10 | **Cash on Delivery** needs no extra data. | ✅ |

## 5. Acceptance criteria

- **AC-07-01** Given Credit Card, when I enter "1234567812345678" (no hyphens), then an error asks for the format 0000-0000-0000-0000.
- **AC-07-02** Given Credit Card, when I enter CVV "12", then an error is shown (3 or 4 digits required).
- **AC-07-03** Given Credit Card, when I enter an expiry date in the past, then the payment is refused.
- **AC-07-04** Given Bank Transfer, when the account number contains a space or hyphen, then an error is shown.
- **AC-07-05** Given Buy Now Pay Later, when I don't choose instalments, then I cannot confirm.
- **AC-07-06** Given Gift Card, when the validation code is not 4 characters, then an error is shown.
- **AC-07-07** Given Cash on Delivery, when I confirm, then the order is placed with no further data.

## 6. Test data ideas (boundaries)

| Field | Valid | Invalid |
|---|---|---|
| Card number | 1111-2222-3333-4444 | 1111222233334444, 1111-2222-3333-444, letters |
| CVV | 123, 1234 | 12, 12345, abc |
| Expiry | a future month | last month, invalid month 13 |
| Gift card number | ABCD1234EFGH5678 | 15 or 17 characters, symbols |
| Validation code | AB12 | 3 or 5 characters |
| Account number | 123456789 | 1234 5678, 1234-5678 |

## 7. Open questions ❓

- Is there an extra cost or interest for Buy Now Pay Later? Minimum order amount?
- Is there a cash-on-delivery fee or an upper limit?
- Is a gift card balance checked, and what happens if it doesn't cover the total?
- Is the card holder name checked against anything?
- Expiry date format (MM/YYYY?) is not stated on screen.
