import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createRequire } from 'node:module';
import { webcrypto } from 'node:crypto';
const require = createRequire(import.meta.url);

test('Photo Bill and OCR feature are removed while manual purchase entry and item groups remain', async () => {
 const [html,app,sw]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8')]);
 for(const marker of ['billPhoto','billOcrLanguage','readBill','parseBill','saveScannedPurchase','scanItemRows','ocrStatus','data-tab="scan"','Bill Photo Entry']) assert.ok(!html.includes(marker), 'Photo Bill UI should be removed: '+marker);
 for(const marker of ['Tesseract','billOcrWorker','parseBillRows','saveScannedPurchase','scannedPurchaseRows']) assert.ok(!app.includes(marker), 'Photo Bill code should be removed: '+marker);
 for(const marker of ['piSave','piAddItem','piRows','newItemGroup','newItemSubGroup','stockGroup','stockSubGroup']) assert.ok(html.includes(marker), 'manual purchase or item group feature missing: '+marker);
 assert.ok(sw.includes('freekaam-v58'));
});
test('FreeKaam includes all four promised tool areas', async () => {
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 for(const text of ['GST Calculator','Invoice Maker','Salary Calculator','Accounting Excel Toolkit','printInvoice','gstAmount','takehome','data-csv','gstSupplyType','invoiceSupplyType']) assert.ok(html.includes(text),`missing ${text}`);
});
test('FreeKaam has no account, payment or backend requirement', async () => {
 const [html,js]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8')]);
 assert.doesNotMatch(html,/sign in|create account|checkout/i);
 assert.ok(!js.includes('fetch('));
 assert.ok(!js.includes('XMLHttpRequest'));
 assert.ok(!js.includes('WebSocket'));
});
test('Invoice output escapes user-provided text before rendering', async () => {
 const js=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.ok(js.includes('replace(/[&<>'));
});
test('CSV exports include sales, expenses and payroll columns', async () => {
 const js=await readFile(new URL('../app.js',import.meta.url),'utf8');
 for(const key of ['sales:','expenses:','payroll:','Invoice Total','ITC Review Notes','Net Pay']) assert.ok(js.includes(key),`missing ${key}`);
 const accounting=await readFile(new URL('../accounting.js',import.meta.url),'utf8');
 const helper=await readFile(new URL('../csv-export.js',import.meta.url),'utf8');
 const vault=await readFile(new URL('../vault.js',import.meta.url),'utf8');
 const page=await readFile(new URL('../csv-decrypt.html',import.meta.url),'utf8');
 const decryptor=await readFile(new URL('../csv-decrypt.js',import.meta.url),'utf8');
 for(const marker of ["window.FreeKaamCSVExport.download('freekaam-'","window.FreeKaamCSVExport.download('freekaam-cashbook.csv'","window.FreeKaamCSVExport.download('freekaam-business-report.csv'"]) assert.ok(js.includes(marker),'CSV export not encrypted: '+marker);
 assert.ok(accounting.includes('window.FreeKaamCSVExport.download(name'));
 assert.ok(vault.includes("'./csv-export.js'"));
 assert.ok(helper.includes('createCsvEnvelope'));
 assert.ok(page.includes('./csv-decrypt.js'));
 assert.ok(decryptor.includes('decryptCsvEnvelope'));
 assert.ok(!js.includes("type:'text/csv"));
 assert.ok(!accounting.includes("type:'text/csv"));
});
test('CSV encryption round-trips a real CSV and authenticates the filename and contents', async () => {
 const source=await readFile(new URL('../vault-crypto.js',import.meta.url),'utf8');
 const sjcl=require('../vendor/sjcl.js');
 const context={window:{sjcl,crypto:webcrypto},TextEncoder};
 runInNewContext(source,context);
 const api=context.window.FreeKaamVaultCrypto;
 const password='Csv-Export-Password-2026!';
 const csv='\ufeff"Date","Party","Amount INR"\r\n"2026-12-10","Customer A","12500.00"\r\n';
 const envelope=api.createCsvEnvelope(password,csv,'freekaam-cashbook.csv');
 const parsed=JSON.parse(envelope);
 assert.equal(parsed.format,'freekaam-encrypted-csv');
 assert.equal(parsed.algorithm,'AES-256-GCM');
 assert.equal(parsed.kdf,'PBKDF2-HMAC-SHA256');
 assert.equal(parsed.iterations,310000);
 assert.equal(parsed.filename,'freekaam-cashbook.csv');
 assert.ok(!envelope.includes('Customer A'));
 assert.ok(!envelope.includes('12500.00'));
 const restored=api.decryptCsvEnvelope(envelope,password);
 assert.equal(restored.filename,'freekaam-cashbook.csv');
 assert.equal(restored.mimeType,'text/csv;charset=utf-8');
 assert.equal(restored.plaintext,csv);
 assert.throws(()=>api.decryptCsvEnvelope(envelope,'Wrong-Password-2026!'),/Incorrect CSV password/i);
 const renamed={...parsed,filename:'freekaam-payroll.csv'};
 assert.throws(()=>api.decryptCsvEnvelope(JSON.stringify(renamed),password),/Incorrect CSV password/i);
 assert.throws(()=>api.createCsvEnvelope('weak',csv,'export.csv'),/at least 12 characters/i);
 const pathLike=JSON.parse(api.createCsvEnvelope(password,csv,'../../export.csv'));
 assert.equal(pathLike.filename,'.._.._export.csv');
});

test('PWA updates take effect promptly and refresh cached core assets', async () => {
 const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 assert.ok(sw.includes('freekaam-v58'));
 assert.ok(sw.includes('self.skipWaiting()'));
 assert.ok(sw.includes('self.clients.claim()'));
 assert.ok(sw.includes('fetch(request)'));
 assert.ok(sw.includes('caches.delete(key)'));
});
test('GST calculator and invoice expose CGST/SGST versus IGST split', async () => {
 const [html,js]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8')]);
 for(const marker of ['gstSupplyType','invoiceSupplyType','gstBreakup']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['CGST','SGST','IGST']) assert.ok(js.includes(marker),`missing ${marker}`);
});
test('RCM invoice preview renders recipient-generated party roles and tax split correctly at runtime', async () => {
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8');
 const start=source.indexOf('function invoice(){');
 const end=source.indexOf("\n$('addInvoiceItem')",start);
 assert.ok(start>=0&&end>start,'invoice preview function boundaries must exist');
 const functionSource=source.slice(start,end);
 const render=(overrides={})=>{
  const values={
   einvoiceSupplyType:'RCMDOM',einvoiceBuyerState:'07',einvoicePos:'09',seller:'Registered Buyer Pvt Ltd',
   sellerGstin:'09ABCDE1234F1Z5',einvoiceSellerAddress:'Buyer Road',einvoiceSellerLoc:'Ghaziabad',einvoiceSellerPin:'201001',
   buyer:'Unregistered Supplier',einvoiceBuyerAddress:'Supplier Road',einvoiceBuyerLoc:'Delhi',einvoiceBuyerPin:'110001',
   buyerState:'Delhi',buyerCity:'Delhi',buyerPin:'110001',invoiceSupplyType:'intra',einvoiceIgstOnIntra:'N',
   einvoiceDiscount:'0',einvoiceOtherCharges:'0',einvoiceCess:'0',documentType:'invoice',einvoiceDocType:'INV',
   invoiceNo:'RCM-001',invoiceDate:'2026-12-15'
  };
  Object.assign(values,overrides);
  const elements=new Map();
  const get=id=>{if(!elements.has(id))elements.set(id,{value:values[id]??'',textContent:'',innerHTML:'',dataset:{}});return elements.get(id);};
  const context={document:{getElementById:get},$:get,invoiceLines:[{type:'service',qty:1,rate:1000,discount:0,gstRate:18,description:'Repair service',hsn:'9987'}],syncBuyerLocation(){},invoiceSafe:v=>String(v??'').replace(/[&<>"]/g,''),invoiceRound:v=>Math.round((Number(v)||0)*100)/100,money:n=>'₹'+Number(n).toFixed(2)};
  runInNewContext(functionSource+';globalThis.__runInvoice=invoice;',context);
  context.__runInvoice();
  return get('invoicePreview').innerHTML;
 };
 const inter=render();
 assert.match(inter,/SELF-INVOICE \(RCM\)/);
 assert.match(inter,/Supplier:<\/b> Unregistered Supplier/);
 assert.match(inter,/Supplier GSTIN:<\/b> URP/);
 assert.match(inter,/Recipient GSTIN:<\/b> 09ABCDE1234F1Z5/);
 assert.match(inter,/IGST: ₹180\.00/);
 assert.doesNotMatch(inter,/CGST: ₹90\.00/);

 const intra=render({einvoiceBuyerState:'09',einvoiceBuyerLoc:'Ghaziabad',einvoiceBuyerPin:'201002',buyerState:'Uttar Pradesh',einvoicePos:'09'});
 assert.match(intra,/CGST: ₹90\.00/);
 assert.match(intra,/SGST: ₹90\.00/);
 assert.doesNotMatch(intra,/IGST: ₹180\.00/);

 const imported=render({einvoiceSupplyType:'RCMIMP',einvoiceBuyerState:'96',einvoiceBuyerPin:'',einvoiceRcmOriginCountry:'US'});
 assert.match(imported,/Origin country: US/);
 assert.match(imported,/IGST: ₹180\.00/);
 assert.match(imported,/Reverse charge:<\/b> Yes/);
});

test('RCM printable invoice uses supplier as Seller, business as Buyer and correct tax split; sale posting is blocked', async () => {
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 for(const marker of [
  "const rcmDom=supply==='RCMDOM',rcmImp=supply==='RCMIMP',rcmSelf=rcmDom||rcmImp;",
  "const intra=rcmDom?supplierState===posState:(!rcmSelf&&$('invoiceSupplyType').value==='intra')",
  "const igst=rcmSelf?(!intra?rawGst:0)",
  "const supplierMarkup='<p><b>Supplier:</b>",
  "RCM self-invoice is a purchase-side document, not a sales invoice.",
  "'einvoiceIgstOnIntra','einvoicePos','einvoiceSellerAddress'",
  "'einvoiceBuyerAddress'",
  "'einvoiceRcmOriginCountry'",
  "'einvoiceDiscount'"
 ]) assert.ok(app.includes(marker),'missing printable RCM safeguard: '+marker);
 assert.ok(app.includes("Supplier GSTIN:</b> URP"));
 assert.ok(app.includes("Recipient GSTIN:</b>"));
});

test('RCM origin country is preserved in local invoice drafts', async () => {
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.ok(app.includes("'einvoiceCountry','einvoiceRcmOriginCountry','einvoiceRefundClaim'"));
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.includes('id="einvoiceRcmOriginCountry"'));
});

test('Invoice drafts can be saved, loaded and deleted locally without a backend', async () => {
 const [html,js]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8')]);
 for(const marker of ['savedInvoiceSelect','saveInvoiceDraft','loadInvoiceDraft','deleteInvoiceDraft']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['freekaam.invoiceDrafts.v1','localStorage.getItem','localStorage.setItem','refreshInvoiceDrafts']) assert.ok(js.includes(marker),`missing ${marker}`);
 assert.ok(!js.includes('fetch('));
});
test('Invoice draft backup export and import controls are available and schema-validated', async () => {
 const [html,js]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8')]);
 for(const marker of ['exportInvoiceDrafts','importInvoiceDrafts','invoiceDraftBackupFile']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['freekaam-invoice-drafts','payload?.version!==1','payload.drafts','file.size>2*1024*1024','valid.length>100']) assert.ok(js.includes(marker),`missing ${marker}`);
});
test('Product costing calculator supports landed costs, wastage and unit conversions', async () => {
 const [html,js,sw]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../costing.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8')]);
 for(const marker of ['Product Costing','costQty','costFreight','costLoading','costWaste','costTargetUnit']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['mass','volume','length','freight','waste','costPerUnit','costSellingPrice','costMargin','costUnitProfit']) assert.ok(js.includes(marker),`missing ${marker}`);
 assert.ok(sw.includes('./costing.js'));
});
test('Offline accounting vouchers, GST working, 2B and TDS reconciliation are available', async () => {
 const [html,js,sw]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8')]);
 for(const marker of ['Accounting Vouchers','Contra','Bank Deposit','Debit Note','Credit Note','Journal','TDS Receivable','gstBuild','twoBFile','tdsFile','accBackup']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['freekaam.accounting.v1','localStorage.setItem','GSTR-2B','TDS','freekaam-accounting-backup']) assert.ok(js.includes(marker),`missing ${marker}`);
 assert.ok(sw.includes('./accounting.js'));
 assert.ok(!js.includes('fetch('));
});
test('Accounting core includes balanced double-entry postings, parties, ledgers and trial balance', async () => {
 const [html,js,app,sw]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8')]);
 for(const marker of ['accDebit','accCredit','partySave','ledgerSave','ledgerBuild','trialRows']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['debitAccount','creditAccount','debit:total','credit:total','freekaam.parties.v1','freekaam.ledgers.v1','buildTrial']) assert.ok(js.includes(marker),`missing ${marker}`);
 for(const marker of ['freekaam.parties.v1','freekaam.ledgers.v1']) assert.ok(app.includes(marker),`backup missing ${marker}`);
 assert.ok(sw.includes('freekaam-v58'));
});
test('Accounting supports balanced multi-line journals, account ledgers and provisional statements', async () => {
 const [html,js]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8')]);
 for(const marker of ['journalLines','journalAddLine','journalSave','ledgerReportSelect','ledgerReportRows','statementProfit','statementPosition']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['function postingLines(v)','function addJournalLine','function buildLedgerReport','function buildStatements','profitLossRows','balanceSheetRows','Bank Deposit','Debit Note','Credit Note','Math.abs(totals.debit-totals.credit)>0.009','v.lines']) assert.ok(js.includes(marker),`missing ${marker}`);
});
test('Accounting backup restore validates balanced voucher lines and rolls back partial writes', async () => {
 const js=await readFile(new URL('../accounting.js',import.meta.url),'utf8');
 for(const marker of ['including ledger lines and debit/credit balance','const previous=new Map([[key,localStorage.getItem(key)]','Restore failed; previous data ','Math.abs(d-cr)>0.009']) assert.ok(js.includes(marker),`missing accounting restore safeguard: ${marker}`);
});

test('Trial balance and ledger reports exclude malformed, unbalanced or unmapped voucher postings', async () => {
 const js=await readFile(new URL('../accounting.js',import.meta.url),'utf8');
 for(const marker of ['function checkedPostingLines(v,knownAccounts)','invalidPostings++','invalid, unbalanced or unmapped ledger postings and are excluded','const checked=checkedPostingLines(v']) assert.ok(js.includes(marker),`missing posting integrity check: ${marker}`);
});
test('Accounting opening balances and audit history are stored and included in backup flows', async () => {
 const [html,js,app]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8')]);
 for(const marker of ['partyOpeningSide','ledgerOpening','ledgerOpeningSide']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['freekaam.audit.v1','const audit=','openingSide','legacy voucher(s)','audit:read(auditKey)']) assert.ok(js.includes(marker),`missing ${marker}`);
 assert.ok(app.includes('freekaam.audit.v1'));
});
test('Monthly accounting report exposes sales, purchase, expense, receipts and party-wise payments', async () => {
 const [html,js,app]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8')]);
 for(const marker of ['accountingReportMonth','monthlySales','monthlyPurchase','monthlyExpense','monthlyReceipt','monthlyPayment','monthlyNet','monthlyPartyPayments','monthlyPartyReceipts']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['function buildMonthlyAccountingReport','partyTable(\'Payment\'','partyTable(\'Receipt\'']) assert.ok(js.includes(marker),`missing ${marker}`);
 for(const marker of ['freekaam-full-backup','importFullBackup','exportFullBackup','freekaam.audit.v1']) assert.ok(app.includes(marker),`missing ${marker}`);
});
test('Indian location autocomplete and invoice customer city/state/PIN are wired offline', async () => {
 const [html,app,locations,manager]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8'),readFile(new URL('../india-locations.js',import.meta.url),'utf8'),readFile(new URL('../company-manager.js',import.meta.url),'utf8')]);
 for(const marker of ['buyerCity','buyerState','buyerPin','data-india-city','data-india-state','einvoiceBuyerLoc','einvoiceBuyerPin','einvoiceBuyerState']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['syncBuyerLocation','buyerCity','buyerState','buyerPin','codeFor(state)',"const isRcm=['RCMDOM','RCMIMP'].includes($('einvoiceSupplyType')?.value)","const defaultPos=isRcm?($('sellerGstin')?.value||'').slice(0,2):code","$('einvoicePos')?.addEventListener('input'","$('einvoiceSupplyType')?.addEventListener('change',syncBuyerLocation)"]) assert.ok(app.includes(marker),`missing ${marker}`);
 for(const marker of ['Maharashtra','Madhya Pradesh','Manipur','Meghalaya','Mizoram','Ghaziabad','Gurgaon','window.FreeKaamLocations']) assert.ok(locations.includes(marker),`missing ${marker}`);
 assert.ok(manager.includes('data-india-city')&&manager.includes('data-india-state'));
});
test('Company manager provides isolated local company profiles and removable storage namespace', async () => {
 const [html,manager,vault]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../company-manager.js',import.meta.url),'utf8'),readFile(new URL('../vault.js',import.meta.url),'utf8')]);
 assert.ok(html.includes('vault.js'));
 assert.ok(vault.includes('./company-manager.js'));
 for(const marker of ['Create Company','Manage your businesses','financialYear','booksFrom','gstin','maintainAccounts','inventory','freekaam-all-companies-backup','freekaam.company.']) assert.ok(manager.includes(marker),`missing ${marker}`);
 assert.ok(manager.includes('Storage.prototype.getItem'));
 assert.ok(manager.includes('Storage.prototype.setItem'));
 assert.ok(manager.includes('freekaam.companyRegistry.v1'));
});
test('Company profiles can be found by the same local mobile number without cloud login', async () => {
 const manager=await readFile(new URL('../company-manager.js',import.meta.url),'utf8');
 for(const marker of ['companyMobileLookup','companyMobileFind','replace(/\\D/g','matches.length','companySearchResult','data-company-open','companyCurrentDetails','freekaam.companyRegistry.v1']) assert.ok(manager.includes(marker),`missing ${marker}`);
});
test('README documents multi-company storage, mobile lookup limits and safe backup expectations', async () => {
 const readme=await readFile(new URL('../README.md',import.meta.url),'utf8');
 for(const marker of ['multiple local company profiles','identity verification','no cloud login','Export backups regularly','not audited']) assert.ok(readme.toLowerCase().includes(marker.toLowerCase()),`missing ${marker}`);
});

test('Accounting voucher safeguards require dates, unique numbers, valid ledgers and purchase GSTIN', async () => {
 const js=await readFile(new URL('../accounting.js',import.meta.url),'utf8');
 for(const marker of ["Select voucher date.","Enter a unique voucher number.","This voucher number already exists for this voucher type.","Enter supplier GSTIN for purchase register matching","Select two different ledger accounts for debit and credit."]) assert.ok(js.includes(marker),`missing safeguard: ${marker}`);
});
test('Accounting restore validates format, size, voucher types and asks before replacing local data', async () => {
 const js=await readFile(new URL('../accounting.js',import.meta.url),'utf8');
 for(const marker of ["f.size>16*1024*1024","p?.format!=='freekaam-accounting-backup'","p.version!==1","p.vouchers.length>10000","Invalid accounting backup.","if(!confirm('Restore accounting backup?"]) assert.ok(js.includes(marker),`missing restore safeguard: ${marker}`);
});
test('Balanced journal flow rejects unbalanced or malformed lines before saving', async () => {
 const js=await readFile(new URL('../accounting.js',import.meta.url),'utf8');
 for(const marker of ["lines.length<2","lines.some(x=>!x.account||x.debit>0&&x.credit>0)","Math.abs(totals.debit-totals.credit)>0.009","Balanced multi-line journal saved on this device."]) assert.ok(js.includes(marker),`missing journal safeguard: ${marker}`);
});

test('Accounting backup restore accepts every supported voucher type, including bank deposit and adjustment notes', async () => {
 const js=await readFile(new URL('../accounting.js',import.meta.url),'utf8');
 for(const type of ['Bank Deposit','Debit Note','Credit Note','Contra','Journal','TDS Receivable','TDS Payable']) assert.ok(js.includes("'"+type+"'"), 'restore allowlist missing '+type);
});



test('e-Invoice provides B2B INV-01 export, signed IRP response import and clear manual-reporting limits', async () => {
 const [html,js,mod,sw,readme]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8'),readFile(new URL('../einvoice.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8'),readFile(new URL('../README.md',import.meta.url),'utf8')]);
 for(const marker of ['einvoiceSellerAddress','einvoiceBuyerGstin','exportEInvoiceJson','importEInvoiceResponse','einvoiceResponseFile','einvoiceResult']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['hsn:String(line.hsn','einvoiceSellerState','einvoiceBuyerState']) assert.ok(js.includes(marker),`missing ${marker}`);
 for(const marker of ["Version:version","SupTyp:supply","Typ:docType","SignedQRCode","64-character IRN","beforeprint"]) assert.ok(mod.includes(marker),`missing ${marker}`);
 assert.ok(sw.includes('freekaam-v58'));assert.ok(sw.includes('./einvoice.js'));assert.ok(readme.includes('manual IRP workflow'));
});


test('e-Invoice covers SEZ/export/RCM, credit-debit notes, transport and cancellation response workflows', async () => {
 const [html,mod,sw,readme]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../einvoice.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8'),readFile(new URL('../README.md',import.meta.url),'utf8')]);
 for(const marker of ['einvoiceSupplyType','SEZWP','EXPWP','SEZWPA','RCMDOM','einvoiceDocType','CRN','DBN','einvoiceReverseCharge','einvoiceShipBillNo','einvoiceTransportMode','importEInvoiceCancel','einvoiceCancelFile']) assert.ok(html.includes(marker),`missing ${marker}`);
 for(const marker of ['Version','Schema 1.2','ExpDtls','EwbDtls','RegRev','SignedQRCode','CancelDate','cancelled','Schema 1.2']) assert.ok(mod.includes(marker),`missing ${marker}`);
 assert.ok(sw.includes('freekaam-v58'));assert.ok(readme.toLowerCase().includes('schema 1.2'));
});


test('e-Invoice item totals reconcile to the exact tax components reported to IRP', async () => {
 const mod=await readFile(new URL('../einvoice.js',import.meta.url),'utf8');
 assert.ok(mod.includes('const itemTax=round(lineC+lineS+lineI)'));
 assert.ok(mod.includes('TotItemVal:round(ass+itemTax+lineCess)'));
});

test('e-Invoice export with payment includes IGST; export without payment excludes it', async () => {
 const mod=await readFile(new URL('../einvoice.js',import.meta.url),'utf8');
 assert.ok(mod.includes("const lineI=zeroRated?(zeroRatedWithPayment?tax:0):((!intra||specialIgst)?tax:0)"));
 assert.ok(mod.includes("Pin:isExport?999999:Number(val('einvoiceBuyerPin'))"));
 assert.ok(mod.includes("(!isExport&&!/^[0-9]{6}$/.test(val('einvoiceBuyerPin')))"));
});

test('e-Invoice invoice-level discount is deducted once, not duplicated across item discounts', async () => {
 const mod=await readFile(new URL('../einvoice.js',import.meta.url),'utf8');
 assert.ok(mod.includes('const grossLine=round(x.qty*x.rate),lineDiscount=round(x.discount),ass=round(grossLine-lineDiscount),tax=round(ass*x.gst/100)'));
 assert.ok(mod.includes('TotAmt:grossLine,Discount:lineDiscount,AssAmt:ass'));
 assert.ok(mod.includes('total=round(taxable+cgst+sgst+igst+cessTotal+other-discount)'));
 assert.ok(mod.includes('ValDtls:{AssVal:taxable,CgstVal:cgst,SgstVal:sgst,IgstVal:igst,CesVal:cessTotal,StCesVal:0,Discount:discount'));
});


test('e-Invoice print remains informative offline when the QR image library is unavailable', async () => {
 const [mod,sw]=await Promise.all([
  readFile(new URL('../einvoice.js',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8')
 ]);
 assert.ok(mod.includes("QR image library is unavailable offline; use the signed payload below."));
 assert.ok(mod.includes("QR image could not be generated; use the signed payload below."));
 assert.ok(mod.includes("s.querySelector('.einvoice-payload').textContent=r.SignedQRCode"));
 assert.ok(sw.includes('freekaam-v58'));
});

test('All static HTML ids are unique; accounting party fields do not collide with operations fields', async () => {
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const ids=[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size,'HTML contains duplicate id attributes');
 for(const id of ['accPartyName','accPartyType','accPartyGstin','accPartyPhone','accPartyEmail']) assert.ok(ids.includes(id),`missing ${id}`);
});

test('e-Invoice response records are isolated per company and included in full backups', async () => {
 const cm=await readFile(new URL('../company-manager.js',import.meta.url),'utf8');
 assert.ok(cm.includes("'freekaam.einvoice.responses.v2'"));
 assert.ok(cm.includes("const companyKey = 'freekaam.company.' + activeId + '.' + key"));
 assert.ok(cm.includes("rawRemove.call(localStorage, key)"));
});

test('Accounting party form uses its own unique controls', async () => {
 const [html,js]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8')]);
 for(const id of ['accPartyName','accPartyType','accPartyGstin','accPartyPhone','accPartyEmail']) assert.ok(html.includes('id="'+id+'"'));
 for(const id of ['accPartyName','accPartyType','accPartyGstin','accPartyPhone','accPartyEmail']) assert.ok(js.includes("'"+id+"'"));
});


test('SEZ and export e-Invoice tax modes distinguish payment from no-payment supplies', async () => {
 const mod=await readFile(new URL('../einvoice.js',import.meta.url),'utf8');
 assert.ok(mod.includes("const zeroRated=isExport||isSez,zeroRatedWithPayment=['EXPWP','SEZWP','SEZWPA','SEZWPNA'].includes(supply)"));
 assert.ok(mod.includes("const lineI=zeroRated?(zeroRatedWithPayment?tax:0):((!intra||specialIgst)?tax:0)"));
 assert.ok(mod.includes("const taxSupplierState=rcmSelf?rcmSupplierState:sellerState,taxPosState=rcmSelf?pos:buyerState;"));
 assert.ok(mod.includes("if(!zeroRated&&!specialIgst&&intra&&taxSupplierState!==taxPosState)"));
});

test('Printed invoice totals include invoice-level discount, cess and other charges and match zero-rated tax modes', async () => {
 const mod=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.ok(mod.includes("const zeroRated=['EXPWP','EXPWOP','SEZWP','SEZWOP','SEZWPNA','SEZWPA'].includes(supply)"));
 assert.ok(mod.includes("const invoiceDiscount=Math.max(0,Number($('einvoiceDiscount')?.value)||0),other=Math.max(0,Number($('einvoiceOtherCharges')?.value)||0),cess=Math.max(0,Number($('einvoiceCess')?.value)||0)"));
 assert.ok(mod.includes("taxable+gst+other+cess-invoiceDiscount"));
 for(const id of ["einvoiceSupplyType","einvoiceIgstOnIntra","einvoicePos","einvoiceDiscount","einvoiceOtherCharges","einvoiceCess"]) assert.ok(mod.includes("'"+id+"'"),"missing invoice preview refresh field "+id);
});


test('GST rate selectors and e-Invoice validation include the live IRP tax master rates', async () => {
 const [html,app,einvoice]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../app.js',import.meta.url),'utf8'),
  readFile(new URL('../einvoice.js',import.meta.url),'utf8')
 ]);
 for(const rate of ['0.5','1','2','3','40']) assert.ok(html.includes('value="'+rate+'"') || html.includes('<option>'+rate+'</option>'), 'missing GST rate '+rate);
 assert.ok(app.includes('[0,0.5,1,2,3,5,12,18,28,40]'));
 assert.ok(einvoice.includes('[0,0.5,1,2,3,5,12,18,28,40]'));
});


test('Sales invoice supports item-level discounts before GST and exports them separately from invoice-level discounts', async () => {
 const [app,einvoice]=await Promise.all([
  readFile(new URL('../app.js',import.meta.url),'utf8'),
  readFile(new URL('../einvoice.js',import.meta.url),'utf8')
 ]);
 assert.ok(app.includes('data-line-field="discount"'));
 assert.ok(app.includes('function renderInvoiceLinesSummary()'));
 assert.ok(app.includes('taxable=invoiceRound(gross-itemDiscount)'));
 assert.ok(app.includes('Item-level discounts: −'));
 assert.ok(einvoice.includes("discount:round(Number(g('discount'))||0)"));
 assert.ok(einvoice.includes('TotAmt:grossLine,Discount:lineDiscount,AssAmt:ass'));
 assert.ok(einvoice.includes('items.reduce((n,x)=>n+x.AssAmt,0)'));
});


test('All-company backup refuses unreadable local data and restore requires explicit confirmation', async () => {
 const manager=await readFile(new URL('../company-manager.js',import.meta.url),'utf8');
 assert.ok(manager.includes("catch{throw new Error('Saved data for '+company.name+' could not be read"));
 assert.ok(manager.includes("if(!confirm('Restore '+p.registry.companies.length+' company profile(s)?"));
 assert.ok(manager.includes("p.registry.companies.length<1"));
 assert.ok(manager.includes("p.registry.companies.length>100"));
 assert.ok(manager.includes("ids.has(c.id)"));
 assert.ok(manager.includes("!/^[A-Za-z0-9_-]{1,100}$/.test(c.id)"));
});





test('e-Invoice schema supports notified RCM early adoption from 15 December 2026 without enabling new SEZ codes early', async () => {
 const [mod,html,readme]=await Promise.all([
  readFile(new URL('../einvoice.js',import.meta.url),'utf8'),
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../README.md',import.meta.url),'utf8')
 ]);
 assert.ok(mod.includes("docDate>='2027-01-01'||(earlyRcmCodes.includes(supply)&&docDate>='2026-12-15')"));
 assert.ok(mod.includes("earlyRcmCodes.includes(supply)&&docDate<'2026-12-15'"));
 assert.ok(mod.includes("['SEZWPA','SEZWPNA'].includes(supply)&&docDate<'2027-01-01'"));
 assert.ok(html.includes('early adoption from 15 Dec 2026'));
 assert.ok(readme.includes('15-12-2026'));
});


test('Company profiles can be edited and prefill empty sales invoice supplier details', async () => {
 const [manager,app]=await Promise.all([
  readFile(new URL('../company-manager.js',import.meta.url),'utf8'),
  readFile(new URL('../app.js',import.meta.url),'utf8')
 ]);
 for(const marker of ['companyEditToggle','Edit Company Profile','editingCompanyId','stateCode','city:String(v.city||\'\').trim()','stateCode,','gstin.slice(0,2)!==stateCode','Save changes and open company']) assert.ok(manager.includes(marker), 'missing company profile edit support: '+marker);
 for(const marker of ["window.FreeKaamCompanies?.getCurrentCompany?.()","fill('seller',companyProfile.name)","fill('sellerGstin',companyProfile.gstin)","fill('einvoiceSellerAddress',companyProfile.address)","fill('einvoiceSellerLoc',companyProfile.city)","fill('einvoiceSellerState',companyProfile.stateCode)"]) assert.ok(app.includes(marker), 'missing invoice profile prefill: '+marker);
});


test('GST working nets sales credit notes and purchase debit notes, shows tax splits and preserves negative net credit', async () => {
 const [js,html,sw]=await Promise.all([readFile(new URL('../accounting.js',import.meta.url),'utf8'),readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8')]);
 for(const marker of ['function gstTaxParts(v)','function buildGSTWorking(source=filtered())','salesCreditNotes','purchaseDebitNotes','window.FreeKaamGSTWorking={summarize:buildGSTWorking}','net.total']) assert.ok(js.includes(marker),`missing GST working logic: ${marker}`);
 for(const id of ['gst1Igst','gst1Cgst','gst1Sgst','gst1Unallocated','gst3IgstItc','gst3CgstItc','gst3SgstItc','gst3UnallocatedItc']) assert.ok(html.includes('id="'+id+'"'),`missing GST breakdown ${id}`);
 assert.ok(html.includes('may be negative'));assert.ok(sw.includes('freekaam-v58'));
});









test('Sales invoice posting includes discounts, output tax, COGS and linked stock deductions', async () => {
 const [app,acc,sw]=await Promise.all([readFile(new URL('../app.js',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8')]);
 for(const marker of ['voucherType:\'Sales\'','account:\'Customer Control\'','account:\'Output IGST\'','account:\'Output CGST\'','account:\'Output SGST\'','account:\'Cost of Goods Sold\'','account:\'Inventory\'','invoiceDiscount>taxable','Unit mismatch for','demand.set(item.id']) assert.ok(app.includes(marker),'missing sales accounting posting '+marker);
 for(const marker of ['Cost of Goods Sold','Output IGST','Output CGST','Output SGST','Output Cess']) assert.ok(acc.includes(marker));
 assert.ok(sw.includes('freekaam-v58'));
});


test('Sales invoice save rolls back stock, accounting, cashbook and issued numbers on partial failure', async () => {
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 for(const marker of ['const beforeSale=new Map([','Automatic rollback also failed: ','Stock, Accounting, Cashbook and invoice-number data were rolled back.']) assert.ok(app.includes(marker),`missing sales rollback safeguard: ${marker}`);
});


test('Manual stock purchases use weighted-average cost and roll back stock/cashbook on save failure', async () => {
 const js=await readFile(new URL('../app.js',import.meta.url),'utf8');
 for(const marker of ['(oldQty*oldCost+qty*cost)/newQty','Automatic rollback also failed:','Previous stock and cashbook data were restored where possible.']) assert.ok(js.includes(marker),`missing purchase costing safeguard: ${marker}`);
});


test('Full backup round-trips party/ledger masters, audit history and saved IRP responses', async () => {
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 for(const marker of ["'freekaam.parties.v1'","'freekaam.ledgers.v1'","'freekaam.audit.v1'","'freekaam.einvoice.responses.v2'",'Party master data failed validation.','Ledger master data failed validation.','Audit history failed validation.','Saved e-Invoice IRP response data failed validation.']) assert.ok(app.includes(marker),`missing full-backup section validation: ${marker}`);
});


test('Full backup restore preserves item groups and sub-groups with valid parent references', async () => {
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.ok(app.includes('Array.isArray(v?.groups)?v.groups:[]'));
 assert.ok(app.includes('Array.isArray(v?.subGroups)?v.subGroups:[]'));
 assert.ok(app.includes('groups,subGroups};'));
 assert.ok(app.includes('item group data failed validation.'));
});

test('Manual purchase entry posts GST splits, cess, ITC, supplier control and item groups safely', async () => {
 const [html,app,accounting,sw]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8')]);
 for(const marker of ['piGroup','piSubGroup','piUnit','piSupplyType','piCess','piItc','piPaymentMode','piHistoryRows','piCgst','piSgst','piIgst','piCancelItem']) assert.ok(html.includes(marker),'missing purchase control '+marker);
 for(const marker of ['function piLineValues','account:\'Input GST\'','account:\'Input Cess\'','Supplier Control','account:creditAccount','freekaam.accounting.v1','freekaam.parties.v1','weighted','supplier invoice number','Previous stock, cashbook, purchase, accounting and supplier records were restored']) assert.ok(app.includes(marker),'missing purchase accounting safeguard '+marker);
 assert.ok(!app.includes('scanGroup'),'stale OCR group selector reference remains');
 assert.ok(accounting.includes("['Input Cess','Asset']"));
 assert.ok(sw.includes('freekaam-v58'));
});

test('Every visible navigation tab points to an existing panel', async () => {
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const tabs=[...html.matchAll(/data-tab="([^"]+)"/g)].map(x=>x[1]);
 for(const id of tabs) assert.ok(html.includes('id="'+id+'"'), 'navigation tab has no panel: '+id);
});


test('All-company backup restore preflights storage and rolls back partial writes atomically', async () => {
 const js=await readFile(new URL('../company-manager.js',import.meta.url),'utf8');
 for(const marker of ['unknown company','estimatedBytes>12*1024*1024','const touchedKeys=[...restoreEntries.map(x=>x.storageKey),REGISTRY_KEY,ACTIVE_KEY]','before=new Map(touchedKeys.map(key=>[key,rawGet.call(localStorage,key)]))','for(const [key,value] of before)','previous company data ','registry=safeParse(rawGet.call(localStorage,REGISTRY_KEY),registry)']) assert.ok(js.includes(marker), 'missing atomic restore safeguard: '+marker);
});


test('e-Invoice keeps item discounts in item lines and invoice discount at ValDtls level', async () => {
 const source=await readFile(new URL('../einvoice.js',import.meta.url),'utf8');
 const marker='render();'+String.fromCharCode(10)+'})();';
 const position=source.lastIndexOf(marker);
 assert.notEqual(position,-1,'test harness must find the production initialization tail');
 const instrumented=source.slice(0,position)+'globalThis.__buildPayload=build;'+String.fromCharCode(10)+source.slice(position);
 const values={
  invoiceNo:'INV-1',invoiceDate:'2026-12-04',documentType:'invoice',einvoiceSupplyType:'B2B',einvoiceDocType:'INV',
  sellerGstin:'09ABCDE1234F1Z5',einvoiceSellerState:'09',seller:'Seller Pvt Ltd',einvoiceSellerAddress:'Main Road',einvoiceSellerLoc:'Ghaziabad',einvoiceSellerPin:'201001',
  einvoiceBuyerGstin:'09FGHIJ5678K1Z2',einvoiceBuyerState:'09',buyer:'Buyer Pvt Ltd',einvoiceBuyerAddress:'Market Road',einvoiceBuyerLoc:'Ghaziabad',einvoiceBuyerPin:'201002',
  einvoicePos:'09',invoiceSupplyType:'intra',einvoiceIgstOnIntra:'N',einvoiceReverseCharge:'N',einvoiceDiscount:'150',einvoiceOtherCharges:'20',einvoiceCess:'0'
 };
 const rows=[
  {description:'Consulting service',hsn:'9983',unit:'NOS',type:'service',qty:'1',rate:'1000',discount:'100',gstRate:'18'},
  {description:'Printed material',hsn:'4911',unit:'NOS',type:'goods',qty:'1',rate:'500',discount:'0',gstRate:'5'}
 ].map(row=>({querySelector(selector){const key=selector.match(/data-line-field="([^"]+)"/)?.[1];return key?{value:row[key]??''}:null;}}));
 const elements=new Map();
 const getElementById=id=>{if(!elements.has(id))elements.set(id,{value:values[id]??'',textContent:'',innerHTML:'',addEventListener(){},click(){},querySelector(){return null;}});return elements.get(id);};
 const context={document:{getElementById,querySelectorAll(selector){return selector==='[data-invoice-line]'?rows:[];},createElement(){return {addEventListener(){}};}},window:{addEventListener(){}},localStorage:{getItem(){return null;},setItem(){}},Date,Number,Math,JSON,Array,String,Error,Blob:class{},URL:{}};
 runInNewContext(instrumented,context);
 const payload=context.__buildPayload();
 const sum=key=>payload.ItemList.reduce((total,item)=>total+Number(item[key]||0),0);
 assert.equal(sum('Discount'),100,'only item-level discount belongs in ItemList');
 assert.equal(sum('AssAmt'),1400,'taxable value reflects the item-level discount only');
 assert.equal(payload.ValDtls.AssVal,1400);
 assert.equal(payload.ValDtls.CgstVal+payload.ValDtls.SgstVal,187);
 assert.equal(payload.ValDtls.Discount,150,'invoice-level discount remains in ValDtls');
 assert.equal(payload.ValDtls.TotInvVal,1457);
 assert.equal(sum('TotItemVal')+payload.ValDtls.OthChrg-payload.ValDtls.Discount,payload.ValDtls.TotInvVal);
});


test('e-Invoice creates recipient-generated RCMDOM and RCMIMP self-invoices with correct parties, reverse charge and EWB rules', async () => {
 const source=await readFile(new URL('../einvoice.js',import.meta.url),'utf8');
 const marker='render();'+String.fromCharCode(10)+'})();';
 const position=source.lastIndexOf(marker);
 assert.notEqual(position,-1);
 const instrumented=source.slice(0,position)+'globalThis.__buildPayload=build;'+String.fromCharCode(10)+source.slice(position);
 const base={
  invoiceNo:'RCM-001',invoiceDate:'2026-12-15',documentType:'invoice',einvoiceDocType:'INV',
  seller:'Recipient Business Pvt Ltd',sellerGstin:'09ABCDE1234F1Z5',
  einvoiceSellerAddress:'Business Road',einvoiceSellerLoc:'Ghaziabad',einvoiceSellerPin:'201001',einvoiceSellerState:'09',
  buyer:'Unregistered Service Supplier',buyerCity:'Delhi',buyerState:'Delhi',buyerPin:'110001',
  einvoiceBuyerGstin:'',einvoiceBuyerAddress:'Supplier Road',einvoiceBuyerLoc:'Delhi',einvoiceBuyerPin:'110001',einvoiceBuyerState:'07',
  einvoicePos:'09',invoiceSupplyType:'inter',einvoiceIgstOnIntra:'N',einvoiceReverseCharge:'N',
  einvoiceDiscount:'0',einvoiceOtherCharges:'0',einvoiceCess:'0',einvoiceDistance:'120'
 };
 const makePayload=(values,row)=>{
  const elements=new Map();
  const getElementById=id=>{if(!elements.has(id))elements.set(id,{value:values[id]??'',textContent:'',innerHTML:'',addEventListener(){},click(){},querySelector(){return null;}});return elements.get(id);};
  const rows=[{querySelector(selector){const key=selector.match(/data-line-field="([^"]+)"/)?.[1];return key?{value:row[key]??''}:null;}}];
  const context={document:{getElementById,querySelectorAll(selector){return selector==='[data-invoice-line]'?rows:[];},createElement(){return {addEventListener(){}};}},window:{addEventListener(){}},localStorage:{getItem(){return null;},setItem(){}},Date,Number,Math,JSON,Array,String,Error,Blob:class{},URL:{}};
  runInNewContext(instrumented,context);
  return context.__buildPayload();
 };
 const domestic=makePayload({...base,einvoiceSupplyType:'RCMDOM',einvoiceRcmOriginCountry:''},{description:'Consulting service',hsn:'9983',unit:'NOS',type:'service',qty:'1',rate:'1000',discount:'0',gstRate:'18'});
 assert.equal(domestic.Version,'1.2');
 assert.equal(domestic.TranDtls.SupTyp,'RCMDOM');
 assert.equal(domestic.TranDtls.RegRev,'Y');
 assert.equal(domestic.SellerDtls.Gstin,'URP');
 assert.equal(domestic.SellerDtls.LglNm,'Unregistered Service Supplier');
 assert.equal(domestic.SellerDtls.Stcd,'07');
 assert.equal(domestic.SellerDtls.Pin,110001);
 assert.equal(domestic.BuyerDtls.Gstin,'09ABCDE1234F1Z5');
 assert.equal(domestic.BuyerDtls.LglNm,'Recipient Business Pvt Ltd');
 assert.equal(domestic.BuyerDtls.Stcd,'09');
 assert.equal(domestic.ValDtls.IgstVal,180);
 assert.ok(!Object.hasOwn(domestic,'EwbDtls'));
 const domesticIntra=makePayload({...base,invoiceNo:'RCM-INTRA-001',einvoiceSupplyType:'RCMDOM',einvoiceBuyerState:'09',einvoiceBuyerLoc:'Ghaziabad',einvoiceBuyerPin:'201001',einvoicePos:'09'},{description:'Local repair service',hsn:'9987',unit:'NOS',type:'service',qty:'1',rate:'1000',discount:'0',gstRate:'18'});
 assert.equal(domesticIntra.ValDtls.CgstVal,90);
 assert.equal(domesticIntra.ValDtls.SgstVal,90);
 assert.equal(domesticIntra.ValDtls.IgstVal,0);

 const imported=makePayload({...base,invoiceNo:'RCM-IMP-001',einvoiceSupplyType:'RCMIMP',einvoiceRcmOriginCountry:'US',einvoiceBuyerPin:''},{description:'Cloud hosting service',hsn:'998315',unit:'NOS',type:'service',qty:'1',rate:'1000',discount:'0',gstRate:'18'});
 assert.equal(imported.TranDtls.SupTyp,'RCMIMP');
 assert.equal(imported.TranDtls.RegRev,'Y');
 assert.equal(imported.SellerDtls.Gstin,'URP');
 assert.equal(imported.SellerDtls.Stcd,'96');
 assert.ok(!Object.hasOwn(imported.SellerDtls,'Pin'));
 assert.equal(imported.BuyerDtls.Gstin,'09ABCDE1234F1Z5');
 assert.equal(imported.ItemList[0].IsServc,'Y');
 assert.equal(imported.ItemList[0].OrgCntry,'US');
 assert.equal(imported.ValDtls.IgstVal,180);
 assert.ok(!Object.hasOwn(imported,'EwbDtls'));
 assert.throws(()=>makePayload({...base,einvoiceSupplyType:'RCMIMP',einvoiceRcmOriginCountry:'IN'},{description:'Cloud hosting service',hsn:'998315',unit:'NOS',type:'service',qty:'1',rate:'1000',discount:'0',gstRate:'18'}),/country code other than IN/);
 assert.throws(()=>makePayload({...base,einvoiceSupplyType:'RCMIMP',einvoiceRcmOriginCountry:'US'},{description:'Laptop',hsn:'847130',unit:'NOS',type:'goods',qty:'1',rate:'1000',discount:'0',gstRate:'18'}),/Every RCMIMP item must be a service/);
});

test('GST calculator computes inclusive, exclusive and intra/inter-state tax accurately at runtime', async () => {
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8');
 const start=source.indexOf('function calcGST(){');
 const end=source.indexOf("['gstAmount'",start);
 assert.ok(start>=0&&end>start);
 const elements=new Map();
 const values={gstAmount:'1180',gstRate:'18',gstMode:'inclusive',gstSupplyType:'intra'};
 const get=id=>{if(!elements.has(id))elements.set(id,{value:values[id]??'',textContent:''});return elements.get(id);};
 const money=n=>'₹'+(Number.isFinite(n)?n:0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
 const context={$:get,money};
 runInNewContext(source.slice(start,end)+';globalThis.__calcGST=calcGST;',context);
 context.__calcGST();
 assert.equal(get('taxable').textContent,'₹1,000.00');
 assert.equal(get('gstTax').textContent,'₹180.00');
 assert.equal(get('gstBreakup').textContent,'CGST ₹90.00 + SGST ₹90.00');
 assert.equal(get('gstTotal').textContent,'₹1,180.00');
 get('gstSupplyType').value='inter';
 context.__calcGST();
 assert.equal(get('gstBreakup').textContent,'IGST ₹180.00');
 get('gstAmount').value='1000';get('gstMode').value='exclusive';
 context.__calcGST();
 assert.equal(get('taxable').textContent,'₹1,000.00');
 assert.equal(get('gstTax').textContent,'₹180.00');
 assert.equal(get('gstTotal').textContent,'₹1,180.00');
});

test('Salary calculator returns gross pay, deductions and take-home at runtime', async () => {
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8');
 const start=source.indexOf('function calcSalary(){');
 const end=source.indexOf("['basic'",start);
 assert.ok(start>=0&&end>start);
 const values={basic:'20000',hra:'8000',allowance:'4000',pf:'1800',ptax:'200',deduct:'1000'};
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{value:values[id]??'',textContent:''});return elements.get(id);};
 const money=n=>'₹'+(Number.isFinite(n)?n:0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
 const context={$:get,money};
 runInNewContext(source.slice(start,end)+';globalThis.__calcSalary=calcSalary;',context);
 context.__calcSalary();
 assert.equal(get('gross').textContent,'₹32,000.00');
 assert.equal(get('deductions').textContent,'₹3,000.00');
 assert.equal(get('takehome').textContent,'₹29,000.00');
});

test('Product costing calculates wastage-adjusted landed unit cost and rejects incompatible units at runtime', async () => {
 const source=await readFile(new URL('../costing.js',import.meta.url),'utf8');
 const start=source.indexOf('const units={');
 const end=source.indexOf("$('calculateCost')",start);
 assert.ok(start>=0&&end>start);
 const values={costQty:'100',costPrice:'10000',costGst:'1800',costFreight:'200',costLoading:'100',costOther:'50',costWaste:'10',costTargetQty:'1',costUnit:'kg',costTargetUnit:'kg',costSellingPrice:'150',costCustomName:'',costCustomFactor:'1',costName:'Test product',costCategory:'Raw material'};
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{value:values[id]??'',textContent:'',hidden:false});return elements.get(id);};
 const context={document:{getElementById:get},$:get};
 runInNewContext(source.slice(start,end)+';globalThis.__calculateCost=calculate;',context);
 context.__calculateCost();
 assert.equal(get('costTotal').textContent,'₹12,150.00');
 assert.equal(get('costUsable').textContent,'90 kg');
 assert.equal(get('costPerUnit').textContent,'₹135.00');
 assert.equal(get('costUnitProfit').textContent,'₹15.00');
 assert.equal(get('costMargin').textContent,'10.00%');
 get('costTargetUnit').value='litre';
 context.__calculateCost();
 assert.match(get('costError').textContent,/cannot be converted automatically/);
 assert.equal(get('costResults').hidden,true);
});

test('Static app package loads the encrypted vault before business application scripts', async () => {
 const [html,sw,vault,cryptoCode,app,accounting,costing,einvoice,manager]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8'),
  readFile(new URL('../vault.js',import.meta.url),'utf8'),
  readFile(new URL('../vault-crypto.js',import.meta.url),'utf8'),
  readFile(new URL('../app.js',import.meta.url),'utf8'),
  readFile(new URL('../accounting.js',import.meta.url),'utf8'),
  readFile(new URL('../costing.js',import.meta.url),'utf8'),
  readFile(new URL('../einvoice.js',import.meta.url),'utf8'),
  readFile(new URL('../company-manager.js',import.meta.url),'utf8')
 ]);
 const htmlScripts=[...html.matchAll(/<script[^>]+src=["']\.\/([^"']+)["']/g)].map(m=>m[1]);
 assert.deepEqual(htmlScripts,['app-install.js','vendor/sjcl.js','vault-crypto.js','vault.js','analytics.js']);
 const appList=vault.match(/const APP_SCRIPTS = \[([\s\S]*?)\];/);
 assert.ok(appList,'vault must declare app script loading order');
 const appScripts=[...appList[1].matchAll(/["']\.\/([^"']+)["']/g)].map(m=>m[1]);
 assert.deepEqual(appScripts,['date-utils.js','csv-export.js','india-locations.js','company-manager.js','app.js','costing.js','accounting.js','vendor/qrcode.min.js','einvoice.js']);
 for(const file of [...htmlScripts,...appScripts]) await readFile(new URL('../'+file,import.meta.url),'utf8');
 const source=app+'\n'+accounting+'\n'+costing+'\n'+einvoice+'\n'+manager+'\n'+vault;
 const cache=sw.match(/const CORE_FILES\s*=\s*\[([^\]]+)\]/);
 assert.ok(cache,'service worker core asset list must exist');
 const cached=[...cache[1].matchAll(/["']\.\/([^"']+)["']/g)].map(m=>m[1]).filter(x=>x!=='');
 for(const file of cached) await readFile(new URL('../'+file,import.meta.url),'utf8');
 for(const file of ['vendor/sjcl.js','vault-crypto.js','vault.js','csv-export.js','csv-decrypt.html','csv-decrypt.js','download.html','app-install.js','vendor/SJCL-LICENSE.txt']) assert.ok(cached.includes(file),'vault asset missing from offline cache: '+file);
 const buttons=[...html.matchAll(/<button\b[^>]*\bid=["']([^"']+)["']/gi)].map(m=>m[1]);
 assert.equal(buttons.length,new Set(buttons).size,'button ids must be unique');
 for(const id of buttons) assert.ok(source.includes("'"+id+"'")||source.includes('"'+id+'"'), 'button id has no app code reference: '+id);
 assert.ok(app.includes("if(saleButton){saleButton.disabled=isRcm"),'RCM mode must disable stock sale action');
 assert.ok(cryptoCode.includes('sjcl.mode.gcm'));
});

test('Public launch metadata clearly presents FreeKaam as free and discoverable', async () => {
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 for(const marker of ['name="robots" content="index,follow','rel="canonical" href="https://freekaam.onrender.com/"','property="og:title"','name="twitter:card"','"@type":"WebApplication"','"price":"0"','No signup or subscription']) assert.ok(html.includes(marker),'missing public launch metadata: '+marker);
});


test('PWA manifest declares an app identity and an install icon cached for offline use', async () => {
 const [manifest,sw]=await Promise.all([
  readFile(new URL('../manifest.webmanifest',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8')
 ]);
 const app=JSON.parse(manifest);
 assert.equal(app.name,'FreeKaam Business Tools');
 assert.equal(app.start_url,'./');
 assert.ok(app.icons.some(icon=>icon.src==='./icon.svg'&&icon.type==='image/svg+xml'));
 assert.ok(sw.includes("'./icon.svg'"));
 assert.ok(sw.includes('freekaam-v58'));
});

test('All-company restore rejects incomplete data and malformed company settings before writing', async () => {
 const manager=await readFile(new URL('../company-manager.js',import.meta.url),'utf8');
 for(const marker of [
  "Object.prototype.hasOwnProperty.call(p.data[c.id],key)",
  "Backup is incomplete: a company data section is missing. No data was changed.",
  "typeof c[field]!=='string'||c[field].length>500",
  "typeof c[field]!=='boolean'",
  "Backup contains data that cannot be restored"
 ]) assert.ok(manager.includes(marker),`missing all-company restore safeguard: ${marker}`);
});

test('All-company backups use password-derived AES-256-GCM encryption and reject wrong passwords before restore', async () => {
 const manager=await readFile(new URL('../company-manager.js',import.meta.url),'utf8');
 for(const marker of ['freekaam-encrypted-all-companies-backup','AES-256-GCM','PBKDF2-SHA256','BACKUP_ITERATIONS = 310000','name:\'AES-GCM\'','name:\'PBKDF2\'','Wrong password or damaged backup. No company data was changed.','Passwords do not match.']) assert.ok(manager.includes(marker),`missing encrypted backup safeguard: ${marker}`);
});

test('Cashbook, stock items and customer/vendor contacts support safe editing and cancellation', async () => {
 const [html,app,sw,readme]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../app.js',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8'),
  readFile(new URL('../README.md',import.meta.url),'utf8')
 ]);
 for(const id of ['cancelLedgerEdit','cancelStockEdit','cancelPartyEdit']) assert.ok(html.includes('id="'+id+'"'), 'missing '+id+' control');
 for(const marker of ['data-ledger-edit','ledgerEditingId','Update entry','data-stock-edit','stockEditingId','Unit cannot be changed while stock quantity is above zero','data-party-edit','partyEditingId','Update contact']) assert.ok(app.includes(marker), 'missing edit workflow '+marker);
 assert.ok(sw.includes('freekaam-v58'));
 assert.ok(readme.includes('add/edit/delete'));
});

test('Accounting supports safe editing only for standalone two-ledger vouchers and refreshes derived reports', async () => {
 const [html,js,sw,readme]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../accounting.js',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8'),
  readFile(new URL('../README.md',import.meta.url),'utf8')
 ]);
 for(const marker of ['accCancelEdit','accStatus']) assert.ok(html.includes(marker),'missing accounting edit UI '+marker);
 for(const marker of ['data-acc-edit','editableVoucherTypes','editingVoucherId','Update voucher','Only standalone two-ledger vouchers can be edited here','buildTrial();buildStatements();buildMonthlyAccountingReport();']) assert.ok(js.includes(marker),'missing safe voucher edit behavior '+marker);
 assert.ok(sw.includes('freekaam-v58'));
 assert.ok(readme.includes('Standalone two-ledger vouchers can be edited'));
});

test('Purchase invoice item rows can be edited or cancelled without duplicating them', async () => {
 const [html,app]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8')]);
 assert.ok(html.includes('id="piCancelItem"'));
 for(const marker of ['purchaseEditingIndex','data-pi-edit','Update purchase item','resetPurchaseItemEditor']) assert.ok(app.includes(marker),'missing purchase line editor '+marker);
});
test('Saved stock and group references are protected from accidental deletion', async () => {
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 for(const marker of ['referencedPurchase','referencedDraft','cannot be deleted without breaking those references','saved purchase history','Existing vouchers and invoices will remain']) assert.ok(app.includes(marker),'missing reference protection '+marker);
});
test('Date defaults use the device local calendar rather than UTC date slicing', async () => {
 const [html,app,accounting,manager,sw,dates,vault]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8'),readFile(new URL('../accounting.js',import.meta.url),'utf8'),readFile(new URL('../company-manager.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8'),readFile(new URL('../date-utils.js',import.meta.url),'utf8'),readFile(new URL('../vault.js',import.meta.url),'utf8')
 ]);
 assert.ok(vault.includes('./date-utils.js'));assert.ok(sw.includes('date-utils.js')&&sw.includes('freekaam-v58'));
 assert.ok(dates.includes('getFullYear()')&&dates.includes('getMonth()')&&dates.includes('getDate()'));
 assert.ok(app.includes('const localToday=')&&app.includes('localMonthStart(now)'));
 assert.ok(accounting.includes('window.FreeKaamDates?.today?.()'));assert.ok(manager.includes('window.FreeKaamDates?.today?.()'));
 assert.ok(!app.includes("new Date().toISOString().slice(0,10)"));assert.ok(!app.includes("now.toISOString().slice(0,10)"));
 const code=dates;
 class SimulatedLocalDate extends Date {
  constructor(...args){super(...(args.length?args:['2026-12-06T18:30:00.000Z']))}
  getFullYear(){return this.getTime()===new Date('2026-12-06T18:30:00.000Z').getTime()?2026:super.getFullYear()}
  getMonth(){return this.getTime()===new Date('2026-12-06T18:30:00.000Z').getTime()?11:super.getMonth()}
  getDate(){return this.getTime()===new Date('2026-12-06T18:30:00.000Z').getTime()?7:super.getDate()}
 }
 const context={window:{},Date:SimulatedLocalDate};
 runInNewContext(code,context);
 assert.equal(context.window.FreeKaamDates.today(),'2026-12-07');
 assert.equal(context.window.FreeKaamDates.monthStart(),'2026-12-01');
 assert.equal(context.window.FreeKaamDates.monthEnd('2026-02'),'2026-02-28');
});


test('FreeKaam blocks third-party scripts, disables unconsented analytics and applies a restrictive CSP', async () => {
 const [html,vault]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../vault.js',import.meta.url),'utf8')]);
 assert.match(html,/Content-Security-Policy/);
 const csp=html.match(/Content-Security-Policy" content="([^"]+)"/)?.[1]||'';
 assert.ok(csp.includes("script-src 'self'"));
 assert.ok(!/script-src[^;]*unsafe-inline/.test(csp));
 assert.ok(csp.includes("object-src 'none'"));
 assert.ok(csp.includes("base-uri 'self'"));
 assert.ok(csp.includes("https://www.googletagmanager.com"));
 assert.ok(csp.includes("https://www.google-analytics.com"));
 assert.ok(!html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, "").includes("googletagmanager.com"));
 assert.ok(html.includes('src="./analytics.js"'));
 assert.ok(!html.includes("G-HG41FD4J1T"));
 assert.ok(vault.includes("./vendor/qrcode.min.js"));
 assert.ok(!html.includes("cdnjs.cloudflare.com"));
});
test('Accounting backup exports are password encrypted and legacy clear backups require a warning', async () => {
 const js=await readFile(new URL('../accounting.js',import.meta.url),'utf8');
 for(const marker of ["freekaam-encrypted-accounting-backup","AES-256-GCM","PBKDF2-SHA256","ACCOUNTING_BACKUP_ITERATIONS=310000","Wrong password or damaged backup. No accounting data was changed.","This older accounting backup is NOT encrypted"]) assert.ok(js.includes(marker),'missing encrypted backup control: '+marker);
 assert.ok(!js.includes("new Blob([JSON.stringify(payload,null,2)]"),"Accounting backup must not export plain JSON");
});
test('QR library is self-hosted and included in the offline app shell', async () => {
 const [html,sw,license,library,vault]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8'),
  readFile(new URL('../vendor/QRCODEJS-LICENSE.txt',import.meta.url),'utf8'),
  readFile(new URL('../vendor/qrcode.min.js',import.meta.url),'utf8'),
  readFile(new URL('../vault.js',import.meta.url),'utf8')
 ]);
 assert.ok(vault.includes('./vendor/qrcode.min.js'));
 assert.ok(sw.includes('./vendor/qrcode.min.js'));
 assert.ok(sw.includes('freekaam-v58'));
 assert.ok(license.includes('MIT License'));
 assert.ok(library.length>10000);
});

test('Release marker is bundled in the website source and PWA offline cache', async () => {
 const [html,sw,release]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8'),
  readFile(new URL('../release.json',import.meta.url),'utf8')
 ]);
 const marker=JSON.parse(release);
 assert.equal(marker.version,'2026.12.14-tool-links-v58');
 assert.equal(marker.serviceWorkerCache,'freekaam-v58');
 assert.ok(html.includes(marker.version));
 assert.ok(html.includes('./app-install.js'));
 assert.ok(html.includes('./download.html'));
 assert.equal(marker.canonicalUrl,'https://freekaam.onrender.com/');
 assert.equal(marker.sourceBranch,'main');
 assert.equal(marker.distribution.nativeApkPublished,false);
 assert.equal(marker.distribution.autoUpdateWhileOnline,true);
 assert.ok(sw.includes('./release.json'));
 assert.ok(sw.includes(marker.serviceWorkerCache));
 assert.equal(marker.localVault.enabled,true);
});
test('Security page discloses the local data boundary and encrypted backup limits', async () => {
 const [html,page,sw,sitemap]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../security.html',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8'),
  readFile(new URL('../sitemap.xml',import.meta.url),'utf8')
 ]);
 assert.ok(html.includes('./security.html'));
 assert.ok(page.includes('AES-256-GCM'));
 assert.ok(page.includes('master password'));
 assert.ok(page.includes('cannot be recovered'));
 assert.ok(page.includes('CSV exports are password-encrypted'));
 assert.ok(sw.includes('./security.html'));
 assert.ok(sitemap.includes('/security.html'));
});


test('Local vault performs PBKDF2-derived AES-256-GCM encryption and authenticates storage keys', async () => {
 const source=await readFile(new URL('../vault-crypto.js',import.meta.url),'utf8');
 const sjcl=require('../vendor/sjcl.js');
 const context={window:{sjcl,crypto:webcrypto}};
 runInNewContext(source,context);
 const api=context.window.FreeKaamVaultCrypto;
 const password='Secure-Local-Vault-2026!';
 const created=api.createMetadata(password);
 assert.equal(created.meta.algorithm,'AES-256-GCM');
 assert.equal(created.meta.kdf,'PBKDF2-HMAC-SHA256');
 assert.equal(created.meta.iterations,310000);
 assert.equal(created.meta.state,'migrating');
 assert.equal(Array.from(api.unlock(password,created.meta)).join(','),Array.from(created.keyBits).join(','));
 const plaintext='Customer GSTIN 09ABCDE1234F1Z5 invoice value 125000';
 const keyName='freekaam.company.company1.freekaam.accounting.v1';
 const sealed=api.encrypt(created.keyBits,plaintext,keyName);
 assert.ok(sealed.startsWith(api.PREFIX));
 assert.ok(!sealed.includes('09ABCDE1234F1Z5'));
 assert.equal(api.decrypt(created.keyBits,sealed,keyName),plaintext);
 assert.throws(()=>api.decrypt(created.keyBits,sealed,'freekaam.company.company2.freekaam.accounting.v1'),/authentication failed/i);
 class MemoryStorage {
  constructor(){this.items=new Map()}
  get length(){return this.items.size}
  key(index){return [...this.items.keys()][index]??null}
  getItem(name){return this.items.has(String(name))?this.items.get(String(name)):null}
  setItem(name,value){this.items.set(String(name),String(value))}
  removeItem(name){this.items.delete(String(name))}
  clear(){this.items.clear()}
 }
 const store=new MemoryStorage();
 store.setItem(api.META_KEY,JSON.stringify(created.meta));
 let activeKey=created.keyBits;
 api.installStorageAdapter(store,MemoryStorage,()=>activeKey);
 const secret='supplier-bank-ledger-sensitive-data';
 store.setItem('freekaam.accounting.v1',secret);
 assert.ok(store.items.get('freekaam.accounting.v1').startsWith(api.PREFIX));
 assert.ok(!store.items.get('freekaam.accounting.v1').includes(secret));
 assert.equal(store.getItem('freekaam.accounting.v1'),secret);
 store.clear();
 assert.notEqual(store.getItem(api.META_KEY),null);
 assert.equal(store.getItem('freekaam.accounting.v1'),null);
 store.setItem('freekaam.cashbook.v1',secret);
 activeKey=null;
 assert.throws(()=>store.getItem('freekaam.cashbook.v1'),/locked/i);
 assert.throws(()=>store.setItem('freekaam.cashbook.v1','new value'),/locked/i);
});

test('Vault gates legacy-data migration, reload-locks and documents unrecoverable master password', async () => {
 const [html,vault,cryptoCode,sw]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../vault.js',import.meta.url),'utf8'),
  readFile(new URL('../vault-crypto.js',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8')
 ]);
 assert.ok(html.includes('./vendor/sjcl.js')&&html.includes('./vault-crypto.js')&&html.includes('./vault.js'));
 assert.ok(vault.includes("currentMeta.state = 'migrating'"));
 assert.ok(vault.includes('await finishMigration()'));
 assert.ok(vault.includes('10 * 60 * 1000'));
 assert.ok(vault.includes('5 * 60 * 1000'));
 assert.ok(vault.includes('window.location.reload()'));
 assert.ok(vault.includes('This password cannot be reset'));
 assert.ok(vault.includes('clearVaultKey'));
 assert.ok(vault.includes('same master password to resume'));
 assert.ok(vault.includes("persisted?.state === 'migrating'"));
 assert.ok(vault.includes('same master password to resume'));
 assert.ok(cryptoCode.includes('PBKDF2-HMAC-SHA256'));
 assert.ok(cryptoCode.includes('keyBits.fill(0)'));
 assert.ok(cryptoCode.includes('associatedName'));
 assert.ok(sw.includes('freekaam-v58'));
});

test('CSV decryptor is a standalone local-only page with same-origin cryptography scripts', async () => {
 const [page,js,sw]=await Promise.all([readFile(new URL('../csv-decrypt.html',import.meta.url),'utf8'),readFile(new URL('../csv-decrypt.js',import.meta.url),'utf8'),readFile(new URL('../sw.js',import.meta.url),'utf8')]);
 assert.ok(page.includes('script-src \'self\''));
 assert.ok(page.includes('./vendor/sjcl.js')&&page.includes('./vault-crypto.js')&&page.includes('./csv-decrypt.js'));
 assert.ok(js.includes('decryptCsvEnvelope'));
 assert.ok(js.includes('new Blob([result.plaintext]'));
 assert.ok(!js.includes('fetch(')&&!js.includes('XMLHttpRequest'));
 assert.ok(sw.includes('./csv-decrypt.html')&&sw.includes('./csv-decrypt.js'));
});

test('Official install guide and native PWA install prompt point customers to the canonical latest source', async () => {
 const [page,install,html,worker,release,readme]=await Promise.all([
  readFile(new URL('../download.html',import.meta.url),'utf8'),
  readFile(new URL('../app-install.js',import.meta.url),'utf8'),
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8'),
  readFile(new URL('../release.json',import.meta.url),'utf8'),
  readFile(new URL('../README.md',import.meta.url),'utf8')
 ]);
 const marker=JSON.parse(release);
 assert.ok(page.includes('https://freekaam.onrender.com/'));
 assert.ok(page.includes(marker.version),'install page must display the exact current release version');
 assert.ok(page.includes('https://github.com/8130518465/freekaam/archive/refs/heads/main.zip'));
 assert.ok(page.includes('PWA'));
 assert.ok(page.includes('static copy'));
 assert.ok(page.includes('signed APK is not published yet'));
 assert.ok(install.includes("beforeinstallprompt"));
 assert.ok(install.includes("appinstalled"));
 assert.ok(html.includes('./app-install.js'));
 assert.ok(html.includes('./download.html'));
 assert.ok(worker.includes('./download.html')&&worker.includes('./app-install.js'));
 assert.ok(readme.includes(marker.version));
 assert.equal(marker.distribution.sourceBranch,'main');
 assert.equal(marker.distribution.autoUpdateWhileOnline,true);
});


test('Free business tools and guides use the same clear quick-action treatment as the homepage hero', async () => {
 const [html,css]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../styles.css',import.meta.url),'utf8')
 ]);
 assert.ok(html.includes('class="seo-resources"'));
 assert.ok(css.includes('.seo-resources nav{display:grid;'));
 assert.ok(css.includes('.seo-resources a{display:flex;'));
 assert.ok(css.includes('background:var(--lime)'));
 assert.ok(css.includes('.seo-resources a::after{content:"↗"'));
});
test('Android-ready manifest exposes 192 and 512 PNG launcher icons and caches them offline', async () => {
 const [manifestText,sw]=await Promise.all([
  readFile(new URL('../manifest.webmanifest',import.meta.url),'utf8'),
  readFile(new URL('../sw.js',import.meta.url),'utf8')
 ]);
 const manifest=JSON.parse(manifestText);
 assert.ok(manifest.icons.some(icon=>icon.src==='./icon-192.png'&&icon.sizes==='192x192'&&icon.type==='image/png'));
 assert.ok(manifest.icons.some(icon=>icon.src==='./icon-512.png'&&icon.sizes==='512x512'&&icon.purpose==='any'));
 assert.ok(manifest.icons.some(icon=>icon.src==='./icon-512.png'&&icon.purpose==='maskable'));
 assert.ok(sw.includes("'./icon-192.png'")&&sw.includes("'./icon-512.png'"));
});
