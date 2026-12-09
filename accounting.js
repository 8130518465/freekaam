/* FreeKaam offline accounting register. All records stay in this browser profile. */
(()=>{
const $=id=>document.getElementById(id),key='freekaam.accounting.v1',twoBKey='freekaam.gstr2b.v1',tdsKey='freekaam.tdsImport.v1',partyKey='freekaam.parties.v1',ledgerKey='freekaam.ledgers.v1',auditKey='freekaam.audit.v1';
const money=n=>'₹'+(Number(n)||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,def=[])=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return Array.isArray(v)?v:def}catch{return def}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const records=()=>read(key).filter(x=>x&&typeof x.id==='string'&&typeof x.date==='string'&&typeof x.voucherType==='string');
const audit=(action,entity,id,details='')=>{try{write(auditKey,[...read(auditKey),{at:new Date().toISOString(),action,entity,id,details:String(details).slice(0,180)}].slice(-5000))}catch{}};
const val=id=>$(id)?.value||'';
const num=id=>Math.max(0,Number(val(id))||0);
const dateNow=()=>window.FreeKaamDates?.today?.()||(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})();
function calc(){const taxable=num('accTaxable'),rate=num('accRate'),gst=taxable*rate/100; if($('accGst'))$('accGst').value=gst.toFixed(2);const tds=taxable*num('accTdsRate')/100;if($('accTds'))$('accTds').value=tds.toFixed(2)}
['accTaxable','accRate','accTdsRate'].forEach(id=>$(id)?.addEventListener('input',calc));
function filtered(){const from=val('accFrom'),to=val('accTo');return records().filter(x=>(!from||x.date>=from)&&(!to||x.date<=to))}
const editableVoucherTypes=new Set(['Expense','Receipt','Payment','Contra','Bank Deposit','Debit Note','Credit Note','TDS Receivable','TDS Payable']);
function render(){const rows=filtered().sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt||'').localeCompare(String(a.createdAt||'')));$('accRows').innerHTML=rows.length?rows.map(x=>{const canEdit=editableVoucherTypes.has(x.voucherType)&&Array.isArray(x.lines)&&x.lines.length===2;return '<tr><td>'+esc(x.date)+'</td><td>'+esc(x.voucherNo)+'</td><td>'+esc(x.voucherType)+'</td><td>'+esc(x.party)+'<small>'+esc(x.gstin)+'</small></td><td>'+money(x.taxable)+'</td><td>'+money(x.gst)+'</td><td>'+money(x.total)+'</td><td>'+(canEdit?'<button class="outline" data-acc-edit="'+esc(x.id)+'" type="button">Edit</button> ':'')+'<button class="outline danger" data-acc-delete="'+esc(x.id)+'" type="button">Delete</button></td></tr>'}).join(''):'<tr><td colspan="8">No vouchers in this date range.</td></tr>';
const sum=(types,field)=>rows.filter(x=>types.includes(x.voucherType)).reduce((a,x)=>a+Number(x[field]||0),0);
$('accSales').textContent=money(sum(['Sales'],'taxable'));$('accPurchases').textContent=money(sum(['Purchase'],'taxable'));$('accExpenses').textContent=money(sum(['Expense'],'total'));$('accTdsTotal').textContent=money(sum(['TDS Receivable','TDS Payable'],'tds'));
}
function exportRows(name,headers,rows){const csv=[headers,...rows].map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
let editingVoucherId=null;
function resetVoucherEditor(){editingVoucherId=null;$('accType').disabled=false;$('accSave').textContent='Save voucher on this device';$('accCancelEdit').hidden=true;}
$('accSave')?.addEventListener('click',()=>{
 calc();const taxable=num('accTaxable'),gst=num('accGst'),tds=num('accTds'),type=val('accType'),party=val('accParty').trim(),voucherNo=val('accNo').trim();
 if(!val('accDate'))return alert('Select voucher date.');
 if(!voucherNo)return alert('Enter a unique voucher number.');
 if(!/^[A-Za-z0-9][A-Za-z0-9/._-]{0,59}$/.test(voucherNo))return alert('Voucher number can use letters, numbers, slash, dot, underscore and hyphen only.');
 if(['Sales','Purchase','Expense','Receipt','Payment','Debit Note','Credit Note'].includes(type)&&!party)return alert('Enter party/account name.');
 if(type==='Purchase'&&!val('accGstin').trim())return alert('Enter supplier GSTIN for purchase register matching, or use a non-GST expense voucher.');
 const all=records();if(all.some(x=>x.id!==editingVoucherId&&String(x.voucherNo).toLowerCase()===voucherNo.toLowerCase()&&x.voucherType===type))return alert('This voucher number already exists for this voucher type.');
 const rate=num('accRate'),total=taxable+gst;let debitAccount=val('accDebit'),creditAccount=val('accCredit');
 if(type==='Bank Deposit'){debitAccount='Bank';creditAccount='Cash';}
 if(type==='Debit Note'){debitAccount='Supplier Control';creditAccount='Purchase';}
 if(type==='Credit Note'){debitAccount='Sales';creditAccount='Customer Control';}
 if(!debitAccount||!creditAccount||debitAccount===creditAccount)return alert('Select two different ledger accounts for debit and credit.');
 if(total<=0&&tds<=0)return alert('Voucher must have a non-zero amount.');
 const now=new Date().toISOString(),x={id:editingVoucherId||globalThis.crypto?.randomUUID?.()||'acc-'+Date.now(),date:val('accDate'),voucherType:type,voucherNo,party,gstin:val('accGstin').trim().toUpperCase(),tan:val('accTan').trim().toUpperCase(),section:val('accSection'),description:val('accDescription').trim(),hsn:val('accHsn').trim(),taxable,rate,gst,igst:num('accIgst'),cgst:num('accCgst'),sgst:num('accSgst'),itcEligible:$('accItc').checked,tdsRate:num('accTdsRate'),tds,paymentMode:val('accMode'),reference:val('accReference'),debitAccount,creditAccount,lines:[{account:debitAccount,debit:total,credit:0},{account:creditAccount,debit:0,credit:total}],debit:total,credit:total,total,createdAt:now};
 if(['Debit Note','Credit Note'].includes(type)&&!x.reference.trim())return alert('Enter the original invoice / document number in Bank / UTR / reference.');
 if(type==='Purchase'&&x.gst>0&&x.igst+x.cgst+x.sgst===0){if(confirm('You entered GST but did not split it into IGST/CGST/SGST. Save GST amount as IGST?'))x.igst=x.gst;else return;}
 try{
  if(editingVoucherId){const index=all.findIndex(v=>v.id===editingVoucherId);if(index<0){resetVoucherEditor();return alert('This voucher no longer exists. Refresh and try again.');}const previous=all[index];
   if(!editableVoucherTypes.has(previous.voucherType)||previous.voucherType!==type||!Array.isArray(previous.lines)||previous.lines.length!==2)return alert('This linked or multi-line voucher cannot be edited here. It remains unchanged.');
   x.id=previous.id;x.createdAt=previous.createdAt||now;x.updatedAt=now;all[index]=x;write(key,all);audit('UPDATE','voucher',x.id,x.voucherType+' '+x.voucherNo);resetVoucherEditor();
   render();buildTrial();buildStatements();buildMonthlyAccountingReport();$('accNo').value='';$('accDescription').value='';$('accTaxable').value='0';$('accGst').value='0';$('accTds').value='0';alert('Voucher updated. Trial balance and statements were refreshed. Export a backup regularly.');
  }else{write(key,[...all,x].slice(-10000));audit('CREATE','voucher',x.id,x.voucherType+' '+x.voucherNo);render();buildTrial();buildStatements();buildMonthlyAccountingReport();$('accNo').value='';$('accDescription').value='';$('accTaxable').value='0';$('accGst').value='0';$('accTds').value='0';alert('Voucher saved on this device. Export a backup regularly.');}
 }catch(error){alert('Could not save: '+error.message)}
});
$('accCancelEdit')?.addEventListener('click',()=>{resetVoucherEditor();$('accStatus').textContent='Voucher edit cancelled; the original voucher is unchanged.';});
$('accRows')?.addEventListener('click',e=>{
 const edit=e.target.closest('[data-acc-edit]');
 if(edit){const item=records().find(x=>x.id===edit.dataset.accEdit);if(!item)return alert('Voucher not found.');
  if(!editableVoucherTypes.has(item.voucherType)||!Array.isArray(item.lines)||item.lines.length!==2)return alert('Only standalone two-ledger vouchers can be edited here. Linked sales/purchase and multi-line journal entries are protected.');
  editingVoucherId=item.id;
  const values={accType:item.voucherType,accDate:item.date,accNo:item.voucherNo,accParty:item.party||'',accGstin:item.gstin||'',accTan:item.tan||'',accSection:item.section||'',accDescription:item.description||'',accHsn:item.hsn||'',accTaxable:item.taxable??0,accRate:item.rate??0,accGst:item.gst??0,accIgst:item.igst??0,accCgst:item.cgst??0,accSgst:item.sgst??0,accTdsRate:item.tdsRate??0,accTds:item.tds??0,accMode:item.paymentMode||'Cash',accReference:item.reference||'',accDebit:item.debitAccount||item.lines[0]?.account||'',accCredit:item.creditAccount||item.lines[1]?.account||''};
  for(const [id,value] of Object.entries(values))if($(id))$(id).value=String(value);
  $('accItc').checked=!!item.itcEligible;$('accType').disabled=true;$('accSave').textContent='Update voucher';$('accCancelEdit').hidden=false;
  $('accDate').focus();$('accStatus').textContent='Editing '+item.voucherType+' voucher '+item.voucherNo+'. Original data changes only after Update voucher is pressed.';return;
 }
 const b=e.target.closest('[data-acc-delete]');if(!b)return;
 if(editingVoucherId===b.dataset.accDelete)resetVoucherEditor();
 if(!confirm('Delete this voucher from this device?'))return;
 audit('DELETE','voucher',b.dataset.accDelete,'User-confirmed deletion');write(key,records().filter(x=>x.id!==b.dataset.accDelete));render();buildTrial();buildStatements();buildMonthlyAccountingReport();
});
['accFrom','accTo'].forEach(id=>$(id)?.addEventListener('change',render));
$('accExport')?.addEventListener('click',()=>{const rows=filtered();exportRows('freekaam-vouchers.csv',['Date','Voucher Type','Voucher No','Party','GSTIN','TAN','Section','Description','HSN','Taxable','GST Rate','IGST','CGST','SGST','ITC Eligible','TDS','Payment Mode','Reference','Total'],rows.map(x=>[x.date,x.voucherType,x.voucherNo,x.party,x.gstin,x.tan,x.section,x.description,x.hsn,x.taxable,x.rate,x.igst,x.cgst,x.sgst,x.itcEligible?'Yes':'No',x.tds,x.paymentMode,x.reference,x.total]))});
function gstTaxParts(v){const igst=Math.max(0,Number(v.igst)||0),cgst=Math.max(0,Number(v.cgst)||0),sgst=Math.max(0,Number(v.sgst)||0),split=igst+cgst+sgst,gst=Math.max(0,Number(v.gst)||0);return {igst,cgst,sgst,unallocated:Math.max(0,gst-split),total:Math.max(gst,split)};}
function buildGSTWorking(source=filtered()){
 const sales=source.filter(v=>v.voucherType==='Sales'),salesCreditNotes=source.filter(v=>v.voucherType==='Credit Note'),purchases=source.filter(v=>v.voucherType==='Purchase'&&v.itcEligible),purchaseDebitNotes=source.filter(v=>v.voucherType==='Debit Note'&&v.itcEligible);
 const sumTax=(list,sign=1)=>list.reduce((a,v)=>{const p=gstTaxParts(v);a.igst+=p.igst*sign;a.cgst+=p.cgst*sign;a.sgst+=p.sgst*sign;a.unallocated+=p.unallocated*sign;a.total+=p.total*sign;return a;},{igst:0,cgst:0,sgst:0,unallocated:0,total:0});
 const salesBase=sales.reduce((n,v)=>n+Number(v.taxable||0),0)-salesCreditNotes.reduce((n,v)=>n+Number(v.taxable||0),0);
 const output=sumTax(sales),creditOutput=sumTax(salesCreditNotes,-1);for(const k of Object.keys(output))output[k]+=creditOutput[k];
 const itc=sumTax(purchases),debitITC=sumTax(purchaseDebitNotes,-1);for(const k of Object.keys(itc))itc[k]+=debitITC[k];
 const net={igst:output.igst-itc.igst,cgst:output.cgst-itc.cgst,sgst:output.sgst-itc.sgst,unallocated:output.unallocated-itc.unallocated,total:output.total-itc.total};
 return {salesTaxable:salesBase,output,itc,net};
}
window.FreeKaamGSTWorking={summarize:buildGSTWorking};
$('gstBuild')?.addEventListener('click',()=>{const r=buildGSTWorking(filtered());$('gst1Sales').textContent=money(r.salesTaxable);$('gst1Tax').textContent=money(r.output.total);$('gst3Out').textContent=money(r.output.total);$('gst3Itc').textContent=money(r.itc.total);$('gst3Net').textContent=money(r.net.total);for(const [id,value] of [['gst1Igst',r.output.igst],['gst1Cgst',r.output.cgst],['gst1Sgst',r.output.sgst],['gst1Unallocated',r.output.unallocated],['gst3IgstItc',r.itc.igst],['gst3CgstItc',r.itc.cgst],['gst3SgstItc',r.itc.sgst],['gst3UnallocatedItc',r.itc.unallocated]])if($(id))$(id).textContent=money(value);$('gst2bStatus').textContent='GSTR-2B matching remains available below. Summary includes Sales less Credit Notes and eligible Purchase less Debit Notes. Unallocated GST is shown separately; verify note classification, RCM, reversals and eligibility before filing.';});
function parseCSV(text){const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());return lines.map(line=>{const out=[];let s='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&q){s+='"';i++}else if(c==='"')q=!q;else if(c===','&&!q){out.push(s);s=''}else s+=c}out.push(s);return out})}
function norm(s){return String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
$('twoBFile')?.addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>5*1024*1024)throw Error('CSV must be under 5 MB.');const rows=parseCSV(await f.text());if(rows.length<2)throw Error('CSV has no data rows.');const h=rows[0].map(norm),find=(...names)=>names.map(n=>h.indexOf(norm(n))).find(i=>i>=0),ix={gstin:find('GSTIN of supplier','GSTIN','Supplier GSTIN'),no:find('Invoice Number','Invoice No','Document Number'),tax:find('Taxable Value','Taxable'),igst:find('IGST','Integrated Tax'),cgst:find('CGST','Central Tax'),sgst:find('SGST','State/UT Tax')};if([ix.gstin,ix.no,ix.tax].some(i=>i===undefined))throw Error('Required columns not found. Use headers: GSTIN, Invoice Number, Taxable Value, IGST, CGST, SGST.');const imported=rows.slice(1).filter(r=>r.length>1).map(r=>({gstin:norm(r[ix.gstin]),number:norm(r[ix.no]),taxable:Number(r[ix.tax])||0,igst:Number(r[ix.igst])||0,cgst:Number(r[ix.cgst])||0,sgst:Number(r[ix.sgst])||0}));write(twoBKey,imported);const purchases=records().filter(x=>x.voucherType==='Purchase'),matched=[],missing=[],diff=[];for(const x of imported){const p=purchases.find(y=>norm(y.gstin)===x.gstin&&norm(y.voucherNo)===x.number);if(!p)missing.push(x);else if(Math.abs(Number(p.taxable)-x.taxable)>1||Math.abs(Number(p.igst||0)-x.igst)>1||Math.abs(Number(p.cgst||0)-x.cgst)>1||Math.abs(Number(p.sgst||0)-x.sgst)>1)diff.push({x,p});else matched.push(x)}$('gst2bStatus').textContent='2B rows: '+imported.length+' · Matched: '+matched.length+' · Not in books: '+missing.length+' · Value/tax mismatch: '+diff.length+'. Check supplier amendments, credit notes and invoice formatting before claiming ITC.';const report=[['Status','GSTIN','Invoice Number','2B Taxable','Book Taxable','2B GST','Book GST'],...matched.map(x=>['Matched',x.gstin,x.number,x.taxable,'',x.igst+x.cgst+x.sgst,'']),...missing.map(x=>['Missing in books',x.gstin,x.number,x.taxable,'',x.igst+x.cgst+x.sgst,'']),...diff.map(v=>['Mismatch',v.x.gstin,v.x.number,v.x.taxable,v.p.taxable,v.x.igst+v.x.cgst+v.x.sgst,v.p.gst])];exportRows('freekaam-gstr2b-reconciliation.csv',report[0],report.slice(1));}catch(err){$('gst2bStatus').textContent='Import failed: '+err.message;alert(err.message)}finally{e.target.value=''}});
$('tdsFile')?.addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>5*1024*1024)throw Error('CSV must be under 5 MB.');const rows=parseCSV(await f.text());if(rows.length<2)throw Error('CSV has no data rows.');const h=rows[0].map(norm),ix={tan:h.findIndex(x=>x==='TAN' || x==='DEDUCTORTAN'),section:h.findIndex(x=>x==='SECTION' || x==='SECTIONCODE'),amount:h.findIndex(x=>x==='TDSDEDUCTED' || x==='TDSAMOUNT' || x==='AMOUNT'),party:h.findIndex(x=>x==='DEDUCTOR' || x==='DEDUCTORNAME')};if(ix.amount<0)throw Error('Required TDS amount column missing. Headers should include TDS Amount; TAN, Section and Deductor are recommended.');const imported=rows.slice(1).filter(r=>r.length>1).map(r=>({tan:ix.tan>=0?norm(r[ix.tan]):'',section:ix.section>=0?r[ix.section]:'',amount:Number(r[ix.amount])||0,party:ix.party>=0?r[ix.party]:''}));write(tdsKey,imported);const booked=records().filter(x=>x.voucherType==='TDS Receivable'||x.voucherType==='TDS Payable').reduce((a,x)=>a+Number(x.tds||0),0),form26=imported.reduce((a,x)=>a+x.amount,0);$('tdsStatus').textContent='Imported TDS: '+money(form26)+' · Booked TDS vouchers: '+money(booked)+' · Difference (import minus books): '+money(form26-booked)+'. Match TAN, section, deductor and quarter manually before finalising.';exportRows('freekaam-tds-reconciliation.csv',['TAN','Section','Deductor','TDS Amount'],imported.map(x=>[x.tan,x.section,x.party,x.amount]));}catch(err){$('tdsStatus').textContent='Import failed: '+err.message;alert(err.message)}finally{e.target.value=''}});

const ACCOUNTING_BACKUP_ITERATIONS=310000;
const accountingBytesToBase64=bytes=>{let binary='';for(let i=0;i<bytes.length;i++)binary+=String.fromCharCode(bytes[i]);return btoa(binary)};
const accountingBase64ToBytes=value=>Uint8Array.from(atob(value),ch=>ch.charCodeAt(0));
const deriveAccountingBackupKey=async(password,salt)=>{
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ACCOUNTING_BACKUP_ITERATIONS,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
};
const downloadAccountingJSON=(payload,filename)=>{
 const blob=new Blob([JSON.stringify(payload)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('accBackup')?.addEventListener('click',async()=>{
 try{
  const password=prompt('Create a password for this encrypted accounting backup (minimum 12 characters). Keep it safe; it cannot be recovered.');
  if(password===null)return;
  if(password.length<12)throw Error('Use a backup password of at least 12 characters.');
  const confirmPassword=prompt('Re-enter the backup password.');
  if(confirmPassword===null)return;
  if(password!==confirmPassword)throw Error('Passwords do not match.');
  const payload={format:'freekaam-accounting-backup',version:2,exportedAt:new Date().toISOString(),vouchers:records(),gstr2b:read(twoBKey),tds:read(tdsKey),audit:read(auditKey)};
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const encryptionKey=await deriveAccountingBackupKey(password,salt);
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},encryptionKey,new TextEncoder().encode(JSON.stringify(payload)));
  const envelope={format:'freekaam-encrypted-accounting-backup',version:1,algorithm:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:ACCOUNTING_BACKUP_ITERATIONS,salt:accountingBytesToBase64(salt),iv:accountingBytesToBase64(iv),ciphertext:accountingBytesToBase64(new Uint8Array(ciphertext))};
  downloadAccountingJSON(envelope,'freekaam-encrypted-accounting-backup.json');
  alert('Encrypted accounting backup downloaded. Keep its password separately; it cannot be reset.');
 }catch(error){alert('Backup failed: '+error.message)}
});
$('accRestore')?.addEventListener('change',async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{
  if(f.size>16*1024*1024)throw Error('Backup exceeds 16 MB.');
  let p=JSON.parse(await f.text());
  if(p?.format==='freekaam-encrypted-accounting-backup'){
   if(p.version!==1||p.algorithm!=='AES-256-GCM'||p.kdf!=='PBKDF2-SHA256'||p.iterations!==ACCOUNTING_BACKUP_ITERATIONS||typeof p.salt!=='string'||typeof p.iv!=='string'||typeof p.ciphertext!=='string')throw Error('Unsupported encrypted backup format.');
   const password=prompt('Enter the password used when this backup was created.');
   if(password===null)return;
   try{
    const encryptionKey=await deriveAccountingBackupKey(password,accountingBase64ToBytes(p.salt));
    const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:accountingBase64ToBytes(p.iv)},encryptionKey,accountingBase64ToBytes(p.ciphertext));
    p=JSON.parse(new TextDecoder().decode(clear));
   }catch{throw Error('Wrong password or damaged backup. No accounting data was changed.')}
  }else if(p?.format==='freekaam-accounting-backup'&&p.version===1){
   if(!confirm('This older accounting backup is NOT encrypted and may expose financial records. Restore it only if you trust the file. Continue?'))return;
  }
  if(p?.format!=='freekaam-accounting-backup'||![1,2].includes(p.version)||!Array.isArray(p.vouchers)||p.vouchers.length>10000)throw Error('Invalid accounting backup.');
  for(const field of ['gstr2b','tds','audit'])if(p[field]!==undefined&&(!Array.isArray(p[field])||p[field].length>10000))throw Error('Invalid '+field+' data in backup.');
  if(p.vouchers.some(x=>{
   if(!x||typeof x.id!=='string'||typeof x.date!=='string'||typeof x.voucherNo!=='string'||!['Sales','Purchase','Expense','Receipt','Payment','Contra','Bank Deposit','Debit Note','Credit Note','Journal','TDS Receivable','TDS Payable'].includes(x.voucherType)||!Number.isFinite(Number(x.total)))return true;
   if(Array.isArray(x.lines)){
    if(x.lines.length<2||x.lines.length>100||x.lines.some(l=>!l||typeof l.account!=='string'||!l.account.trim()||!Number.isFinite(Number(l.debit))||!Number.isFinite(Number(l.credit))||Number(l.debit)<0||Number(l.credit)<0||(Number(l.debit)>0&&Number(l.credit)>0)))return true;
    const d=x.lines.reduce((n,l)=>n+Number(l.debit),0),cr=x.lines.reduce((n,l)=>n+Number(l.credit),0);
    if(d<=0||Math.abs(d-cr)>0.009)return true;
   }else if(!x.debitAccount||!x.creditAccount)return true;
   return false;
  }))throw Error('Voucher data failed validation, including ledger lines and debit/credit balance.');
  if(!confirm('Restore accounting backup? This replaces accounting vouchers and imported reconciliation data on this device.'))return;
  const previous=new Map([[key,localStorage.getItem(key)],[twoBKey,localStorage.getItem(twoBKey)],[tdsKey,localStorage.getItem(tdsKey)],[auditKey,localStorage.getItem(auditKey)]]);
  try{
   write(key,p.vouchers);
   write(twoBKey,Array.isArray(p.gstr2b)?p.gstr2b:[]);
   write(tdsKey,Array.isArray(p.tds)?p.tds:[]);
   write(auditKey,Array.isArray(p.audit)?p.audit:[]);
  }catch(writeError){
   let rollbackError=null;
   for(const [storageKey,value] of previous){try{if(value===null)localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,value)}catch(e){rollbackError=e}}
   throw Error('Restore failed; previous data '+(rollbackError?'could not be fully restored: '+rollbackError.message:'was restored')+'. '+writeError.message);
  }
  audit('RESTORE','backup','accounting','Restored from accounting backup');
  render();buildTrial();
  alert('Accounting backup restored.');
 }catch(err){alert('Restore failed: '+err.message)}
 finally{e.target.value=''}
});


const builtinLedgers=[['Cash','Asset'],['Bank','Asset'],['Customer Control','Asset'],['Inventory','Asset'],['Supplier Control','Liability'],['Sales','Income'],['Purchase','Expense'],['Expense','Expense'],['Cost of Goods Sold','Expense'],['Input GST','Asset'],['Input Cess','Asset'],['Output GST','Liability'],['Output IGST','Liability'],['Output CGST','Liability'],['Output SGST','Liability'],['Output Cess','Liability'],['TDS Receivable','Asset'],['TDS Payable','Liability'],['Capital','Capital'],['Suspense','Asset']];
function ledgerList(){const custom=read(ledgerKey).filter(x=>x&&typeof x.name==='string'&&typeof x.group==='string');return [...builtinLedgers.map(([name,group])=>({name,group,builtin:true})),...custom.filter(x=>!builtinLedgers.some(b=>b[0].toLowerCase()===x.name.toLowerCase()))]}
function syncLedgerSelects(){for(const id of ['accDebit','accCredit']){const el=$(id);if(!el)continue;const selected=el.value;el.replaceChildren(...ledgerList().map(x=>new Option(x.name,x.name)));if([...el.options].some(o=>o.value===selected))el.value=selected;}}
$('ledgerSave')?.addEventListener('click',()=>{const name=val('ledgerName').trim(),group=val('ledgerGroup');if(name.length<2)return alert('Enter a ledger name.');if(ledgerList().some(x=>x.name.toLowerCase()===name.toLowerCase()))return alert('This ledger already exists.');const opening=num('ledgerOpening'),openingSide=val('ledgerOpeningSide');write(ledgerKey,[...read(ledgerKey),{id:'ledger-'+Date.now(),name,group,opening,openingSide,createdAt:new Date().toISOString()}]);audit('CREATE','ledger',name,'Opening '+opening+' '+openingSide);$('ledgerName').value='';$('ledgerOpening').value='0';syncLedgerSelects();refreshLedgerReportOptions();$('ledgerStatus').textContent='Ledger added: '+name+' ('+group+').'});
$('partySave')?.addEventListener('click',()=>{const name=val('accPartyName').trim(),gstin=val('accPartyGstin').trim().toUpperCase(),phone=val('accPartyPhone').trim(),email=val('accPartyEmail').trim(),opening=Number(val('partyOpening'))||0;if(name.length<2)return alert('Enter party name.');if(gstin&&!/^[0-9A-Z]{15}$/.test(gstin))return alert('GSTIN should be 15 characters.');const all=read(partyKey);if(all.some(x=>x.name.toLowerCase()===name.toLowerCase()))return alert('Party already exists.');const openingSide=val('partyOpeningSide');write(partyKey,[...all,{id:'party-'+Date.now(),name,type:val('accPartyType'),gstin,phone,email,opening,openingSide,createdAt:new Date().toISOString()}]);audit('CREATE','party',name,'Opening '+opening+' '+openingSide);$('accPartyName').value='';$('accPartyGstin').value='';$('accPartyPhone').value='';$('accPartyEmail').value='';$('partyOpening').value='0';$('partyStatus').textContent=all.length+1+' parties saved on this device.';});
function postingLines(v){if(Array.isArray(v.lines)&&v.lines.length)return v.lines;const amount=Number(v.total)||Number(v.debit)||0;return [{account:v.debitAccount,debit:amount,credit:0},{account:v.creditAccount,debit:0,credit:amount}];}
function checkedPostingLines(v,knownAccounts){
 const lines=postingLines(v);
 if(!Array.isArray(lines)||lines.length<2)return null;
 let debit=0,credit=0;
 for(const line of lines){
  if(!line||typeof line.account!=='string'||!knownAccounts.has(line.account))return null;
  const d=Number(line.debit),c=Number(line.credit);
  if(!Number.isFinite(d)||!Number.isFinite(c)||d<0||c<0||(d>0&&c>0))return null;
  debit+=d;credit+=c;
 }
 if(debit<=0||Math.abs(debit-credit)>0.009)return null;
 return lines;
}
function buildMonthlyAccountingReport(){const month=val('accountingReportMonth'),from=val('accountingReportFrom')||(month?month+'-01':''),to=val('accountingReportTo')||(month?(window.FreeKaamDates?.monthEnd?.(month)||new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).toISOString().slice(0,10)):'');const rows=records().filter(v=>(!from||v.date>=from)&&(!to||v.date<=to));const totals={Sales:0,Purchase:0,Expense:0,Receipt:0,Payment:0};for(const v of rows)if(Object.hasOwn(totals,v.voucherType))totals[v.voucherType]+=Number(v.total)||Number(v.debit)||0;for(const [type,id] of [['Sales','monthlySales'],['Purchase','monthlyPurchase'],['Expense','monthlyExpense'],['Receipt','monthlyReceipt'],['Payment','monthlyPayment']])$(id).textContent=money(totals[type]);$('monthlyNet').textContent=money(totals.Receipt-totals.Payment);const partyTable=(type,target)=>{const map=new Map();rows.filter(v=>v.voucherType===type).forEach(v=>{const name=v.party||'Unspecified party',item=map.get(name)||{count:0,total:0};item.count++;item.total+=Number(v.total)||Number(v.debit)||0;map.set(name,item)});$(target).innerHTML=map.size?[...map].sort((a,b)=>b[1].total-a[1].total).map(([name,x])=>'<tr><td>'+esc(name)+'</td><td>'+x.count+'</td><td>'+money(x.total)+'</td></tr>').join(''):'<tr><td colspan="3">No '+type.toLowerCase()+' vouchers in this period.</td></tr>'};partyTable('Payment','monthlyPartyPayments');partyTable('Receipt','monthlyPartyReceipts');}
$('accountingReportMonth')?.addEventListener('change',()=>{const m=val('accountingReportMonth');if(m){$('accountingReportFrom').value=m+'-01';$('accountingReportTo').value=(window.FreeKaamDates?.monthEnd?.(m)||new Date(Number(m.slice(0,4)),Number(m.slice(5,7)),0).toISOString().slice(0,10))}buildMonthlyAccountingReport()});
$('buildAccountingReport')?.addEventListener('click',buildMonthlyAccountingReport);
if($('accountingReportMonth')){$('accountingReportMonth').value=dateNow().slice(0,7);$('accountingReportFrom').value=dateNow().slice(0,7)+'-01';$('accountingReportTo').value=dateNow();buildMonthlyAccountingReport();}
function buildTrial(sourceRecords=records(),includeOpening=true){const list=ledgerList(),map=new Map(list.map(x=>[x.name,{...x,debit:includeOpening&&x.openingSide==='debit'?Math.max(0,Number(x.opening)||0):0,credit:includeOpening&&x.openingSide==='credit'?Math.max(0,Number(x.opening)||0):0}]));if(includeOpening)for(const p of read(partyKey)){const amount=Math.max(0,Number(p.opening)||0),account=p.type==='Supplier'?'Supplier Control':'Customer Control',item=map.get(account);if(item){if(p.openingSide==='credit')item.credit+=amount;else item.debit+=amount;}}const knownAccounts=new Set(list.map(x=>x.name));let invalidPostings=0;for(const v of sourceRecords){const lines=checkedPostingLines(v,knownAccounts);if(!lines){invalidPostings++;continue;}for(const line of lines){const item=map.get(line.account);item.debit+=Number(line.debit);item.credit+=Number(line.credit);}}const rows=[...map.values()].filter(x=>x.debit||x.credit).sort((a,b)=>a.name.localeCompare(b.name));$('trialRows').innerHTML=rows.length?rows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.group)+'</td><td>'+money(x.debit)+'</td><td>'+money(x.credit)+'</td><td>'+money(x.debit-x.credit)+'</td></tr>').join(''):'<tr><td colspan="5">No postings yet.</td></tr>';const debit=rows.reduce((a,x)=>a+x.debit,0),credit=rows.reduce((a,x)=>a+x.credit,0);$('trialDebit').textContent=money(debit);$('trialCredit').textContent=money(credit);$('trialDiff').textContent=money(debit-credit);const unposted=records().filter(v=>!Array.isArray(v.lines)&&(!v.debitAccount||!v.creditAccount));$('trialStatus').textContent=(invalidPostings?invalidPostings+' voucher(s) have invalid, unbalanced or unmapped ledger postings and are excluded. ':'')+(unposted.length?unposted.length+' legacy voucher(s) have no ledger mapping and are excluded. ':'')+(Math.abs(debit-credit)<0.01?'Trial balance agrees for included postings. Verify ledger classification and source documents before relying on it.':'Difference detected: review voucher postings.');return rows;}
function refreshLedgerReportOptions(){const el=$('ledgerReportSelect');if(!el)return;const old=el.value;el.replaceChildren(new Option('Select ledger',''));for(const x of ledgerList())el.add(new Option(x.name,x.name));if([...el.options].some(o=>o.value===old))el.value=old;}
function addJournalLine(account='',debit='',credit=''){const tr=document.createElement('tr'),cell=document.createElement('td'),select=document.createElement('select');select.className='journal-account';select.append(...ledgerList().map(x=>new Option(x.name,x.name)));if(account)select.value=account;cell.append(select);tr.append(cell);for(const [cls,value] of [['journal-debit',debit],['journal-credit',credit]]){const td=document.createElement('td'),input=document.createElement('input');input.type='number';input.min='0';input.step='0.01';input.placeholder='0.00';input.value=value;input.className=cls;input.addEventListener('input',updateJournalTotals);td.append(input);tr.append(td)}const action=document.createElement('td'),remove=document.createElement('button');remove.type='button';remove.className='outline danger';remove.textContent='Remove';remove.addEventListener('click',()=>{tr.remove();updateJournalTotals()});action.append(remove);tr.append(action);$('journalLines').append(tr);updateJournalTotals();}
function updateJournalTotals(){const debit=[...document.querySelectorAll('.journal-debit')].reduce((a,x)=>a+Math.max(0,Number(x.value)||0),0),credit=[...document.querySelectorAll('.journal-credit')].reduce((a,x)=>a+Math.max(0,Number(x.value)||0),0);$('journalDebitTotal').textContent=money(debit);$('journalCreditTotal').textContent=money(credit);$('journalDifference').textContent=money(debit-credit);return {debit,credit};}
function buildLedgerReport(){const name=val('ledgerReportSelect');if(!name)return alert('Select a ledger first.');const from=val('ledgerReportFrom'),to=val('ledgerReportTo');const entries=[];for(const v of records()){if((from&&v.date<from)||(to&&v.date>to))continue;const checked=checkedPostingLines(v,new Set(ledgerList().map(x=>x.name)));if(!checked)continue;for(const line of checked){if(line.account===name)entries.push({date:v.date,no:v.voucherNo,narration:v.description||v.party||v.voucherType,debit:Number(line.debit),credit:Number(line.credit)});}}entries.sort((a,b)=>a.date.localeCompare(b.date)||a.no.localeCompare(b.no));let balance=0;$('ledgerReportRows').innerHTML=entries.length?entries.map(x=>{balance+=x.debit-x.credit;return '<tr><td>'+esc(x.date)+'</td><td>'+esc(x.no)+'</td><td>'+esc(x.narration)+'</td><td>'+money(x.debit)+'</td><td>'+money(x.credit)+'</td><td>'+money(balance)+'</td></tr>'}).join(''):'<tr><td colspan="6">No postings for this ledger and date range.</td></tr>';}
function buildStatements(){const from=val('statementFrom'),to=val('statementTo'),all=records(),period=all.filter(v=>(!from||v.date>=from)&&(!to||v.date<=to)),asOf=all.filter(v=>!to||v.date<=to),plRows=buildTrial(period,false),bsRows=buildTrial(asOf,true),net=(x)=>x.group==='Asset'||x.group==='Expense'?x.debit-x.credit:x.credit-x.debit;const income=plRows.filter(x=>x.group==='Income').reduce((a,x)=>a+net(x),0),expenses=plRows.filter(x=>x.group==='Expense').reduce((a,x)=>a+net(x),0),profit=income-expenses,assets=bsRows.filter(x=>x.group==='Asset').reduce((a,x)=>a+net(x),0),liabilities=bsRows.filter(x=>x.group==='Liability').reduce((a,x)=>a+net(x),0),capital=bsRows.filter(x=>x.group==='Capital').reduce((a,x)=>a+net(x),0),position=assets-liabilities-capital-profit;$('statementProfit').textContent=money(profit);$('statementPosition').textContent=money(position);$('statementStatus').textContent=Math.abs(position)<0.01?'Provisional check balances':'Difference: review opening balances, ledger groups and postings';const incomeRows=plRows.filter(x=>x.group==='Income'&&Math.abs(net(x))>.005),expenseRows=plRows.filter(x=>x.group==='Expense'&&Math.abs(net(x))>.005);$('profitLossRows').innerHTML=[...incomeRows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+money(net(x))+'</td></tr>'),'<tr><th>Total income</th><th>'+money(income)+'</th></tr>',...expenseRows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+money(net(x))+'</td></tr>'),'<tr><th>Total expenses</th><th>'+money(expenses)+'</th></tr>','<tr><th>Net profit / (loss)</th><th>'+money(profit)+'</th></tr>'].join('');const assetRows=bsRows.filter(x=>x.group==='Asset'&&Math.abs(net(x))>.005),liabRows=bsRows.filter(x=>['Liability','Capital'].includes(x.group)&&Math.abs(net(x))>.005),n=Math.max(assetRows.length,liabRows.length);$('balanceSheetRows').innerHTML=Array.from({length:n},(_,i)=>'<tr><td>'+esc(assetRows[i]?.name||'')+'</td><td>'+money(assetRows[i]?net(assetRows[i]):0)+'</td><td>'+esc(liabRows[i]?.name||'')+'</td><td>'+money(liabRows[i]?net(liabRows[i]):0)+'</td></tr>').join('')+'<tr><th>Total assets</th><th>'+money(assets)+'</th><th>Total liabilities & capital incl. current profit</th><th>'+money(liabilities+capital+profit)+'</th></tr>';}

$('ledgerBuild')?.addEventListener('click',buildTrial);
syncLedgerSelects();refreshLedgerReportOptions();
if($('journalDate'))$('journalDate').value=dateNow();
addJournalLine('Cash');addJournalLine('Sales');
$('journalAddLine')?.addEventListener('click',()=>addJournalLine());
$('journalSave')?.addEventListener('click',()=>{const date=val('journalDate'),no=val('journalNo').trim(),narration=val('journalNarration').trim(),lines=[...$('journalLines').querySelectorAll('tr')].map(tr=>({account:tr.querySelector('.journal-account')?.value||'',debit:Math.max(0,Number(tr.querySelector('.journal-debit')?.value)||0),credit:Math.max(0,Number(tr.querySelector('.journal-credit')?.value)||0)})).filter(x=>x.debit||x.credit),totals=updateJournalTotals();if(!date||!no)return alert('Enter journal date and number.');if(records().some(x=>x.voucherType==='Journal'&&x.voucherNo.toLowerCase()===no.toLowerCase()))return alert('This journal number already exists.');if(lines.length<2)return alert('Add at least two non-zero journal lines.');if(lines.some(x=>!x.account||x.debit>0&&x.credit>0))return alert('Each line must use one ledger and contain either debit or credit, not both.');if(Math.abs(totals.debit-totals.credit)>0.009||totals.debit<=0)return alert('Journal is not balanced. Debit and credit totals must be equal and greater than zero.');const v={id:globalThis.crypto?.randomUUID?.()||'journal-'+Date.now(),date,voucherType:'Journal',voucherNo:no,party:'',description:narration,lines,total:totals.debit,debit:totals.debit,credit:totals.credit,createdAt:new Date().toISOString()};try{write(key,[...records(),v].slice(-10000));audit('CREATE','journal',v.id,'Balanced '+no);render();buildTrial();buildStatements();$('journalNo').value='';$('journalNarration').value='';$('journalStatus').textContent='Balanced multi-line journal saved on this device. Export a backup regularly.';}catch(e){alert('Could not save journal: '+e.message)}});
$('ledgerReportBuild')?.addEventListener('click',buildLedgerReport);
$('statementBuild')?.addEventListener('click',buildStatements);
if($('accDate'))$('accDate').value=dateNow();if($('accFrom'))$('accFrom').value=(window.FreeKaamDates?.monthStart?.()||dateNow().slice(0,7)+'-01');render();buildTrial();window.FreeKaamAccounting={refresh:()=>{render();buildTrial();buildStatements();}};
})();