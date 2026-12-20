# 09 — Customer Service

[← Back to index](README.md)

## 1. Overview

Customers and guests contact the shop through the **Contact** form. The list of subjects
shows which service processes the business supports: customer service, website issues,
returns, payments, warranty and order status.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest | Sends a message (enters name and email) |
| Customer | Sends a message (name and email pre-filled); reads replies in the account |
| Administrator | Reads and answers messages (see [10-administration.md](10-administration.md)) |

## 3. Contact form ✅

| Field | Rule |
|---|---|
| First name | Required ("First name is required") |
| Last name | Required ("Last name is required") |
| Email address | Required ("Email is required") |
| Subject | Required ("Subject is required"); choose from the list below |
| Message | Required ("Message is required") |
| Attachment | Optional. **Only .txt files, and the file must be 0 KB** |

### 3.1 Subjects ✅

| Subject | Business process |
|---|---|
| Customer service | General questions |
| Webmaster | Website problems |
| Return | Returning a product |
| Payments | Payment questions |
| Warranty | Warranty claims (products list warranty periods in their specifications) |
| Status of my order | Order tracking |

## 4. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-09-01 | First name, last name, email, subject and message are **required**. | ✅ |
| BR-09-02 | The subject must be chosen from the **6 fixed subjects**. | ✅ |
| BR-09-03 | Attachments: only **.txt** files, and only **0 KB** (empty) files. | ✅ (stated) |
| BR-09-04 | For a signed-in customer, name and email are pre-filled. | ❓ Expected, confirm |
| BR-09-05 | A sent message gets a confirmation on screen. | ❓ Expected, confirm |
| BR-09-06 | A customer can see their messages and replies in the account. | 📄 |
| BR-09-07 | The message has a minimum length. | ❓ Not stated |

## 5. Acceptance criteria

- **AC-09-01** Given the contact form, when I submit it empty, then the 5 "is required" messages are shown.
- **AC-09-02** Given an attachment "notes.pdf", when I submit, then it is refused (only .txt).
- **AC-09-03** Given an attachment "notes.txt" with content (more than 0 KB), when I submit, then it is refused.
- **AC-09-04** Given an empty "notes.txt" (0 KB), when I submit, then it is accepted.
- **AC-09-05** Given all fields valid, when I submit, then a thank-you confirmation is shown.

## 6. Open questions ❓

- The 0 KB attachment rule makes attachments useless in real life. It is a deliberate testing trap.
- Is there a response-time promise for each subject?
- Are return and warranty requests linked to a specific order?
- The site also has a **chat** button: what is its role compared to the form?
