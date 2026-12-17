# Xpense — Personal Expense Tracker

A full-stack personal expense tracker inspired by the Xpense Figma design, built with **React + Vite + Tailwind CSS**, **Python + FastAPI**, and **PostgreSQL** (with SQLite local fallback for instant development).

## Key Features

- **Money Overview (4 Core Balances)**:
  - **Cash on Hand**, **Google Pay Balance**, and **Wallet Balance** — manually adjustable with full audit history (previous balance, new balance, delta, reason, timestamp).
  - **Total Available Balance** — automatically calculated (`Cash + Google Pay + Wallet`).
- **Quick Expense Add**:
  - Fast 3-field entry (`Amount ₹`, `Description`, `Payment Account`) with automatic category detection (Food, Transport, Shopping, Entertainment, Education, Bills, Health, Other).
  - Instant account deduction, total balance update, chart refresh, and toast notification.
- **Overall Spending Analytics**:
  - Interactive Doughnut chart (Recharts) with center total spent, category percentages, and amounts.
  - Filterable by `This week`, `This month`, `Last month`, `This year`, and `Custom range`.
- **Recent Transactions & Full Ledger**:
  - Searchable, filterable by account, category, and type (green for income, red for expenses), with inline edit and delete (automatically restoring account balances).
- **Account Management**:
  - Account-wise transaction history, manual balance adjustments log, and **Account-to-Account Transfers** (never counted as expense or income) with overdraft protection.
- **JWT Authentication & Security**:
  - Registration, login, logout, bcrypt password hashing, and user-isolated records.

## Project Structure

```text
finaity-expense-tracker/
├── docker-compose.yml        # PostgreSQL 16 service
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── app/
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models/models.py
│   │   ├── routers/          # auth, accounts, transactions, analytics
│   │   ├── schemas/schemas.py
│   │   └── services/         # security, seed
│   └── tests/test_api.py
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── components/
        ├── pages/
        └── utils/format.js
```

## Setup & Running Locally

### 1. Start PostgreSQL (Recommended)

```bash
docker compose up -d db
```

Copy `backend/.env.example` to `backend/.env` and set:

```env
DATABASE_URL=postgresql+psycopg://finaity:finaity_secret@localhost:5432/finaity
SECRET_KEY=replace-with-a-strong-random-secret
```

*(If Docker/PostgreSQL is not running, `DATABASE_URL=sqlite:///./finaity.db` works out of the box for local testing.)*

### 2. Backend (FastAPI)

```bash
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Run backend tests:

```bash
.\.venv\Scripts\python.exe -m pytest -v
```

### 3. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
