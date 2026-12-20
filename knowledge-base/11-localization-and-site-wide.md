# 11 — Localization & Site-wide Features

[← Back to index](README.md)

## 1. Overview

Features that appear on every page: navigation, language choice, chat, live activity,
footer, legal notices and marketing.

## 2. Navigation ✅

Top menu: **Home**, **Categories** (Hand Tools, Power Tools, Other, Special Tools, Rentals),
**Contact**, **Sign in** (or the account menu when signed in), **cart** with item count, **language** selector.

Banner on every page: "Practice Black Box Testing & Bug Hunting", with links to
**Testing Guide** and **🐛 Bug Hunting**.

## 3. Languages ✅

| Code | Language |
|---|---|
| EN | English (default) |
| DE | German |
| EL | Greek |
| ES | Spanish |
| FR | French |
| NL | Dutch |
| TR | Turkish |

## 4. Other site-wide features ✅

| Feature | Description |
|---|---|
| Chat | Chat button on every page |
| Live activity | Live activity feed toggle |
| Footer | "This is a DEMO application, used for software testing training purpose." Privacy Policy. Photo credits. |
| Marketing | "Learn Test Automation" (courses), "API Spector" (testing tool), GitHub link, course promotion on the home page |

## 5. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-11-01 | The shop is available in **7 languages**; English is the default. | ✅ |
| BR-11-02 | Changing the language translates all labels, menus and messages. | ❓ Expected, confirm |
| BR-11-03 | The chosen language stays when moving between pages. | ❓ Expected, confirm |
| BR-11-04 | Every page clearly states the shop is a **demo** for training. | ✅ |
| BR-11-05 | Prices stay in **US dollars** in every language. | ❓ Expected, confirm |
| BR-11-06 | A Privacy Policy is reachable from every page. | ✅ |

## 6. Acceptance criteria

- **AC-11-01** Given English, when I select DE, then menus and buttons are shown in German.
- **AC-11-02** Given German selected, when I open another page, then it is still in German.
- **AC-11-03** Given any page, when I scroll to the footer, then the demo notice and Privacy Policy link are visible.

## 7. Open questions ❓

- Are product names and descriptions translated, or only the interface?
- Are dates and numbers formatted per language (for example 1.234,56 in German)?
- What does the "Live activity" feed show (other shoppers' actions)?
