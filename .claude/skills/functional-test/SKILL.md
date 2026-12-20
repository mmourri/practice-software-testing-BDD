---
name: functional-test
description: Use when the user wants functional test scenarios (not detailed test cases) for a Toolshop (practicesoftwaretesting.com) feature or page, such as register, login, cart, checkout, payment, rentals, favorites, contact or an admin page, shown in the terminal as one numbered table. Usage `/functional-test <feature>`, e.g. `/functional-test checkout`, `/functional-test cart discounts`.
---

# Functional test scenarios for Toolshop

Write the **test scenarios** for one feature and show them in the terminal as **one numbered table**. Business logic only, tested through the UI: no API tests, no non-functional tests (performance, security, accessibility, layout).

## Scenario, not test case

| Test scenario (this skill) | Test case (`/test-cases` skill) |
|---|---|
| One user goal or situation: "Guest pays with an invalid card" | One exact check: "CVV with 2 digits is refused" |
| 3-6 high-level steps | Every click and field |
| Test data names the value classes: "CVV 2 and 5 digits; expiry last month" | One value per case |
| 10-25 scenarios per feature | 30-60 cases per feature |

Each scenario may later become several test cases. If the user wants test cases or a Google Sheet, point them to `/test-cases`.

## Arguments

`$ARGUMENTS` is the feature. If it is empty, ask which feature, listing: register, login and account, cart and discounts, checkout and payment, search and filters, rentals, favorites and comparison, contact, orders and invoices, admin.

## Step 1: Load the rules

Read only what the feature needs:

1. Knowledge base `/home/murry/WorkSpace/Claude Agents/practice-software-testing/knowledge-base/`: the feature's document (`README.md` maps features to files), `12-known-gaps-and-test-hints.md`, and the feature's part of `13-backend-api-reference.md` (field limits, server rules, error messages).
2. The frontend-expert skill references `/home/murry/WorkSpace/Claude Agents/practice-software-testing/.claude/skills/frontend-expert/references/`: the page's file and `rules-and-quirks.md` (URLs, buttons, messages, where UI and server disagree).

Don't call the live site or the API to write scenarios.

## Step 2: Choose the scenarios

Cover, in this order, and number them in the same order:

1. **Main success path**, plus each alternative success path (guest vs signed in, each payment method, each role).
2. **Required information missing.**
3. **Invalid values and limits**: one scenario per field group, naming the boundaries in the test data (for example "street 70 and 71 characters"). List every field limit from the KB 13 rule table first, so none is missed.
4. **Business rules**: discounts, quantity limits, lockout, status flows, stock, permissions.
5. **Effects elsewhere**: what the action changes in other pages (account, admin, reports, invoices).
6. **Known issues and silent requirements** from KB 12 and `rules-and-quirks.md`: say the expected behaviour from the requirement, and mark the scenario.

Merge scenarios that would have the same steps and differ only in data. Drop any scenario with no business rule behind it.

## Step 3: Show the table

Print a short heading, then **one markdown table** with every scenario, numbered from `TS-01`:

| # | Title | Description | Steps | Test data | Expected result |
|---|---|---|---|---|---|

Rules for the cells (terminal tables can't hold line breaks):

- **Title:** at most 8 words, says the situation ("Guest pays with an invalid card").
- **Description:** one sentence: what is checked and why it matters.
- **Steps:** numbered inline, `1) ... 2) ... 3) ...`, 3-6 steps, naming pages and buttons (`/checkout`, "Proceed to checkout").
- **Test data:** concrete values or value classes, separated by `;`. Use the demo accounts and products from the frontend-expert skill.
- **Expected result:** the visible outcome, with exact messages in quotes where the sources give them.
- Mark a scenario by starting its title with **⚠** (known issue: the app is expected to differ from the requirement) or **?** (the requirement is silent; the expected result is an assumption).
- Never use `|` inside a cell; write "or" instead.

Example row:

| # | Title | Description | Steps | Test data | Expected result |
|---|---|---|---|---|---|
| TS-07 | Guest pays with an invalid card | Card fields are checked before payment so bad data can't reach the order. | 1) Reach step 4 as a guest 2) Choose Credit Card 3) Fill each invalid value 4) Look at Check payment | Number without hyphens; expiry 11/2026 and 13/2030; CVV 2 and 5 digits; holder "Jane 2" | Each value shows its error ("Invalid card number format.", "CVV must be 3 or 4 digits."...) and Check payment stays disabled |

## Step 4: After the table

Add at most 4 short lines:

- Total: `N scenarios`, and which numbers are ⚠ or ?.
- Sources used (KB document numbers, frontend-expert file).
- Shared-data warning when scenarios place orders, register accounts, send messages or change admin data on the public site.
- Offer: "Want these turned into detailed test cases in a Google Sheet? Run `/test-cases <name> <feature>`."

Write no file unless the user asks. If they ask to save, write `test-scenarios/<feature>-scenarios.md` in the project root with the same table.
