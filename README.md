# Annapoorna Sweets ERP — South Indian Sweets Manufacturing & Distribution System

> **NIT Tiruchirappalli Order-to-Audit ERP** transformed into a full-stack **South Indian Sweets Manufacturing & Distribution Management System** on the existing Express + TypeScript + React + Vite + Tailwind CSS codebase.

---

## 1. Architecture & Tech Stack

- **Backend**: Node.js + Express (`server.ts`, `server/erpRoutes.ts`, `server/erpEngine.ts`, `server/erpStore.ts`, `server/auth.ts`, `server/units.ts`)
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons (`src/components/erp/*`, `src/lib/erpApi.ts`, `src/types/erp.ts`)
- **Persistence**: Atomic JSON-backed transactional store (`data/sweets_erp_database.json`) with snapshot rollback (`withErpTransaction`), immutable stock ledger, and audit logs.
- **Arithmetic**: Integer-paisa (`1 INR = 100 paisa`) across all costing, GST, invoicing, and payment calculations — zero floating-point currency rounding bugs.

---

## 2. Setup & Running Locally

### Environment Variables (`.env`)
Copy `.env.example` to `.env`:
- `PORT` (default `3000`)
- `SESSION_SECRET` (HMAC-SHA256 signing key for session tokens; defaults to deterministic workspace secret in dev)
- `NODE_ENV` (`development` or `production`)

### Install, Test, Build & Run
```bash
npm install
npm run lint        # TypeScript check (tsc --noEmit)
npm test            # Run automated ERP test suite
npm run build       # Vite frontend + esbuild server bundle
npm run dev         # Start Express + Vite dev server on http://localhost:3000
npm start           # Run production bundle (dist/server.cjs)
```

---

## 3. Role-Based Test Credentials

| Role | Username | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner` | `owner123` | Full executive dashboard, sales, production, inventory, profit, alerts, reports |
| **Admin** | `admin` | `admin123` | Customers, products, verify/approve/edit orders, GST invoices, FEFO dispatch, payments, credit notes |
| **Production Supervisor** | `production` | `prod123` | Raw materials, packaging, BOM/recipes, purchase receipts, production runs, wastage & variance |
| **Salesman** | `salesman` | `sales123` | Mobile-first order capture, assigned customers, customer-specific pricing, offline queue & sync |
| **Accountant / Auditor** | `accountant` | `audit123` | Read-only access to financial records, GST/stock/collection reports, CSV/Excel/PDF exports, audit trail |

---

## 4. Database ER Diagram

```mermaid
erDiagram
    USERS ||--o{ SALES_ORDERS : creates
    CUSTOMERS ||--o{ SALES_ORDERS : places
    SWEET_PRODUCTS ||--o{ BILL_OF_MATERIALS : "has recipe"
    BILL_OF_MATERIALS ||--o{ BOM_INGREDIENTS : contains
    MATERIAL_ITEMS ||--o{ BOM_INGREDIENTS : used_in
    SUPPLIERS ||--o{ PURCHASES : supplies
    PURCHASES ||--o{ STOCK_LEDGER : "PURCHASE_RECEIPT"
    PRODUCTION_RUNS ||--o{ STOCK_LEDGER : "CONSUMPTION / OUTPUT"
    SALES_ORDERS ||--o| GST_INVOICES : generates
    SALES_ORDERS ||--o{ DISPATCHES : "FEFO dispatch"
    DISPATCHES ||--o{ STOCK_LEDGER : "SALES_DISPATCH"
    GST_INVOICES ||--o{ PAYMENT_RECEIPTS : settles
    GST_INVOICES ||--o{ CREDIT_NOTES : reverses
```

---

## 5. BOM, Inventory, Costing & GST Methodology

### Ledger-Based Inventory & FEFO
Every stock change creates an immutable `StockLedgerEntry` across `RAW_MATERIAL`, `PACKAGING`, `WIP`, `FINISHED_GOODS`, and `DAMAGED_REJECTED`:
- **Formula**: `Closing Stock = Opening Stock + Receipts - Issues + Adjustments`
- **Direct overwrites are forbidden**; manual corrections require an auditable `STOCK_ADJUSTMENT` with reason.
- **FEFO Dispatch**: Finished sweets are allocated from non-expired batches ordered by earliest `expiryDate` first.

### Unit Conversions
Strict family-based conversion (`kg <-> g`, `litres <-> ml`, `pieces`, `packets`, `boxes`, `cartons`). Incompatible conversions (e.g., `kg -> litres`) throw `UnitConversionError`.

### Costing Methodology
- **Raw Material Valuation**: **Weighted Average Cost** updated automatically on every `PURCHASE_RECEIPT`.
- **Production Costing**:
  - `Total Production Cost = Material Cost + Packaging Cost + Labour Cost + Electricity & Gas + Other Overheads`
  - `Cost per Unit = Total Production Cost / Actual Good Output`
- **Variance & Alerts**: Computes material consumption variance, yield variance, wastage %, and raises `PRODUCTION_VARIANCE` alerts when wastage exceeds BOM tolerance.

### GST Billing Rules
- **Configurable Tax Slabs**: Per-product HSN & GST rate (e.g., `5%` for traditional sweets HSN `21069099`, `12%` for festive/cashew gift boxes).
- **Place of Supply**:
  - Intra-state (`companyState === customerState`, e.g., Tamil Nadu -> Tamil Nadu): Split equally into **CGST + SGST**.
  - Inter-state (`companyState !== customerState`, e.g., Tamil Nadu -> Karnataka): Full **IGST**.
- **Invoice Numbering**: Unique sequential Financial Year format (`INV/2026-27/0001`).
- **Reversals**: Posted invoices are never deleted; cancellations/returns issue sequential **Credit Notes** (`CN/2026-27/0001`) and optionally restock returned goods.

---

## 6. Feature Implementation Checklist

| Requirement Area | Status | Notes |
| :--- | :--- | :--- |
| Sweets Domain Transformation | Implemented | Products, RM, Packaging, BOMs, Reports, UI |
| RBAC Auth (5 Roles) & Security | Implemented | Salted `scrypt`, HMAC tokens, rate limit, RBAC middleware |
| BOM & Production Management | Implemented | Recipes, unit validation, wastage alerts, variance, unit costing |
| Ledger Inventory & FEFO | Implemented | 5 categories, batch/expiry tracking, auditable adjustments |
| Purchases & Suppliers | Implemented | PO receipts, weighted-average cost updates |
| Sales Orders & Offline Sync | Implemented | Mobile Salesman UI, customer pricing, offline queue, Admin approval |
| GST Invoices, Payments & Credit Notes | Implemented | CGST+SGST / IGST, PDF print, partial payments, credit notes |
| 17 Reports & Exports | Implemented | Date-filtered JSON, CSV, Excel (`.xls`), Print/PDF |
| Automated Test Suite | Implemented | `tests/erp.test.ts` covering unit, engine, and live HTTP RBAC |

---

## 7. Known Limitations & Deployment Notes

- Local persistence uses `data/sweets_erp_database.json` with atomic temp-file replacement; for multi-instance cloud scaling, configure PostgreSQL/Supabase using `src/lib/supabaseSchema.ts` and set `SESSION_SECRET` in environment variables.
- Run behind HTTPS in production so `erp_token` cookies and Bearer tokens are encrypted in transit.
