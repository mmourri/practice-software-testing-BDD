---
name: test-executor
description: Use when the user wants to execute (run) Toolshop (practicesoftwaretesting.com) test scenarios in a real browser, such as the numbered TS-xx scenarios printed by /functional-test, and get a pass/fail table with screenshots. Usage `/test-executor [all | <feature> | TS-01,TS-05] [--allow-writes]`.
---

# Test executor: run Toolshop scenarios in the browser

Runs the test scenarios (the `TS-xx` table from `/functional-test`) on the live site with Playwright, follows each scenario's steps, takes a screenshot after every step, and ends with a **Pass / Fail table for every scenario**.

- Screenshots: `/tmp/test-executor/<YYYYMMDD-HHMMSS>/<TS-xx-title>/NN-<step>.png`, one folder per scenario; a failing step is saved as `NN-FAIL-<step>.png`.
- Results file: `/tmp/test-executor/<run>/results.json`.
- Runner: `scripts/runner.js` (fresh browser context per scenario, 120 s limit each).
- Saved scenario scripts: `scenarios/toolshop-scenarios.js` holds TS-01 to TS-80 as printed by `/functional-test` on 2026-12-20.

## Arguments

`$ARGUMENTS`: `all` (default), a feature name (`checkout`, `cart`...), or a list of ids `TS-22,TS-31`. Add `--allow-writes` only after the user approved writes (see Shared data).

## Step 1: Get the scenarios

1. Use the `TS-xx` table printed earlier in this conversation, or `test-scenarios/<feature>-scenarios.md` in the project root if it exists.
2. If neither exists, run `/functional-test <feature>` first and use its table.
3. If the saved file `scenarios/toolshop-scenarios.js` already scripts the same ids and steps, reuse it. Otherwise write a new scenarios file in the scratchpad.

## Step 2: Script each scenario

One entry per scenario, **same id, title and steps as the table**:

```js
module.exports = [
  { id: 'TS-34', title: 'Only one Thor Hammer', writes: false,
    run: async (t) => {
      const { page, expect, toast } = t;
      await t.step('Open Thor Hammer', async () => {
        await page.goto('/');
        await page.getByTestId('search-query').fill('Thor');
        await page.getByTestId('search-submit').click();
        await page.getByTestId('product-name').filter({ hasText: 'Thor Hammer' }).click();
      });
      await t.step('Add 1', async () => {
        await page.getByTestId('add-to-cart').click();
        await expect(toast).toContainText('Product added to shopping cart.');
      });
      await t.step('Add again is refused', async () => {
        await page.getByTestId('add-to-cart').click();
        await expect(toast).toContainText('You can only have one Thor Hammer in the cart.');
      });
    } },
];
```

- One `t.step(name, fn)` per scenario step; each ends with an `expect` that checks the scenario's expected result. A step that throws marks the scenario **Fail**.
- Locators and messages come from the frontend-expert skill (`.claude/skills/frontend-expert/`): `data-test` first, products by name, never hard-coded ids.
- Helpers on `t`: `page`, `ctx`, `expect`, `toast`, `step`, `shot(name)`, `login(email, password)`, `note(text)` (added to the result detail), `skip(reason)` (marks **Skipped**, for a scenario that can't run now, such as waiting 10 minutes for an order status).
- Set `writes: true` on every scenario that creates or changes shared data: registering, placing an order (clicking Confirm), sending a message, adding favorites, sign-in attempts that can lock an account, and any admin Save, Delete or status change. Optional `context` sets browser options (for example `{ geolocation: {...}, permissions: ['geolocation'] }`).
- For ⚠ scenarios, assert the **requirement**, so a known issue shows as **Fail** with the reason; for ? scenarios, assert the stated assumption and say so with `t.note`.

## Shared data

The site is public and shared. Before a run that includes `writes: true` scenarios, list them and ask the user once; add `--allow-writes` only after a yes. Without it the runner marks them **Skipped**. Never script deletes of records the test didn't create, and never use wrong passwords on the shared demo accounts (`customer@…`, `customer2@…`): use fresh accounts.

## Step 3: Run

```bash
node "<this skill>/scripts/runner.js" --scenarios <file.js> [--only TS-22,TS-31] [--allow-writes]
```

Run it in the background for more than about 20 scenarios. It prints one line per scenario and the totals, and writes `results.json`.

## Step 4: Report

Print one table with **every scenario that was asked for**, in order:

| # | Title | Result | Details | Screenshots |
|---|---|---|---|---|
| TS-34 | Only one Thor Hammer | ✅ Pass | | `/tmp/test-executor/<run>/TS-34-only-one-thor-hammer/` |
| TS-26 | ⚠ Price range filter | ❌ Fail | Step "...": expected ... | `.../TS-26-price-range-filter/` |
| TS-45 | Guest checkout end to end | ⏭ Skipped | Changes shared data | |

Then: totals (Pass, Fail, Skipped), the run folder, and for each **Fail** one line saying whether it is a known issue (⚠ in the scenario table), a real defect, or a script problem (wrong locator or timing). Check a failure's `NN-FAIL-*.png` before calling it a defect, and fix and rerun script problems with `--only`.
