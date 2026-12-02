(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const storeKey='freekaam.einvoice.responses.v1';
 const clean=v=>String(v??'').trim();
 const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>ch==='&'?'&amp;':ch==='<'?'&lt;':ch==='>'?'&gt;':ch==='"'?'&quot;':'&#39;');
 const round=v=>Math.round((Number(v)||0)*100)/100;
 const re=(pattern,value)=>new RegExp(pattern).test(String(value||''));
 const dateOut=value=>{if(!value)return '';const d=new Date(value+'T00:00:00');return Number.isNaN(d.getTime())?'':[String(d.getDate()).padStart(2,'0'),String(d.getMonth()+1).padStart(2,'0'),d.getFullYear()].join('/')};
 const read=()=>{try{const v=JSON.parse(localStorage.getItem(storeKey)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}};
 const write=v=>localStorage.setItem(storeKey,JSON.stringify(v));
 const getLines=()=>Array.from(document.querySelectorAll('[data-invoice-line]')).map((row,i)=>{const get=n=>row.querySelector('[data-line-field="'+n+'"]')?.value||'';return {SlNo:String(i+1),description:clean(get('description')),hsn:clean(get('hsn')),unit:clean(get('unit'))||'NOS',type:get('type'),qty:Number(get('qty')),rate:Number(get('rate')),gstRate:Number(get('gstRate'))};});
 function build(){
  const sellerGstin=clean($('sellerGstin').value).toUpperCase(),buyerGstin=clean($('einvoiceBuyerGstin').value).toUpperCase();
  const sellerState=clean($('einvoiceSellerState').value),buyerState=clean($('einvoiceBuyerState').value),docNo=clean($('invoiceNo').value),dt=dateOut($('invoiceDate').value);
  const lines=getLines(),intra=$('invoiceSupplyType').value==='intra';
  const checks=[
   ['Supplier legal name',!!clean($('seller').value)],['Recipient legal name',!!clean($('buyer').value)],['Supplier GSTIN',re('^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]
   ['Recipient GSTIN',re('^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$',buyerGstin)],
   ['Supplier address',!!clean($('einvoiceSellerAddress').value)],['Supplier city',!!clean($('einvoiceSellerLoc').value)],
   ['Supplier PIN',re('^[0-9]{6}$',$('einvoiceSellerPin').value)],['Supplier state code',re('^[0-9]{2}$',sellerState)],
   ['Recipient address',!!clean($('einvoiceBuyerAddress').value)],['Recipient city',!!clean($('einvoiceBuyerLoc').value)],
   ['Recipient PIN',re('^[0-9]{6}$',$('einvoiceBuyerPin').value)],['Recipient state code',re('^[0-9]{2}$',buyerState)],
   ['Invoice number (1–16 characters)',docNo.length>0&&docNo.length<=16],['Invoice date',!!dt],['At least one invoice line',lines.length>0]
  ];
  const missing=checks.filter(x=>!x[1]).map(x=>x[0]);
  if(clean($('documentType').value)!=='invoice')missing.push('Document type must be Tax Invoice');
  if(lines.some(x=>!x.description||!re('^(?:[0-9]{4}|[0-9]{6}|[0-9]{8})||x.qty<=0||!Number.isFinite(x.rate)||x.rate<0))missing.push('Each line needs description, HSN/SAC, positive quantity and rate');
  if(lines.some(x=>![0,5,12,18,28].includes(x.gstRate)))missing.push('Unsupported GST rate');
  if(missing.length)throw new Error('Complete or correct: '+missing.join('; ')+'.');
  if(sellerGstin.slice(0,2)!==sellerState||buyerGstin.slice(0,2)!==buyerState)throw new Error('GSTIN state prefixes must match the entered supplier and recipient state codes.');
  if(intra&&sellerState!==buyerState)throw new Error('Supplier and recipient state codes differ. Choose inter-state supply (IGST).');
  if(!intra&&sellerState===buyerState)throw new Error('Supplier and recipient state codes match. Choose intra-state supply (CGST + SGST).');
  const items=lines.map(x=>{
   const taxable=round(x.qty*x.rate),tax=round(taxable*x.gstRate/100),item={SlNo:x.SlNo,PrdDesc:x.description.slice(0,300),IsServc:x.type==='service'?'Y':'N',HsnCd:x.hsn,Qty:round(x.qty),Unit:x.unit,UnitPrice:round(x.rate),TotAmt:taxable,Discount:0,AssAmt:taxable,GstRt:x.gstRate,CesRt:0,CesAmt:0,StateCesRt:0,StateCesAmt:0,StateCesNonAdvlAmt:0,OthChrg:0,TotItemVal:round(taxable+tax),CgstAmt:intra?round(tax/2):0,SgstAmt:intra?round(tax/2):0,IgstAmt:intra?0:tax};
   if(intra){item.CgstRt=x.gstRate/2;item.SgstRt=x.gstRate/2;}return item;
  });
  const taxable=round(items.reduce((n,x)=>n+x.AssAmt,0)),cgst=round(items.reduce((n,x)=>n+x.CgstAmt,0)),sgst=round(items.reduce((n,x)=>n+x.SgstAmt,0)),igst=round(items.reduce((n,x)=>n+x.IgstAmt,0)),total=round(taxable+cgst+sgst+igst);
  return {Version:'1.1',TranDtls:{TaxSch:'GST',SupTyp:'B2B',RegRev:'N',IgstOnIntra:'N'},DocDtls:{Typ:'INV',No:docNo,Dt:dt},SellerDtls:{Gstin:sellerGstin,LglNm:clean($('seller').value).slice(0,100),TrdNm:clean($('seller').value).slice(0,100),Addr1:clean($('einvoiceSellerAddress').value).slice(0,100),Loc:clean($('einvoiceSellerLoc').value).slice(0,50),Pin:Number($('einvoiceSellerPin').value),Stcd:sellerState},BuyerDtls:{Gstin:buyerGstin,LglNm:clean($('buyer').value).slice(0,100),TrdNm:clean($('buyer').value).slice(0,100),Pos:buyerState,Addr1:clean($('einvoiceBuyerAddress').value).slice(0,100),Loc:clean($('einvoiceBuyerLoc').value).slice(0,50),Pin:Number($('einvoiceBuyerPin').value),Stcd:buyerState},ItemList:items,ValDtls:{AssVal:taxable,CgstVal:cgst,SgstVal:sgst,IgstVal:igst,CesVal:0,StCesVal:0,Discount:0,OthChrg:0,RndOffAmt:0,TotInvVal:total}};
 }
 function download(filename,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const currentNo=()=>clean($('invoiceNo').value);
 function activeRecord(){return read()[currentNo()]||null;}
 function render(){
  const record=activeRecord(),el=$('einvoiceResult');if(!el)return;
  if(!record){el.innerHTML='<p class="note">No signed IRP response saved for this invoice number.</p>';return;}
  el.innerHTML='<div class="einvoice-success"><b>IRP response imported (not cryptographically verified by FreeKaam)</b><p>IRN: <code>'+esc(record.IRN)+'</code></p><p>Ack No: '+esc(record.AckNo)+' · Ack Date: '+esc(record.AckDt)+'</p><button id="downloadSignedEInvoice" class="outline" type="button">Download signed response backup</button></div>';
  $('downloadSignedEInvoice').addEventListener('click',()=>download('freekaam-signed-einvoice-'+currentNo()+'.json',record.rawResponse));
 }
 $('exportEInvoiceJson').addEventListener('click',()=>{try{const payload=build();download('freekaam-INV-01-'+currentNo()+'.json',payload);$('einvoiceStatus').textContent='INV-01 JSON downloaded. Upload it manually to an authorised IRP. This export does not create an IRN.';}catch(e){alert(e.message);}});
 $('importEInvoiceResponse').addEventListener('click',()=>$('einvoiceResponseFile').click());
 $('einvoiceResponseFile').addEventListener('change',async event=>{const file=event.target.files&&event.target.files[0];if(!file)return;try{
  if(file.size>5*1024*1024)throw new Error('File is larger than 5 MB.');
  const raw=JSON.parse(await file.text()),d=raw?.data?.Data||raw?.Data||raw?.data||raw;
  const irn=d?.Irn||d?.IRN||d?.irn,ack=d?.AckNo||d?.ackNo,ackDt=d?.AckDt||d?.ackDt,qr=d?.SignedQRCode||d?.signedQRCode,si=d?.SignedInvoice||d?.signedInvoice;
  if(!irn||!ack||!qr)throw new Error('Successful IRP response must contain IRN, AckNo and SignedQRCode. Nothing was saved.');
  if(!re('^[A-Fa-f0-9]{64}$',irn))throw new Error('IRN must be a 64-character hexadecimal value.');
  if(!currentNo())throw new Error('Enter the invoice number before importing the response.');
  const all=read();all[currentNo()]={IRN:String(irn),AckNo:String(ack),AckDt:String(ackDt||''),SignedQRCode:String(qr),SignedInvoice:si||null,rawResponse:raw,invoiceNo:currentNo(),importedAt:new Date().toISOString()};write(all);render();$('einvoiceStatus').textContent='IRP response stored in this browser for invoice '+currentNo()+'.';
 }catch(e){alert('Import failed: '+e.message);}finally{event.target.value='';}});
 $('invoiceNo').addEventListener('input',render);
 window.addEventListener('beforeprint',()=>{const r=activeRecord();if(!r)return;const preview=$('invoicePreview');preview.querySelector('.einvoice-print')?.remove();const section=document.createElement('section');section.className='einvoice-print';section.innerHTML='<hr><b>Imported IRP e-Invoice response — authenticity not verified by FreeKaam</b><p>IRN: '+esc(r.IRN)+'</p><p>Ack No: '+esc(r.AckNo)+' · Ack Date: '+esc(r.AckDt)+'</p><div id="einvoicePrintQr"></div><small>Use the official e-Invoice QR verifier to confirm authenticity.</small><p class="einvoice-payload"></p>';section.querySelector('.einvoice-payload').textContent=r.SignedQRCode;preview.append(section);if(window.QRCode){try{new QRCode($('einvoicePrintQr'),{text:r.SignedQRCode,width:150,height:150,correctLevel:QRCode.CorrectLevel.M});}catch(e){}}});
 window.addEventListener('afterprint',()=>$('invoicePreview').querySelector('.einvoice-print')?.remove());
 render();
})();
,sellerGstin)],
   ['Recipient GSTIN',re('^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$',buyerGstin)],
   ['Supplier address',!!clean($('einvoiceSellerAddress').value)],['Supplier city',!!clean($('einvoiceSellerLoc').value)],
   ['Supplier PIN',re('^[0-9]{6}$',$('einvoiceSellerPin').value)],['Supplier state code',re('^[0-9]{2}$',sellerState)],
   ['Recipient address',!!clean($('einvoiceBuyerAddress').value)],['Recipient city',!!clean($('einvoiceBuyerLoc').value)],
   ['Recipient PIN',re('^[0-9]{6}$',$('einvoiceBuyerPin').value)],['Recipient state code',re('^[0-9]{2}$',buyerState)],
   ['Invoice number (1–16 characters)',docNo.length>0&&docNo.length<=16],['Invoice date',!!dt],['At least one invoice line',lines.length>0]
  ];
  const missing=checks.filter(x=>!x[1]).map(x=>x[0]);
  if(clean($('documentType').value)!=='invoice')missing.push('Document type must be Tax Invoice');
  if(lines.some(x=>!x.description||!x.hsn||!Number.isFinite(x.qty)||x.qty<=0||!Number.isFinite(x.rate)||x.rate<0))missing.push('Each line needs description, HSN/SAC, positive quantity and rate');
  if(lines.some(x=>![0,5,12,18,28].includes(x.gstRate)))missing.push('Unsupported GST rate');
  if(missing.length)throw new Error('Complete or correct: '+missing.join('; ')+'.');
  if(intra&&sellerState!==buyerState)throw new Error('Supplier and recipient state codes differ. Choose inter-state supply (IGST).');
  if(!intra&&sellerState===buyerState)throw new Error('Supplier and recipient state codes match. Choose intra-state supply (CGST + SGST).');
  const items=lines.map(x=>{
   const taxable=round(x.qty*x.rate),tax=round(taxable*x.gstRate/100),item={SlNo:x.SlNo,PrdDesc:x.description.slice(0,300),IsServc:x.type==='service'?'Y':'N',HsnCd:x.hsn,Qty:round(x.qty),Unit:x.unit,UnitPrice:round(x.rate),TotAmt:taxable,Discount:0,AssAmt:taxable,GstRt:x.gstRate,CesRt:0,CesAmt:0,StateCesRt:0,StateCesAmt:0,StateCesNonAdvlAmt:0,OthChrg:0,TotItemVal:round(taxable+tax),CgstAmt:intra?round(tax/2):0,SgstAmt:intra?round(tax/2):0,IgstAmt:intra?0:tax};
   if(intra){item.CgstRt=x.gstRate/2;item.SgstRt=x.gstRate/2;}return item;
  });
  const taxable=round(items.reduce((n,x)=>n+x.AssAmt,0)),cgst=round(items.reduce((n,x)=>n+x.CgstAmt,0)),sgst=round(items.reduce((n,x)=>n+x.SgstAmt,0)),igst=round(items.reduce((n,x)=>n+x.IgstAmt,0)),total=round(taxable+cgst+sgst+igst);
  return {Version:'1.1',TranDtls:{TaxSch:'GST',SupTyp:'B2B',RegRev:'N',IgstOnIntra:'N'},DocDtls:{Typ:'INV',No:docNo,Dt:dt},SellerDtls:{Gstin:sellerGstin,LglNm:clean($('seller').value).slice(0,100),TrdNm:clean($('seller').value).slice(0,100),Addr1:clean($('einvoiceSellerAddress').value).slice(0,100),Loc:clean($('einvoiceSellerLoc').value).slice(0,50),Pin:Number($('einvoiceSellerPin').value),Stcd:sellerState},BuyerDtls:{Gstin:buyerGstin,LglNm:clean($('buyer').value).slice(0,100),TrdNm:clean($('buyer').value).slice(0,100),Pos:buyerState,Addr1:clean($('einvoiceBuyerAddress').value).slice(0,100),Loc:clean($('einvoiceBuyerLoc').value).slice(0,50),Pin:Number($('einvoiceBuyerPin').value),Stcd:buyerState},ItemList:items,ValDtls:{AssVal:taxable,CgstVal:cgst,SgstVal:sgst,IgstVal:igst,CesVal:0,StCesVal:0,Discount:0,OthChrg:0,TotInvVal:total}};
 }
 function download(filename,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const currentNo=()=>clean($('invoiceNo').value);
 function activeRecord(){return read()[currentNo()]||null;}
 function render(){
  const record=activeRecord(),el=$('einvoiceResult');if(!el)return;
  if(!record){el.innerHTML='<p class="note">No signed IRP response saved for this invoice number.</p>';return;}
  el.innerHTML='<div class="einvoice-success"><b>Signed IRP response saved locally</b><p>IRN: <code>'+record.IRN+'</code></p><p>Ack No: '+record.AckNo+' · Ack Date: '+record.AckDt+'</p><button id="downloadSignedEInvoice" class="outline" type="button">Download signed response backup</button></div>';
  $('downloadSignedEInvoice').addEventListener('click',()=>download('freekaam-signed-einvoice-'+currentNo()+'.json',record.rawResponse));
 }
 $('exportEInvoiceJson').addEventListener('click',()=>{try{const payload=build();download('freekaam-INV-01-'+currentNo()+'.json',payload);$('einvoiceStatus').textContent='INV-01 JSON downloaded. Upload it manually to an authorised IRP. This export does not create an IRN.';}catch(e){alert(e.message);}});
 $('importEInvoiceResponse').addEventListener('click',()=>$('einvoiceResponseFile').click());
 $('einvoiceResponseFile').addEventListener('change',async event=>{const file=event.target.files&&event.target.files[0];if(!file)return;try{
  if(file.size>5*1024*1024)throw new Error('File is larger than 5 MB.');
  const raw=JSON.parse(await file.text()),d=raw?.data?.Data||raw?.Data||raw?.data||raw;
  const irn=d?.Irn||d?.IRN||d?.irn,ack=d?.AckNo||d?.ackNo,ackDt=d?.AckDt||d?.ackDt,qr=d?.SignedQRCode||d?.signedQRCode,si=d?.SignedInvoice||d?.signedInvoice;
  if(!irn||!ack||!qr)throw new Error('Successful IRP response must contain IRN, AckNo and SignedQRCode. Nothing was saved.');
  if(!re('^[A-Fa-f0-9]{64}$',irn))throw new Error('IRN must be a 64-character hexadecimal value.');
  if(!currentNo())throw new Error('Enter the invoice number before importing the response.');
  const all=read();all[currentNo()]={IRN:String(irn),AckNo:String(ack),AckDt:String(ackDt||''),SignedQRCode:String(qr),SignedInvoice:si||null,rawResponse:raw,invoiceNo:currentNo(),importedAt:new Date().toISOString()};write(all);render();$('einvoiceStatus').textContent='IRP response stored in this browser for invoice '+currentNo()+'.';
 }catch(e){alert('Import failed: '+e.message);}finally{event.target.value='';}});
 $('invoiceNo').addEventListener('input',render);
 window.addEventListener('beforeprint',()=>{const r=activeRecord();if(!r)return;const preview=$('invoicePreview');preview.querySelector('.einvoice-print')?.remove();const section=document.createElement('section');section.className='einvoice-print';section.innerHTML='<hr><b>GST e-Invoice registration</b><p>IRN: '+r.IRN+'</p><p>Ack No: '+r.AckNo+' · Ack Date: '+r.AckDt+'</p><div id="einvoicePrintQr"></div><small>Signed QR payload is represented below if QR rendering is unavailable.</small><p class="einvoice-payload">'+r.SignedQRCode+'</p>';preview.append(section);if(window.QRCode){try{new QRCode($('einvoicePrintQr'),{text:r.SignedQRCode,width:150,height:150,correctLevel:QRCode.CorrectLevel.M});}catch(e){}}});
 window.addEventListener('afterprint',()=>$('invoicePreview').querySelector('.einvoice-print')?.remove());
 render();
})();
,x.hsn)||!Number.isFinite(x.qty)||x.qty<=0||!Number.isFinite(x.rate)||x.rate<0))missing.push('Each line needs description, HSN/SAC, positive quantity and rate');
  if(lines.some(x=>![0,5,12,18,28].includes(x.gstRate)))missing.push('Unsupported GST rate');
  if(missing.length)throw new Error('Complete or correct: '+missing.join('; ')+'.');
  if(sellerGstin.slice(0,2)!==sellerState||buyerGstin.slice(0,2)!==buyerState)throw new Error('GSTIN state prefixes must match the entered supplier and recipient state codes.');
  if(intra&&sellerState!==buyerState)throw new Error('Supplier and recipient state codes differ. Choose inter-state supply (IGST).');
  if(!intra&&sellerState===buyerState)throw new Error('Supplier and recipient state codes match. Choose intra-state supply (CGST + SGST).');
  const items=lines.map(x=>{
   const taxable=round(x.qty*x.rate),tax=round(taxable*x.gstRate/100),item={SlNo:x.SlNo,PrdDesc:x.description.slice(0,300),IsServc:x.type==='service'?'Y':'N',HsnCd:x.hsn,Qty:round(x.qty),Unit:x.unit,UnitPrice:round(x.rate),TotAmt:taxable,Discount:0,AssAmt:taxable,GstRt:x.gstRate,CesRt:0,CesAmt:0,StateCesRt:0,StateCesAmt:0,StateCesNonAdvlAmt:0,OthChrg:0,TotItemVal:round(taxable+tax),CgstAmt:intra?round(tax/2):0,SgstAmt:intra?round(tax/2):0,IgstAmt:intra?0:tax};
   if(intra){item.CgstRt=x.gstRate/2;item.SgstRt=x.gstRate/2;}return item;
  });
  const taxable=round(items.reduce((n,x)=>n+x.AssAmt,0)),cgst=round(items.reduce((n,x)=>n+x.CgstAmt,0)),sgst=round(items.reduce((n,x)=>n+x.SgstAmt,0)),igst=round(items.reduce((n,x)=>n+x.IgstAmt,0)),total=round(taxable+cgst+sgst+igst);
  return {Version:'1.1',TranDtls:{TaxSch:'GST',SupTyp:'B2B',RegRev:'N',IgstOnIntra:'N'},DocDtls:{Typ:'INV',No:docNo,Dt:dt},SellerDtls:{Gstin:sellerGstin,LglNm:clean($('seller').value).slice(0,100),TrdNm:clean($('seller').value).slice(0,100),Addr1:clean($('einvoiceSellerAddress').value).slice(0,100),Loc:clean($('einvoiceSellerLoc').value).slice(0,50),Pin:Number($('einvoiceSellerPin').value),Stcd:sellerState},BuyerDtls:{Gstin:buyerGstin,LglNm:clean($('buyer').value).slice(0,100),TrdNm:clean($('buyer').value).slice(0,100),Pos:buyerState,Addr1:clean($('einvoiceBuyerAddress').value).slice(0,100),Loc:clean($('einvoiceBuyerLoc').value).slice(0,50),Pin:Number($('einvoiceBuyerPin').value),Stcd:buyerState},ItemList:items,ValDtls:{AssVal:taxable,CgstVal:cgst,SgstVal:sgst,IgstVal:igst,CesVal:0,StCesVal:0,Discount:0,OthChrg:0,TotInvVal:total}};
 }
 function download(filename,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const currentNo=()=>clean($('invoiceNo').value);
 function activeRecord(){return read()[currentNo()]||null;}
 function render(){
  const record=activeRecord(),el=$('einvoiceResult');if(!el)return;
  if(!record){el.innerHTML='<p class="note">No signed IRP response saved for this invoice number.</p>';return;}
  el.innerHTML='<div class="einvoice-success"><b>IRP response imported (not cryptographically verified by FreeKaam)</b><p>IRN: <code>'+esc(record.IRN)+'</code></p><p>Ack No: '+esc(record.AckNo)+' · Ack Date: '+esc(record.AckDt)+'</p><button id="downloadSignedEInvoice" class="outline" type="button">Download signed response backup</button></div>';
  $('downloadSignedEInvoice').addEventListener('click',()=>download('freekaam-signed-einvoice-'+currentNo()+'.json',record.rawResponse));
 }
 $('exportEInvoiceJson').addEventListener('click',()=>{try{const payload=build();download('freekaam-INV-01-'+currentNo()+'.json',payload);$('einvoiceStatus').textContent='INV-01 JSON downloaded. Upload it manually to an authorised IRP. This export does not create an IRN.';}catch(e){alert(e.message);}});
 $('importEInvoiceResponse').addEventListener('click',()=>$('einvoiceResponseFile').click());
 $('einvoiceResponseFile').addEventListener('change',async event=>{const file=event.target.files&&event.target.files[0];if(!file)return;try{
  if(file.size>5*1024*1024)throw new Error('File is larger than 5 MB.');
  const raw=JSON.parse(await file.text()),d=raw?.data?.Data||raw?.Data||raw?.data||raw;
  const irn=d?.Irn||d?.IRN||d?.irn,ack=d?.AckNo||d?.ackNo,ackDt=d?.AckDt||d?.ackDt,qr=d?.SignedQRCode||d?.signedQRCode,si=d?.SignedInvoice||d?.signedInvoice;
  if(!irn||!ack||!qr)throw new Error('Successful IRP response must contain IRN, AckNo and SignedQRCode. Nothing was saved.');
  if(!re('^[A-Fa-f0-9]{64}$',irn))throw new Error('IRN must be a 64-character hexadecimal value.');
  if(!currentNo())throw new Error('Enter the invoice number before importing the response.');
  const all=read();all[currentNo()]={IRN:String(irn),AckNo:String(ack),AckDt:String(ackDt||''),SignedQRCode:String(qr),SignedInvoice:si||null,rawResponse:raw,invoiceNo:currentNo(),importedAt:new Date().toISOString()};write(all);render();$('einvoiceStatus').textContent='IRP response stored in this browser for invoice '+currentNo()+'.';
 }catch(e){alert('Import failed: '+e.message);}finally{event.target.value='';}});
 $('invoiceNo').addEventListener('input',render);
 window.addEventListener('beforeprint',()=>{const r=activeRecord();if(!r)return;const preview=$('invoicePreview');preview.querySelector('.einvoice-print')?.remove();const section=document.createElement('section');section.className='einvoice-print';section.innerHTML='<hr><b>Imported IRP e-Invoice response — authenticity not verified by FreeKaam</b><p>IRN: '+esc(r.IRN)+'</p><p>Ack No: '+esc(r.AckNo)+' · Ack Date: '+esc(r.AckDt)+'</p><div id="einvoicePrintQr"></div><small>Use the official e-Invoice QR verifier to confirm authenticity.</small><p class="einvoice-payload"></p>';section.querySelector('.einvoice-payload').textContent=r.SignedQRCode;preview.append(section);if(window.QRCode){try{new QRCode($('einvoicePrintQr'),{text:r.SignedQRCode,width:150,height:150,correctLevel:QRCode.CorrectLevel.M});}catch(e){}}});
 window.addEventListener('afterprint',()=>$('invoicePreview').querySelector('.einvoice-print')?.remove());
 render();
})();
,sellerGstin)],
   ['Recipient GSTIN',re('^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$',buyerGstin)],
   ['Supplier address',!!clean($('einvoiceSellerAddress').value)],['Supplier city',!!clean($('einvoiceSellerLoc').value)],
   ['Supplier PIN',re('^[0-9]{6}$',$('einvoiceSellerPin').value)],['Supplier state code',re('^[0-9]{2}$',sellerState)],
   ['Recipient address',!!clean($('einvoiceBuyerAddress').value)],['Recipient city',!!clean($('einvoiceBuyerLoc').value)],
   ['Recipient PIN',re('^[0-9]{6}$',$('einvoiceBuyerPin').value)],['Recipient state code',re('^[0-9]{2}$',buyerState)],
   ['Invoice number (1–16 characters)',docNo.length>0&&docNo.length<=16],['Invoice date',!!dt],['At least one invoice line',lines.length>0]
  ];
  const missing=checks.filter(x=>!x[1]).map(x=>x[0]);
  if(clean($('documentType').value)!=='invoice')missing.push('Document type must be Tax Invoice');
  if(lines.some(x=>!x.description||!x.hsn||!Number.isFinite(x.qty)||x.qty<=0||!Number.isFinite(x.rate)||x.rate<0))missing.push('Each line needs description, HSN/SAC, positive quantity and rate');
  if(lines.some(x=>![0,5,12,18,28].includes(x.gstRate)))missing.push('Unsupported GST rate');
  if(missing.length)throw new Error('Complete or correct: '+missing.join('; ')+'.');
  if(intra&&sellerState!==buyerState)throw new Error('Supplier and recipient state codes differ. Choose inter-state supply (IGST).');
  if(!intra&&sellerState===buyerState)throw new Error('Supplier and recipient state codes match. Choose intra-state supply (CGST + SGST).');
  const items=lines.map(x=>{
   const taxable=round(x.qty*x.rate),tax=round(taxable*x.gstRate/100),item={SlNo:x.SlNo,PrdDesc:x.description.slice(0,300),IsServc:x.type==='service'?'Y':'N',HsnCd:x.hsn,Qty:round(x.qty),Unit:x.unit,UnitPrice:round(x.rate),TotAmt:taxable,Discount:0,AssAmt:taxable,GstRt:x.gstRate,CesRt:0,CesAmt:0,StateCesRt:0,StateCesAmt:0,StateCesNonAdvlAmt:0,OthChrg:0,TotItemVal:round(taxable+tax),CgstAmt:intra?round(tax/2):0,SgstAmt:intra?round(tax/2):0,IgstAmt:intra?0:tax};
   if(intra){item.CgstRt=x.gstRate/2;item.SgstRt=x.gstRate/2;}return item;
  });
  const taxable=round(items.reduce((n,x)=>n+x.AssAmt,0)),cgst=round(items.reduce((n,x)=>n+x.CgstAmt,0)),sgst=round(items.reduce((n,x)=>n+x.SgstAmt,0)),igst=round(items.reduce((n,x)=>n+x.IgstAmt,0)),total=round(taxable+cgst+sgst+igst);
  return {Version:'1.1',TranDtls:{TaxSch:'GST',SupTyp:'B2B',RegRev:'N',IgstOnIntra:'N'},DocDtls:{Typ:'INV',No:docNo,Dt:dt},SellerDtls:{Gstin:sellerGstin,LglNm:clean($('seller').value).slice(0,100),TrdNm:clean($('seller').value).slice(0,100),Addr1:clean($('einvoiceSellerAddress').value).slice(0,100),Loc:clean($('einvoiceSellerLoc').value).slice(0,50),Pin:Number($('einvoiceSellerPin').value),Stcd:sellerState},BuyerDtls:{Gstin:buyerGstin,LglNm:clean($('buyer').value).slice(0,100),TrdNm:clean($('buyer').value).slice(0,100),Pos:buyerState,Addr1:clean($('einvoiceBuyerAddress').value).slice(0,100),Loc:clean($('einvoiceBuyerLoc').value).slice(0,50),Pin:Number($('einvoiceBuyerPin').value),Stcd:buyerState},ItemList:items,ValDtls:{AssVal:taxable,CgstVal:cgst,SgstVal:sgst,IgstVal:igst,CesVal:0,StCesVal:0,Discount:0,OthChrg:0,TotInvVal:total}};
 }
 function download(filename,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const currentNo=()=>clean($('invoiceNo').value);
 function activeRecord(){return read()[currentNo()]||null;}
 function render(){
  const record=activeRecord(),el=$('einvoiceResult');if(!el)return;
  if(!record){el.innerHTML='<p class="note">No signed IRP response saved for this invoice number.</p>';return;}
  el.innerHTML='<div class="einvoice-success"><b>Signed IRP response saved locally</b><p>IRN: <code>'+record.IRN+'</code></p><p>Ack No: '+record.AckNo+' · Ack Date: '+record.AckDt+'</p><button id="downloadSignedEInvoice" class="outline" type="button">Download signed response backup</button></div>';
  $('downloadSignedEInvoice').addEventListener('click',()=>download('freekaam-signed-einvoice-'+currentNo()+'.json',record.rawResponse));
 }
 $('exportEInvoiceJson').addEventListener('click',()=>{try{const payload=build();download('freekaam-INV-01-'+currentNo()+'.json',payload);$('einvoiceStatus').textContent='INV-01 JSON downloaded. Upload it manually to an authorised IRP. This export does not create an IRN.';}catch(e){alert(e.message);}});
 $('importEInvoiceResponse').addEventListener('click',()=>$('einvoiceResponseFile').click());
 $('einvoiceResponseFile').addEventListener('change',async event=>{const file=event.target.files&&event.target.files[0];if(!file)return;try{
  if(file.size>5*1024*1024)throw new Error('File is larger than 5 MB.');
  const raw=JSON.parse(await file.text()),d=raw?.data?.Data||raw?.Data||raw?.data||raw;
  const irn=d?.Irn||d?.IRN||d?.irn,ack=d?.AckNo||d?.ackNo,ackDt=d?.AckDt||d?.ackDt,qr=d?.SignedQRCode||d?.signedQRCode,si=d?.SignedInvoice||d?.signedInvoice;
  if(!irn||!ack||!qr)throw new Error('Successful IRP response must contain IRN, AckNo and SignedQRCode. Nothing was saved.');
  if(!re('^[A-Fa-f0-9]{64}$',irn))throw new Error('IRN must be a 64-character hexadecimal value.');
  if(!currentNo())throw new Error('Enter the invoice number before importing the response.');
  const all=read();all[currentNo()]={IRN:String(irn),AckNo:String(ack),AckDt:String(ackDt||''),SignedQRCode:String(qr),SignedInvoice:si||null,rawResponse:raw,invoiceNo:currentNo(),importedAt:new Date().toISOString()};write(all);render();$('einvoiceStatus').textContent='IRP response stored in this browser for invoice '+currentNo()+'.';
 }catch(e){alert('Import failed: '+e.message);}finally{event.target.value='';}});
 $('invoiceNo').addEventListener('input',render);
 window.addEventListener('beforeprint',()=>{const r=activeRecord();if(!r)return;const preview=$('invoicePreview');preview.querySelector('.einvoice-print')?.remove();const section=document.createElement('section');section.className='einvoice-print';section.innerHTML='<hr><b>GST e-Invoice registration</b><p>IRN: '+r.IRN+'</p><p>Ack No: '+r.AckNo+' · Ack Date: '+r.AckDt+'</p><div id="einvoicePrintQr"></div><small>Signed QR payload is represented below if QR rendering is unavailable.</small><p class="einvoice-payload">'+r.SignedQRCode+'</p>';preview.append(section);if(window.QRCode){try{new QRCode($('einvoicePrintQr'),{text:r.SignedQRCode,width:150,height:150,correctLevel:QRCode.CorrectLevel.M});}catch(e){}}});
 window.addEventListener('afterprint',()=>$('invoicePreview').querySelector('.einvoice-print')?.remove());
 render();
})();
