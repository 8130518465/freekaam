const $=id=>document.getElementById(id);const money=n=>'₹'+(Number.isFinite(n)?n:0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});const companyProfile=window.FreeKaamCompanies?.getCurrentCompany?.();if(companyProfile){const fill=(id,value)=>{const el=$(id);if(el&&!String(el.value||'').trim()&&value!==undefined&&value!==null)el.value=String(value);};fill('seller',companyProfile.name);fill('sellerGstin',companyProfile.gstin);fill('einvoiceSellerAddress',companyProfile.address);fill('einvoiceSellerLoc',companyProfile.city);fill('einvoiceSellerPin',String(companyProfile.pin||'').replace(/\D/g,'').slice(0,6));fill('einvoiceSellerState',companyProfile.stateCode);}document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab,.panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.tab).classList.add('active')}));
function calcGST(){let a=Math.max(0,Number($('gstAmount').value)||0),r=Number($('gstRate').value)/100,inc=$('gstMode').value==='inclusive',base=inc?a/(1+r):a,tax=inc?a-base:a*r,total=inc?a:a+tax,intra=$('gstSupplyType').value==='intra';$('taxable').textContent=money(base);$('gstTax').textContent=money(tax);$('gstBreakup').textContent=intra?`CGST ${money(tax/2)} + SGST ${money(tax/2)}`:`IGST ${money(tax)}`;$('gstTotal').textContent=money(total)}['gstAmount','gstRate','gstMode','gstSupplyType'].forEach(id=>$(id).addEventListener('input',calcGST));calcGST();
const invoiceLines=[];
function invoiceSafe(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function invoiceRound(value){return Math.round((Number(value)||0)*100)/100;}
function addInvoiceLine(type='item',line={}){invoiceLines.push({id:line.id||('line-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)),type:type==='service'?'service':'item',description:String(line.description||''),hsn:String(line.hsn||''),unit:String(line.unit||'NOS'),qty:Math.max(0,Number(line.qty??1)||0),rate:Math.max(0,Number(line.rate??0)||0),discount:Math.max(0,Number(line.discount??0)||0),gstRate:[0,0.5,1,2,3,5,12,18,28,40].includes(Number(line.gstRate))?Number(line.gstRate):18,stockItemId:String(line.stockItemId||'')});renderInvoiceLines();}
function renderInvoiceLinesSummary(){const values=invoiceLines.reduce((a,line)=>{const gross=invoiceRound(line.qty*line.rate),itemDiscount=Math.min(gross,Math.max(0,invoiceRound(line.discount||0))),taxable=invoiceRound(gross-itemDiscount),gst=invoiceRound(taxable*line.gstRate/100);a.gross+=gross;a.itemDiscount+=itemDiscount;a.taxable+=taxable;a.gst+=gst;return a;},{gross:0,itemDiscount:0,taxable:0,gst:0});$('invoiceLineTotals').innerHTML='<span>Gross <b>'+money(values.gross)+'</b></span><span>Item discount <b>'+money(values.itemDiscount)+'</b></span><span>Taxable value <b>'+money(values.taxable)+'</b></span><span>GST <b>'+money(values.gst)+'</b></span><strong>Grand total <b>'+money(values.taxable+values.gst)+'</b></strong>';}
function renderInvoiceLines(){
 const list=$('invoiceLineList');if(!list)return;
 list.innerHTML=invoiceLines.map((line,index)=>'<div class="invoice-line-row" data-invoice-line="'+invoiceSafe(line.id)+'"><label>Type<select data-line-field="type"><option value="item" '+(line.type==='item'?'selected':'')+'>Item / Product</option><option value="service" '+(line.type==='service'?'selected':'')+'>Service</option></select></label><label class="line-description">Description<input data-line-field="description" value="'+invoiceSafe(line.description)+'" placeholder="'+(line.type==='service'?'e.g. Consulting, repair, installation':'e.g. Product name')+'"></label><label>Qty<input data-line-field="qty" type="number" min="0" step="0.01" value="'+line.qty+'"></label><label>Rate (₹)<input data-line-field="rate" type="number" min="0" step="0.01" value="'+line.rate+'"></label><label>Item discount (₹)<input data-line-field="discount" type="number" min="0" step="0.01" value="'+Math.max(0,Number(line.discount)||0)+'"></label><label>HSN/SAC<input data-line-field="hsn" value="'+invoiceSafe(line.hsn||'')+'" maxlength="8" placeholder="HSN/SAC"></label><label>Unit<select data-line-field="unit">'+['NOS','KGS','MTR','LTR','OTH'].map(v=>'<option value="'+v+'" '+((line.unit||'NOS')===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>GST %<select data-line-field="gstRate">'+[0,0.5,1,2,3,5,12,18,28,40].map(v=>'<option value="'+v+'" '+(line.gstRate===v?'selected':'')+'>'+v+'%</option>').join('')+'</select></label><button class="outline danger invoice-remove-line" data-remove-invoice-line="'+invoiceSafe(line.id)+'" type="button" aria-label="Remove line">Remove</button></div>').join('');
 const totals=invoiceLines.reduce((a,line)=>{const gross=invoiceRound(line.qty*line.rate),itemDiscount=Math.min(gross,Math.max(0,invoiceRound(line.discount||0))),taxable=invoiceRound(gross-itemDiscount),gst=invoiceRound(taxable*line.gstRate/100);a.gross+=gross;a.itemDiscount+=itemDiscount;a.taxable+=taxable;a.gst+=gst;return a;},{gross:0,itemDiscount:0,taxable:0,gst:0});
 $('invoiceLineTotals').innerHTML='<span>Gross <b>'+money(totals.gross)+'</b></span><span>Item discount <b>'+money(totals.itemDiscount)+'</b></span><span>Taxable value <b>'+money(totals.taxable)+'</b></span><span>GST <b>'+money(totals.gst)+'</b></span><strong>Grand total <b>'+money(totals.taxable+totals.gst)+'</b></strong>';
 syncBuyerLocation();;
 const first=invoiceLines[0]||{description:'',qty:1,rate:0,gstRate:18};$('description').value=first.description;$('quantity').value=first.qty;$('rate').value=first.rate;$('invoiceRate').value=first.gstRate;
 invoice();
}
function invoice(){
 syncBuyerLocation();
 const supply=$('einvoiceSupplyType')?.value||'B2B';
 const zeroRated=['EXPWP','EXPWOP','SEZWP','SEZWOP','SEZWPNA','SEZWPA'].includes(supply);
 const zeroRatedWithPayment=['EXPWP','SEZWP','SEZWPA','SEZWPNA'].includes(supply);
 const intra=$('invoiceSupplyType').value==='intra',specialIgst=$('einvoiceIgstOnIntra')?.value==='Y';
 const rows=invoiceLines.map(line=>{
  const gross=invoiceRound(line.qty*line.rate),itemDiscount=Math.min(gross,Math.max(0,invoiceRound(line.discount||0))),taxable=invoiceRound(gross-itemDiscount),rawGst=invoiceRound(taxable*line.gstRate/100);
  const cgst=!zeroRated&&intra&&!specialIgst?invoiceRound(rawGst/2):0,sgst=cgst;
  const igst=zeroRated?(zeroRatedWithPayment?rawGst:0):((!intra||specialIgst)?rawGst:0);
  return {...line,gross,itemDiscount,taxable,cgst,sgst,igst,gst:cgst+sgst+igst,total:taxable+cgst+sgst+igst};
 });
 const gross=invoiceRound(rows.reduce((n,x)=>n+x.gross,0)),itemDiscountTotal=invoiceRound(rows.reduce((n,x)=>n+x.itemDiscount,0));
 const taxable=invoiceRound(rows.reduce((n,x)=>n+x.taxable,0));
 const cgst=invoiceRound(rows.reduce((n,x)=>n+x.cgst,0)),sgst=invoiceRound(rows.reduce((n,x)=>n+x.sgst,0)),igst=invoiceRound(rows.reduce((n,x)=>n+x.igst,0));
 const gst=invoiceRound(cgst+sgst+igst);
 const invoiceDiscount=Math.max(0,Number($('einvoiceDiscount')?.value)||0),other=Math.max(0,Number($('einvoiceOtherCharges')?.value)||0),cess=Math.max(0,Number($('einvoiceCess')?.value)||0);
 const total=invoiceRound(taxable+gst+other+cess-invoiceDiscount);
 const taxRows=(cgst||sgst)?'<p class="sum">CGST: '+money(cgst)+'</p><p class="sum">SGST: '+money(sgst)+'</p>':igst?'<p class="sum">IGST: '+money(igst)+'</p>':zeroRated?'<p class="sum">Tax: Nil — zero-rated without payment</p>':'<p class="sum">GST: '+money(gst)+'</p>';
 $('invoicePreview').innerHTML='<h3>'+invoiceSafe($('seller').value||'Your Business')+'</h3><div>'+invoiceSafe($('sellerGstin').value)+'</div><p><b>'+($('documentType').value==='quotation'?'QUOTATION / ESTIMATE':($('einvoiceDocType')?.value==='CRN'?'CREDIT NOTE':$('einvoiceDocType')?.value==='DBN'?'DEBIT NOTE':'TAX INVOICE'))+'</b> &nbsp; '+invoiceSafe($('invoiceNo').value||'INV-001')+' &nbsp; '+invoiceSafe($('invoiceDate').value)+'</p><p><b>Bill to:</b> '+invoiceSafe($('buyer').value||'Customer')+'<br>'+invoiceSafe([$('buyerCity').value,$('buyerState').value,$('buyerPin').value].filter(Boolean).join(', '))+'</p><table><thead><tr><th>Type</th><th>Description</th><th>Qty</th><th>Rate</th><th>Item discount</th><th>GST</th><th>Taxable</th><th>Amount</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+ (x.type==='service'?'Service':'Item')+'</td><td>'+invoiceSafe(x.description|| (x.type==='service'?'Service':'Goods'))+'</td><td>'+x.qty+'</td><td>'+money(x.rate)+'</td><td>'+money(x.itemDiscount)+'</td><td>'+x.gstRate+'%</td><td>'+money(x.taxable)+'</td><td>'+money(x.total)+'</td></tr>').join('')+'</tbody></table><p class="sum">Gross value: '+money(gross)+'</p>'+(itemDiscountTotal?'<p class="sum">Item-level discounts: −'+money(itemDiscountTotal)+'</p>':'')+'<p class="sum">Taxable value: '+money(taxable)+'</p>'+taxRows+(cess?'<p class="sum">Additional fixed / non-ad-valorem cess: '+money(cess)+'</p>':'')+(other?'<p class="sum">Other charges: '+money(other)+'</p>':'')+(invoiceDiscount?'<p class="sum">Invoice-level discount: −'+money(invoiceDiscount)+'</p>':'')+'<p class="sum">Grand Total: '+money(total)+'</p><small>Computer-generated estimate. Confirm tax classification, place of supply and invoice requirements before issuing.</small>';
}
$('addInvoiceItem')?.addEventListener('click',()=>addInvoiceLine('item'));
$('addInvoiceService')?.addEventListener('click',()=>addInvoiceLine('service'));
$('invoiceLineList')?.addEventListener('input',event=>{const field=event.target.dataset.lineField;if(!field)return;const row=event.target.closest('[data-invoice-line]'),line=invoiceLines.find(x=>x.id===row?.dataset.invoiceLine);if(!line)return;line[field]=['qty','rate','discount'].includes(field)?Math.max(0,Number(event.target.value)||0):field==='gstRate'?Number(event.target.value):event.target.value;const first=invoiceLines[0];if(first){$('description').value=first.description;$('quantity').value=first.qty;$('rate').value=first.rate;$('invoiceRate').value=first.gstRate;}invoice();renderInvoiceLinesSummary();});
$('invoiceLineList')?.addEventListener('change',event=>{const field=event.target.dataset.lineField;if(!field)return;const row=event.target.closest('[data-invoice-line]'),line=invoiceLines.find(x=>x.id===row?.dataset.invoiceLine);if(!line)return;line[field]=['gstRate','qty','rate','discount'].includes(field)?Math.max(0,Number(event.target.value)||0):event.target.value;invoice();renderInvoiceLinesSummary();});
$('invoiceLineList')?.addEventListener('click',event=>{const button=event.target.closest('[data-remove-invoice-line]');if(!button)return;const index=invoiceLines.findIndex(x=>x.id===button.dataset.removeInvoiceLine);if(index>=0)invoiceLines.splice(index,1);renderInvoiceLines();});
['seller','sellerGstin','buyer','buyerCity','buyerState','buyerPin','invoiceNo','invoiceDate','place','invoiceSupplyType','documentType','einvoiceSupplyType','einvoiceIgstOnIntra','einvoiceDiscount','einvoiceOtherCharges','einvoiceCess'].forEach(id=>$(id).addEventListener('input',invoice));
$('convertQuote')?.addEventListener('click',()=>{if($('documentType').value!=='quotation')return alert('Select Quotation / Estimate first.');$('documentType').value='invoice';const n=$('invoiceNo').value.trim();$('invoiceNo').value=n.replace(/^(QT|QUO|EST)[-\\s]*/i,'INV-')||'INV-'+new Date().getFullYear()+'-001';invoice();alert('Converted to Tax Invoice. Verify GSTIN, place of supply, invoice number and tax details before issuing.');});
function syncBuyerLocation(){
 const city=$('buyerCity')?.value.trim()||'',state=$('buyerState')?.value.trim()||'',pin=($('buyerPin')?.value||'').replace(/\D/g,'').slice(0,6);
 const code=window.FreeKaamLocations?.codeFor(state)||'';
 if($('einvoiceBuyerLoc'))$('einvoiceBuyerLoc').value=city;
 if($('einvoiceBuyerPin'))$('einvoiceBuyerPin').value=pin;
 if($('einvoiceBuyerState'))$('einvoiceBuyerState').value=code;
 if($('place'))$('place').value=state;
 if($('einvoicePos')&&code&&!$('einvoicePos').value)$('einvoicePos').value=code;
}
['buyerCity','buyerState','buyerPin'].forEach(id=>$(id)?.addEventListener('input',syncBuyerLocation));
['buyerCity','buyerState','buyerPin'].forEach(id=>$(id)?.addEventListener('change',syncBuyerLocation));
window.FreeKaamLocations?.attach(document);
const invoiceDraftKey='freekaam.invoiceDrafts.v1';
const invoiceFieldIds=['documentType','seller','sellerGstin','buyer','buyerCity','buyerState','buyerPin','invoiceNo','invoiceDate','place','invoiceSupplyType','einvoiceSellerAddress','einvoiceSellerLoc','einvoiceSellerPin','einvoiceSellerState','einvoiceBuyerGstin','einvoiceBuyerAddress','einvoiceBuyerLoc','einvoiceBuyerPin','einvoiceBuyerState','einvoiceSupplyType','einvoiceDocType','einvoiceReverseCharge','einvoiceIgstOnIntra','einvoicePos','einvoiceDiscount','einvoiceOtherCharges','einvoiceCess','einvoiceShipBillNo','einvoiceShipBillDate','einvoicePort','einvoiceCurrency','einvoiceCountry','einvoiceRefundClaim','einvoiceTransporterGstin','einvoiceTransporterName','einvoiceDistance','einvoiceTransportDocNo','einvoiceTransportDocDate','einvoiceTransportMode','einvoiceVehicleNo','einvoiceVehicleType'];
function readInvoiceDrafts(){try{const value=JSON.parse(localStorage.getItem(invoiceDraftKey)||'[]');return Array.isArray(value)?value.filter(x=>x&&typeof x.id==='string'&&x.fields&&typeof x.fields==='object'):[]}catch{return[]}}
function writeInvoiceDrafts(items){localStorage.setItem(invoiceDraftKey,JSON.stringify(items));}
function refreshInvoiceDrafts(selected=''){const select=$('savedInvoiceSelect');if(!select)return;const drafts=readInvoiceDrafts();select.replaceChildren(new Option('Select a saved invoice',''));drafts.sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||'')).forEach(d=>select.add(new Option([d.fields.invoiceNo||'Untitled invoice',d.fields.buyer||'No customer'].join(' · '),d.id)));if(selected)select.value=selected;}
function collectInvoiceFields(){return {...Object.fromEntries(invoiceFieldIds.map(id=>[id,$(id).value])),lineItems:invoiceLines.map(x=>({...x}))};}
$('saveInvoiceDraft').addEventListener('click',()=>{try{const drafts=readInvoiceDrafts(),selected=$('savedInvoiceSelect').value,id=selected||(globalThis.crypto?.randomUUID?.()||('inv-'+Date.now())),fields=collectInvoiceFields(),now=new Date().toISOString(),existing=drafts.find(d=>d.id===id);writeInvoiceDrafts([...drafts.filter(d=>d.id!==id),{id,fields,createdAt:existing?.createdAt||now,updatedAt:now}]);refreshInvoiceDrafts(id);$('saveInvoiceDraft').textContent='Saved ✓';setTimeout(()=>$('saveInvoiceDraft').textContent='Save draft',1400);}catch(error){alert('Could not save invoice draft: '+error.message)}});
$('loadInvoiceDraft').addEventListener('click',()=>{const item=readInvoiceDrafts().find(d=>d.id===$('savedInvoiceSelect').value);if(!item)return alert('Select a saved invoice first.');for(const id of invoiceFieldIds)if(Object.hasOwn(item.fields,id))$(id).value=item.fields[id]??'';invoiceLines.splice(0,invoiceLines.length);if(Array.isArray(item.fields.lineItems)&&item.fields.lineItems.length){item.fields.lineItems.slice(0,100).forEach(line=>invoiceLines.push({...line,id:line.id||('line-'+Date.now()+'-'+Math.random().toString(36).slice(2,8))}));renderInvoiceLines();}else{addInvoiceLine('item',{description:item.fields.description||'',qty:item.fields.quantity||1,rate:item.fields.rate||0,gstRate:item.fields.invoiceRate||18});}});
$('deleteInvoiceDraft').addEventListener('click',()=>{const id=$('savedInvoiceSelect').value;if(!id)return alert('Select a saved invoice first.');writeInvoiceDrafts(readInvoiceDrafts().filter(d=>d.id!==id));refreshInvoiceDrafts();});
refreshInvoiceDrafts();
$('exportInvoiceDrafts').addEventListener('click',()=>{const payload={format:'freekaam-invoice-drafts',version:1,exportedAt:new Date().toISOString(),drafts:readInvoiceDrafts()};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='freekaam-invoice-drafts-backup.json';a.click();URL.revokeObjectURL(url);});
$('importInvoiceDrafts').addEventListener('click',()=>$('invoiceDraftBackupFile').click());
$('invoiceDraftBackupFile').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{if(file.size>2*1024*1024)throw new Error('Backup file is too large.');const payload=JSON.parse(await file.text());if(payload?.format!=='freekaam-invoice-drafts'||payload?.version!==1||!Array.isArray(payload.drafts))throw new Error('This is not a FreeKaam invoice backup.');const valid=payload.drafts.filter(d=>d&&typeof d.id==='string'&&d.fields&&typeof d.fields==='object'&&!Array.isArray(d.fields));if(valid.length!==payload.drafts.length||valid.length>100)throw new Error('Backup contains invalid drafts or more than 100 drafts.');const merged=new Map(readInvoiceDrafts().map(d=>[d.id,d]));for(const d of valid)merged.set(d.id,{id:d.id,fields:{...Object.fromEntries(invoiceFieldIds.filter(id=>Object.hasOwn(d.fields,id)).map(id=>[id,String(d.fields[id]??'').slice(0,5000)])),lineItems:Array.isArray(d.fields.lineItems)?d.fields.lineItems.slice(0,100).filter(x=>x&&['item','service'].includes(x.type)).map(x=>({id:String(x.id||('line-'+Date.now())).slice(0,100),type:x.type,description:String(x.description||'').slice(0,500),qty:Math.max(0,Number(x.qty)||0),rate:Math.max(0,Number(x.rate)||0),hsn:String(x.hsn||'').slice(0,8),unit:['NOS','KGS','MTR','LTR','OTH'].includes(x.unit)?x.unit:'NOS',gstRate:[0,0.5,1,2,3,5,12,18,28,40].includes(Number(x.gstRate))?Number(x.gstRate):18,stockItemId:String(x.stockItemId||'').slice(0,100)})):[]},createdAt:d.createdAt||new Date().toISOString(),updatedAt:d.updatedAt||new Date().toISOString()});writeInvoiceDrafts([...merged.values()].slice(-100));refreshInvoiceDrafts();alert(valid.length+' invoice draft(s) imported.');}catch(error){alert('Import failed: '+error.message);}finally{event.target.value='';}});
$('invoiceDate').value=new Date().toISOString().slice(0,10);addInvoiceLine('item',{description:'',qty:1,rate:1000,gstRate:18});$('printInvoice').addEventListener('click',()=>{invoice();window.print()});
function calcSalary(){let v=id=>Math.max(0,Number($(id).value)||0),gross=v('basic')+v('hra')+v('allowance'),ded=v('pf')+v('ptax')+v('deduct');$('gross').textContent=money(gross);$('deductions').textContent=money(ded);$('takehome').textContent=money(gross-ded)}['basic','hra','allowance','pf','ptax','deduct'].forEach(id=>$(id).addEventListener('input',calcSalary));calcSalary();
const csv={sales:[['Date','Invoice No','Customer','Description','Taxable Value (INR)','GST Rate (%)','GST Amount (INR)','Invoice Total (INR)']],expenses:[['Date','Vendor','Expense Category','Description','Taxable Value (INR)','GST Rate (%)','GST Amount (INR)','Total (INR)','Invoice Available?','ITC Review Notes']],payroll:[['Month','Employee Name','Basic (INR)','HRA (INR)','Other Allowances (INR)','Gross (INR)','Employee PF (INR)','Professional Tax (INR)','Other Deductions (INR)','Net Pay (INR)']]};document.querySelectorAll('[data-csv]').forEach(b=>b.addEventListener('click',()=>{let rows=csv[b.dataset.csv],content=rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n'),blob=new Blob(['\ufeff'+content],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='freekaam-'+b.dataset.csv+'-register.csv';a.click();URL.revokeObjectURL(url)}));
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

const ledgerKey='freekaam.cashbook.v1';
function readLedger(){try{const rows=JSON.parse(localStorage.getItem(ledgerKey)||'[]');return Array.isArray(rows)?rows.filter(x=>x&&typeof x.id==='string'&&['income','expense'].includes(x.type)&&Number.isFinite(Number(x.amount))&&Number(x.amount)>0):[]}catch{return[]}}
function saveLedger(rows){localStorage.setItem(ledgerKey,JSON.stringify(rows.slice(-5000)))}
function ledgerSafe(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderLedger(){const all=readLedger(),query=String($('ledgerSearch')?.value||'').trim().toLowerCase(),rows=all.filter(x=>!query||[x.date,x.type,x.category,x.party,x.mode,x.note].join(' ').toLowerCase().includes(query)).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));const income=all.filter(x=>x.type==='income').reduce((n,x)=>n+Number(x.amount),0),expense=all.filter(x=>x.type==='expense').reduce((n,x)=>n+Number(x.amount),0);$('ledgerIncome').textContent=money(income);$('ledgerExpense').textContent=money(expense);$('ledgerNet').textContent=money(income-expense);$('ledgerRows').innerHTML=rows.length?rows.map(x=>'<tr><td>'+ledgerSafe(x.date)+'</td><td><span class="ledger-type '+x.type+'">'+(x.type==='income'?'Income':'Expense')+'</span></td><td><b>'+ledgerSafe(x.category||'Uncategorised')+'</b><small>'+ledgerSafe(x.party||'')+(x.note?' · '+ledgerSafe(x.note):'')+'</small></td><td>'+ledgerSafe(x.mode)+'</td><td class="ledger-amount">'+money(Number(x.amount))+'</td><td><button class="outline danger ledger-delete" data-ledger-delete="'+ledgerSafe(x.id)+'" type="button">Delete</button></td></tr>').join(''):'<tr><td colspan="6">No matching entries.</td></tr>'}
if($('addLedgerEntry')){$('ledgerDate').value=new Date().toISOString().slice(0,10);$('addLedgerEntry').addEventListener('click',()=>{const amount=Number($('ledgerAmount').value);if(!Number.isFinite(amount)||amount<=0)return alert('Enter an amount greater than zero.');const rows=readLedger();rows.push({id:globalThis.crypto?.randomUUID?.()||('cash-'+Date.now()),type:$('ledgerType').value,date:$('ledgerDate').value||new Date().toISOString().slice(0,10),category:$('ledgerCategory').value.trim().slice(0,80),party:$('ledgerParty').value.trim().slice(0,100),amount:Math.round(amount*100)/100,mode:$('ledgerMode').value,note:$('ledgerNote').value.trim().slice(0,240),createdAt:new Date().toISOString()});try{saveLedger(rows);$('ledgerAmount').value='';$('ledgerNote').value='';renderLedger()}catch(error){alert('Could not save this entry. Export your existing records and free some browser storage.')}});$('ledgerSearch').addEventListener('input',renderLedger);$('ledgerRows').addEventListener('click',event=>{const button=event.target.closest('[data-ledger-delete]');if(!button)return;saveLedger(readLedger().filter(x=>x.id!==button.dataset.ledgerDelete));renderLedger()});$('clearLedger').addEventListener('click',()=>{if(!confirm('Delete every saved cashbook entry from this browser? Export a backup first if needed.'))return;saveLedger([]);renderLedger()});$('exportLedger').addEventListener('click',()=>{const headers=['Date','Type','Category','Party','Amount INR','Payment mode','Notes'],rows=readLedger().map(x=>[x.date,x.type,x.category,x.party,x.amount,x.mode,x.note]),csvText=[headers,...rows].map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),blob=new Blob(['\ufeff'+csvText],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='freekaam-cashbook.csv';a.click();URL.revokeObjectURL(url)});renderLedger()}

/* FreeKaam Stock & Party Register — browser-local, versioned data */
const opsKey='freekaam.operations.v1';
function readOps(){try{const x=JSON.parse(localStorage.getItem(opsKey)||'{}');return{stock:Array.isArray(x.stock)?x.stock.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&Number.isFinite(Number(v.qty))):[],parties:Array.isArray(x.parties)?x.parties.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&['customer','vendor'].includes(v.type)):[],groups:Array.isArray(x.groups)?x.groups.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'):[],subGroups:Array.isArray(x.subGroups)?x.subGroups.filter(v=>v&&typeof v.id==='string'&&typeof v.groupId==='string'&&typeof v.name==='string'):[]}}catch{return{stock:[],parties:[],groups:[],subGroups:[]}}}
function writeOps(x){if(x.stock.length>2000||x.parties.length>3000)throw new Error('Record limit reached. Export and archive older records.');localStorage.setItem(opsKey,JSON.stringify({version:2,...x,groups:Array.isArray(x.groups)?x.groups:[],subGroups:Array.isArray(x.subGroups)?x.subGroups:[]}));}
function opsId(){return globalThis.crypto?.randomUUID?.()||('rec-'+Date.now()+'-'+Math.random().toString(36).slice(2,8))}
function renderOps(){const x=readOps();$('stockCount').textContent=x.stock.length;$('lowStockCount').textContent=x.stock.filter(v=>Number(v.reorder)>0&&Number(v.qty)<=Number(v.reorder)).length;$('stockValue').textContent=money(x.stock.reduce((n,v)=>n+Number(v.qty)*Number(v.cost),0));$('stockRows').innerHTML=x.stock.length?x.stock.map(v=>'<tr><td><b>'+ledgerSafe(v.name)+'</b><small>'+ledgerSafe(v.sku||v.category||'')+' · '+ledgerSafe(groupName(v.groupId))+(v.subGroupId?' / '+ledgerSafe(subgroupName(v.subGroupId)):'')+'</small></td><td>'+Number(v.qty).toLocaleString('en-IN')+' '+ledgerSafe(v.unit)+'</td><td>'+money(Number(v.cost))+'</td><td>'+money(Number(v.price))+'</td><td>'+(Number(v.reorder)>0&&Number(v.qty)<=Number(v.reorder)?'<span class="ledger-type expense">Low stock</span>':'<span class="ledger-type income">In stock</span>')+'</td><td><button class="outline danger" data-stock-delete="'+ledgerSafe(v.id)+'" type="button">Delete</button></td></tr>').join(''):'<tr><td colspan="6">No stock items added.</td></tr>';$('partyRows').innerHTML=x.parties.length?x.parties.map(v=>'<tr><td>'+ (v.type==='customer'?'Customer':'Vendor')+'</td><td><b>'+ledgerSafe(v.name)+'</b><small>'+ledgerSafe(v.gstin||'')+'</small></td><td>'+ledgerSafe(v.phone||'')+'</td><td>'+ledgerSafe(v.address||'')+'</td><td><button class="outline danger" data-party-delete="'+ledgerSafe(v.id)+'" type="button">Delete</button></td></tr>').join(''):'<tr><td colspan="5">No contacts saved.</td></tr>'}
if($('saveStock')){$('saveStock').addEventListener('click',()=>{const name=$('stockName').value.trim(),qty=Number($('stockQty').value),reorder=Number($('stockReorder').value),cost=Number($('stockCost').value),price=Number($('stockPrice').value);if(!name)return alert('Enter product name.');if([qty,reorder,cost,price].some(v=>!Number.isFinite(v)||v<0))return alert('Quantity and prices cannot be negative.');const x=readOps(),sku=$('stockSku').value.trim();if(sku&&x.stock.some(v=>v.sku.toLowerCase()===sku.toLowerCase()))return alert('This SKU already exists.');x.stock.push({id:opsId(),name,sku,category:$('stockCategory').value.trim()||groupName($('stockGroup').value),groupId:$('stockGroup').value||'',subGroupId:$('stockSubGroup').value||'',unit:$('stockUnit').value,qty,reorder,cost,price,updatedAt:new Date().toISOString()});try{writeOps(x);$('stockName').value='';$('stockSku').value='';$('stockCategory').value='';renderOps();refreshInvoiceStockOptions()}catch(e){alert(e.message)}});$('saveParty').addEventListener('click',()=>{const name=$('partyName').value.trim();if(!name)return alert('Enter customer or vendor name.');const x=readOps();x.parties.push({id:opsId(),type:$('partyType').value,name,phone:$('partyPhone').value.trim(),gstin:$('partyGstin').value.trim().toUpperCase(),address:$('partyAddress').value.trim(),updatedAt:new Date().toISOString()});try{writeOps(x);['partyName','partyPhone','partyGstin','partyAddress'].forEach(id=>$(id).value='');renderOps()}catch(e){alert(e.message)}});$('stockRows').addEventListener('click',e=>{const b=e.target.closest('[data-stock-delete]');if(!b)return;const x=readOps();x.stock=x.stock.filter(v=>v.id!==b.dataset.stockDelete);writeOps(x);renderOps()});$('partyRows').addEventListener('click',e=>{const b=e.target.closest('[data-party-delete]');if(!b)return;const x=readOps();x.parties=x.parties.filter(v=>v.id!==b.dataset.partyDelete);writeOps(x);renderOps()});$('exportOps').addEventListener('click',()=>{const payload={format:'freekaam-operations',version:1,exportedAt:new Date().toISOString(),...readOps()},blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='freekaam-stock-parties-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});$('importOps').addEventListener('click',()=>$('opsBackupFile').click());$('opsBackupFile').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>3*1024*1024)throw new Error('Backup exceeds 3 MB.');const p=JSON.parse(await f.text());if(p?.format!=='freekaam-operations'||![1,2].includes(p.version)||!Array.isArray(p.stock)||!Array.isArray(p.parties)||p.stock.length>2000||p.parties.length>3000)throw new Error('Invalid FreeKaam operations backup.');const stock=p.stock.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&Number.isFinite(Number(v.qty))&&Number(v.qty)>=0),parties=p.parties.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&['customer','vendor'].includes(v.type));if(stock.length!==p.stock.length||parties.length!==p.parties.length)throw new Error('Backup contains invalid records.');const old=readOps(),merge=(a,b)=>[...new Map([...a,...b].map(v=>[v.id,v])).values()];const groups=Array.isArray(p.groups)?p.groups.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'):[],subGroups=Array.isArray(p.subGroups)?p.subGroups.filter(v=>v&&typeof v.id==='string'&&typeof v.groupId==='string'&&typeof v.name==='string'):[];writeOps({stock:merge(old.stock,stock).slice(-2000),parties:merge(old.parties,parties).slice(-3000),groups:merge(old.groups,groups).slice(-500),subGroups:merge(old.subGroups,subGroups).slice(-2000)});renderOps();alert('Backup imported successfully.')}catch(err){alert('Import failed: '+err.message)}finally{e.target.value=''}});renderOps();}

/* Optional invoice-to-stock integration. Sale recording is idempotent per invoice number. */
const issuedInvoiceKey='freekaam.issuedInvoices.v1';
function refreshInvoiceStockOptions(){const el=$('invoiceStockItem');if(!el)return;const current=el.value,items=readOps().stock;el.innerHTML='<option value="">Choose stock item to add</option>'+items.map(v=>'<option value="'+ledgerSafe(v.id)+'">'+ledgerSafe(v.name)+' — '+Number(v.qty)+' '+ledgerSafe(v.unit)+'</option>').join('');if(items.some(v=>v.id===current))el.value=current;}
$('useStockItem')?.addEventListener('click',()=>{const item=readOps().stock.find(v=>v.id===$('invoiceStockItem').value);if(!item)return alert('Select an inventory item first.');addInvoiceLine('item',{description:item.name,qty:1,rate:Number(item.price||0),gstRate:18,stockItemId:item.id});$('invoiceStockItem').value='';});
$('recordInvoiceSale')?.addEventListener('click',()=>{
 if($('documentType').value!=='invoice')return alert('Convert the quotation to a tax invoice before recording a sale.');
 const number=$('invoiceNo').value.trim();if(!number)return alert('Enter a unique invoice number first.');
 let issued=[];try{issued=JSON.parse(localStorage.getItem(issuedInvoiceKey)||'[]')}catch{}if(!Array.isArray(issued))issued=[];
 if(issued.includes(number))return alert('This invoice number has already been recorded.');
 const lines=invoiceLines.map(line=>({...line,qty:Number(line.qty),rate:Number(line.rate),discount:Math.max(0,Number(line.discount)||0),gstRate:Number(line.gstRate)}));
 if(!lines.length||lines.some(x=>!x.description.trim()||!Number.isFinite(x.qty)||x.qty<=0||!Number.isFinite(x.rate)||x.rate<0||!Number.isFinite(x.gstRate)))return alert('Every invoice line needs a description, positive quantity, valid rate and GST rate.');
 const ops=readOps(),demand=new Map();
 for(const line of lines){if(!line.stockItemId)continue;const item=ops.stock.find(v=>v.id===line.stockItemId);if(!item)return alert('A linked stock item no longer exists.');const normUnit=v=>({KGS:'kg',LTR:'litre',MTR:'metre',NOS:'pcs'}[String(v||'').toUpperCase()]||String(v||'').toLowerCase());if(normUnit(line.unit)!==normUnit(item.unit))return alert('Unit mismatch for '+item.name+'. Invoice uses '+line.unit+' but stock uses '+item.unit+'. Convert units before recording the sale.');demand.set(item.id,(demand.get(item.id)||0)+line.qty);}
 for(const [id,qty] of demand){const item=ops.stock.find(v=>v.id===id);if(Number(item.qty)<qty)return alert('Insufficient stock for '+item.name+'. Required: '+qty+' '+item.unit+'; available: '+item.qty+'.');}
 const supply=$('einvoiceSupplyType')?.value||'B2B',zeroRated=['EXPWP','EXPWOP','SEZWP','SEZWOP','SEZWPNA','SEZWPA'].includes(supply),zeroRatedWithPayment=['EXPWP','SEZWP','SEZWPA','SEZWPNA'].includes(supply),intra=$('invoiceSupplyType').value==='intra',specialIgst=$('einvoiceIgstOnIntra')?.value==='Y';
 const computed=lines.map(line=>{const gross=invoiceRound(line.qty*line.rate),itemDiscount=Math.min(gross,line.discount),taxable=invoiceRound(gross-itemDiscount),raw=invoiceRound(taxable*line.gstRate/100),cgst=!zeroRated&&intra&&!specialIgst?invoiceRound(raw/2):0,sgst=cgst,igst=zeroRated?(zeroRatedWithPayment?raw:0):((!intra||specialIgst)?raw:0);return {...line,gross,itemDiscount,taxable,cgst,sgst,igst,gst:cgst+sgst+igst};});
 const taxable=invoiceRound(computed.reduce((n,x)=>n+x.taxable,0)),cgst=invoiceRound(computed.reduce((n,x)=>n+x.cgst,0)),sgst=invoiceRound(computed.reduce((n,x)=>n+x.sgst,0)),igst=invoiceRound(computed.reduce((n,x)=>n+x.igst,0)),gst=invoiceRound(cgst+sgst+igst),invoiceDiscount=Math.max(0,Number($('einvoiceDiscount')?.value)||0),other=Math.max(0,Number($('einvoiceOtherCharges')?.value)||0),cess=Math.max(0,Number($('einvoiceCess')?.value)||0);
 if(invoiceDiscount>taxable)return alert('Invoice-level discount cannot exceed the taxable value.');
 const total=invoiceRound(taxable+gst+other+cess-invoiceDiscount);if(total<=0)return alert('Invoice total must be greater than zero.');
 const date=$('invoiceDate').value||new Date().toISOString().slice(0,10),party=$('buyer').value.trim()||'Customer',gstin=String($('einvoiceBuyerGstin')?.value||'').trim().toUpperCase();
 let accountRows=[];try{const raw=localStorage.getItem('freekaam.accounting.v1');accountRows=raw?JSON.parse(raw):[];if(!Array.isArray(accountRows))throw Error('Accounting voucher data is not a list.');}catch(e){return alert('Cannot safely create the accounting voucher: '+e.message);}
 if(accountRows.some(v=>v&&v.voucherType==='Sales'&&String(v.voucherNo||'').toLowerCase()===number.toLowerCase()))return alert('This invoice number already exists in Accounting.');
 let cogs=0;for(const line of computed){if(!line.stockItemId)continue;const item=ops.stock.find(v=>v.id===line.stockItemId);cogs+=line.qty*Math.max(0,Number(item.cost)||0);}
 const posting=[{account:'Customer Control',debit:total,credit:0},{account:'Sales',debit:0,credit:invoiceRound(taxable-invoiceDiscount+other)}];
 if(igst)posting.push({account:'Output IGST',debit:0,credit:igst});if(cgst)posting.push({account:'Output CGST',debit:0,credit:cgst});if(sgst)posting.push({account:'Output SGST',debit:0,credit:sgst});if(cess)posting.push({account:'Output Cess',debit:0,credit:cess});
 if(cogs>0){posting.push({account:'Cost of Goods Sold',debit:invoiceRound(cogs),credit:0},{account:'Inventory',debit:0,credit:invoiceRound(cogs)});}
 const debit=invoiceRound(posting.reduce((n,x)=>n+x.debit,0)),credit=invoiceRound(posting.reduce((n,x)=>n+x.credit,0));if(Math.abs(debit-credit)>0.01)return alert('Accounting posting does not balance ('+money(debit)+' vs '+money(credit)+'). Sale was not recorded.');
 if(!confirm('Record invoice '+number+' for '+money(total)+'? This will create a Sales voucher, post GST, calculate COGS for linked stock items and deduct stock.'))return;
 const beforeSale=new Map([['freekaam.operations.v1',localStorage.getItem('freekaam.operations.v1')],['freekaam.accounting.v1',localStorage.getItem('freekaam.accounting.v1')],[ledgerKey,localStorage.getItem(ledgerKey)],[issuedInvoiceKey,localStorage.getItem(issuedInvoiceKey)]]);
 try{
  for(const [id,qty] of demand){const item=ops.stock.find(v=>v.id===id);item.qty=Number((Number(item.qty)-qty).toFixed(3));item.updatedAt=new Date().toISOString();}
  accountRows.push({id:globalThis.crypto?.randomUUID?.()||'sales-'+Date.now(),date,voucherType:'Sales',voucherNo:number,party,gstin,description:'Sales invoice · '+computed.length+' lines',taxable,rate:taxable?Number((gst/taxable*100).toFixed(3)):0,gst,igst,cgst,sgst,cess,invoiceDiscount,other,itcEligible:false,total,debit,credit,lines:posting,createdAt:new Date().toISOString()});
  localStorage.setItem('freekaam.accounting.v1',JSON.stringify(accountRows.slice(-10000)));
  if(demand.size)writeOps(ops);
  const ledger=readLedger();ledger.push({id:opsId(),type:'income',date,category:'Sales',party,amount:total,mode:'Other',note:'Invoice '+number,createdAt:new Date().toISOString()});saveLedger(ledger);
  issued.push(number);localStorage.setItem(issuedInvoiceKey,JSON.stringify(issued.slice(-3000)));
  renderOps();renderLedger();refreshInvoiceStockOptions();window.FreeKaamAccounting?.refresh?.();
  alert('Sale recorded in cashbook and Accounting. GST and COGS postings saved; linked stock quantities deducted.');
 }catch(error){
  let rollbackError=null;
  for(const [storageKey,previousValue] of beforeSale){try{if(previousValue===null)localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,previousValue);}catch(restoreError){rollbackError=restoreError;}}
  alert('Sale save failed: '+error.message+'. '+(rollbackError?'Automatic rollback also failed: '+rollbackError.message+'. Stop entering invoices and export/inspect a backup immediately.':'Stock, Accounting, Cashbook and invoice-number data were rolled back. You can safely review and retry.'));
 }
});
refreshInvoiceStockOptions();


// Advanced FreeKaam batch: purchases + date-filtered business dashboard.
function refreshPurchaseItems(){const el=$('purchaseStockItem');if(!el)return;const selected=el.value,items=readOps().stock;el.innerHTML='<option value="">Select stock item</option>'+items.map(v=>'<option value="'+ledgerSafe(v.id)+'">'+ledgerSafe(v.name)+' · '+Number(v.qty)+' '+ledgerSafe(v.unit)+'</option>').join('');if(items.some(v=>v.id===selected))el.value=selected;}
if($('purchaseDate'))$('purchaseDate').value=new Date().toISOString().slice(0,10);
$('recordPurchase')?.addEventListener('click',()=>{
 const id=$('purchaseStockItem').value,qty=Number($('purchaseQty').value),cost=Number($('purchaseCost').value),vendor=$('purchaseVendor').value.trim(),ref=$('purchaseRef').value.trim();
 if(!id)return alert('Select a stock item.');
 if(!Number.isFinite(qty)||qty<=0||!Number.isFinite(cost)||cost<0)return alert('Enter a valid quantity and purchase cost.');
 const ops=readOps(),item=ops.stock.find(v=>v.id===id);
 if(!item)return alert('Stock item not found. Refresh and try again.');
 const oldQty=Number(item.qty),oldCost=Number(item.cost);
 if(!Number.isFinite(oldQty)||oldQty<0||!Number.isFinite(oldCost)||oldCost<0)return alert('Existing stock quantity or cost is invalid. Export a backup and correct the stock record before purchase.');
 const total=Math.round(qty*cost*100)/100;
 if(!confirm('Add '+qty+' '+item.unit+' to '+item.name+' and record '+money(total)+' as purchase expense?'))return;
 const ledger=readLedger(),before={operations:localStorage.getItem('freekaam.operations.v1'),cashbook:localStorage.getItem('freekaam.cashbook.v1')};
 try{
  const newQty=oldQty+qty;
  item.qty=Math.round(newQty*1000)/1000;
  item.cost=Math.round(((oldQty*oldCost+qty*cost)/newQty)*10000)/10000;
  item.updatedAt=new Date().toISOString();
  writeOps(ops);
  ledger.push({id:opsId(),type:'expense',date:$('purchaseDate').value||new Date().toISOString().slice(0,10),category:'Stock purchase',party:vendor,amount:total,mode:'Other',note:[item.name,ref?'Bill '+ref:''].filter(Boolean).join(' · '),createdAt:new Date().toISOString()});
  saveLedger(ledger);
  $('purchaseQty').value='1';$('purchaseCost').value=String(cost);$('purchaseRef').value='';
  renderOps();renderLedger();refreshPurchaseItems();refreshInvoiceStockOptions();renderBusinessReports();
  alert('Purchase recorded. Stock quantity and weighted-average cost updated; cashbook expense saved.');
 }catch(error){
  let rollbackError=null;
  for(const [key,value] of Object.entries(before)){try{if(value===null)localStorage.removeItem('freekaam.'+key+'.v1');else localStorage.setItem('freekaam.'+key+'.v1',value);}catch(e){rollbackError=e;}}
  alert('Purchase could not be saved. '+(rollbackError?'Automatic rollback also failed: '+rollbackError.message+'. Stop entering stock purchases and export a backup immediately.':'Previous stock and cashbook data were restored where possible.')+' '+error.message);
 }
});
function renderBusinessReports(){if(!$('reportIncome'))return;const all=readLedger();let from=$('reportFrom').value,to=$('reportTo').value;const now=new Date(),monthStart=new Date(now.getFullYear(),now.getMonth(),1).toISOString().slice(0,10);if($('reportBasis').value==='month'){from=monthStart;to=now.toISOString().slice(0,10);$('reportFrom').value=from;$('reportTo').value=to;}const rows=all.filter(x=>(!from||x.date>=from)&&(!to||x.date<=to));const income=rows.filter(x=>x.type==='income').reduce((n,x)=>n+Number(x.amount),0),expense=rows.filter(x=>x.type==='expense').reduce((n,x)=>n+Number(x.amount),0),ops=readOps(),stockValue=ops.stock.reduce((n,x)=>n+Number(x.qty)*Number(x.cost),0);$('reportIncome').textContent=money(income);$('reportExpense').textContent=money(expense);$('reportNet').textContent=money(income-expense);$('reportStockValue').textContent=money(stockValue);$('reportLowStock').textContent=ops.stock.filter(x=>Number(x.reorder)>0&&Number(x.qty)<=Number(x.reorder)).length;$('reportCount').textContent=rows.length;const groups=new Map();rows.forEach(x=>{const key=x.category||'Uncategorised',v=groups.get(key)||{count:0,income:0,expense:0};v.count++;v[x.type]+=Number(x.amount);groups.set(key,v)});$('reportCategories').innerHTML=groups.size?[...groups].sort((a,b)=>(b[1].income+b[1].expense)-(a[1].income+a[1].expense)).map(([name,v])=>'<tr><td>'+ledgerSafe(name)+'</td><td>'+v.count+'</td><td>'+money(v.income)+'</td><td>'+money(v.expense)+'</td><td>'+money(v.income-v.expense)+'</td></tr>').join(''):'<tr><td colspan="5">No transactions for this period.</td></tr>';return rows;}
$('refreshReports')?.addEventListener('click',renderBusinessReports);['reportFrom','reportTo','reportBasis'].forEach(id=>$(id)?.addEventListener('change',renderBusinessReports));$('exportReport')?.addEventListener('click',()=>{const rows=renderBusinessReports(),groups=new Map();rows.forEach(x=>{const k=x.category||'Uncategorised',v=groups.get(k)||{count:0,income:0,expense:0};v.count++;v[x.type]+=Number(x.amount);groups.set(k,v)});const data=[['Category','Transactions','Income INR','Expense INR','Net INR'],...[...groups].map(([k,v])=>[k,v.count,v.income,v.expense,v.income-v.expense])],body=data.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n'),blob=new Blob(['\ufeff'+body],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='freekaam-business-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$('reportBasis')?.addEventListener('change',renderBusinessReports);refreshPurchaseItems();renderBusinessReports();


// Full-device backup: only persisted modules that actually exist in this build.
const fullBackupKeys = ['freekaam.cashbook.v1','freekaam.operations.v1','freekaam.issuedInvoices.v1','freekaam.purchaseInvoices.v1','freekaam.invoiceDrafts.v1','freekaam.accounting.v1','freekaam.gstr2b.v1','freekaam.tdsImport.v1','freekaam.parties.v1','freekaam.ledgers.v1','freekaam.audit.v1','freekaam.einvoice.responses.v2'];
$('exportFullBackup')?.addEventListener('click',()=>{
  const payload={format:'freekaam-full-backup',version:1,exportedAt:new Date().toISOString(),data:{}};
  for(const key of fullBackupKeys){try{const raw=localStorage.getItem(key);payload.data[key]=raw===null?null:JSON.parse(raw)}catch{ return alert('A saved record is unreadable. Export individual records and check browser storage before continuing.');}}
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='freekaam-full-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('importFullBackup')?.addEventListener('click',()=>$('fullBackupFile')?.click());
$('fullBackupFile')?.addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
    if(file.size>8*1024*1024)throw new Error('Backup file exceeds 8 MB.');
    const p=JSON.parse(await file.text());
    if(p?.format!=='freekaam-full-backup'||p.version!==1||!p.data||typeof p.data!=='object'||Array.isArray(p.data))throw new Error('This is not a supported FreeKaam full backup.');
    const allowed=new Set(fullBackupKeys);
    if(Object.keys(p.data).some(k=>!allowed.has(k)))throw new Error('Backup contains an unknown data section.');
    const next={};
    if(p.data['freekaam.cashbook.v1']!==null&&p.data['freekaam.cashbook.v1']!==undefined){
      const v=p.data['freekaam.cashbook.v1'];if(!Array.isArray(v)||v.length>5000||v.some(x=>!x||typeof x.id!=='string'||!['income','expense'].includes(x.type)||!Number.isFinite(Number(x.amount))||Number(x.amount)<=0))throw new Error('Cashbook data failed validation.');next['freekaam.cashbook.v1']=v;
    }
    if(p.data['freekaam.operations.v1']!==null&&p.data['freekaam.operations.v1']!==undefined){
      const v=p.data['freekaam.operations.v1'];if(!v||!Array.isArray(v.stock)||!Array.isArray(v.parties)||v.stock.length>2000||v.parties.length>3000||v.stock.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||!Number.isFinite(Number(x.qty))||Number(x.qty)<0)||v.parties.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||!['customer','vendor'].includes(x.type)))throw new Error('Stock or party data failed validation.');next['freekaam.operations.v1']={version:1,stock:v.stock,parties:v.parties};
    }
    if(p.data['freekaam.purchaseInvoices.v1']!==null&&p.data['freekaam.purchaseInvoices.v1']!==undefined){
      const v=p.data['freekaam.purchaseInvoices.v1'];
      if(!Array.isArray(v)||v.length>3000||v.some(x=>!x||typeof x.id!=='string'||typeof x.vendor!=='string'||typeof x.number!=='string'||!/^\\d{4}-\\d{2}-\\d{2}$/.test(String(x.date||''))||!Array.isArray(x.lines)||!x.lines.length||x.lines.length>500||x.lines.some(line=>!line||typeof line.name!=='string'||!Number.isFinite(Number(line.qty))||Number(line.qty)<=0||!Number.isFinite(Number(line.rate))||Number(line.rate)<0||!Number.isFinite(Number(line.tax))||Number(line.tax)<0||Number(line.tax)>100)||!Number.isFinite(Number(x.total))||Number(x.total)<0))throw new Error('Purchase invoice history failed validation.');
      next['freekaam.purchaseInvoices.v1']=v;
    }
    if(p.data['freekaam.issuedInvoices.v1']!==null&&p.data['freekaam.issuedInvoices.v1']!==undefined){
      const v=p.data['freekaam.issuedInvoices.v1'];if(!Array.isArray(v)||v.length>3000||v.some(x=>typeof x!=='string'))throw new Error('Issued invoice history failed validation.');next['freekaam.issuedInvoices.v1']=v;
    }
    for(const key of ['freekaam.accounting.v1','freekaam.gstr2b.v1','freekaam.tdsImport.v1']){
      const v=p.data[key];if(v===null||v===undefined)continue;
      if(!Array.isArray(v)||v.length>10000)throw new Error(key+' data failed validation.');
      if(key==='freekaam.accounting.v1'&&v.some(x=>!x||typeof x.id!=='string'||!['Sales','Purchase','Expense','Receipt','Payment','Contra','Journal','TDS Receivable','TDS Payable'].includes(x.voucherType)||!Number.isFinite(Number(x.total))))throw new Error('Accounting voucher data failed validation.');
      if(key==='freekaam.gstr2b.v1'&&v.some(x=>!x||typeof x.gstin!=='string'||typeof x.number!=='string'||!Number.isFinite(Number(x.taxable))))throw new Error('GSTR-2B import data failed validation.');
      if(key==='freekaam.tdsImport.v1'&&v.some(x=>!x||!Number.isFinite(Number(x.amount))||Number(x.amount)<0))throw new Error('TDS import data failed validation.');
      next[key]=v;
    }
    for(const key of ['freekaam.parties.v1','freekaam.ledgers.v1','freekaam.audit.v1']){
      const v=p.data[key];if(v===null||v===undefined)continue;
      const limit=key==='freekaam.audit.v1'?5000:3000;
      if(!Array.isArray(v)||v.length>limit)throw new Error(key+' data failed validation.');
      if(key==='freekaam.parties.v1'&&v.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||x.name.trim().length<2||!['Customer','Supplier','Both'].includes(x.type)||!Number.isFinite(Number(x.opening||0))||Number(x.opening||0)<0||!['debit','credit'].includes(x.openingSide||'debit')))throw new Error('Party master data failed validation.');
      if(key==='freekaam.ledgers.v1'&&v.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||x.name.trim().length<2||!['Asset','Liability','Capital','Income','Expense'].includes(x.group)||!Number.isFinite(Number(x.opening||0))||Number(x.opening||0)<0||!['debit','credit'].includes(x.openingSide||'debit')))throw new Error('Ledger master data failed validation.');
      if(key==='freekaam.audit.v1'&&v.some(x=>!x||typeof x.action!=='string'||typeof x.entity!=='string'||typeof x.id!=='string'||typeof x.at!=='string'))throw new Error('Audit history failed validation.');
      next[key]=v;
    }
    const einvoice=p.data['freekaam.einvoice.responses.v2'];
    if(einvoice!==null&&einvoice!==undefined){
      if(!einvoice||typeof einvoice!=='object'||Array.isArray(einvoice)||Object.keys(einvoice).length>3000||Object.entries(einvoice).some(([invoiceNo,x])=>!invoiceNo||invoiceNo.length>16||!x||typeof x!=='object'||Array.isArray(x)||typeof x.IRN!=='string'||! /^[A-Fa-f0-9]{64}$/.test(x.IRN)||String(x.AckNo||'').trim()===''||typeof x.SignedQRCode!=='string'||!x.SignedQRCode.trim()||x.invoiceNo!==invoiceNo))throw new Error('Saved e-Invoice IRP response data failed validation.');
      next['freekaam.einvoice.responses.v2']=einvoice;
    }
    if(p.data['freekaam.invoiceDrafts.v1']!==null&&p.data['freekaam.invoiceDrafts.v1']!==undefined){
      const v=p.data['freekaam.invoiceDrafts.v1'];
      if(!Array.isArray(v)||v.length>1000||v.some(d=>!d||typeof d.id!=='string'||!d.fields||typeof d.fields!=='object'||Array.isArray(d.fields)||Object.keys(d.fields).some(k=>!invoiceFieldIds.includes(k))))throw new Error('Invoice draft data failed validation.');
      next['freekaam.invoiceDrafts.v1']=v;
    }
    if(!confirm('Restore this backup? It will REPLACE the matching FreeKaam records currently saved in this browser. Export your current backup first.'))return;
    const previous=Object.fromEntries(fullBackupKeys.map(k=>[k,localStorage.getItem(k)]));
    try{for(const key of fullBackupKeys){if(Object.hasOwn(next,key))localStorage.setItem(key,JSON.stringify(next[key]));else if(Object.hasOwn(p.data,key))localStorage.removeItem(key);}}
    catch(error){for(const [key,value] of Object.entries(previous)){if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}throw new Error('Restore could not be completed; previous browser data was reinstated. '+error.message);}
    renderLedger();renderOps();refreshInvoiceDrafts();refreshInvoiceStockOptions();refreshPurchaseItems();renderBusinessReports();
    alert('Full backup restored. Review your records before issuing new invoices.');
  }catch(error){alert('Restore failed: '+error.message);}
  finally{event.target.value='';}
});


/* Photo invoice capture, editable item rows and hierarchical item groups. */
let billOcrWorker=null,billOcrLanguage='';
let scannedPurchaseRows=[];
function billSetStatus(message){const el=$('ocrStatus');if(el)el.textContent=message;}
function groupName(id){return readOps().groups.find(g=>g.id===id)?.name||'';}
function subgroupName(id){return readOps().subGroups.find(g=>g.id===id)?.name||'';}
function refreshGroupSelectors(){
 const ops=readOps(),groupOptions='<option value="">Select group</option>'+ops.groups.map(g=>'<option value="'+ledgerSafe(g.id)+'">'+ledgerSafe(g.name)+'</option>').join('');
 const stockGroup=$('stockGroup'),scanGroup=$('scanDefaultGroup');
 if(stockGroup){const val=stockGroup.value;stockGroup.innerHTML=groupOptions; if(ops.groups.some(g=>g.id===val))stockGroup.value=val;}
 if(scanGroup){const val=scanGroup.value;scanGroup.innerHTML=groupOptions; if(ops.groups.some(g=>g.id===val))scanGroup.value=val;}
 const parent=$('subGroupParent');if(parent){const val=parent.value;parent.innerHTML=groupOptions;if(ops.groups.some(g=>g.id===val))parent.value=val;}
 const stockSub=$('stockSubGroup');if(stockSub){const g=$('stockGroup')?.value||'';const val=stockSub.value;stockSub.innerHTML='<option value="">Select sub-group</option>'+ops.subGroups.filter(s=>s.groupId===g).map(s=>'<option value="'+ledgerSafe(s.id)+'">'+ledgerSafe(s.name)+'</option>').join('');if(ops.subGroups.some(s=>s.id===val&&s.groupId===g))stockSub.value=val;}
 renderGroupRows();
}
function renderGroupRows(){
 const ops=readOps(),el=$('itemGroupRows');if(!el)return;
 el.innerHTML=ops.groups.length?ops.groups.map(g=>'<tr><td><b>'+ledgerSafe(g.name)+'</b></td><td>'+ops.subGroups.filter(s=>s.groupId===g.id).map(s=>'<span class="subgroup-chip">'+ledgerSafe(s.name)+' <button type="button" class="subgroup-delete" aria-label="Delete '+ledgerSafe(s.name)+'" data-subgroup-delete="'+ledgerSafe(s.id)+'">×</button></span>').join(' ')+'</td><td><button class="outline danger" type="button" data-group-delete="'+ledgerSafe(g.id)+'">Delete group</button></td></tr>').join(''):'<tr><td colspan="3">No item groups created yet.</td></tr>';
}
function groupSelectMarkup(selected='',disabled=false){
 const ops=readOps();return '<option value="">Unassigned</option>'+ops.groups.map(g=>'<option value="'+ledgerSafe(g.id)+'" '+(g.id===selected?'selected':'')+'>'+ledgerSafe(g.name)+'</option>').join('');
}
function subgroupSelectMarkup(groupId='',selected=''){
 const ops=readOps();return '<option value="">Unassigned</option>'+ops.subGroups.filter(s=>s.groupId===groupId).map(s=>'<option value="'+ledgerSafe(s.id)+'" '+(s.id===selected?'selected':'')+'>'+ledgerSafe(s.name)+'</option>').join('');
}
$('addItemGroup')?.addEventListener('click',()=>{const name=$('newItemGroup').value.trim();if(!name)return alert('Enter a group name.');const ops=readOps();if(ops.groups.some(g=>g.name.toLowerCase()===name.toLowerCase()))return alert('This group already exists.');ops.groups.push({id:opsId(),name});try{writeOps(ops);$('newItemGroup').value='';refreshGroupSelectors();}catch(e){alert(e.message)}});
$('addItemSubGroup')?.addEventListener('click',()=>{const groupId=$('subGroupParent').value,name=$('newItemSubGroup').value.trim();if(!groupId)return alert('Select a parent group first.');if(!name)return alert('Enter a sub-group name.');const ops=readOps();if(ops.subGroups.some(s=>s.groupId===groupId&&s.name.toLowerCase()===name.toLowerCase()))return alert('This sub-group already exists in that group.');ops.subGroups.push({id:opsId(),groupId,name});try{writeOps(ops);$('newItemSubGroup').value='';refreshGroupSelectors();}catch(e){alert(e.message)}});
$('itemGroupRows')?.addEventListener('click',e=>{const sub=e.target.closest('[data-subgroup-delete]');if(sub){const ops=readOps(),id=sub.dataset.subgroupDelete;if(ops.stock.some(s=>s.subGroupId===id))return alert('This sub-group is assigned to stock items. Reassign those items first.');ops.subGroups=ops.subGroups.filter(s=>s.id!==id);writeOps(ops);refreshGroupSelectors();return;}const b=e.target.closest('[data-group-delete]');if(!b)return;const ops=readOps(),id=b.dataset.groupDelete;if(ops.stock.some(s=>s.groupId===id)||ops.subGroups.some(s=>s.groupId===id))return alert('This group is in use. Move or delete its items and sub-groups first.');ops.groups=ops.groups.filter(g=>g.id!==id);writeOps(ops);refreshGroupSelectors();});
$('stockGroup')?.addEventListener('change',()=>refreshGroupSelectors());
$('subGroupParent')?.addEventListener('change',()=>refreshGroupSelectors());
$('scanDefaultGroup')?.addEventListener('change',()=>renderScannedRows());
function renderScannedRows(){
 const body=$('scanItemRows');if(!body)return;
 body.innerHTML=scannedPurchaseRows.length?scannedPurchaseRows.map((r,i)=>'<tr data-scan-row="'+i+'"><td><input data-field="name" value="'+ledgerSafe(r.name)+'" maxlength="100" aria-label="Item name"></td><td><select data-field="groupId">'+groupSelectMarkup(r.groupId)+'</select></td><td><select data-field="subGroupId">'+subgroupSelectMarkup(r.groupId,r.subGroupId)+'</select></td><td><input data-field="qty" type="number" min="0.001" step="0.001" value="'+Number(r.qty||1)+'"></td><td><input data-field="unit" value="'+ledgerSafe(r.unit||'pcs')+'" maxlength="20"></td><td><input data-field="rate" type="number" min="0" step="0.01" value="'+Number(r.rate||0)+'"></td><td><select data-field="tax"><option value="0" '+(Number(r.tax)===0?'selected':'')+'>0%</option><option value="0.5" '+(Number(r.tax)===0.5?'selected':'')+'>0.5%</option><option value="1" '+(Number(r.tax)===1?'selected':'')+'>1%</option><option value="2" '+(Number(r.tax)===2?'selected':'')+'>2%</option><option value="3" '+(Number(r.tax)===3?'selected':'')+'>3%</option><option value="5" '+(Number(r.tax)===5?'selected':'')+'>5%</option><option value="12" '+(Number(r.tax)===12?'selected':'')+'>12%</option><option value="18" '+(Number(r.tax)===18?'selected':'')+'>18%</option><option value="28" '+(Number(r.tax)===28?'selected':'')+'>28%</option><option value="40" '+(Number(r.tax)===40?'selected':'')+'>40%</option></select></td><td class="scan-row-total">'+money(Number(r.qty||0)*Number(r.rate||0)*(1+Number(r.tax||0)/100))+'</td><td><button class="outline danger" type="button" data-remove-scan-row="'+i+'">×</button></td></tr>').join(''):'<tr><td colspan="9">No items yet. Read a bill photo or add an item manually.</td></tr>';
 const totals=scannedPurchaseRows.reduce((a,r)=>{const base=Number(r.qty||0)*Number(r.rate||0);a.taxable+=base;a.gst+=base*Number(r.tax||0)/100;a.total+=base*(1+Number(r.tax||0)/100);return a;},{taxable:0,gst:0,total:0});
 $('scanTaxable').textContent=money(totals.taxable);$('scanGst').textContent=money(totals.gst);$('scanTotal').textContent=money(totals.total);
}
function addScannedRow(row={}){scannedPurchaseRows.push({name:String(row.name||''),qty:Number(row.qty||1),unit:String(row.unit||'pcs'),rate:Number(row.rate||0),tax:Number(row.tax||0),groupId:row.groupId||$('scanDefaultGroup')?.value||'',subGroupId:row.subGroupId||''});renderScannedRows();}
function updateScanTotals(){const totals=scannedPurchaseRows.reduce((a,r)=>{const base=Number(r.qty||0)*Number(r.rate||0);a.taxable+=base;a.gst+=base*Number(r.tax||0)/100;a.total+=base*(1+Number(r.tax||0)/100);return a;},{taxable:0,gst:0,total:0});$('scanTaxable').textContent=money(totals.taxable);$('scanGst').textContent=money(totals.gst);$('scanTotal').textContent=money(totals.total);scannedPurchaseRows.forEach((r,i)=>{const cell=$('scanItemRows')?.querySelector('[data-scan-row="'+i+'"] .scan-row-total');if(cell)cell.textContent=money(Number(r.qty||0)*Number(r.rate||0)*(1+Number(r.tax||0)/100));});}
$('scanItemRows')?.addEventListener('input',e=>{const tr=e.target.closest('[data-scan-row]');if(!tr)return;const i=Number(tr.dataset.scanRow),field=e.target.dataset.field;if(!scannedPurchaseRows[i]||!field)return;scannedPurchaseRows[i][field]=['qty','rate','tax'].includes(field)?Number(e.target.value):e.target.value;if(['qty','rate','tax'].includes(field))updateScanTotals();});
$('scanItemRows')?.addEventListener('change',e=>{const tr=e.target.closest('[data-scan-row]');if(!tr)return;const i=Number(tr.dataset.scanRow),field=e.target.dataset.field;if(!scannedPurchaseRows[i]||!field)return;scannedPurchaseRows[i][field]=['qty','rate','tax'].includes(field)?Number(e.target.value):e.target.value;if(field==='groupId'){scannedPurchaseRows[i].subGroupId='';renderScannedRows();}else if(field==='subGroupId')renderScannedRows();});
$('scanItemRows')?.addEventListener('click',e=>{const b=e.target.closest('[data-remove-scan-row]');if(!b)return;scannedPurchaseRows.splice(Number(b.dataset.removeScanRow),1);renderScannedRows();});
$('addScanItem')?.addEventListener('click',()=>addScannedRow());
$('billPhoto')?.addEventListener('change',()=>{const f=$('billPhoto').files?.[0],img=$('billPhotoPreview');if(!img)return;if(img.dataset.url)URL.revokeObjectURL(img.dataset.url);if(f){const url=URL.createObjectURL(f);img.src=url;img.dataset.url=url;img.hidden=false;}else{img.removeAttribute('src');img.hidden=true;}});
$('readBill')?.addEventListener('click',async()=>{
 const file=$('billPhoto')?.files?.[0];if(!file)return alert('Choose or click a bill photo first.');
 if(!/^image\//.test(file.type))return alert('Please choose an image file.');
 const language=$('billOcrLanguage')?.value||'eng';$('readBill').disabled=true;billSetStatus('Loading OCR language data…');
 try{
  if(!window.Tesseract){await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=()=>reject(new Error('OCR engine could not load. Check your internet connection.'));document.head.appendChild(script);});}
  if(!billOcrWorker||billOcrLanguage!==language){if(billOcrWorker)await billOcrWorker.terminate();billOcrWorker=await Tesseract.createWorker(language,1,{logger:m=>{if(m.status)billSetStatus('OCR: '+m.status+(m.progress?' '+Math.round(m.progress*100)+'%':''));}});billOcrLanguage=language;}
  const result=await billOcrWorker.recognize(file);$('billText').value=result.data.text||'';const confidence=Number(result.data.confidence)||0;billSetStatus('OCR complete · confidence '+Math.round(confidence)+'%. '+(confidence<75?'Low confidence: retake the photo in bright light, keep the bill flat and verify every digit. ':'Check supplier, date, quantities, rates and GST. ')+'Text is processed in this browser; no photo is uploaded to FreeKaam.');
 }catch(error){billSetStatus('OCR failed: '+error.message);alert('Could not read this photo: '+error.message);}
 finally{$('readBill').disabled=false;}
});
$('clearBill')?.addEventListener('click',()=>{['billPhoto','scanVendor','billText'].forEach(id=>$(id).value='');$('scanDate').value=new Date().toISOString().slice(0,10);scannedPurchaseRows=[];const img=$('billPhotoPreview');if(img){if(img.dataset.url)URL.revokeObjectURL(img.dataset.url);img.hidden=true;img.removeAttribute('src');delete img.dataset.url;}renderScannedRows();billSetStatus('Ready for a bill photo.');});
function parseBillRows(ocrText,defaultGroup=''){
 const acceptedRates=[0,0.5,1,2,3,5,12,18,28,40],rows=[];
 const ignored=/^(total|grand total|subtotal|taxable|tax|gst|cgst|sgst|igst|invoice|bill|date|phone|gstin|amount|discount|round off|balance|cash|change|thank you|terms|hsn|sac)$/i;
 for(const raw of String(ocrText||'').split(/\r?\n/)){
  let line=raw.replace(/₹|Rs\.?/gi,' ').replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1').replace(/\s+/g,' ').trim();
  if(line.length<3)continue;
  const rateMatch=line.match(/(\d+(?:\.\d+)?)\s*%/),tax=rateMatch?Number(rateMatch[1]):0;
  if(rateMatch)line=line.replace(rateMatch[0],' ');
  const nums=[...line.matchAll(/\d+(?:\.\d{1,3})?/g)].map(m=>({v:Number(m[0]),i:m.index}));
  if(!nums.length)continue;
  let qty=1,rate=0,nameEnd=nums[nums.length-1].i;
  if(nums.length>=3){
   const q=nums[nums.length-3].v,r=nums[nums.length-2].v,amount=nums[nums.length-1].v;
   const base=q*r,gross=base*(1+(acceptedRates.includes(tax)?tax:0)/100),tol=Math.max(1,amount*0.015);
   if(q>0&&r>=0&&Math.min(Math.abs(amount-base),Math.abs(amount-gross))<=tol){qty=q;rate=r;nameEnd=nums[nums.length-3].i;}
   else {qty=nums[nums.length-2].v;rate=nums[nums.length-1].v;nameEnd=nums[nums.length-2].i;}
  }else if(nums.length===2){qty=nums[0].v;rate=nums[1].v;nameEnd=nums[0].i;}
  else {rate=nums[0].v;nameEnd=nums[0].i;}
  const name=line.slice(0,nameEnd).replace(/[|:;\-xX]+$/,'').trim();
  if(!name||ignored.test(name)||/^(?:\d+\s*)+$/.test(name))continue;
  if(qty>0&&qty<100000&&rate>=0&&acceptedRates.includes(tax))rows.push({name:name.slice(0,100),qty,rate,unit:'pcs',tax,groupId:defaultGroup||'',subGroupId:''});
  if(rows.length>=100)break;
 }
 return rows;
}
$('parseBill')?.addEventListener('click',()=>{
 const text=$('billText').value||'';
 scannedPurchaseRows=parseBillRows(text,$('scanDefaultGroup')?.value||'');
 renderScannedRows();
 billSetStatus(scannedPurchaseRows.length+' possible item rows found. GST percentage is extracted only when OCR shows an explicit supported rate. Check every item against the original bill; uncertain layouts may need manual correction or + Add item.');
});
$('saveScannedPurchase')?.addEventListener('click',()=>{
 const clean=[];for(const r of scannedPurchaseRows){const name=String(r.name||'').trim(),qty=Number(r.qty),rate=Number(r.rate),tax=Number(r.tax||0),unit=String(r.unit||'pcs').trim().slice(0,20);if(!name||name.length>100||!unit||![qty,rate,tax].every(Number.isFinite)||qty<=0||rate<0||![0,0.5,1,2,3,5,12,18,28,40].includes(tax))return alert('Check every item: name, unit, positive quantity, rate and GST rate are required.');if(r.subGroupId&&!readOps().subGroups.some(s=>s.id===r.subGroupId&&s.groupId===r.groupId))return alert('A selected sub-group does not belong to its selected group.');clean.push({name,qty,unit,rate,tax,groupId:r.groupId||'',subGroupId:r.subGroupId||''});}
 if(!clean.length||clean.length>100)return alert('Add between 1 and 100 purchase rows.');
 const taxable=Number(clean.reduce((n,r)=>n+r.qty*r.rate,0).toFixed(2)),gst=Number(clean.reduce((n,r)=>n+r.qty*r.rate*r.tax/100,0).toFixed(2)),total=Number((taxable+gst).toFixed(2));if(total<=0)return alert('Purchase total must be greater than zero.');
 const vendor=$('scanVendor').value.trim(),supplierGstin=String($('scanVendorGstin')?.value||'').trim().toUpperCase(),invoiceNo=String($('scanInvoiceNo')?.value||'').trim()||'PHOTO-'+Date.now(),date=$('scanDate').value||new Date().toISOString().slice(0,10),itcEligible=!!$('scanItcEligible')?.checked;
 if(supplierGstin&&!/^[0-9A-Z]{15}$/.test(supplierGstin))return alert('Supplier GSTIN should contain 15 letters/numbers.');
 let accountRows=[];try{const raw=localStorage.getItem('freekaam.accounting.v1');accountRows=raw?JSON.parse(raw):[];if(!Array.isArray(accountRows))throw Error('Accounting voucher data is not a list.');}catch(e){return alert('Cannot safely create the accounting voucher: '+e.message+' Export a backup and repair the accounting data first.');}
 if(accountRows.some(v=>v&&v.voucherType==='Purchase'&&String(v.voucherNo||'').toLowerCase()===invoiceNo.toLowerCase()&&(!supplierGstin||String(v.gstin||'').toUpperCase()===supplierGstin)))return alert('This supplier invoice number already exists in Accounting. Check the invoice number or supplier GSTIN.');
 const ops=readOps(),ledger=readLedger(),now=new Date().toISOString(),plans=[];
 for(const r of clean){let item=ops.stock.find(v=>String(v.name||'').trim().toLowerCase()===r.name.toLowerCase()&&(r.groupId?String(v.groupId||'')===r.groupId:!v.groupId));if(item&&String(item.unit||'pcs').trim().toLowerCase()!==r.unit.toLowerCase())return alert('Unit mismatch for "'+r.name+'": existing stock uses '+(item.unit||'pcs')+' but this bill uses '+r.unit+'. Convert units manually before saving; quantities will not be mixed.');plans.push({r,item});}
 if(!confirm('Save '+clean.length+' item rows? Taxable '+money(taxable)+' + GST '+money(gst)+' = '+money(total)+'. This will update stock, weighted-average cost, cashbook and create a Purchase voucher in Accounting. Verify against the original bill.'))return;
 const beforePurchase={operations:localStorage.getItem('freekaam.operations.v1'),accounting:localStorage.getItem('freekaam.accounting.v1'),cashbook:localStorage.getItem('freekaam.cashbook.v1')};
 try{
  for(const {r,item:existing} of plans){let item=existing;if(!item){item={id:opsId(),name:r.name,sku:'',category:groupName(r.groupId),groupId:r.groupId,subGroupId:r.subGroupId,unit:r.unit,qty:0,reorder:0,cost:r.rate,price:0,updatedAt:now};ops.stock.push(item);}const oldQty=Math.max(0,Number(item.qty)||0),oldCost=Math.max(0,Number(item.cost)||0),newQty=oldQty+r.qty;item.cost=Number(((oldQty*oldCost)+(r.qty*r.rate))/newQty||0).toFixed(2)*1;item.qty=Number(newQty.toFixed(3));item.unit=r.unit;if(r.groupId)item.groupId=r.groupId;if(r.subGroupId)item.subGroupId=r.subGroupId;item.category=groupName(item.groupId)||item.category;item.updatedAt=now;}
  if(vendor&&!ops.parties.some(v=>v.type==='vendor'&&v.name.trim().toLowerCase()===vendor.toLowerCase()))ops.parties.push({id:opsId(),type:'vendor',name:vendor,phone:'',gstin:supplierGstin,address:'',updatedAt:now});
  const purchaseLines=itcEligible?[{account:'Inventory',debit:taxable,credit:0},{account:'Input GST',debit:gst,credit:0},{account:'Supplier Control',debit:0,credit:total}]:[{account:'Inventory',debit:total,credit:0},{account:'Supplier Control',debit:0,credit:total}];
  accountRows.push({id:globalThis.crypto?.randomUUID?.()||'photo-purchase-'+Date.now(),date,voucherType:'Purchase',voucherNo:invoiceNo,party:vendor,gstin:supplierGstin,description:'Photo bill purchase · '+clean.length+' item rows',taxable,rate:taxable?Number((gst/taxable*100).toFixed(3)):0,gst,igst:0,cgst:0,sgst:0,itcEligible,tds:0,total,debit:total,credit:total,debitAccount:'Inventory',creditAccount:'Supplier Control',lines:purchaseLines,createdAt:now});
  localStorage.setItem('freekaam.accounting.v1',JSON.stringify(accountRows.slice(-10000)));
  writeOps(ops);ledger.push({id:opsId(),type:'expense',date,category:'Stock purchase',party:vendor,amount:total,mode:'Other',note:'Photo bill purchase · '+clean.length+' rows · GST '+money(gst),createdAt:now});saveLedger(ledger);
  renderOps();renderLedger();refreshPurchaseItems();refreshInvoiceStockOptions();renderBusinessReports();window.FreeKaamAccounting?.refresh?.();$('clearBill').click();alert('Purchase saved. Stock, weighted-average cost, cashbook and Accounting Purchase voucher updated. Reconcile the invoice and GST treatment before relying on the figures.');
 }catch(error){try{for(const [key,value] of Object.entries(beforePurchase)){const storageKey='freekaam.'+key+'.v1';if(value===null)localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,value);}}catch(rollbackError){alert('Purchase failed and automatic rollback also failed: '+rollbackError.message+'. Stop entering new vouchers and export any recoverable records immediately.');}alert('Purchase was not completed. Previous Stock, Cashbook and Accounting data was restored where possible. '+error.message);}
});
$('scanDate')&&($('scanDate').value=new Date().toISOString().slice(0,10));
refreshGroupSelectors();renderScannedRows();

/* Multi-line purchase invoice: browser-local, no paid services. */
const purchaseInvoiceLines=[];
const piEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function piTotals(){return purchaseInvoiceLines.reduce((t,x)=>{const base=x.qty*x.rate,gst=base*x.tax/100;t.taxable+=base;t.gst+=gst;t.total+=base+gst;return t;},{taxable:0,gst:0,total:0});}
function piRender(){const body=$('piRows');if(!body)return;body.innerHTML=purchaseInvoiceLines.length?purchaseInvoiceLines.map((x,i)=>'<tr><td>'+piEsc(x.name)+'</td><td>'+x.qty+'</td><td>'+money(x.rate)+'</td><td>'+x.tax+'% · '+money(x.qty*x.rate*x.tax/100)+'</td><td>'+money(x.qty*x.rate*(1+x.tax/100))+'</td><td><button type="button" class="outline danger" data-pi-remove="'+i+'">Remove</button></td></tr>').join(''):'<tr><td colspan="6">No items added yet.</td></tr>';const t=piTotals();$('piTaxable').textContent=money(t.taxable);$('piGst').textContent=money(t.gst);$('piTotal').textContent=money(t.total);}
$('piDate')&&($('piDate').value=new Date().toISOString().slice(0,10));
$('piAddItem')?.addEventListener('click',()=>{const name=$('piItemName').value.trim(),qty=Number($('piQty').value),rate=Number($('piRate').value),tax=Number($('piTax').value);if(!name)return alert('Enter item name.');if(!Number.isFinite(qty)||qty<=0||!Number.isFinite(rate)||rate<0||!Number.isFinite(tax)||tax<0)return alert('Check quantity, rate and GST.');purchaseInvoiceLines.push({name,qty,rate,tax});$('piItemName').value='';$('piQty').value='1';$('piRate').value='0';piRender();});
$('piRows')?.addEventListener('click',e=>{const b=e.target.closest('[data-pi-remove]');if(!b)return;purchaseInvoiceLines.splice(Number(b.dataset.piRemove),1);piRender();});
function piDocumentHtml(){const vendor=$('piVendor').value.trim(),num=$('piNumber').value.trim(),date=$('piDate').value||new Date().toISOString().slice(0,10),t=piTotals();return '<!doctype html><html><head><meta charset="utf-8"><title>Purchase Voucher '+piEsc(num)+'</title><style>body{font:14px Arial,sans-serif;color:#111;margin:32px}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border:1px solid #bbb;padding:9px;text-align:left}th{background:#eee}.right{text-align:right}.total{font-size:18px;font-weight:bold;text-align:right;margin-top:20px}.muted{color:#555}</style></head><body><h1>Purchase Voucher</h1><p><b>Supplier:</b> '+piEsc(vendor)+'<br><b>GSTIN:</b> '+piEsc($('piGstin').value)+'<br><b>Supplier Bill No:</b> '+piEsc(num)+'<br><b>Date:</b> '+piEsc(date)+'<br><b>Payment:</b> '+piEsc($('piPayment').selectedOptions[0].text)+'</p><table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Taxable</th><th>GST</th><th>Total</th></tr></thead><tbody>'+purchaseInvoiceLines.map(x=>{const b=x.qty*x.rate,g=b*x.tax/100;return '<tr><td>'+piEsc(x.name)+'</td><td>'+x.qty+'</td><td>'+money(x.rate)+'</td><td>'+money(b)+'</td><td>'+x.tax+'% · '+money(g)+'</td><td>'+money(b+g)+'</td></tr>';}).join('')+'</tbody></table><p class="total">Taxable: '+money(t.taxable)+'<br>GST: '+money(t.gst)+'<br>Grand Total: '+money(t.total)+'</p><p class="muted">Purchase voucher generated by FreeKaam. Verify supplier invoice and tax treatment before accounting.</p><p style="margin-top:60px">Authorized signatory: ____________________</p><script>window.onload=()=>window.print();<\/script></body></html>';}
$('piPrint')?.addEventListener('click',()=>{if(!purchaseInvoiceLines.length)return alert('Add at least one item.');const w=window.open('','_blank');if(!w)return alert('Allow pop-ups to print this purchase voucher.');w.document.open();w.document.write(piDocumentHtml());w.document.close();});
$('piSave')?.addEventListener('click',()=>{
 const vendor=$('piVendor').value.trim(),num=$('piNumber').value.trim(),date=$('piDate').value||new Date().toISOString().slice(0,10),payment=$('piPayment').value,t=piTotals();
 if(!vendor)return alert('Enter supplier / vendor name.');if(!num)return alert('Enter supplier invoice number.');if(!purchaseInvoiceLines.length)return alert('Add at least one purchase item.');if(!(t.total>0))return alert('Purchase total must be greater than zero.');
 const key='freekaam.purchaseInvoices.v1';let saved=[];try{saved=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(saved))saved=[];}catch{saved=[];}
 if(saved.some(x=>x.number===num&&x.vendor.toLowerCase()===vendor.toLowerCase()))return alert('This supplier bill number is already recorded for this vendor.');
 const ops=readOps(),ledger=readLedger(),now=new Date().toISOString();
 const backupOps=JSON.stringify(ops),backupLedger=JSON.stringify(ledger),backupSaved=localStorage.getItem(key);
 try{
  for(const line of purchaseInvoiceLines){let item=ops.stock.find(x=>x.name.trim().toLowerCase()===line.name.toLowerCase());const unitCost=line.rate*(1+line.tax/100);if(!item){item={id:opsId(),name:line.name,sku:'',category:'',unit:'pcs',qty:0,reorder:0,cost:unitCost,price:0,updatedAt:now};ops.stock.push(item);}const oldQty=Number(item.qty)||0,newQty=oldQty+line.qty;item.cost=newQty>0?((oldQty*(Number(item.cost)||0))+(line.qty*unitCost))/newQty:unitCost;item.qty=Number(newQty.toFixed(3));item.updatedAt=now;}
  if(!ops.parties.some(x=>x.type==='vendor'&&x.name.trim().toLowerCase()===vendor.toLowerCase()))ops.parties.push({id:opsId(),type:'vendor',name:vendor,phone:'',gstin:$('piGstin').value.trim().toUpperCase(),address:'',updatedAt:now});
  writeOps(ops);
  // A credit purchase increases stock and supplier payable, but it is not a cash expense yet.
  // Only paid purchases belong in the cashbook; otherwise cash-flow reports are overstated.
  if(payment==='paid'){
   ledger.push({id:opsId(),type:'expense',date,category:'Purchase invoice',party:vendor,amount:t.total,mode:'Other',note:'Supplier bill '+num+' · PAID'+($('piNotes').value.trim()?' · '+$('piNotes').value.trim():''),createdAt:now});
   saveLedger(ledger);
  }
  saved.push({id:opsId(),vendor,gstin:$('piGstin').value.trim().toUpperCase(),number:num,date,payment,lines:purchaseInvoiceLines.map(x=>({...x})),taxable:t.taxable,gst:t.gst,total:t.total,createdAt:now});
  localStorage.setItem(key,JSON.stringify(saved.slice(-2000)));
  renderOps();renderLedger();refreshPurchaseItems();refreshInvoiceStockOptions();renderBusinessReports();
  alert('Purchase invoice saved. Stock, vendor register and cashbook updated.');
  purchaseInvoiceLines.length=0;['piVendor','piGstin','piNumber','piNotes'].forEach(id=>$(id).value='');$('piDate').value=new Date().toISOString().slice(0,10);$('piPayment').value='paid';piRender();
 }catch(error){try{localStorage.setItem('freekaam.operations.v1',backupOps);localStorage.setItem('freekaam.cashbook.v1',backupLedger);if(backupSaved===null)localStorage.removeItem(key);else localStorage.setItem(key,backupSaved);}catch{}alert('Purchase save failed; attempted to restore previous records. '+error.message);}
});
piRender();
