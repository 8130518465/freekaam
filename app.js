const localToday=()=>window.FreeKaamDates?.today?.()||(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})();const localMonthStart=(d=new Date())=>window.FreeKaamDates?.monthStart?.(d)||d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';const $=id=>document.getElementById(id);const money=n=>'₹'+(Number.isFinite(n)?n:0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});const companyProfile=window.FreeKaamCompanies?.getCurrentCompany?.();if(companyProfile){const fill=(id,value)=>{const el=$(id);if(el&&!String(el.value||'').trim()&&value!==undefined&&value!==null)el.value=String(value);};fill('seller',companyProfile.name);fill('sellerGstin',companyProfile.gstin);fill('einvoiceSellerAddress',companyProfile.address);fill('einvoiceSellerLoc',companyProfile.city);fill('einvoiceSellerPin',String(companyProfile.pin||'').replace(/\D/g,'').slice(0,6));fill('einvoiceSellerState',companyProfile.stateCode);}document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab,.panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.tab).classList.add('active')}));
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
 const rcmDom=supply==='RCMDOM',rcmImp=supply==='RCMIMP',rcmSelf=rcmDom||rcmImp;
 const zeroRated=['EXPWP','EXPWOP','SEZWP','SEZWOP','SEZWPNA','SEZWPA'].includes(supply);
 const zeroRatedWithPayment=['EXPWP','SEZWP','SEZWPA','SEZWPNA'].includes(supply);
 const supplierState=rcmDom?String($('einvoiceBuyerState')?.value||''):String($('einvoiceSellerState')?.value||($('sellerGstin')?.value||'').slice(0,2));
 const posState=String($('einvoicePos')?.value||($('sellerGstin')?.value||'').slice(0,2));
 const intra=rcmDom?supplierState===posState:(!rcmSelf&&$('invoiceSupplyType').value==='intra');
 const specialIgst=!rcmSelf&&$('einvoiceIgstOnIntra')?.value==='Y';
 const rows=invoiceLines.map(line=>{
  const gross=invoiceRound(line.qty*line.rate),itemDiscount=Math.min(gross,Math.max(0,invoiceRound(line.discount||0))),taxable=invoiceRound(gross-itemDiscount),rawGst=invoiceRound(taxable*line.gstRate/100);
  const cgst=!zeroRated&&intra&&!specialIgst?invoiceRound(rawGst/2):0,sgst=cgst;
  const igst=rcmSelf?(!intra?rawGst:0):(zeroRated?(zeroRatedWithPayment?rawGst:0):((!intra||specialIgst)?rawGst:0));
  return {...line,gross,itemDiscount,taxable,cgst,sgst,igst,gst:cgst+sgst+igst,total:taxable+cgst+sgst+igst};
 });
 const gross=invoiceRound(rows.reduce((n,x)=>n+x.gross,0)),itemDiscountTotal=invoiceRound(rows.reduce((n,x)=>n+x.itemDiscount,0));
 const taxable=invoiceRound(rows.reduce((n,x)=>n+x.taxable,0));
 const cgst=invoiceRound(rows.reduce((n,x)=>n+x.cgst,0)),sgst=invoiceRound(rows.reduce((n,x)=>n+x.sgst,0)),igst=invoiceRound(rows.reduce((n,x)=>n+x.igst,0));
 const gst=invoiceRound(cgst+sgst+igst);
 const invoiceDiscount=Math.max(0,Number($('einvoiceDiscount')?.value)||0),other=Math.max(0,Number($('einvoiceOtherCharges')?.value)||0),cess=Math.max(0,Number($('einvoiceCess')?.value)||0);
 const total=invoiceRound(taxable+gst+other+cess-invoiceDiscount);
 const ownName=$('seller').value||'Your Business',ownGstin=$('sellerGstin').value,ownAddress=[$('einvoiceSellerAddress')?.value,$('einvoiceSellerLoc')?.value,$('einvoiceSellerPin')?.value].filter(Boolean).join(', ');
 const supplierName=$('buyer').value||'Unregistered supplier',supplierAddress=[$('einvoiceBuyerAddress')?.value,$('einvoiceBuyerLoc')?.value,rcmDom?$('einvoiceBuyerPin')?.value:'',rcmDom?$('buyerState')?.value:'',rcmImp?('Origin country: '+($('einvoiceRcmOriginCountry')?.value||'')):''].filter(Boolean).join(', ');
 const supplierMarkup='<p><b>Supplier:</b> '+invoiceSafe(supplierName)+'<br>'+invoiceSafe(supplierAddress)+'<br><b>Supplier GSTIN:</b> URP</p><p><b>Recipient / Buyer:</b> '+invoiceSafe(ownName)+'<br>'+invoiceSafe(ownAddress)+'<br><b>Recipient GSTIN:</b> '+invoiceSafe(ownGstin)+'<br><b>Place of supply:</b> '+invoiceSafe(posState)+'</p>';
 const normalMarkup='<p><b>Bill to:</b> '+invoiceSafe($('buyer').value||'Customer')+'<br>'+invoiceSafe([$('buyerCity').value,$('buyerState').value,$('buyerPin').value].filter(Boolean).join(', '))+( $('einvoiceBuyerGstin')?.value?'<br><b>GSTIN:</b> '+invoiceSafe($('einvoiceBuyerGstin').value):'')+'</p>';
 const taxRows=(cgst||sgst)?'<p class="sum">CGST: '+money(cgst)+'</p><p class="sum">SGST: '+money(sgst)+'</p>':igst?'<p class="sum">IGST: '+money(igst)+'</p>':zeroRated?'<p class="sum">Tax: Nil — zero-rated without payment</p>':'<p class="sum">GST: '+money(gst)+'</p>';
 const docTitle=rcmSelf?'SELF-INVOICE (RCM)':($('documentType').value==='quotation'?'QUOTATION / ESTIMATE':($('einvoiceDocType')?.value==='CRN'?'CREDIT NOTE':$('einvoiceDocType')?.value==='DBN'?'DEBIT NOTE':'TAX INVOICE'));
 const rcmNotice=rcmSelf?'<p class="sum"><b>Reverse charge:</b> Yes — recipient reports tax under RCM. '+( $('einvoiceDocType')?.value!=='INV'?'Select Tax Invoice (INV) for the RCM self-invoice.':'')+'</p>':'';
 $('invoicePreview').innerHTML='<h3>'+invoiceSafe(rcmSelf?ownName:ownName)+'</h3><div>'+invoiceSafe(rcmSelf?ownGstin:ownGstin)+'</div><p><b>'+docTitle+'</b> &nbsp; '+invoiceSafe($('invoiceNo').value||'INV-001')+' &nbsp; '+invoiceSafe($('invoiceDate').value)+'</p>'+(rcmSelf?supplierMarkup:normalMarkup)+'<table><thead><tr><th>Type</th><th>Description</th><th>HSN/SAC</th><th>Qty</th><th>Rate</th><th>Item discount</th><th>GST</th><th>Taxable</th><th>Amount</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+ (x.type==='service'?'Service':'Item')+'</td><td>'+invoiceSafe(x.description|| (x.type==='service'?'Service':'Goods'))+'</td><td>'+invoiceSafe(x.hsn||'')+'</td><td>'+x.qty+'</td><td>'+money(x.rate)+'</td><td>'+money(x.itemDiscount)+'</td><td>'+x.gstRate+'%</td><td>'+money(x.taxable)+'</td><td>'+money(x.total)+'</td></tr>').join('')+'</tbody></table><p class="sum">Gross value: '+money(gross)+'</p>'+(itemDiscountTotal?'<p class="sum">Item-level discounts: −'+money(itemDiscountTotal)+'</p>':'')+'<p class="sum">Taxable value: '+money(taxable)+'</p>'+taxRows+rcmNotice+(cess?'<p class="sum">Additional fixed / non-ad-valorem cess: '+money(cess)+'</p>':'')+(other?'<p class="sum">Other charges: '+money(other)+'</p>':'')+(invoiceDiscount?'<p class="sum">Invoice-level discount: −'+money(invoiceDiscount)+'</p>':'')+'<p class="sum">Grand Total: '+money(total)+'</p><small>Computer-generated document. Confirm tax classification, place of supply, recipient-generated self-invoice eligibility and statutory requirements before issuing.</small>';
}
$('addInvoiceItem')?.addEventListener('click',()=>addInvoiceLine('item'));
$('addInvoiceService')?.addEventListener('click',()=>addInvoiceLine('service'));
$('invoiceLineList')?.addEventListener('input',event=>{const field=event.target.dataset.lineField;if(!field)return;const row=event.target.closest('[data-invoice-line]'),line=invoiceLines.find(x=>x.id===row?.dataset.invoiceLine);if(!line)return;line[field]=['qty','rate','discount'].includes(field)?Math.max(0,Number(event.target.value)||0):field==='gstRate'?Number(event.target.value):event.target.value;const first=invoiceLines[0];if(first){$('description').value=first.description;$('quantity').value=first.qty;$('rate').value=first.rate;$('invoiceRate').value=first.gstRate;}invoice();renderInvoiceLinesSummary();});
$('invoiceLineList')?.addEventListener('change',event=>{const field=event.target.dataset.lineField;if(!field)return;const row=event.target.closest('[data-invoice-line]'),line=invoiceLines.find(x=>x.id===row?.dataset.invoiceLine);if(!line)return;line[field]=['gstRate','qty','rate','discount'].includes(field)?Math.max(0,Number(event.target.value)||0):event.target.value;invoice();renderInvoiceLinesSummary();});
$('invoiceLineList')?.addEventListener('click',event=>{const button=event.target.closest('[data-remove-invoice-line]');if(!button)return;const index=invoiceLines.findIndex(x=>x.id===button.dataset.removeInvoiceLine);if(index>=0)invoiceLines.splice(index,1);renderInvoiceLines();});
['seller','sellerGstin','buyer','buyerCity','buyerState','buyerPin','invoiceNo','invoiceDate','place','invoiceSupplyType','documentType','einvoiceSupplyType','einvoiceDocType','einvoiceIgstOnIntra','einvoicePos','einvoiceSellerAddress','einvoiceSellerLoc','einvoiceSellerPin','einvoiceSellerState','einvoiceBuyerGstin','einvoiceBuyerAddress','einvoiceRcmOriginCountry','einvoiceDiscount','einvoiceOtherCharges','einvoiceCess'].forEach(id=>$(id).addEventListener('input',invoice));
$('convertQuote')?.addEventListener('click',()=>{if($('documentType').value!=='quotation')return alert('Select Quotation / Estimate first.');$('documentType').value='invoice';const n=$('invoiceNo').value.trim();$('invoiceNo').value=n.replace(/^(QT|QUO|EST)[-\\s]*/i,'INV-')||'INV-'+new Date().getFullYear()+'-001';invoice();alert('Converted to Tax Invoice. Verify GSTIN, place of supply, invoice number and tax details before issuing.');});
function syncBuyerLocation(){
 const city=$('buyerCity')?.value.trim()||'',state=$('buyerState')?.value.trim()||'',pin=($('buyerPin')?.value||'').replace(/\D/g,'').slice(0,6);
 const code=window.FreeKaamLocations?.codeFor(state)||'';
 const isRcm=['RCMDOM','RCMIMP'].includes($('einvoiceSupplyType')?.value);
 const defaultPos=isRcm?($('sellerGstin')?.value||'').slice(0,2):code;
 if($('einvoiceBuyerLoc'))$('einvoiceBuyerLoc').value=city;
 if($('einvoiceBuyerPin'))$('einvoiceBuyerPin').value=pin;
 if($('einvoiceBuyerState'))$('einvoiceBuyerState').value=code;
 if($('place'))$('place').value=state;
 if($('einvoicePos')&&defaultPos&&!$('einvoicePos').dataset.userEdited)$('einvoicePos').value=defaultPos;
 const saleButton=$('recordInvoiceSale');
 if(saleButton){saleButton.disabled=isRcm;saleButton.textContent=isRcm?'RCM purchase: use Manual Purchase Entry':'Record sale & deduct stock';}
}
['buyerCity','buyerState','buyerPin'].forEach(id=>$(id)?.addEventListener('input',syncBuyerLocation));
['buyerCity','buyerState','buyerPin'].forEach(id=>$(id)?.addEventListener('change',syncBuyerLocation));
$('einvoicePos')?.addEventListener('input',()=>{$('einvoicePos').dataset.userEdited='1';});
$('einvoiceSupplyType')?.addEventListener('change',syncBuyerLocation);
$('sellerGstin')?.addEventListener('input',syncBuyerLocation);
$('sellerGstin')?.addEventListener('change',syncBuyerLocation);
window.FreeKaamLocations?.attach(document);
const invoiceDraftKey='freekaam.invoiceDrafts.v1';
const invoiceFieldIds=['documentType','seller','sellerGstin','buyer','buyerCity','buyerState','buyerPin','invoiceNo','invoiceDate','place','invoiceSupplyType','einvoiceSellerAddress','einvoiceSellerLoc','einvoiceSellerPin','einvoiceSellerState','einvoiceBuyerGstin','einvoiceBuyerAddress','einvoiceBuyerLoc','einvoiceBuyerPin','einvoiceBuyerState','einvoiceSupplyType','einvoiceDocType','einvoiceReverseCharge','einvoiceIgstOnIntra','einvoicePos','einvoiceDiscount','einvoiceOtherCharges','einvoiceCess','einvoiceShipBillNo','einvoiceShipBillDate','einvoicePort','einvoiceCurrency','einvoiceCountry','einvoiceRcmOriginCountry','einvoiceRefundClaim','einvoiceTransporterGstin','einvoiceTransporterName','einvoiceDistance','einvoiceTransportDocNo','einvoiceTransportDocDate','einvoiceTransportMode','einvoiceVehicleNo','einvoiceVehicleType'];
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
$('invoiceDate').value=localToday();addInvoiceLine('item',{description:'',qty:1,rate:1000,gstRate:18});$('printInvoice').addEventListener('click',()=>{invoice();window.print()});
function calcSalary(){let v=id=>Math.max(0,Number($(id).value)||0),gross=v('basic')+v('hra')+v('allowance'),ded=v('pf')+v('ptax')+v('deduct');$('gross').textContent=money(gross);$('deductions').textContent=money(ded);$('takehome').textContent=money(gross-ded)}['basic','hra','allowance','pf','ptax','deduct'].forEach(id=>$(id).addEventListener('input',calcSalary));calcSalary();
const csv={sales:[['Date','Invoice No','Customer','Description','Taxable Value (INR)','GST Rate (%)','GST Amount (INR)','Invoice Total (INR)']],expenses:[['Date','Vendor','Expense Category','Description','Taxable Value (INR)','GST Rate (%)','GST Amount (INR)','Total (INR)','Invoice Available?','ITC Review Notes']],payroll:[['Month','Employee Name','Basic (INR)','HRA (INR)','Other Allowances (INR)','Gross (INR)','Employee PF (INR)','Professional Tax (INR)','Other Deductions (INR)','Net Pay (INR)']]};document.querySelectorAll('[data-csv]').forEach(b=>b.addEventListener('click',()=>{const rows=csv[b.dataset.csv];if(!rows)return alert('Unknown CSV register.');const content=rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');window.FreeKaamCSVExport.download('freekaam-'+b.dataset.csv+'-register.csv','\ufeff'+content);}));
// The local vault module registers and updates the service worker after unlock.

const ledgerKey='freekaam.cashbook.v1';
function readLedger(){try{const rows=JSON.parse(localStorage.getItem(ledgerKey)||'[]');return Array.isArray(rows)?rows.filter(x=>x&&typeof x.id==='string'&&['income','expense'].includes(x.type)&&Number.isFinite(Number(x.amount))&&Number(x.amount)>0):[]}catch{return[]}}
function saveLedger(rows){localStorage.setItem(ledgerKey,JSON.stringify(rows.slice(-5000)))}
function ledgerSafe(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderLedger(){const all=readLedger(),query=String($('ledgerSearch')?.value||'').trim().toLowerCase(),rows=all.filter(x=>!query||[x.date,x.type,x.category,x.party,x.mode,x.note].join(' ').toLowerCase().includes(query)).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt||'').localeCompare(String(a.createdAt||'')));const income=all.filter(x=>x.type==='income').reduce((n,x)=>n+Number(x.amount),0),expense=all.filter(x=>x.type==='expense').reduce((n,x)=>n+Number(x.amount),0);$('ledgerIncome').textContent=money(income);$('ledgerExpense').textContent=money(expense);$('ledgerNet').textContent=money(income-expense);$('ledgerRows').innerHTML=rows.length?rows.map(x=>'<tr><td>'+ledgerSafe(x.date)+'</td><td><span class="ledger-type '+x.type+'">'+(x.type==='income'?'Income':'Expense')+'</span></td><td><b>'+ledgerSafe(x.category||'Uncategorised')+'</b><small>'+ledgerSafe(x.party||'')+(x.note?' · '+ledgerSafe(x.note):'')+'</small></td><td>'+ledgerSafe(x.mode)+'</td><td class="ledger-amount">'+money(Number(x.amount))+'</td><td><button class="outline ledger-edit" data-ledger-edit="'+ledgerSafe(x.id)+'" type="button">Edit</button> <button class="outline danger ledger-delete" data-ledger-delete="'+ledgerSafe(x.id)+'" type="button">Delete</button></td></tr>').join(''):'<tr><td colspan="6">No matching entries.</td></tr>'}
let ledgerEditingId=null;
function resetLedgerEditor(){ledgerEditingId=null;$('addLedgerEntry').textContent='Add entry';$('cancelLedgerEdit').hidden=true;$('ledgerType').value='income';$('ledgerDate').value=localToday();['ledgerCategory','ledgerParty','ledgerAmount','ledgerNote'].forEach(id=>$(id).value='');$('ledgerMode').value='Cash';}
if($('addLedgerEntry')){
 $('ledgerDate').value=localToday();
 $('addLedgerEntry').addEventListener('click',()=>{
  const amount=Number($('ledgerAmount').value),date=$('ledgerDate').value,type=$('ledgerType').value;
  if(!Number.isFinite(amount)||amount<=0)return alert('Enter an amount greater than zero.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))return alert('Select a valid entry date.');
  const rows=readLedger(),now=new Date().toISOString(),values={type,date,category:$('ledgerCategory').value.trim().slice(0,80),party:$('ledgerParty').value.trim().slice(0,100),amount:Math.round(amount*100)/100,mode:$('ledgerMode').value,note:$('ledgerNote').value.trim().slice(0,240),updatedAt:now};
  try{if(ledgerEditingId){const index=rows.findIndex(x=>x.id===ledgerEditingId);if(index<0){resetLedgerEditor();return alert('This cashbook entry no longer exists. Refresh and try again.');}rows[index]={...rows[index],...values};}
   else rows.push({id:globalThis.crypto?.randomUUID?.()||('cash-'+Date.now()),...values,createdAt:now});
   saveLedger(rows);resetLedgerEditor();renderLedger();
  }catch(error){alert('Could not save this entry. Export your existing records and free some browser storage.')}
 });
 $('cancelLedgerEdit').addEventListener('click',()=>resetLedgerEditor());
 $('ledgerSearch').addEventListener('input',renderLedger);
 $('ledgerRows').addEventListener('click',event=>{
  const edit=event.target.closest('[data-ledger-edit]');
  if(edit){const item=readLedger().find(x=>x.id===edit.dataset.ledgerEdit);if(!item)return alert('Cashbook entry not found.');ledgerEditingId=item.id;$('ledgerType').value=item.type;$('ledgerDate').value=item.date;$('ledgerCategory').value=item.category||'';$('ledgerParty').value=item.party||'';$('ledgerAmount').value=item.amount;$('ledgerMode').value=item.mode||'Cash';$('ledgerNote').value=item.note||'';$('addLedgerEntry').textContent='Update entry';$('cancelLedgerEdit').hidden=false;$('ledgerAmount').focus();return;}
  const button=event.target.closest('[data-ledger-delete]');if(!button)return;saveLedger(readLedger().filter(x=>x.id!==button.dataset.ledgerDelete));if(ledgerEditingId===button.dataset.ledgerDelete)resetLedgerEditor();renderLedger();
 });
 $('clearLedger').addEventListener('click',()=>{if(!confirm('Delete every saved cashbook entry from this browser? Export a backup first if needed.'))return;saveLedger([]);resetLedgerEditor();renderLedger()});
 $('exportLedger').addEventListener('click',()=>{const headers=['Date','Type','Category','Party','Amount INR','Payment mode','Notes'],rows=readLedger().map(x=>[x.date,x.type,x.category,x.party,x.amount,x.mode,x.note]),csvText=[headers,...rows].map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');window.FreeKaamCSVExport.download('freekaam-cashbook.csv','\ufeff'+csvText);});
 renderLedger();
}

/* FreeKaam Stock & Party Register — browser-local, versioned data */
const opsKey='freekaam.operations.v1';
function readOps(){try{const x=JSON.parse(localStorage.getItem(opsKey)||'{}');return{stock:Array.isArray(x.stock)?x.stock.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&Number.isFinite(Number(v.qty))):[],parties:Array.isArray(x.parties)?x.parties.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&['customer','vendor'].includes(v.type)):[],groups:Array.isArray(x.groups)?x.groups.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'):[],subGroups:Array.isArray(x.subGroups)?x.subGroups.filter(v=>v&&typeof v.id==='string'&&typeof v.groupId==='string'&&typeof v.name==='string'):[]}}catch{return{stock:[],parties:[],groups:[],subGroups:[]}}}
function writeOps(x){if(x.stock.length>2000||x.parties.length>3000)throw new Error('Record limit reached. Export and archive older records.');localStorage.setItem(opsKey,JSON.stringify({version:2,...x,groups:Array.isArray(x.groups)?x.groups:[],subGroups:Array.isArray(x.subGroups)?x.subGroups:[]}));}
function opsId(){return globalThis.crypto?.randomUUID?.()||('rec-'+Date.now()+'-'+Math.random().toString(36).slice(2,8))}
function renderOps(){const x=readOps();$('stockCount').textContent=x.stock.length;$('lowStockCount').textContent=x.stock.filter(v=>Number(v.reorder)>0&&Number(v.qty)<=Number(v.reorder)).length;$('stockValue').textContent=money(x.stock.reduce((n,v)=>n+Number(v.qty)*Number(v.cost),0));$('stockRows').innerHTML=x.stock.length?x.stock.map(v=>'<tr><td><b>'+ledgerSafe(v.name)+'</b><small>'+ledgerSafe(v.sku||v.category||'')+' · '+ledgerSafe(groupName(v.groupId))+(v.subGroupId?' / '+ledgerSafe(subgroupName(v.subGroupId)):'')+'</small></td><td>'+Number(v.qty).toLocaleString('en-IN')+' '+ledgerSafe(v.unit)+'</td><td>'+money(Number(v.cost))+'</td><td>'+money(Number(v.price))+'</td><td>'+(Number(v.reorder)>0&&Number(v.qty)<=Number(v.reorder)?'<span class="ledger-type expense">Low stock</span>':'<span class="ledger-type income">In stock</span>')+'</td><td><button class="outline" data-stock-edit="'+ledgerSafe(v.id)+'" type="button">Edit</button> <button class="outline danger" data-stock-delete="'+ledgerSafe(v.id)+'" type="button">Delete</button></td></tr>').join(''):'<tr><td colspan="6">No stock items added.</td></tr>';$('partyRows').innerHTML=x.parties.length?x.parties.map(v=>'<tr><td>'+ (v.type==='customer'?'Customer':'Vendor')+'</td><td><b>'+ledgerSafe(v.name)+'</b><small>'+ledgerSafe(v.gstin||'')+'</small></td><td>'+ledgerSafe(v.phone||'')+'</td><td>'+ledgerSafe(v.address||'')+'</td><td><button class="outline" data-party-edit="'+ledgerSafe(v.id)+'" type="button">Edit</button> <button class="outline danger" data-party-delete="'+ledgerSafe(v.id)+'" type="button">Delete</button></td></tr>').join(''):'<tr><td colspan="5">No contacts saved.</td></tr>'}
let stockEditingId=null,partyEditingId=null;
function resetStockEditor(){stockEditingId=null;$('saveStock').textContent='Add stock item';$('cancelStockEdit').hidden=true;$('stockQty').disabled=false;$('stockUnit').disabled=false;['stockName','stockSku','stockCategory'].forEach(id=>$(id).value='');$('stockQty').value='0';$('stockReorder').value='0';$('stockCost').value='0';$('stockPrice').value='0';$('stockGroup').value='';refreshGroupSelectors();$('stockSubGroup').value='';}
function resetPartyEditor(){partyEditingId=null;$('saveParty').textContent='Save contact';$('cancelPartyEdit').hidden=true;$('partyType').value='customer';['partyName','partyPhone','partyGstin','partyAddress'].forEach(id=>$(id).value='');}
if($('saveStock')){
 $('saveStock').addEventListener('click',()=>{
  const name=$('stockName').value.trim(),qty=Number($('stockQty').value),reorder=Number($('stockReorder').value),cost=Number($('stockCost').value),price=Number($('stockPrice').value),x=readOps(),sku=$('stockSku').value.trim(),groupId=$('stockGroup').value||'',subGroupId=$('stockSubGroup').value||'';
  if(!name)return alert('Enter product name.');
  if(!Number.isFinite(qty)||qty<0||!Number.isFinite(reorder)||reorder<0||!Number.isFinite(cost)||cost<0||!Number.isFinite(price)||price<0)return alert('Quantity and prices cannot be negative.');
  if(sku&&x.stock.some(v=>v.id!==stockEditingId&&String(v.sku||'').toLowerCase()===sku.toLowerCase()))return alert('This SKU already exists.');
  if(subGroupId&&!x.subGroups.some(s=>s.id===subGroupId&&s.groupId===groupId))return alert('Select a sub-group belonging to the selected group.');
  try{
   if(stockEditingId){const item=x.stock.find(v=>v.id===stockEditingId);if(!item){resetStockEditor();return alert('This stock item no longer exists. Refresh and try again.');}
    const nextUnit=$('stockUnit').value;if(Number(item.qty)>0&&nextUnit!==item.unit)return alert('Unit cannot be changed while stock quantity is above zero. Clear or sell the stock first, then change the unit.');
    Object.assign(item,{name,sku,category:$('stockCategory').value.trim()||groupName(groupId),groupId,subGroupId,unit:nextUnit,reorder,cost,price,updatedAt:new Date().toISOString()});
   }else x.stock.push({id:opsId(),name,sku,category:$('stockCategory').value.trim()||groupName(groupId),groupId,subGroupId,unit:$('stockUnit').value,qty,reorder,cost,price,updatedAt:new Date().toISOString()});
   writeOps(x);resetStockEditor();renderOps();refreshInvoiceStockOptions();
  }catch(e){alert(e.message)}
 });
 $('cancelStockEdit').addEventListener('click',resetStockEditor);
 $('stockRows').addEventListener('click',e=>{
  const edit=e.target.closest('[data-stock-edit]');
  if(edit){const item=readOps().stock.find(v=>v.id===edit.dataset.stockEdit);if(!item)return alert('Stock item not found.');stockEditingId=item.id;$('stockName').value=item.name;$('stockSku').value=item.sku||'';$('stockCategory').value=item.category||'';$('stockQty').value=String(item.qty);$('stockQty').disabled=true;$('stockReorder').value=String(item.reorder||0);$('stockCost').value=String(item.cost||0);$('stockPrice').value=String(item.price||0);refreshGroupSelectors();$('stockGroup').value=item.groupId||'';refreshGroupSelectors();$('stockSubGroup').value=item.subGroupId||'';$('stockUnit').value=item.unit||'pcs';$('stockUnit').disabled=Number(item.qty)>0;$('saveStock').textContent='Update stock item';$('cancelStockEdit').hidden=false;$('stockName').focus();return;}
  const button=e.target.closest('[data-stock-delete]');if(!button)return;const x=readOps(),item=x.stock.find(v=>v.id===button.dataset.stockDelete);if(!item)return;let referencedPurchase=false,referencedDraft=false;try{const bills=JSON.parse(localStorage.getItem('freekaam.purchaseInvoices.v1')||'[]');referencedPurchase=Array.isArray(bills)&&bills.some(b=>Array.isArray(b.lines)&&b.lines.some(line=>String(line.name||'').trim().toLowerCase()===item.name.trim().toLowerCase()));referencedDraft=readInvoiceDrafts().some(d=>Array.isArray(d.fields?.lineItems)&&d.fields.lineItems.some(line=>line.stockItemId===item.id));}catch{return alert('Could not verify whether this stock item is referenced. No data was changed. Export a backup and try again.');}if(referencedPurchase||referencedDraft)return alert('This stock item is used in saved purchase history or invoice drafts. It cannot be deleted without breaking those references. Rename it or leave it inactive instead.');if(!confirm('Delete stock item '+item.name+'? This action cannot be undone.'))return;x.stock=x.stock.filter(v=>v.id!==button.dataset.stockDelete);writeOps(x);if(stockEditingId===button.dataset.stockDelete)resetStockEditor();renderOps();refreshInvoiceStockOptions();
 });
 $('saveParty').addEventListener('click',()=>{
  const name=$('partyName').value.trim(),type=$('partyType').value,gstin=$('partyGstin').value.trim().toUpperCase(),x=readOps();
  if(!name)return alert('Enter customer or vendor name.');
  if(gstin&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin))return alert('Enter a valid 15-character GSTIN or leave it blank.');
  if(x.parties.some(v=>v.id!==partyEditingId&&v.type===type&&v.name.trim().toLowerCase()===name.toLowerCase()))return alert('This contact already exists for the selected type.');
  try{const values={type,name,phone:$('partyPhone').value.trim().slice(0,20),gstin,address:$('partyAddress').value.trim().slice(0,180),updatedAt:new Date().toISOString()};
   if(partyEditingId){const item=x.parties.find(v=>v.id===partyEditingId);if(!item){resetPartyEditor();return alert('This contact no longer exists. Refresh and try again.');}Object.assign(item,values);}
   else x.parties.push({id:opsId(),...values});
   writeOps(x);resetPartyEditor();renderOps();
  }catch(e){alert(e.message)}
 });
 $('cancelPartyEdit').addEventListener('click',resetPartyEditor);
 $('partyRows').addEventListener('click',e=>{
  const edit=e.target.closest('[data-party-edit]');
  if(edit){const item=readOps().parties.find(v=>v.id===edit.dataset.partyEdit);if(!item)return alert('Contact not found.');partyEditingId=item.id;$('partyType').value=item.type;$('partyName').value=item.name;$('partyPhone').value=item.phone||'';$('partyGstin').value=item.gstin||'';$('partyAddress').value=item.address||'';$('saveParty').textContent='Update contact';$('cancelPartyEdit').hidden=false;$('partyName').focus();return;}
  const button=e.target.closest('[data-party-delete]');if(!button)return;const x=readOps(),item=x.parties.find(v=>v.id===button.dataset.partyDelete);if(!item)return;if(!confirm('Delete contact '+item.name+' from this device? Existing vouchers and invoices will remain.'))return;x.parties=x.parties.filter(v=>v.id!==button.dataset.partyDelete);writeOps(x);if(partyEditingId===button.dataset.partyDelete)resetPartyEditor();renderOps();
 });
$('exportOps').addEventListener('click',()=>{const payload={format:'freekaam-operations',version:1,exportedAt:new Date().toISOString(),...readOps()},blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='freekaam-stock-parties-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});$('importOps').addEventListener('click',()=>$('opsBackupFile').click());$('opsBackupFile').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>3*1024*1024)throw new Error('Backup exceeds 3 MB.');const p=JSON.parse(await f.text());if(p?.format!=='freekaam-operations'||![1,2].includes(p.version)||!Array.isArray(p.stock)||!Array.isArray(p.parties)||p.stock.length>2000||p.parties.length>3000)throw new Error('Invalid FreeKaam operations backup.');const stock=p.stock.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&Number.isFinite(Number(v.qty))&&Number(v.qty)>=0),parties=p.parties.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&['customer','vendor'].includes(v.type));if(stock.length!==p.stock.length||parties.length!==p.parties.length)throw new Error('Backup contains invalid records.');const old=readOps(),merge=(a,b)=>[...new Map([...a,...b].map(v=>[v.id,v])).values()];const groups=Array.isArray(p.groups)?p.groups.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'):[],subGroups=Array.isArray(p.subGroups)?p.subGroups.filter(v=>v&&typeof v.id==='string'&&typeof v.groupId==='string'&&typeof v.name==='string'):[];writeOps({stock:merge(old.stock,stock).slice(-2000),parties:merge(old.parties,parties).slice(-3000),groups:merge(old.groups,groups).slice(-500),subGroups:merge(old.subGroups,subGroups).slice(-2000)});renderOps();alert('Backup imported successfully.')}catch(err){alert('Import failed: '+err.message)}finally{e.target.value=''}});renderOps();}

/* Optional invoice-to-stock integration. Sale recording is idempotent per invoice number. */
const issuedInvoiceKey='freekaam.issuedInvoices.v1';
function refreshInvoiceStockOptions(){const el=$('invoiceStockItem');if(!el)return;const current=el.value,items=readOps().stock;el.innerHTML='<option value="">Choose stock item to add</option>'+items.map(v=>'<option value="'+ledgerSafe(v.id)+'">'+ledgerSafe(v.name)+' — '+Number(v.qty)+' '+ledgerSafe(v.unit)+'</option>').join('');if(items.some(v=>v.id===current))el.value=current;}
$('useStockItem')?.addEventListener('click',()=>{const item=readOps().stock.find(v=>v.id===$('invoiceStockItem').value);if(!item)return alert('Select an inventory item first.');addInvoiceLine('item',{description:item.name,qty:1,rate:Number(item.price||0),gstRate:18,stockItemId:item.id});$('invoiceStockItem').value='';});
$('recordInvoiceSale')?.addEventListener('click',()=>{
 if(['RCMDOM','RCMIMP'].includes($('einvoiceSupplyType')?.value))return alert('RCM self-invoice is a purchase-side document, not a sales invoice. Do not record it as a sale or deduct stock. Use Manual Purchase Entry for the purchase posting.');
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
 const date=$('invoiceDate').value||localToday(),party=$('buyer').value.trim()||'Customer',gstin=String($('einvoiceBuyerGstin')?.value||'').trim().toUpperCase();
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
if($('purchaseDate'))$('purchaseDate').value=localToday();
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
  ledger.push({id:opsId(),type:'expense',date:$('purchaseDate').value||localToday(),category:'Stock purchase',party:vendor,amount:total,mode:'Other',note:[item.name,ref?'Bill '+ref:''].filter(Boolean).join(' · '),createdAt:new Date().toISOString()});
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
function renderBusinessReports(){if(!$('reportIncome'))return;const all=readLedger();let from=$('reportFrom').value,to=$('reportTo').value;const now=new Date(),monthStart=localMonthStart(now);if($('reportBasis').value==='month'){from=monthStart;to=localToday();$('reportFrom').value=from;$('reportTo').value=to;}const rows=all.filter(x=>(!from||x.date>=from)&&(!to||x.date<=to));const income=rows.filter(x=>x.type==='income').reduce((n,x)=>n+Number(x.amount),0),expense=rows.filter(x=>x.type==='expense').reduce((n,x)=>n+Number(x.amount),0),ops=readOps(),stockValue=ops.stock.reduce((n,x)=>n+Number(x.qty)*Number(x.cost),0);$('reportIncome').textContent=money(income);$('reportExpense').textContent=money(expense);$('reportNet').textContent=money(income-expense);$('reportStockValue').textContent=money(stockValue);$('reportLowStock').textContent=ops.stock.filter(x=>Number(x.reorder)>0&&Number(x.qty)<=Number(x.reorder)).length;$('reportCount').textContent=rows.length;const groups=new Map();rows.forEach(x=>{const key=x.category||'Uncategorised',v=groups.get(key)||{count:0,income:0,expense:0};v.count++;v[x.type]+=Number(x.amount);groups.set(key,v)});$('reportCategories').innerHTML=groups.size?[...groups].sort((a,b)=>(b[1].income+b[1].expense)-(a[1].income+a[1].expense)).map(([name,v])=>'<tr><td>'+ledgerSafe(name)+'</td><td>'+v.count+'</td><td>'+money(v.income)+'</td><td>'+money(v.expense)+'</td><td>'+money(v.income-v.expense)+'</td></tr>').join(''):'<tr><td colspan="5">No transactions for this period.</td></tr>';return rows;}
$('refreshReports')?.addEventListener('click',renderBusinessReports);['reportFrom','reportTo','reportBasis'].forEach(id=>$(id)?.addEventListener('change',renderBusinessReports));$('exportReport')?.addEventListener('click',()=>{const rows=renderBusinessReports(),groups=new Map();rows.forEach(x=>{const k=x.category||'Uncategorised',v=groups.get(k)||{count:0,income:0,expense:0};v.count++;v[x.type]+=Number(x.amount);groups.set(k,v)});const data=[['Category','Transactions','Income INR','Expense INR','Net INR'],...[...groups].map(([k,v])=>[k,v.count,v.income,v.expense,v.income-v.expense])],body=data.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');window.FreeKaamCSVExport.download('freekaam-business-report.csv','\ufeff'+body);});
$('reportBasis')?.addEventListener('change',renderBusinessReports);refreshPurchaseItems();renderBusinessReports();


// Full-device backup: only persisted modules that actually exist in this build.
const fullBackupKeys = ['freekaam.cashbook.v1','freekaam.operations.v1','freekaam.issuedInvoices.v1','freekaam.purchaseInvoices.v1','freekaam.invoiceDrafts.v1','freekaam.accounting.v1','freekaam.gstr2b.v1','freekaam.tdsImport.v1','freekaam.parties.v1','freekaam.ledgers.v1','freekaam.audit.v1','freekaam.einvoice.responses.v2'];
$('exportFullBackup')?.addEventListener('click',()=>{
  const payload={format:'freekaam-full-backup',version:1,exportedAt:new Date().toISOString(),data:{}};
  for(const key of fullBackupKeys){try{const raw=localStorage.getItem(key);payload.data[key]=raw===null?null:JSON.parse(raw)}catch{ return alert('A saved record is unreadable. Export individual records and check browser storage before continuing.');}}
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='freekaam-full-backup-'+localToday()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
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
      const v=p.data['freekaam.operations.v1'];const groups=Array.isArray(v?.groups)?v.groups:[],subGroups=Array.isArray(v?.subGroups)?v.subGroups:[];if(!v||!Array.isArray(v.stock)||!Array.isArray(v.parties)||v.stock.length>2000||v.parties.length>3000||groups.length>1000||subGroups.length>3000||v.stock.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||!Number.isFinite(Number(x.qty))||Number(x.qty)<0)||v.parties.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||!['customer','vendor'].includes(x.type))||groups.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||!x.name.trim())||new Set(groups.map(x=>x.id)).size!==groups.length||subGroups.some(x=>!x||typeof x.id!=='string'||typeof x.groupId!=='string'||typeof x.name!=='string'||!x.name.trim()||!groups.some(g=>g.id===x.groupId))||new Set(subGroups.map(x=>x.id)).size!==subGroups.length)throw new Error('Stock, party or item group data failed validation.');next['freekaam.operations.v1']={version:2,stock:v.stock,parties:v.parties,groups,subGroups};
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


/* Item group and sub-group management for stock and manual purchase entry. */
function groupName(id){return readOps().groups.find(g=>g.id===id)?.name||'';}
function subgroupName(id){return readOps().subGroups.find(g=>g.id===id)?.name||'';}
function refreshGroupSelectors(){
 const ops=readOps(),groupOptions='<option value="">Select group</option>'+ops.groups.map(g=>'<option value="'+ledgerSafe(g.id)+'">'+ledgerSafe(g.name)+'</option>').join('');
 const stockGroup=$('stockGroup'),purchaseGroup=$('piGroup');
 if(stockGroup){const val=stockGroup.value;stockGroup.innerHTML=groupOptions; if(ops.groups.some(g=>g.id===val))stockGroup.value=val;}
 if(purchaseGroup){const val=purchaseGroup.value;purchaseGroup.innerHTML=groupOptions;if(ops.groups.some(g=>g.id===val))purchaseGroup.value=val;}
 const purchaseSub=$('piSubGroup');if(purchaseSub){const g=purchaseGroup?.value||'',val=purchaseSub.value;purchaseSub.innerHTML='<option value="">Unassigned</option>'+ops.subGroups.filter(s=>s.groupId===g).map(s=>'<option value="'+ledgerSafe(s.id)+'">'+ledgerSafe(s.name)+'</option>').join('');if(ops.subGroups.some(s=>s.id===val&&s.groupId===g))purchaseSub.value=val;}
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
$('itemGroupRows')?.addEventListener('click',e=>{const sub=e.target.closest('[data-subgroup-delete]');if(sub){const ops=readOps(),id=sub.dataset.subgroupDelete;if(ops.stock.some(s=>s.subGroupId===id)||purchaseInvoiceLines.some(s=>s.subGroupId===id)||(()=>{try{return JSON.parse(localStorage.getItem('freekaam.purchaseInvoices.v1')||'[]').some(b=>Array.isArray(b.lines)&&b.lines.some(line=>line.subGroupId===id));}catch{return true;}})())return alert('This sub-group is assigned to stock items or saved purchase history. Reassign it first.');ops.subGroups=ops.subGroups.filter(s=>s.id!==id);writeOps(ops);refreshGroupSelectors();return;}const b=e.target.closest('[data-group-delete]');if(!b)return;const ops=readOps(),id=b.dataset.groupDelete;if(ops.stock.some(s=>s.groupId===id)||ops.subGroups.some(s=>s.groupId===id)||purchaseInvoiceLines.some(s=>s.groupId===id)||(()=>{try{return JSON.parse(localStorage.getItem('freekaam.purchaseInvoices.v1')||'[]').some(b=>Array.isArray(b.lines)&&b.lines.some(line=>line.groupId===id));}catch{return true;}})())return alert('This group is in use by stock items, sub-groups or purchase history. Reassign those records first.');ops.groups=ops.groups.filter(g=>g.id!==id);writeOps(ops);refreshGroupSelectors();});
$('stockGroup')?.addEventListener('change',()=>refreshGroupSelectors());
$('piGroup')?.addEventListener('change',()=>refreshGroupSelectors());
$('piSupplyType')?.addEventListener('change',piRender);
$('piItemName')?.addEventListener('input',()=>{const item=readOps().stock.find(x=>x.name.trim().toLowerCase()===$('piItemName').value.trim().toLowerCase());if(item){if($('piGroup'))$('piGroup').value=item.groupId||'';refreshGroupSelectors();if($('piSubGroup'))$('piSubGroup').value=item.subGroupId||'';if($('piUnit'))$('piUnit').value=item.unit||'other';}});
$('subGroupParent')?.addEventListener('change',()=>refreshGroupSelectors());
refreshGroupSelectors();

/* Manual multi-line purchase invoice: GST split, stock costing, accounting and supplier balances. */
const purchaseInvoiceLines=[];
const piEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const piRound=n=>Math.round((Number(n)||0)*100)/100;
const piRates=[0,0.5,1,2,3,5,12,18,28,40];
function piLineValues(x){
 const taxable=piRound(x.qty*x.rate),gst=piRound(taxable*x.tax/100),cess=piRound(taxable*(Number(x.cess)||0)/100);
 const intra=$('piSupplyType')?.value!=='inter',cgst=intra?piRound(gst/2):0,sgst=intra?piRound(gst-cgst):0,igst=intra?0:gst;
 return {taxable,gst,cgst,sgst,igst,cess,total:piRound(taxable+gst+cess)};
}
function piTotals(){
 return purchaseInvoiceLines.reduce((t,x)=>{const v=piLineValues(x);for(const k of Object.keys(v))t[k]=piRound((t[k]||0)+v[k]);return t;},{taxable:0,gst:0,cgst:0,sgst:0,igst:0,cess:0,total:0});
}
function piOptions(selected=''){return '<option value="">Unassigned</option>'+readOps().groups.map(g=>'<option value="'+piEsc(g.id)+'" '+(g.id===selected?'selected':'')+'>'+piEsc(g.name)+'</option>').join('');}
function piSubOptions(groupId='',selected=''){return '<option value="">Unassigned</option>'+readOps().subGroups.filter(s=>s.groupId===groupId).map(s=>'<option value="'+piEsc(s.id)+'" '+(s.id===selected?'selected':'')+'>'+piEsc(s.name)+'</option>').join('');}
let purchaseEditingIndex=null;
function resetPurchaseItemEditor(){purchaseEditingIndex=null;$('piAddItem').textContent='Add purchase item';$('piCancelItem').hidden=true;$('piItemName').value='';$('piQty').value='1';$('piRate').value='0';$('piTax').value='0';$('piCess').value='0';$('piGroup').value='';$('piSubGroup').value='';$('piUnit').value='pcs';refreshGroupSelectors();}
function piRender(){
 const body=$('piRows');if(!body)return;
 const ops=readOps();
 $('piExistingItems').innerHTML=ops.stock.map(x=>'<option value="'+piEsc(x.name)+'"></option>').join('');
 body.innerHTML=purchaseInvoiceLines.length?purchaseInvoiceLines.map((x,i)=>{const v=piLineValues(x),g=ops.groups.find(z=>z.id===x.groupId)?.name||'Unassigned',sg=ops.subGroups.find(z=>z.id===x.subGroupId)?.name||'';return '<tr><td><b>'+piEsc(x.name)+'</b><small>'+piEsc(g)+(sg?' / '+piEsc(sg):'')+'</small></td><td>'+x.qty+' '+piEsc(x.unit)+'</td><td>'+money(x.rate)+'</td><td>'+money(v.taxable)+'</td><td>'+x.tax+'% · CGST '+money(v.cgst)+' / SGST '+money(v.sgst)+' / IGST '+money(v.igst)+'</td><td>'+money(v.cess)+'</td><td>'+money(v.total)+'</td><td><button type="button" class="outline" data-pi-edit="'+i+'">Edit</button> <button type="button" class="outline danger" data-pi-remove="'+i+'">Remove</button></td></tr>';}).join(''):'<tr><td colspan="8">No items added yet.</td></tr>';
 const t=piTotals();for(const [id,v] of [['piTaxable',t.taxable],['piCgst',t.cgst],['piSgst',t.sgst],['piIgst',t.igst],['piCessTotal',t.cess],['piTotal',t.total]])$(id).textContent=money(v);
 piRenderHistory();
}
function piRenderHistory(){
 const target=$('piHistoryRows');if(!target)return;
 let bills=[],vouchers=[];try{bills=JSON.parse(localStorage.getItem('freekaam.purchaseInvoices.v1')||'[]');if(!Array.isArray(bills))bills=[];vouchers=JSON.parse(localStorage.getItem('freekaam.accounting.v1')||'[]');if(!Array.isArray(vouchers))vouchers=[];}catch{}
 const balances=new Map();
 for(const v of vouchers){if(!v||!v.party)continue;const supplier=v.party.trim().toLowerCase();let amount=0;for(const line of Array.isArray(v.lines)?v.lines:[]){if(line.account==='Supplier Control')amount+=Number(line.credit||0)-Number(line.debit||0);}if(amount)balances.set(supplier,piRound((balances.get(supplier)||0)+amount));}
 target.innerHTML=bills.length?bills.slice().reverse().slice(0,50).map(x=>{const balance=Math.max(0,balances.get(String(x.vendor||'').trim().toLowerCase())||0);return '<tr><td>'+piEsc(x.date)+'</td><td><b>'+piEsc(x.vendor)+'</b><small>'+piEsc(x.number)+'</small></td><td>'+money(x.total)+'</td><td>'+piEsc(x.payment==='credit'?'Credit':'Paid')+'</td><td>'+money(balance)+'</td></tr>';}).join(''):'<tr><td colspan="5">No purchase bills saved yet.</td></tr>';
}
$('piDate')&&($('piDate').value=localToday());
$('piAddItem')?.addEventListener('click',()=>{
 const name=$('piItemName').value.trim(),qty=Number($('piQty').value),rate=Number($('piRate').value),tax=Number($('piTax').value),cess=Number($('piCess').value),groupId=$('piGroup').value,subGroupId=$('piSubGroup').value,unit=$('piUnit').value;
 if(!name)return alert('Enter item name.');
 if(!Number.isFinite(qty)||qty<=0||qty>100000000||!Number.isFinite(rate)||rate<0||rate>100000000000||!piRates.includes(tax)||!Number.isFinite(cess)||cess<0||cess>100)return alert('Check quantity, rate, GST and cess.');
 if(purchaseEditingIndex===null&&purchaseInvoiceLines.length>=100)return alert('A purchase bill can contain at most 100 lines.');
 if(subGroupId&&!readOps().subGroups.some(s=>s.id===subGroupId&&s.groupId===groupId))return alert('Select a sub-group belonging to the selected group.');
 const item=readOps().stock.find(x=>x.name.trim().toLowerCase()===name.toLowerCase());
 if(item&&item.unit&&item.unit.toLowerCase()!==unit.toLowerCase())return alert('Unit mismatch for existing stock item ('+item.unit+'). Use the same unit or correct the stock master first.');
 if(item?.groupId&&groupId&&item.groupId!==groupId)return alert('This stock item already belongs to another group. Reassign it in Stock Register first.');
 const next={name,qty:Math.round(qty*1000)/1000,rate:piRound(rate),tax,cess,groupId:groupId||item?.groupId||'',subGroupId:subGroupId||item?.subGroupId||'',unit:item?.unit||unit};
 if(purchaseEditingIndex!==null){if(!purchaseInvoiceLines[purchaseEditingIndex]){resetPurchaseItemEditor();return alert('The purchase item no longer exists. Refresh and try again.');}purchaseInvoiceLines[purchaseEditingIndex]=next;}else purchaseInvoiceLines.push(next);
 resetPurchaseItemEditor();piRender();
});
$('piCancelItem')?.addEventListener('click',resetPurchaseItemEditor);
$('piRows')?.addEventListener('click',e=>{
 const edit=e.target.closest('[data-pi-edit]');
 if(edit){const index=Number(edit.dataset.piEdit),line=purchaseInvoiceLines[index];if(!Number.isInteger(index)||!line)return alert('Purchase item not found.');
  purchaseEditingIndex=index;$('piItemName').value=line.name;$('piQty').value=String(line.qty);$('piRate').value=String(line.rate);$('piTax').value=String(line.tax);$('piCess').value=String(line.cess||0);$('piUnit').value=line.unit||'pcs';$('piGroup').value=line.groupId||'';refreshGroupSelectors();$('piSubGroup').value=line.subGroupId||'';
  $('piAddItem').textContent='Update purchase item';$('piCancelItem').hidden=false;$('piItemName').focus();return;
 }
 const button=e.target.closest('[data-pi-remove]');if(!button)return;const index=Number(button.dataset.piRemove);if(!Number.isInteger(index)||index<0||index>=purchaseInvoiceLines.length)return;
 purchaseInvoiceLines.splice(index,1);if(purchaseEditingIndex===index)resetPurchaseItemEditor();else if(purchaseEditingIndex!==null&&index<purchaseEditingIndex)purchaseEditingIndex--;piRender();
});
function piDocumentHtml(){
 const vendor=$('piVendor').value.trim(),num=$('piNumber').value.trim(),date=$('piDate').value,t=piTotals();
 return '<!doctype html><html><head><meta charset="utf-8"><title>Purchase Voucher '+piEsc(num)+'</title><style>body{font:14px Arial,sans-serif;color:#111;margin:32px}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border:1px solid #bbb;padding:9px;text-align:left}.total{font-size:18px;font-weight:bold;text-align:right;margin-top:20px}.muted{color:#555}</style></head><body><h1>Purchase Voucher</h1><p><b>Supplier:</b> '+piEsc(vendor)+'<br><b>GSTIN:</b> '+piEsc($('piGstin').value)+'<br><b>Supplier Bill No:</b> '+piEsc(num)+'<br><b>Date:</b> '+piEsc(date)+'<br><b>Supply:</b> '+piEsc($('piSupplyType').selectedOptions[0].text)+'<br><b>Payment:</b> '+piEsc($('piPayment').selectedOptions[0].text)+'</p><table><thead><tr><th>Item</th><th>Group</th><th>Qty</th><th>Unit</th><th>Rate</th><th>Taxable</th><th>GST</th><th>Cess</th><th>Total</th></tr></thead><tbody>'+purchaseInvoiceLines.map(x=>{const v=piLineValues(x);return '<tr><td>'+piEsc(x.name)+'</td><td>'+piEsc(groupName(x.groupId))+' / '+piEsc(subgroupName(x.subGroupId))+'</td><td>'+x.qty+'</td><td>'+piEsc(x.unit)+'</td><td>'+money(x.rate)+'</td><td>'+money(v.taxable)+'</td><td>'+money(v.gst)+' ('+x.tax+'%)</td><td>'+money(v.cess)+'</td><td>'+money(v.total)+'</td></tr>';}).join('')+'</tbody></table><p class="total">Taxable: '+money(t.taxable)+'<br>CGST: '+money(t.cgst)+'<br>SGST: '+money(t.sgst)+'<br>IGST: '+money(t.igst)+'<br>Cess: '+money(t.cess)+'<br>Grand Total: '+money(t.total)+'</p><p class="muted">FreeKaam local purchase voucher. Verify tax classification and ITC eligibility against supplier invoice.</p><p style="margin-top:60px">Authorized signatory: ____________________</p><script>window.onload=()=>window.print();<\/script></body></html>';
}
$('piPrint')?.addEventListener('click',()=>{if(!purchaseInvoiceLines.length)return alert('Add at least one item.');const w=window.open('','_blank');if(!w)return alert('Allow pop-ups to print this purchase voucher.');w.document.open();w.document.write(piDocumentHtml());w.document.close();});
$('piSave')?.addEventListener('click',()=>{
 const vendor=$('piVendor').value.trim(),gstin=$('piGstin').value.trim().toUpperCase(),num=$('piNumber').value.trim(),date=$('piDate').value,payment=$('piPayment').value,paymentMode=$('piPaymentMode').value,itc=$('piItc').checked,t=piTotals();
 if(vendor.length<2)return alert('Enter a valid supplier name.');
 if(gstin&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin))return alert('Enter a valid 15-character GSTIN or leave it blank for an unregistered supplier.');
 if(itc&&!gstin)return alert('A supplier GSTIN is required before marking purchase GST as provisionally ITC eligible.');
 if(!num)return alert('Enter supplier invoice number.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))return alert('Select a valid purchase date.');
 if(!purchaseInvoiceLines.length)return alert('Add at least one purchase item.');
 if(!(t.total>0))return alert('Purchase total must be greater than zero.');
 const invoiceKey='freekaam.purchaseInvoices.v1',accountKey='freekaam.accounting.v1',partyKey='freekaam.parties.v1';
 let saved=[],accounts=[],parties=[];
 try{saved=JSON.parse(localStorage.getItem(invoiceKey)||'[]');accounts=JSON.parse(localStorage.getItem(accountKey)||'[]');parties=JSON.parse(localStorage.getItem(partyKey)||'[]');if(!Array.isArray(saved)||!Array.isArray(accounts)||!Array.isArray(parties))throw Error('Purchase, accounting or supplier master data is not a valid list. Export a backup before continuing.');}catch(e){return alert('Cannot safely read existing purchase/accounting data. '+e.message);}
 if(saved.some(x=>String(x.vendor||'').trim().toLowerCase()===vendor.toLowerCase()&&String(x.number||'').trim().toLowerCase()===num.toLowerCase()))return alert('This supplier invoice number is already recorded for this supplier.');
 if(accounts.some(x=>x.voucherType==='Purchase'&&String(x.voucherNo||'').trim().toLowerCase()===num.toLowerCase()))return alert('This purchase voucher number already exists in Accounting. Use a unique supplier bill number.');
 const ops=readOps(),ledger=readLedger(),now=new Date().toISOString(),beforeKeys=['freekaam.operations.v1','freekaam.cashbook.v1',invoiceKey,accountKey,partyKey],before=Object.fromEntries(beforeKeys.map(k=>[k,localStorage.getItem(k)]));
 const inventoryValue=piRound(t.taxable+(itc?0:t.gst+t.cess)),lines=[];
 if(inventoryValue>0)lines.push({account:'Inventory',debit:inventoryValue,credit:0});
 if(itc&&t.gst>0)lines.push({account:'Input GST',debit:t.gst,credit:0});
 if(itc&&t.cess>0)lines.push({account:'Input Cess',debit:t.cess,credit:0});
 const creditAccount=payment==='paid'?(paymentMode==='Bank'?'Bank':'Cash'):'Supplier Control';
 lines.push({account:creditAccount,debit:0,credit:t.total});
 const debits=piRound(lines.reduce((n,x)=>n+x.debit,0)),credits=piRound(lines.reduce((n,x)=>n+x.credit,0));
 if(Math.abs(debits-credits)>0.009||debits<=0)return alert('Purchase accounting totals do not balance. No data has been changed.');
 try{
  for(const line of purchaseInvoiceLines){
   let item=ops.stock.find(x=>x.name.trim().toLowerCase()===line.name.toLowerCase());
   if(!item){item={id:opsId(),name:line.name,sku:'',category:groupName(line.groupId),groupId:line.groupId||'',subGroupId:line.subGroupId||'',unit:line.unit,qty:0,reorder:0,cost:0,price:0,updatedAt:now};ops.stock.push(item);}
   if(item.unit&&item.unit.toLowerCase()!==line.unit.toLowerCase())throw Error('Unit mismatch for '+line.name+'. Stock update cancelled.');
   if(item.groupId&&line.groupId&&item.groupId!==line.groupId)throw Error('Group mismatch for '+line.name+'. Stock update cancelled.');
   const v=piLineValues(line),oldQty=Number(item.qty)||0,oldCost=Number(item.cost)||0,addedCost=piRound(v.taxable+(itc?0:v.gst+v.cess)),newQty=oldQty+line.qty;
   if(!Number.isFinite(oldQty)||oldQty<0||!Number.isFinite(oldCost)||oldCost<0||!Number.isFinite(newQty)||newQty>100000000)throw Error('Existing stock quantity or cost is invalid for '+line.name+'.');
   item.cost=newQty>0?Math.round(((oldQty*oldCost+addedCost)/newQty)*10000)/10000:0;
   item.qty=Math.round(newQty*1000)/1000;
   if(!item.groupId&&line.groupId)item.groupId=line.groupId;
   if(!item.subGroupId&&line.subGroupId)item.subGroupId=line.subGroupId;
   item.updatedAt=now;
  }
  const existingVendor=ops.parties.find(x=>x.type==='vendor'&&x.name.trim().toLowerCase()===vendor.toLowerCase());
  if(existingVendor){if(gstin)existingVendor.gstin=gstin;existingVendor.updatedAt=now;}
  else ops.parties.push({id:opsId(),type:'vendor',name:vendor,phone:'',gstin,address:'',updatedAt:now});
  writeOps(ops);
  if(payment==='paid'){
   ledger.push({id:opsId(),type:'expense',date,category:'Purchase invoice',party:vendor,amount:t.total,mode:paymentMode,note:'Supplier bill '+num+($('piNotes').value.trim()?' · '+$('piNotes').value.trim():''),createdAt:now});
   saveLedger(ledger);
  }
  const voucher={id:opsId(),date,voucherType:'Purchase',voucherNo:num,party:vendor,gstin,taxable:t.taxable,rate:0,gst:t.gst,igst:t.igst,cgst:t.cgst,sgst:t.sgst,cess:t.cess,itcEligible:itc,paymentMode:payment==='paid'?paymentMode:'Credit',reference:num,description:$('piNotes').value.trim(),lines,total:t.total,debit:debits,credit:credits,createdAt:now};
  localStorage.setItem(accountKey,JSON.stringify([...accounts,voucher].slice(-10000)));
  const master=parties.find(x=>x.name.trim().toLowerCase()===vendor.toLowerCase());
  if(master){if(gstin)master.gstin=gstin;if(!['Supplier','Both'].includes(master.type))master.type='Both';}
  else parties.push({id:opsId(),name:vendor,type:'Supplier',gstin,phone:'',email:'',opening:0,openingSide:'credit',createdAt:now});
  localStorage.setItem(partyKey,JSON.stringify(parties.slice(-3000)));
  saved.push({id:opsId(),vendor,gstin,number:num,date,payment,paymentMode,lines:purchaseInvoiceLines.map(x=>({...x})),taxable:t.taxable,gst:t.gst,igst:t.igst,cgst:t.cgst,sgst:t.sgst,cess:t.cess,itcEligible:itc,total:t.total,createdAt:now});
  localStorage.setItem(invoiceKey,JSON.stringify(saved.slice(-3000)));
  renderOps();renderLedger();refreshPurchaseItems();refreshInvoiceStockOptions();renderBusinessReports();window.FreeKaamAccounting?.refresh?.();piRender();
  alert('Purchase saved. Stock, weighted-average cost, GST split, accounting voucher and supplier balance are updated.');
  purchaseInvoiceLines.length=0;resetPurchaseItemEditor();['piVendor','piGstin','piNumber','piNotes'].forEach(id=>$(id).value='');$('piDate').value=localToday();$('piPayment').value='paid';$('piPaymentMode').value='Cash';$('piItc').checked=false;piRender();
 }catch(error){
  let rollbackError=null;
  for(const [key,value] of Object.entries(before)){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch(e){rollbackError=e;}}
  alert('Purchase save failed. '+(rollbackError?'Automatic rollback also failed: '+rollbackError.message+'. Stop entering transactions and export a backup immediately.':'Previous stock, cashbook, purchase, accounting and supplier records were restored.')+' '+error.message);
 }
});
piRender();

/* One-tap referral sharing integration */
(() => {
  'use strict';
  const button = document.getElementById('shareFreeKaam');
  const status = document.getElementById('shareStatus');
  if (!button || !status) return;

  const shareUrl = 'https://freekaam.onrender.com/?utm_source=freekaam&utm_medium=referral&utm_campaign=first-20-users&utm_content=homepage-share-button';
  const shareData = {
    title: 'FreeKaam — free business tools',
    text: 'Free Indian business tools for GST, invoices, costing, cashbook, stock and salary. No signup or subscription.',
    url: shareUrl
  };

  function announce(message) {
    status.hidden = false;
    status.textContent = message;
  }
  function track(method) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'referral_share_success', { method, campaign: 'first-20-users' });
    }
  }
  async function copyLink() {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(shareUrl);
      return true;
    }
    const input = document.createElement('textarea');
    input.value = shareUrl;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    input.style.pointerEvents = 'none';
    document.body.appendChild(input);
    input.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
    input.remove();
    return copied;
  }

  button.addEventListener('click', async () => {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    announce('Opening sharing options…');
    try {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(shareData);
          announce('Thanks for sharing FreeKaam.');
          track('native_share');
        } catch (error) {
          if (error && error.name === 'AbortError') {
            announce('Sharing cancelled.');
          } else {
            const copied = await copyLink();
            announce(copied ? 'FreeKaam link copied. Send it to a shopkeeper or freelancer.' : 'Could not open sharing. Please copy the website link.');
            if (copied) track('copy_fallback');
          }
        }
      } else {
        const copied = await copyLink();
        announce(copied ? 'FreeKaam link copied. Send it to a shopkeeper or freelancer.' : 'Could not copy automatically. Please copy https://freekaam.onrender.com/');
        if (copied) track('copy_link');
      }
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  });
})();
