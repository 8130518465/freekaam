# FreeKaam

Zero-backend, mobile-friendly toolkit for Indian small businesses. Static HTML/CSS/JS; no login, database, API key or paid API required.

## Included
- GST calculator (inclusive/exclusive modes)
- Invoice preview with browser Print / Save as PDF
- Salary take-home estimate
- Product costing calculator with landed cost, freight, loading, wastage and compatible unit conversions (kg/g, litre/ml, length, area and capacity)
- Downloadable CSV starter registers for sales, expenses and payroll
- Offline income/expense cashbook with search, totals, individual deletion and CSV export
- Stock purchase entry that increases inventory and records the purchase in the cashbook
- Business reports with date filters, monthly view, income/expense/net summaries, inventory value, low-stock count and category CSV export
- Offline accounting voucher register: sales, purchases, expenses, receipts, payments, contra, journal and TDS entries with debit/credit ledger posting, party master, chart of accounts and trial balance
- Balanced multi-line journal entry with debit/credit validation
- Account-wise ledger activity with date filters; provisional profit/loss and balance-sheet position checks
- Basic GSTR-1 / GSTR-3B working summaries, GSTR-2B CSV matching and TDS CSV reconciliation
- Local-only storage; export/restore backups, no account or cloud sync
- Responsive layout and offline service-worker cache

## Run locally
Open `index.html` in a browser or serve this folder with any static file server.

## Free hosting
Can be deployed as a static site on GitHub Pages or Cloudflare Pages without a backend. No hosting or domain has been purchased/configured by this repository.

## Important
Product costing does not guess pack sizes: bottle, bag, case, box, pan and truck units are kept separate unless the user enters a known custom conversion. GST is included in landed cost only when entered; include it only when it is a genuine non-recoverable business cost.

Calculations are indicative. Multi-line journals and statements are provisional bookkeeping tools, not audited statements. This app does not file GST returns, validate tax treatment, calculate statutory deductions comprehensively, or replace professional advice. No data is uploaded to a server; browser print creates the invoice PDF.
