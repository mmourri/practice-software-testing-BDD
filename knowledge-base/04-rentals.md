# 04 — Rentals

[← Back to index](README.md)

## 1. Overview

Besides selling tools, the shop **rents heavy construction machines by the hour**.
Rentals have their own section in the top menu and their own pricing model.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest / Customer | Views rental machines and adds a rental to the cart |
| Administrator | Maintains rental products |

## 3. Rental offer ✅

| Machine | Price per hour | Typical use (from description) |
|---|---|---|
| **Excavator** | $136.50 | Foundation digging, trenching, utility installation, earthmoving |
| **Bulldozer** | $147.50 | Grading, site clearing, land levelling, earthmoving |
| **Crane** | $153.50 | Lifting and placing heavy loads, steel erection, precast concrete |

Descriptions mention **optional add-ons** (for example GPS rough-grading guidance for the
bulldozer) and **attachments** (buckets, grading blades, hydraulic breakers for the excavator).

## 4. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-04-01 | Rental products are priced **per hour**. | ✅ |
| BR-04-02 | The product page shows the hourly price and a **running total**: "$136.50 per hour / (Total $136.50)". | ✅ |
| BR-04-03 | **Rental total = hourly price × number of hours.** | ❓ Implied by "Total", confirm |
| BR-04-04 | The rental product page does **not** show the normal quantity selector. | ✅ |
| BR-04-05 | Rental products are kept apart from normal products (own section and flag). | ✅ |
| BR-04-06 | The minimum rental is **1 hour** (the total starts equal to 1 hour). | ❓ Implied, confirm |

## 5. Acceptance criteria

- **AC-04-01** Given the Rentals page, when it loads, then Excavator, Bulldozer and Crane are shown with descriptions.
- **AC-04-02** Given the Excavator page, when it loads, then the price shows "$136.50 per hour" and a total.
- **AC-04-03** Given a rental period of N hours, when the total is calculated, then total = N × hourly price.

## 6. Open questions ❓

- How does the customer choose the **number of hours**? No clear control was found during the scan.
- Maximum rental duration? Daily or weekly rates?
- Are add-ons (GPS guidance, attachments) bookable and priced?
- Is there a deposit, delivery, or an operator option?
- Is availability checked (machine already rented)?
- The **Excavator is in category "Drill"**: probably a data error.
