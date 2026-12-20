---
name: test-cases
description: Use when the user wants functional test cases (business logic only, no API or non-functional tests) for a Toolshop (practicesoftwaretesting.com) feature or page, such as register, login, cart, checkout, payment, favorites, contact or an admin page, saved as a styled Google Sheet in the pst-test-cases Drive folder. Usage `/test-cases <test-case-name> <feature> [--local]`, e.g. `/test-cases register-test-cases register`, `/test-cases checkout-cases guest checkout`.
argument-hint: "<test-case-name> <feature> [--local]"
---

# Test cases: functional test design for Toolshop

Write the functional test cases a senior QA would write for one Toolshop feature: business rules, boundaries and their effects on other features. Plan the coverage with the user first. Nothing is written until they approve the plan.

## Arguments

Input: `$ARGUMENTS`

| Variable | Taken from | Example | If missing |
|---|---|---|---|
| `TEST_CASE_NAME` | The **first word** | `register-test-cases` | Ask for it and stop |
| `FEATURE` | Everything after the first word, minus `--local` | `register`, `guest checkout` | Ask for it and stop |
| `DESTINATION` | `--local` anywhere → local file; otherwise Google Sheet | | Google Sheet |

`TEST_CASE_NAME` is the sheet title exactly as given: no suffix, no case change. With only one word, it isn't clear whether it is the name or the feature: ask for both and stop.

## Scope

- **In:** business logic a customer or admin sees in the UI: happy paths, required fields, validation boundaries, business rules (limits, discounts, statuses, lockout) and effects on other features.
- **Out unless asked:** API tests, performance, security, accessibility, visual layout.

## Step 1: Load the rules

Project root: `/home/murry/WorkSpace/Claude Agents/practice-software-testing/`.

1. `knowledge-base/README.md`, then `grep -n -i` the feature's terms across `knowledge-base/` and read the matching sections. Always read `12-known-gaps-and-test-hints.md`.
2. `13-backend-api-reference.md` only for server limits, check order and exact error messages. Don't write API cases from it.
3. The `frontend-expert` skill's reference file for the page (`.claude/skills/frontend-expert/references/*.md`): URL, field labels, locators, on-screen messages, conditions, and `rules-and-quirks.md` for UI/server disagreements.
4. For exact messages or validators not in those files, read the page source: `gh api -H "Accept: application/vnd.github.raw" repos/testsmith-io/practice-software-testing/contents/sprint5/UI/src/app/<path>`, and English texts in `sprint5/UI/src/assets/i18n/en.json`.
5. Read-only GET calls to `https://api.practicesoftwaretesting.com` are fine for real test data (for example `/postcode-lookup`, `/products?search=`). Never POST, PUT or DELETE: the site is shared.

Never invent a rule. If the sources don't state it, raise it as a question in Step 3, or mark the case's Source as `Assumption: <what is silent>`.

## Step 2: Design the coverage

| Technique | Cases |
|---|---|
| Happy path | One per meaningful variant |
| Required fields | One per required field, left empty, plus the empty form |
| Boundary values | min−1, min, max, max+1 for every length, count, age, quantity or amount limit, including server-only limits |
| Equivalence classes | One invalid example per kind of invalid input |
| Business rules | Each rule both ways (applies / doesn't apply) |
| Cross-feature effects | What the feature changes elsewhere (account, cart total, invoice, status) |
| UI vs server conflicts | One case per gap from KB 12 or `rules-and-quirks.md` |

- **List every field's limits first.** Go through every row of the feature's KB 13 rule table and the page's UI validators. Write down each field's length, format and allowed-character rules, then check that each one has a boundary case. Server-only limits on less obvious fields (street, house number, city, state, total email length) are easy to miss.
- **Count boundary data** and write the count next to it: `AAAA…A (41 characters)`. A value meant to be valid must pass every rule, not only the one under test.
- **Dates relative to today** (ages, expiry): give the example date and say "for a run on <today>; use today minus N years".
- **Shared site:** cases that create data (accounts, orders, messages) use a unique email or name with a timestamp, and the Test data tab says so.

## Step 3: Propose a plan and stop

```
## <FEATURE>: test case plan
**File:** <TEST_CASE_NAME>
**Destination:** Google Sheet in pst-test-cases / local test-cases/<TEST_CASE_NAME>.md

| # | Group | What we check | Approx. cases |

### UI vs requirement conflicts
| # | Rule | Requirement / help text | App does | KB ref |

**Default:** the expected result follows the requirement; the app's behaviour goes in "Known issue".

### Questions
(numbered, each with the default you propose, so "defaults" answers them all)
```

Wait for approval. Don't write anything before it.

## Step 4: Write the cases

Build the rows with a Python script in the scratchpad that prints JSON (`{"cases": [...], "testdata": [...]}`); it avoids typing mistakes and lets you check counts. Columns, in this order:

`ID · Group · Title · Preconditions · Test data · Steps · Expected result · Priority · Source · Known issue · Status`

- **ID:** a 3-letter prefix plus a number: `REG-001`, `LOG-001`, `CHK-001`.
- **Group:** a letter and a name, `C. Names`. Letters A to L get their own colour.
- **Test data:** only what differs from the default data on the Test data tab.
- **Steps:** numbered, `\n` between steps.
- **Expected result:** the exact on-screen message in quotes plus the business outcome ("No account is created").
- **Priority:** High (money, access, core flow), Medium, Low.
- **Source:** KB doc and section, e.g. `KB 08 (BR-08-09); KB 13 (4.3.1)`, or `frontend-expert (register)`.
- **Known issue:** only when the app is known to behave differently: gap ID and what the app does.
- **Status:** `Not run`.
- Start a value with `'` only when it **begins** with `+`, `=` or `-`. Check the first character exists first: in Python `""[:1] in "+=-"` is `True`.

Before writing, check: total count, count per group, no empty ID / title / steps / expected result, and which rows have a known issue.

Test data tab columns: `Field · Default valid value · Rule`, plus a last row noting that successful cases create real data on the shared site.

## Step 5: Publish

**Google Sheet (default).** Load `anthropic-skills:google-workspace` and read its `references/sheets.md` first.

1. Drive `create_file`: `title: <TEST_CASE_NAME>`, `contentMimeType: application/vnd.google-apps.spreadsheet`, `parentId: 1GKAXh2YtWzwzgCyUhML_vwIh6G5DLGrO` (folder `pst-test-cases`). If that ID fails, search `title contains 'pst-test-cases'` with a folder `mimeType` and confirm with the user. Never use `ship-app-testcases`: that folder is for another app.
2. Build the styling requests and send them as the `requests` of one `update_spreadsheet` call:

   ```bash
   python3 -I <this skill>/scripts/style_requests.py --tab-title <short feature name, e.g. Register> --test-data-rows <Test data rows without header>
   ```

   | Row | Content | Style |
   |---|---|---|
   | 1 | Title, merged A:K | White bold 16 pt on navy `#1F3864` |
   | 2 | Total, Pass, Fail, Blocked, Not run (formulas) | Pale blue bar, counts in status colours |
   | 3 | Column headers | White bold on blue `#2F5597` |
   | 4+ | Cases | Striped rows, a colour per Group letter, Priority (High red, Medium orange, Low green), Status dropdown (Pass green, Fail red, Blocked amber, Not run grey), Known issue in dark red italic on `#FFF2CC` |

   It also adds the Test data tab (cells set to text, so `0612345678` keeps its zero), frozen rows, tab colours, widths, borders and a filter. `--existing` restyles an old sheet whose header is in row 1.
3. Write the content:
   - `update_formulas` on `'<tab>'!A1:J2`: row 1 `<Feature>: functional test cases (Toolshop, practicesoftwaretesting.com)`; row 2 `Total`, `=COUNTA($A$4:$A)`, `Pass`, `=COUNTIF($K$4:$K,"Pass")`, `Fail`, `=COUNTIF($K$4:$K,"Fail")`, `Blocked`, `=COUNTIF($K$4:$K,"Blocked")`, `Not run`, `=COUNTIF($K$4:$K,"Not run")`.
   - `update_values` with the header row at `A3` and the cases from `A4`. Over about 35 rows, write in batches of about 33 rows (`A3`, then `A37`, …) so each call stays small; print each batch from the scratchpad JSON and copy it exactly.
   - `update_values` on `'Test data'!A1`.
4. Verify with `get_values` on both tabs: row 2 Total equals the case count, every row has an ID and expected result, known-issue rows are filled, leading zeros kept.

**Faster route for several sheets.** Instead of steps 1-2, Drive `copy_file` an existing styled sheet in the folder (for example `register-test-cases`, ID `1wq5-aOd8rRRZZrMcQ03TsRKTEms-5AODIM3sWcf1wgw`) with the new title and `parentId`. The copy keeps every colour rule, filter, banding and the summary formulas. Then `batch_clear_values` on `<old tab>!A4:K500` and `'Test data'!A1:C50`, rename tab 0 and set A1 with one `update_spreadsheet` (`updateSheetProperties` + `updateCells`), and write the rows from `A4` as in step 3.

**Local (`--local`).** Write `test-cases/<TEST_CASE_NAME>.md` in the project root: one markdown table per group and a Test data table. Read it back.

## Step 6: Report

Keep it short:
- The sheet name as a link, and that it is in `pst-test-cases`
- A table: group and number of cases
- Cases expected to fail because of known issues (ID and one line each)
- Cases whose expected result is an assumption because the requirement is silent
- That successful cases create real data on the shared public site
