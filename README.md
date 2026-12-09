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
- Offline income/expense cashbook with search, totals, add/edit/delete, and CSV export.
- Editable stock and customer/vendor registers, purchase invoice entry and stock updates. Stock quantity stays locked while editing an item master; use purchase/sales entries to change quantities.
- Business reports with date filters, monthly view, income/expense/net summaries, inventory value, low-stock count and category CSV export.
- Manual Purchase Entry with editable item rows, group/sub-group assignment, unit mismatch safeguards, weighted-average stock cost and a linked local Purchase voucher. Stock/group deletion is blocked while saved purchase or invoice-draft references exist. Photo/OCR entry has been removed to avoid unreliable automated extraction.

### Accounting
- Sales, purchase, expense, receipt, payment, contra, journal and TDS voucher registers. Standalone two-ledger vouchers can be edited; linked sales/purchase postings and multi-line journals remain protected from form-based edits.
- Party master and custom chart of accounts.
- Debit/credit ledger posting, balanced multi-line journals, trial balance and account-wise ledger reports.
- Provisional profit/loss and balance-sheet position checks.
- GSTR-1 / GSTR-3B working summaries with IGST/CGST/SGST and unallocated-tax visibility; sales credit notes reduce output and eligible purchase debit notes reduce provisional ITC; GSTR-2B CSV matching and TDS CSV reconciliation.
- Monthly accounting summary including sales, purchases, expenses, receipts, payments, net cash movement and party-wise receipt/payment totals.
- Local audit history and full backup/restore.

### Multiple companies on one device
- Create and switch between multiple local company profiles.
- Company-specific storage namespaces keep each company's books separate in the same browser profile.
- Company profile fields include business name, contact details, address, city, state and state code, PIN, GSTIN, PAN, financial year and books beginning date. Profiles can be edited, and an active company's supplier details prefill blank invoice/e-Invoice seller fields.
- Find company profiles by their stored mobile number on the same device. This is a local lookup convenience, **not** identity verification, OTP login or account recovery.
- Export and restore an all-company JSON backup.

## Data, privacy and backup

- Core app data stays in the browser's local storage; the app does not sync it to a server. Date-only defaults use the device's local calendar date (not UTC).
- There is no cloud login, OTP, cross-device sync or online password recovery.
- Clearing browser/site data, losing the device or changing browser profiles can make local records unavailable. Export backups regularly and keep copies in more than one safe place (for example, phone plus USB/external drive).
- The all-company backup contains business records. Store it securely and do not share it publicly.
- Mobile-number company lookup only searches profiles already stored in the current browser; it does not retrieve companies from the internet.

## Run locally

Open `index.html` in a modern browser, or serve this folder with any static file server. Install the PWA from the browser menu when available; the app includes its own FreeKaam install icon.

## Hosting

The app can be hosted as a static site. The configured Render service publishes this repository's root folder from the `main` branch. Hosting availability and the currently deployed commit should be verified in the hosting dashboard; a GitHub merge alone does not prove a deployment is live.

## Important limitations

- Calculations are indicative. The app does not file GST returns, connect to GSTN, validate tax treatment, calculate every statutory deduction, or replace a qualified accountant/tax professional.
- GSTR, TDS, trial balance and financial statement views are working aids and provisional bookkeeping outputs, not audited or portal-validated filings. GST summary note handling follows the app's current voucher presets (Credit Note reduces sales output; Debit Note reduces purchase ITC); review note direction and tax classification before filing.
- Product costing does not guess pack sizes: bottle, bag, case, box, pan and truck units remain separate unless the user enters a known custom conversion.
- GST is included in landed cost only when entered; include it only when it is a genuine non-recoverable business cost.
- Purchase entries are manual and must be checked against the supplier invoice. Weighted-average stock cost is updated only when the existing stock unit matches. GST classification and ITC eligibility must be verified against source documents and applicable rules.
- Company separation is local browser storage isolation, not multi-user security. Anyone with access to the same unlocked browser profile may be able to access its records.

### GST e-Invoicing (manual IRP workflow)
- Prepares GST INV-01 JSON for B2B, SEZ, exports and deemed exports, with invoice/credit-note/debit-note document types, reverse-charge and special IGST flags. RCMDOM/RCMIMP recipient-generated self-invoices use the registered business as Buyer and the unregistered/overseas supplier as Seller (URP); RCMDOM requires supplier state/PIN, while RCMIMP requires service items with SAC beginning 99 and a non-India origin country. E-way-bill details are suppressed for these RCM self-invoices.
- Supports export shipping fields, optional e-way-bill transport details, invoice-level discount/other charges/cess inputs, IRP signed-response import, IRN/acknowledgement/QR display and print, and cancellation-response import/status tracking.
- Selects schema 1.1 before 01-01-2027 and schema 1.2 from 01-01-2027; RCMDOM/RCMIMP may use schema 1.2 for eligible voluntary production early adoption from 15-12-2026, as per the GSTN advisory. SEZWPA/SEZWPNA remain available from 01-01-2027. Check the live GSTN/IRP schema before every filing; this is a JSON preparation aid, not a certified IRP validator.
- The taxpayer reports the JSON manually at an authorised IRP. FreeKaam does not create IRNs, submit/cancel through IRP APIs, verify digital signatures cryptographically or guarantee acceptance. Actual e-way bill generation and cancellation must be completed on the authorised portal when required.
- No paid API, cloud service or API credentials are used. Data and imported responses stay in this browser; export backups regularly.


## Encrypted company backups

- The all-company backup control creates a password-protected AES-256-GCM encrypted JSON backup. A fresh random salt and nonce are used for each export, with PBKDF2-SHA-256 (310,000 iterations) to derive the encryption key.
- Restore asks for the backup password and decrypts in the browser before validating the backup. A wrong password or damaged file is rejected before any company data is changed.
- The password is not stored or recoverable. If it is lost, the encrypted backup cannot be restored. This protects exported backup files; it does **not** encrypt live browser storage, so use a device screen lock and a trusted browser profile.


## Security and data handling (December 2026)

- The home page publishes a Content Security Policy with same-origin scripts; Google Analytics is disabled until an explicit consent flow exists.
- QRCode.js is self-hosted under `vendor/` with its MIT license; the app does not load executable code from a third-party CDN.
- Active company, invoice, cashbook, stock and accounting records are stored in browser storage on the current device. **This live browser storage is not encrypted at rest by FreeKaam.** Never market it as an encrypted vault or enter secrets such as bank passwords/OTPs. Device encryption, a strong screen lock, up-to-date OS/browser and avoiding shared devices are required safeguards.
- The all-company backup and accounting backup exports use password-derived AES-256-GCM encryption. Keep the password separately. Other exports such as CSV register reports are not encrypted by FreeKaam.
- Release gate: run GitHub Actions syntax and smoke tests for all security-sensitive changes. Do not mark a release security-complete until live response headers are verified and local-data encryption has been designed/tested for the selected storage model.
- Render static-site response headers must be configured in the Render Dashboard (Settings → Headers) or a reviewed Blueprint; a CSP meta element does not replace HTTP response headers such as `frame-ancestors`, `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy` or HSTS.
