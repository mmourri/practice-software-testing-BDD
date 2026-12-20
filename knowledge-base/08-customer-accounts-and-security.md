# 08 — Customer Accounts & Security

[← Back to index](README.md)

## 1. Overview

Covers how a person becomes a customer (registration), signs in, recovers a password,
and what they can do in their account. Includes the security rules: password policy and lockout.

## 2. Actors

| Actor | Interaction |
|---|---|
| Guest | Registers, signs in, resets a password |
| Customer | Manages profile, favourites, invoices, messages |
| Administrator | Unlocks locked accounts, manages users |

## 3. Registration ✅

### 3.1 Fields

| Field | Rule |
|---|---|
| First name | Required |
| Last name | Required |
| Date of birth | Required |
| Country | Required (dropdown) |
| Postal code | Required |
| House number | Required |
| Street | Required, **filled in automatically** |
| City | Required, **filled in automatically** |
| State | Required, **filled in automatically** |
| Phone | **Numbers only** |
| Email address | Required, valid email format |
| Password | Must meet the password policy |

**Address lookup:** "Choose your country and enter the postal code and house number.
Street, city and state will be filled in automatically."

### 3.2 Password policy ✅

Shown on screen:

- At least **8 characters**
- Both **uppercase and lowercase** letters
- At least **one number**
- At least **one special symbol** (@, #, $ …)
- Live **strength meter**: Weak → Moderate → Strong → Very Strong → Excellent

### 3.3 Validation messages seen ✅

| Field | Message |
|---|---|
| First / last name | "First name is required", "Last name is required" |
| Address | "Country / Postcode / House number / Street / City / State is required" |
| Phone | "Only numbers are allowed." |
| Email | "Email format is invalid" |
| Password | "Password must be minimal **6** characters long." / "Password can not include invalid characters." (the "6" is wrong: the server requires 8, see BR-08-08) |

## 4. Sign-in ✅

- Fields: email address *, password *.
- Links: "Register your account", "Forgot your Password?".
- **Lockout:** after too many failed attempts: **"Account locked, too many failed attempts. Please contact the administrator."**

## 5. Account area 📄

| Section | Purpose |
|---|---|
| Profile | View and change personal data, address, password |
| Favourites | Products saved with "Add to favourites" |
| Invoices | Past orders and their invoices |
| Messages | Messages sent through the contact form and the replies |

## 6. Business rules

| ID | Rule | Status |
|---|---|---|
| BR-08-01 | All registration fields are required (phone: numbers only). | ✅ |
| BR-08-02 | Street, city and state are filled automatically from country + postal code + house number. | ✅ (stated) |
| BR-08-03 | Password must meet the policy in §3.2. The server also refuses passwords found in known data breaches. | ✅ (stated) 🔧 |
| BR-08-04 | Email must have a valid format. | ✅ |
| BR-08-05 | An email address can be registered **only once** ("A customer with this email address already exists."). | 🔧 |
| BR-08-06 | **3** failed sign-in attempts in a row **lock** a customer account. A successful sign-in resets the count. Administrators are never locked. | ✅ 🔧 |
| BR-08-07 | A locked account can only be unlocked by an **administrator**. The lock never expires on its own. (On the public demo site, the hourly data reset also unlocks it.) | ✅ (message) 🔧 |
| BR-08-08 | **Answered:** the password minimum is **8** characters. The server enforces 8, matching the help text. The on-screen error "minimal 6" is **wrong** and is a UI defect (G-01). See [backend: registration rules](13-backend-api-reference.md#431-registration-post-usersregister). | 🔧 |
| BR-08-09 | **Answered:** a customer must be **18 to 75** years old. Only the server checks this: the form accepts any date and the error appears only on submit (G-02). Messages: "Customer must be 18 years old." / "Customer must be younger than 75 years old." See [backend: registration rules](13-backend-api-reference.md#431-registration-post-usersregister). | 🔧 |
| BR-08-10 | Favourites, profile, invoices and messages need sign-in. | ✅ (favourites), 📄 (others) |

## 7. Acceptance criteria

- **AC-08-01** Given the registration form, when I submit it empty, then each required field shows its "is required" message.
- **AC-08-02** Given phone "abc", when I submit, then "Only numbers are allowed." is shown.
- **AC-08-03** Given password "Abcdef1!" (8 characters, all rules met), when I register, then the account is created.
- **AC-08-04** Given password "abcdefgh" (no uppercase, number or symbol), when I register, then it is refused.
- **AC-08-05** Given an email that is already registered, when I register again, then it is refused.
- **AC-08-06** Given 3 wrong passwords in a row for a customer, when I try again, then I see "Account locked, too many failed attempts…".
- **AC-08-08** Given a password of 7 valid characters (for example "Abcde1!"), when I register, then it is refused, whatever the on-screen message says.
- **AC-08-09** Given a date of birth 17 years ago, when I register, then I see "Customer must be 18 years old."; given exactly 18 years ago today, then registration succeeds.
- **AC-08-07** Given a valid country, postal code and house number, when I enter them, then street, city and state fill in automatically.

## 8. Open questions ❓

- ~~How many failed attempts trigger the lockout? Does the lock expire on its own?~~ **Answered:** 3 attempts; no expiry (BR-08-06, BR-08-07).
- ~~Minimum age for registration?~~ **Answered:** 18 to 75 (BR-08-09).
- ~~Password minimum: 6 or 8 characters?~~ **Answered:** 8 (BR-08-08).
- Should the form check the age itself, before submit? (Business decision; today only the server checks.)
- Does the password-reset email link expire?
- Can a customer delete their account?
