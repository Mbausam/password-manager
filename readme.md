<div align="center">

# 🔐 Password Manager

**A secure, self-hosted password vault with end-to-end encryption.**

Built with Node.js, Fastify, and SQLite — featuring AES-256-GCM encryption, PBKDF2 key derivation, and a premium dark glassmorphism UI.

[![License: MIT](https://img.shields.io/badge/License-MIT-7c3aed.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933.svg)](https://nodejs.org)
[![Fastify](https://img.shields.io/badge/Fastify-5.x-000000.svg)](https://fastify.dev)

</div>

---

<div align="center">

![Login Page](screenshots/login.png)

</div>

## ✨ Features

<table>
<tr>
<td width="50%">

### 🔒 Security First
- **AES-256-GCM** encryption with authenticated tags
- **PBKDF2** key derivation (100K iterations, SHA-512)
- **bcrypt** password hashing (10 salt rounds)
- **Rate limiting** on login (5 attempts/min/IP)
- **Helmet** security headers with strict CSP
- **httpOnly + sameSite:strict** cookies
- Strong password policy enforcement

</td>
<td width="50%">

### 🎨 Premium UI
- Dark glassmorphism design
- Animated gradient backgrounds
- Smooth micro-animations
- Responsive (mobile + desktop)
- Toast notifications
- Keyboard navigation (Esc closes modals)
- Empty state guidance

</td>
</tr>
</table>

### 🛠️ Full-Featured Vault

| Feature | Description |
|---------|-------------|
| 🔑 **Password Generator** | Configurable length (8-64), toggleable charsets (uppercase, lowercase, digits, symbols) |
| 📋 **Copy to Clipboard** | One-click copy with visual confirmation |
| ✏️ **Edit Records** | Update platform, username, or password for any entry |
| 🔄 **Change Master Password** | Re-encrypts all stored records with the new key |
| 📊 **Password Strength Meter** | Real-time strength bar on all password inputs |
| 🔍 **Search & Filter** | Instant filter by platform or username |
| 🗑️ **Bulk Delete** | Select multiple records and delete in one action |

---

## 📸 Screenshots

<div align="center">

| Registration | Dashboard |
|:---:|:---:|
| ![Register](screenshots/register.png) | ![Dashboard](screenshots/dashboard.png) |

| Add Record + Generator | Vault with Records |
|:---:|:---:|
| ![Add Record](screenshots/add-record.png) | ![Vault](screenshots/vault.png) |

</div>

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│                   Browser                        │
│   HTML/CSS/JS  •  Glassmorphism UI              │
└──────────────────────┬──────────────────────────┘
                       │ HTTP (JSON API)
┌──────────────────────▼──────────────────────────┐
│              Fastify Server (app.js)             │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │  Helmet   │ │  Rate    │ │  Session Store   │ │
│  │  (CSP)    │ │  Limiter │ │  (better-sqlite3)│ │
│  └──────────┘ └──────────┘ └──────────────────┘ │
│  ┌────────────────────────────────────────────┐  │
│  │           routes.js + actions.js            │  │
│  │    /login  /register  /records  /me         │  │
│  └─────────────────────┬──────────────────────┘  │
│  ┌─────────────────────▼──────────────────────┐  │
│  │              handler.js                     │  │
│  │   AddUser • LoginUser • ViewRecords         │  │
│  │   AddRecord • EditRecord • RemoveRecords    │  │
│  │   ChangePassword • GetUsername              │  │
│  └──────────┬──────────────────┬──────────────┘  │
│  ┌──────────▼──────┐  ┌───────▼──────────────┐  │
│  │  crypto-scheme   │  │   statements.js      │  │
│  │  AES-256-GCM     │  │   Prepared SQL       │  │
│  │  PBKDF2 / bcrypt │  │   Queries            │  │
│  └─────────────────┘  └───────┬──────────────┘  │
│                               │                  │
│                    ┌──────────▼──────────┐       │
│                    │   SQLite3 (data.db)  │       │
│                    │   users • records    │       │
│                    └─────────────────────┘       │
└─────────────────────────────────────────────────┘
```

---

## 🔐 Cryptography

| Purpose | Algorithm | Details |
|---------|-----------|---------|
| Master password hashing | **bcrypt** | 10 salt rounds |
| Encryption key derivation | **PBKDF2** | 100,000 iterations, SHA-512, 32-byte key, per-user salt |
| Password encryption | **AES-256-GCM** | Authenticated encryption with 16-byte auth tag + 16-byte IV |
| Session key encryption | **AES-256-GCM** | Server-side `SESSION_KEY` from `.env` |

### How it works

1. **Registration**: Master password is hashed with bcrypt and stored.
2. **Login**: Password is verified against the bcrypt hash. A PBKDF2-derived encryption key is generated from the master password + username and stored (encrypted) in the session.
3. **Storing a password**: The record password is encrypted with AES-256-GCM using the user's derived key. The ciphertext, auth tag, and IV are stored together.
4. **Viewing passwords**: Records are decrypted on-the-fly using the session-stored key. Passwords are never stored in plaintext.
5. **Changing master password**: All records are re-encrypted with the new derived key in a single transaction.

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org) v18 or higher
- npm

### Installation

```bash
git clone https://github.com/Mbausam/password-manager.git
cd password-manager
cp template.env .env    # On Windows: copy template.env .env
npm install
npm run dev
```

Open [http://localhost:8080](http://localhost:8080) in your browser.

### Environment Variables

Edit `.env` to configure:

```env
PORT=8080
SESSION_SECRET=your-32-char-random-session-secret!
SESSION_KEY=your-32-char-random-encryption-key!
SQLITE_DB=data.db
```

> ⚠️ **For production**: Generate cryptographically random values for `SESSION_SECRET` and `SESSION_KEY`. The template values are for development only.

---

## 📁 Project Structure

```
password-manager/
├── app.js              # Server entry point (Fastify + plugins)
├── routes.js           # Page routes (login, register, view)
├── actions.js          # API routes + request schemas
├── handler.js          # Business logic (CRUD + auth)
├── crypto-scheme.js    # Encryption (AES-256-GCM, PBKDF2, bcrypt)
├── statements.js       # Prepared SQL statements
├── database.js         # SQLite3 initialization
├── render.js           # Server-side HTML renderer
├── tests.js            # Crypto & validation tests
├── template.env        # Environment variable template
├── public/
│   ├── html/           # Login, register, dashboard, 404 pages
│   ├── css/            # Dark glassmorphism stylesheets
│   ├── js/             # Client-side logic + password generator
│   └── image/          # SVG icons
└── screenshots/        # App screenshots
```

---

## 🧪 Testing

Run the crypto and validation test suite:

```bash
node tests.js
```

Output:
```
--- Test Results ---

  ✓ bcrypt hash/compare 1     | PASSED
  ✓ bcrypt hash/compare 2     | PASSED
  ✓ AES-GCM encrypt/decrypt 1 | PASSED
  ✓ AES-GCM encrypt/decrypt 2 | PASSED
  ✓ AES-GCM encrypt/decrypt 3 | PASSED
  ✓ AES-GCM tamper detect     | PASSED
  ✓ PBKDF2 key length         | PASSED
  ✓ PBKDF2 deterministic      | PASSED
  ✓ PBKDF2 diff per user      | PASSED
  ✓ validate strong pass      | PASSED
  ✓ validate weak pass        | PASSED
  ✓ validate no uppercase     | PASSED
  ✓ validate no special       | PASSED

  All 13 tests PASSED
```

---

## 🛡️ Security Notes

> **Disclaimer**: While this application implements industry-standard cryptographic practices, it has not undergone a formal security audit. Use at your own risk for sensitive data. For maximum security, host it on your own infrastructure behind HTTPS.

**Recommendations for production:**
- Always use HTTPS (set `cookie.secure: true` in production mode)
- Use strong, randomly generated `SESSION_SECRET` and `SESSION_KEY`
- Regular backups of `data.db`
- Consider adding 2FA for additional protection

---

## 📄 License

[MIT](LICENSE) — Originally created by [mrdcvlsc](https://github.com/mrdcvlsc), enhanced by [Mbausam](https://github.com/Mbausam).