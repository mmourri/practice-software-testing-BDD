---
name: update-knowledge-base
description: Use when the Toolshop (practicesoftwaretesting.com) knowledge base in this project must be brought up to date with recent code changes, or when the user runs /update-knowledge-base with an optional number of days (default 7) and an optional owner/repo. Scans PRs merged or closed in that window with the gh CLI and updates, extends or creates knowledge-base documents.
argument-hint: "[days=7] [owner/repo=testsmith-io/practice-software-testing]"
---

# Update Knowledge Base

Bring `/home/murry/WorkSpace/Claude Agents/practice-software-testing/knowledge-base/` up to date with
the pull requests merged into the Toolshop source repo in the last N days.

- **Arguments** (`$ARGUMENTS`): `[days] [owner/repo]`.
  - `days`: how many days to look back. Empty, not a whole number, or 0 → **7**.
  - `owner/repo`: default **`testsmith-io/practice-software-testing`** (the code the knowledge base was built from).
- **Data source:** the `gh` CLI only. No web scraping, no git clone.
- **Source of truth:** the merged code. The knowledge base describes what the code does **now**.
- **Scope:** the knowledge base describes **version 5 (`sprint5/`)**, the hosted shop.

## Step 1: Work out the window

```bash
set -- $ARGUMENTS
DAYS="${1:-7}"; [[ "$DAYS" =~ ^[0-9]+$ ]] && [ "$DAYS" -gt 0 ] || DAYS=7
REPO="${2:-testsmith-io/practice-software-testing}"
SINCE=$(date -u -d "-$DAYS days" +%Y-%m-%d)
KB="/home/murry/WorkSpace/Claude Agents/practice-software-testing/knowledge-base"
BASE=$(gh repo view "$REPO" --json defaultBranchRef --jq .defaultBranchRef.name)
echo "repo=$REPO base=$BASE since=$SINCE ($DAYS days)"
```

If `gh repo view` fails, stop and tell the user (`gh auth status`, wrong repo name).

## Step 2: List the PRs

```bash
# Merged into the default branch: these changed the code, so process them.
gh pr list -R "$REPO" --state merged --base "$BASE" --search "merged:>=$SINCE" --limit 200 \
  --json number,title,mergedAt,author,url,labels \
  --jq 'sort_by(.mergedAt)[] | "\(.number)\t\(.mergedAt[0:10])\t\(.author.login)\t\(.title)"'

# Closed without merge: no code changed. List them in the report only.
gh pr list -R "$REPO" --state closed --search "closed:>=$SINCE is:unmerged" --limit 200 \
  --json number,title,closedAt,url --jq '.[] | "\(.number)\t\(.closedAt[0:10])\t\(.title)"'
```

- PRs merged into another base branch don't count. Name them in the report.
- Read `$KB/CHANGELOG.md` if it exists. **Skip every PR it already lists**, so a re-run never applies a PR twice.
- If there are no PRs left to process, report "Knowledge base already up to date for the last N days" and stop.

## Step 3: Understand each PR (oldest merge first)

```bash
gh pr view <N> -R "$REPO" --json title,body,files,mergeCommit,mergedAt,url
gh pr diff <N> -R "$REPO" --name-only
gh pr diff <N> -R "$REPO"            # for a large diff, read it file by file
# A whole file as it is after the merge, when the diff lacks context:
gh api "repos/$REPO/contents/<path>?ref=<mergeCommit.oid>" --jq .content | base64 -d
```

Map each changed file to the knowledge base:

| Changed path | Where it lands in the knowledge base |
|---|---|
| `sprint5/API/routes/api.php` | New, renamed or removed endpoints → `13-backend-api-reference.md` (endpoint summary + endpoint reference of that Part) |
| `sprint5/API/app/Http/Controllers/<X>Controller.php` | `@OA\…` annotations → the endpoint's section in 13; middleware → its **Access** line; logic → that Part's backend rules. Controller → Part: see the table below |
| `sprint5/API/app/Http/Requests/**` | Validation → request body fields in 13, and the business rule (BR) in the matching business document |
| `sprint5/API/app/Services/**`, `Models/**`, `Rules/**` | Pricing, discounts, limits, lifecycle → backend rules in 13 and the business documents 04–09 |
| `sprint5/API/app/Jobs/**`, `app/Console/**`, `routes/console.php` | Background jobs and schedule → 13 Part 0 (jobs and schedule) and Part 8 |
| `sprint5/API/database/migrations/**` | Tables and columns → 13 "Database tables" and "When these tables are written" of that Part, and Part 0 database overview |
| `sprint5/API/database/seeders/**` | Catalog, rental or demo-account data → 01, 04, README demo accounts |
| `sprint5/UI/src/app/products/**` | 01, 02, 03, 04 |
| `sprint5/UI/src/app/checkout/**` | 05, 06, 07 |
| `sprint5/UI/src/app/auth/**`, `account/**` | 08 |
| `sprint5/UI/src/app/contact/**` | 09 |
| `sprint5/UI/src/app/admin/**` | 10 |
| `sprint5/UI/src/app/header/**`, `footer/**`, `chat-widget/**`, `privacy/**`, `live-activity-widget/**`, `app-routing.module.ts` | 11 (navigation, site-wide) |
| `sprint5/UI/src/assets/i18n/*.json` | On-screen messages quoted in any document; a new language → 11 |
| `_user-stories/**`, `docs/**` | Stated requirements → the matching business document; a conflict with the code → 12 |
| `tests/**`, `sprint5/API/tests/**`, `sprint5/API/pacts/**`, `*.spec.ts` | Usually no edit. Use them to confirm what the code is meant to do |
| `sprint1`–`sprint4`, `sprint5-with-bugs`, `sprint5-holtesting`, `sprint5-performance` | Out of scope: no edit. Name them in the report. Only touch README "Hosted versions" if a version's feature list changes |
| Docker, CI, `.github/**`, dependencies, lock files, formatting | No knowledge-base impact |

Controller → Part in `13-backend-api-reference.md`:

| Controllers | Part |
|---|---|
| Brand, Category, Image, Product, ProductSpec | 1 Catalog |
| Cart | 2 Cart |
| Invoice, Payment | 3 Orders, Invoices & Payments |
| User, TOTP, SocialConnect | 4 Users & Authentication |
| Favorite | 5 Favorites |
| Contact | 6 Contact Messages |
| Report, Stream | 7 Reports & Live Sales |
| Postcode, anything system-wide | 8 System & Utilities |

For every PR, write one line on its **business meaning**: what changed for a customer, an admin or a rule, not the code mechanics. Then **compare it with what the knowledge base already says** (`grep -n -i` for the endpoint, field, message or rule). Then pick exactly one outcome:

| The PR… | Do this |
|---|---|
| Adds a feature or rule | Add a new section or rule to the right document |
| Changes or replaces existing logic | Rewrite the existing text so it describes **only** the new behaviour. The old behaviour goes in CHANGELOG.md, not in the document |
| Removes a feature | Delete its section and fix every reference to it |
| Adds a domain no document covers | Create a new document (see Step 4.4) |
| Resolves or creates a contradiction | Update 12 (G-xx finding / Q-xx question) |
| Is already described correctly | No edit. Outcome "Already documented" |
| Has no business or API meaning | No edit. Outcome "No KB impact" |

## Step 4: Edit the knowledge base

1. Read `$KB/README.md` first. Find the sections with `grep -n '^#' <file>` and read each one before editing it.
2. Make **targeted edits** with the Edit tool. Never rewrite a whole file. Keep the document's structure, tables and tone.
3. Follow the conventions:
   - **Business documents 01–11:** rules `BR-xx-nn`, acceptance criteria `AC-xx-nn` (Given / When / Then), open questions at the end. New IDs take the next free number in that document; never renumber existing IDs.
   - **Status labels:** a rule taken from server code → 🔧 **Backend-confirmed**; from UI code or user stories only → 📄 **Documented**; unclear → ❓ **Open**. Use ✅ **Verified** only if you checked it on the live site. Add `(PR #N)` after the label.
   - **`13-backend-api-reference.md`:** backend rules `API-xx-nn`, spec-vs-code notes `D-xx-nn`, access icons 🌐 Public / 🔑 signed-in user / 🛡️ admin. A new endpoint gets a row in that Part's endpoint summary and a `##### \`METHOD /path\`` section in that Part's endpoint reference, in the same layout as its neighbours (description, Access, Parameters, Request body, Responses, Response 200 fields).
   - **`12-known-gaps-and-test-hints.md`:** new findings get the next `G-nn`, new questions the next `Q-nn`. If a PR resolves one, write `**Resolved (PR #N):** …` in its row. If a PR answers a question, write `**Answered (PR #N):** …`.
4. **A new document** is a single file `NN-<kebab-name>.md` directly in `$KB/` (next free number, never a subfolder). It follows the business-document layout: back link to README, Overview, Actors, Business rules, Acceptance criteria, Open questions. Add it to the README index table.
5. Keep the cross-links in step: a business rule that changes in 13 must match its BR in the business document, and the reverse.
6. Never invent behaviour. If the diff is ambiguous, read the whole file at the merge commit. If it is still unclear, add a `Q-nn` to 12 instead of guessing.

## Step 5: Record the sync

Append to `$KB/CHANGELOG.md`. If it doesn't exist, create it with the heading `# Knowledge Base Changelog` and add it to the README index table.

```markdown
## Sync YYYY-MM-DD: last N days (since YYYY-MM-DD), repo owner/repo
| PR | Merged | Title | Outcome | Documents updated |
|---|---|---|---|---|
| [#865](https://github.com/testsmith-io/practice-software-testing/pull/865) | 2026-12-14 | docs: add 403 response to DELETE /brands/{brandId} | Already documented | – |
```

Every merged PR in the window gets one row, including "Already documented" and "No KB impact" ones. A replaced rule's old wording goes in the Outcome cell, for example `Changed: lockout 3 → 5 attempts`.

## Step 6: Check the links

```bash
python3 -I "/home/murry/WorkSpace/Claude Agents/practice-software-testing/.claude/skills/update-knowledge-base/scripts/check_links.py" "$KB"
```

It must print `broken: 0`. Fix any broken link or section link before reporting.

## Step 7: Report in the terminal

Keep it short and use tables:

1. **Window:** repo, N days (since date), and counts: merged, closed without merge, skipped because CHANGELOG.md already lists them.
2. **Changes applied:** PR → business change → document and section updated or created.
3. **No edit needed:** PRs that were already documented, had no KB impact, or were out of scope, each with the reason.
4. **Needs attention:** ambiguities and the questions or findings added to 12.
5. **Closed without merge:** a list only.
