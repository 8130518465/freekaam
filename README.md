# FreeKaam

FreeKaam is a zero-backend, mobile-friendly toolkit for Indian small businesses. It is a static HTML/CSS/JavaScript app: no login, database, API key, paid API or cloud account is required to use the core tools.

## What is included

### Business tools
- GST calculator with inclusive/exclusive calculations and intra-state CGST/SGST versus inter-state IGST display.
- Printable invoice and quotation maker, including local invoice drafts, import/export backup and quotation-to-invoice conversion.
- Salary take-home estimate.
- Product costing with landed cost, freight, loading, wastage and compatible unit conversions.
- Downloadable CSV starter registers for sales, expenses and payroll.

### Day-to-day operations
- Offline income/expense cashbook with search, totals, individual deletion and CSV export.
- Stock and party registers, purchase invoice entry and stock updates.
- Business reports with date filters, monthly view, income/expense/net summaries, inventory value, low-stock count and category CSV export.
- Bill photo entry (OCR-assisted workflow where browser/device support is available).

### Accounting
- Sales, purchase, expense, receipt, payment, contra, journal and TDS voucher registers.
- Party master and custom chart of accounts.
- Debit/credit ledger posting, balanced multi-line journals, trial balance and account-wise ledger reports.
- Provisional profit/loss and balance-sheet position checks.
- GSTR-1 / GSTR-3B working summaries, GSTR-2B CSV matching and TDS CSV reconciliation.
- Monthly accounting summary including sales, purchases, expenses, receipts, payments, net cash movement and party-wise receipt/payment totals.
- Local audit history and full backup/restore.

### Multiple companies on one device
- Create and switch between multiple local company profiles.
- Company-specific storage namespaces keep each company's books separate in the same browser profile.
- Company profile fields include business name, contact details, address, GSTIN, PAN, financial year and books beginning date.
- Find company profiles by their stored mobile number on the same device. This is a local lookup convenience, **not** identity verification, OTP login or account recovery.
- Export and restore an all-company JSON backup.

## Data, privacy and backup

- Core app data stays in the browser's local storage; the app does not sync it to a server.
- There is no cloud login, OTP, cross-device sync or online password recovery.
- Clearing browser/site data, losing the device or changing browser profiles can make local records unavailable. Export backups regularly and keep copies in more than one safe place (for example, phone plus USB/external drive).
- The all-company backup contains business records. Store it securely and do not share it publicly.
- Mobile-number company lookup only searches profiles already stored in the current browser; it does not retrieve companies from the internet.

## Run locally

Open `index.html` in a modern browser, or serve this folder with any static file server. Install the PWA from the browser menu when available.

## Hosting

The app can be hosted as a static site. The configured Render service publishes this repository's root folder from the `main` branch. Hosting availability and the currently deployed commit should be verified in the hosting dashboard; a GitHub merge alone does not prove a deployment is live.

## Important limitations

- Calculations are indicative. The app does not file GST returns, connect to GSTN, validate tax treatment, calculate every statutory deduction, or replace a qualified accountant/tax professional.
- GSTR, TDS, trial balance and financial statement views are working aids and provisional bookkeeping outputs, not audited or portal-validated filings.
- Product costing does not guess pack sizes: bottle, bag, case, box, pan and truck units remain separate unless the user enters a known custom conversion.
- GST is included in landed cost only when entered; include it only when it is a genuine non-recoverable business cost.
- OCR quality depends on image clarity, browser capabilities and the device. Verify every extracted value before saving.
- Company separation is local browser storage isolation, not multi-user security. Anyone with access to the same unlocked browser profile may be able to access its records.

### GST e-Invoicing (manual IRP workflow)
- Creates a local Form GST INV-01 (schema 1.1) JSON request for a basic B2B tax invoice with supplier/recipient GSTIN, address/state/PIN, HSN/SAC, quantities, units and GST totals.
- Import a successful IRP JSON response to store its IRN, acknowledgement details, signed invoice and signed QR payload against that invoice number in this browser. The QR is rendered in the print view when the free QR rendering library is available.
- FreeKaam does **not** call an IRP, create an IRN, validate GST registrations or guarantee acceptance. Report the JSON manually at an authorised IRP. Check current schema rules, eligibility, exemptions, HSN/SAC and tax treatment before reporting.
- Initial workflow is basic B2B tax invoices only; export/SEZ, reverse charge, e-way bill and credit/debit note cases are not covered. No paid API, cloud service or API credentials are used. Only an IRP can generate a genuine IRN and signed QR response.
