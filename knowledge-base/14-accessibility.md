# 14 — Accessibility

[← Back to index](README.md)

How to test the Toolshop for accessibility, and what a first test found on **2026-12-20**.
Target standard: **WCAG 2.2 level AA** (the usual legal and contract baseline, for example the EU European Accessibility Act and EN 301 549, and US ADA/Section 508).

## 1. Who this is for

People who use the shop without a mouse, with a screen reader, with zoom or large text, with low vision or colour blindness, on a small phone, or with voice control. The checks below follow what each of those users needs.

## 2. Test plan: the steps

Do the steps in this order. Each step lists what to check and how. Steps 1, 2 and 5 take minutes per page; steps 3 and 4 find most of the serious problems.

| Step | What | How | WCAG |
|---|---|---|---|
| 1. Scope | List the pages **and states** to test: the empty and filled form, the form with errors, each checkout step, open menus and dialogs. Pick the user journeys: browse and search, product, cart, guest checkout, register and sign in, contact, account, admin. | Section 3 below | — |
| 2. Scanner pass | Run a free scanner on every page and state. It finds about a third of the problems (missing names, contrast, markup), never the whole picture. | Browser extensions axe DevTools, WAVE or Lighthouse (Chrome DevTools → Lighthouse → Accessibility) | many |
| 3. Keyboard only | Put the mouse away. Use Tab and Shift+Tab, Enter, Space, Escape and the arrow keys. Every action must work; focus must always be visible; the order must follow the page; you must never get stuck; a "Skip to content" link should come first. Count the Tab presses to reach the main content. | Keyboard | 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7, 2.4.11 |
| 4. Screen reader | Use NVDA with Chrome or Firefox (Windows, free), VoiceOver with Safari (Mac/iPhone, built in), TalkBack (Android). Check the headings list (H key), the landmarks (D key in NVDA), that every field reads its label, required state and error, that toasts and cart updates are announced, and that moving to the next checkout step is announced. | Screen reader | 1.3.1, 2.4.6, 3.3.1, 4.1.2, 4.1.3 |
| 5. Visual | Text contrast at least 4.5:1 (3:1 for large text and for icons, borders and focus rings). Zoom the browser to 200 % and to 400 %, and set the window to 320 px wide: no sideways scrolling, nothing cut off. Apply larger text spacing (letter, word and line spacing bookmarklet). Check that colour is never the only signal (CO₂ badges, errors). | Colour Contrast Analyser (free), browser zoom, DevTools device mode | 1.4.1, 1.4.3, 1.4.4, 1.4.10, 1.4.11, 1.4.12 |
| 6. Forms | Every field has a visible label, says if it is required, shows errors in text, links the error to the field, and personal fields have `autocomplete` (name, email, address, phone, card). Orders can be checked before they are final. | Keyboard + screen reader + DevTools | 1.3.5, 3.3.1, 3.3.2, 3.3.3, 3.3.4 |
| 7. Images, motion, time | Images have useful alt text (decorative ones empty alt). Animations stop with "reduce motion" set. Messages that disappear (toasts) stay long enough or can be found again. | DevTools, OS "reduce motion" setting | 1.1.1, 2.2.1, 2.3.3 |
| 8. Touch and mobile | Targets at least 24 × 24 px. Sliders have a non-drag way to set the value. Works in portrait and landscape. | Phone or DevTools device mode | 2.5.7, 2.5.8, 1.3.4 |
| 9. Report | One row per problem: where, what, who is affected, WCAG criterion, priority, how to reproduce, screenshot. | Section 4 format | — |
| 10. Retest | After a fix, repeat the steps for that page. Add automated checks (for example axe in the Playwright suite) only once the manual baseline is clean. | — | — |

**Priority rules used in this document**

| Priority | Meaning |
|---|---|
| **P1 — fix first** | Blocks a user from finishing a key journey (browse, buy, register, sign in, contact), or fails a WCAG level **A** criterion on such a journey |
| **P2 — fix soon** | Makes a journey hard or confusing, or fails a level **AA** criterion |
| **P3 — improve** | Best practice, minor, or level AAA |

## 3. Pages and states tested on 2026-12-20

Home, search results, category (Hand Tools), product detail, rentals overview and rental detail, comparison, checkout steps 1 to 4 (cart, guest sign-in with errors, billing address, payment with card errors), contact (with errors), login (with errors), register (with errors), forgot password, admin dashboard, admin products list, admin product form.

Method: axe-core 4.14 scanner (WCAG 2.0–2.2 A/AA and best practice) on every page and state, plus keyboard tab-order and focus checks, form and live-region inspection, a 320 px reflow check, a reduced-motion check and hand probes of menus, cards, sliders, the chat widget and checkout focus. Read-only: no orders, saves or messages.

**Not tested (still to do):** the customer account pages (sign-in as `customer2` and `customer3` was refused with "Invalid email or password" during the test, so the shared demo passwords had probably been changed by another visitor); a real screen-reader session with NVDA or VoiceOver; real browser zoom at 200 % and 400 %; text spacing; Windows high-contrast mode; contrast of non-text elements (focus ring, CO₂ badges, borders); the PDF invoice; phones and touch.

## 4. Findings

### P1 — fix first

| # | Where | Finding | Who is affected | WCAG | How to reproduce |
|---|---|---|---|---|---|
| A-01 | Rentals overview `/rentals` | The rental cards are `div`s with `tabindex="0"`: they take keyboard focus, but **Enter does nothing**, so keyboard users can't open a rental from the overview | Keyboard users, switch users | 2.1.1 (A), 4.1.2 (A) | Tab to the Excavator card, press Enter: the page doesn't change |
| A-02 | Checkout step 3 (billing address), step 4 (payment), contact form | Errors are shown as text but **not linked to the field**: no `aria-invalid`, no `aria-describedby`, and the address fields don't say they are required. A screen reader user hears the field but not that it is wrong or why. (Register, login and the guest form do this correctly.) | Screen reader users | 1.3.1 (A), 3.3.1 (A), 4.1.2 (A) | Payment: type CVV `12`, press Tab; inspect the CVV input: no `aria-invalid` |
| A-03 | Checkout, every step | After **Proceed to checkout**, focus drops to the page body and nothing is announced. A screen reader user doesn't know the step changed and must search from the top of the page | Screen reader and keyboard users | 2.4.3 (A), 4.1.3 (AA) | Cart → Proceed to checkout → check `document.activeElement`: `body` |
| A-04 | Login, register | The password **show/hide (eye) button has no name**: a screen reader reads only "button" | Screen reader and voice-control users | 4.1.2 (A) | Login page, Tab to the button next to Password |
| A-05 | All pages | **No skip link and no `main` landmark**: a keyboard user needs **39 Tab presses** on Home to reach the first product (header, banner, sort, price slider, search and every category and brand checkbox come first) | Keyboard and screen reader users | 2.4.1 (A) | Home, press Tab and count |
| A-06 | Chat widget (every page) | Opening the chat leaves focus on the page body; the window has **no dialog role or name**, and **Escape doesn't close it** | Keyboard and screen reader users | 2.4.3 (A), 4.1.2 (A) | Click "Open chat", then press Escape |

### P2 — fix soon

| # | Where | Finding | Who is affected | WCAG |
|---|---|---|---|---|
| A-07 | Register, checkout address and guest form, contact | **No `autocomplete`** on any personal field (name, email, phone, address, card), so browsers and assistive tools can't fill them | People with motor or memory difficulties | 1.3.5 (AA) |
| A-08 | Checkout step 1 (cart) | At 320 px wide the cart table is **398 px wide**: the page scrolls sideways (Home, product and contact reflow correctly) | Zoom and phone users | 1.4.10 (AA) |
| A-09 | Price slider (Home), rental duration slider (rental detail) | The slider handles are named **"ngx-slider" and "ngx-slider-max"** (the component's internal name), not "Minimum price" / "Rental hours" | Screen reader users | 4.1.2 (A), 2.4.6 (AA) |
| A-10 | Category, comparison, all checkout steps, contact, login, register, admin forms | **No `h1`** on the page; on Home, search, product and rentals the heading levels skip (for example `h1` → `h4`) | Screen reader users who move by headings | 1.3.1 (A), 2.4.6 (AA) |
| A-11 | Header "Categories" menu | The menu opens with Enter and closes with Escape, but `aria-expanded` **stays "false" while it is open** | Screen reader users | 4.1.2 (A) |
| A-12 | Language button (header, every page) | Visible text "EN" but accessible name "Select language": saying "click EN" with voice control doesn't work | Voice-control users | 2.5.3 (A) |
| A-13 | Product and rental detail, related products | "More information" links are smaller than 24 × 24 px | Touch and motor-impaired users | 2.5.8 (AA) |
| A-14 | Home and search filters | The category and brand lists put non-`li` elements directly inside `ul`, so screen readers announce wrong list sizes | Screen reader users | 1.3.1 (A) |

### P3 — improve

| # | Where | Finding | WCAG |
|---|---|---|---|
| A-15 | Toasts ("Product added to shopping cart." …) | Announced correctly (`role="alert"`), but they disappear after a few seconds and can't be found again | 2.2.1 (A, advisory here) |
| A-16 | Cart, comparison, admin tables | Empty table header cells (delete and label columns) | 1.3.1 best practice |
| A-17 | All pages | Two `nav` landmarks without labels; much content sits outside any landmark (follows from A-05) | Best practice |
| A-18 | Home | The gear animation keeps running when the user asks for reduced motion | 2.3.3 (AAA) |

### Passed

| Check | Result |
|---|---|
| Page language | `lang="en"` on every page |
| Page titles | Unique and descriptive (for example "Combination Pliers - Practice Software Testing - Toolshop - v5.0") |
| Images | All images have an `alt` attribute (0 missing on 18 pages) |
| Visible focus | Every Tab stop checked showed a focus ring |
| Colour contrast (text) | No contrast failures found by the scanner |
| Form labels | Every visible field has a label |
| Product cards on Home and category pages | Real links: work with Enter |
| Icon buttons | Quantity −/+ ("Decrease quantity", "Increase quantity"), chat ("Open chat"), compare (with `aria-pressed`) are named |
| Toast announcements | `role="alert"`: screen readers read them |
| Register, login and guest checkout errors | `aria-invalid`, `aria-describedby` and `required` set correctly |
| Reflow at 320 px | Home, product detail and contact: no sideways scrolling |
| Categories menu | Opens with Enter, closes with Escape |
| Checkout progress | Current step marked with `aria-current` |
| Order safety | Payment needs **Check payment** before **Confirm**, so an order can be reviewed before it is final (3.3.4) |

## 5. Retest checklist

Use this after fixes: one line per finding, in priority order.

- [ ] A-01 Enter opens a rental card
- [ ] A-02 Checkout address, payment and contact errors set `aria-invalid` and `aria-describedby`; required fields say so
- [ ] A-03 Focus moves to the new step's heading after each Proceed button, and the step is announced
- [ ] A-04 Password show/hide button reads "Show password" / "Hide password"
- [ ] A-05 "Skip to main content" is the first Tab stop and lands in a `main` landmark
- [ ] A-06 Chat opens as a named dialog, focus moves into it, Escape closes it and focus returns to the button
- [ ] A-07 to A-14 as listed above
- [ ] Not-tested areas in section 3, starting with a full NVDA or VoiceOver pass of the guest checkout

## 6. Related documents

- Pages, buttons and messages: [11 — Localization & Site-wide](11-localization-and-site-wide.md), [06 — Checkout & Orders](06-checkout-and-orders.md), [08 — Customer Accounts & Security](08-customer-accounts-and-security.md)
- Open product questions: [12 — Known Gaps & Test Hints](12-known-gaps-and-test-hints.md)
