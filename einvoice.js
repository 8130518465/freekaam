(function(){
'use strict';
// GST INV-01 Schema 1.2 applies from 01-01-2027; RCMDOM/RCMIMP production early adoption is available from 15-12-2026.
const $=id=>document.getElementById(id), clean=v=>String(v??'').trim(), round=v=>Math.round((Number(v)||0)*100)/100;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storeKey='freekaam.einvoice.responses.v2';
const read=()=>{try{const x=JSON.parse(localStorage.getItem(storeKey)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}};
const write=x=>localStorage.setItem(storeKey,JSON.stringify(x));
const dateOut=v=>{if(!v)return '';const d=new Date(v+'T00:00:00');return Number.isNaN(d.getTime())?'':[String(d.getDate()).padStart(2,'0'),String(d.getMonth()+1).padStart(2,'0'),d.getFullYear()].join('/')};
const val=id=>clean($(id)?.value), num=id=>Math.max(0,Number($(id)?.value)||0), isGSTIN=v=>/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v);
const currentNo=()=>val('invoiceNo');
function build(){
 const docNo=currentNo(),docDate=val('invoiceDate'),date=dateOut(docDate),supply=val('einvoiceSupplyType')||'B2B',docType=val('einvoiceDocType')||'INV';
 const newCodes=['SEZWPA','SEZWPNA','RCMDOM','RCMIMP'],earlyRcmCodes=['RCMDOM','RCMIMP'];
 const version=docDate>='2027-01-01'||(earlyRcmCodes.includes(supply)&&docDate>='2026-12-15')?'1.2':'1.1';
 if(!docNo||docNo.length>16)throw Error('Invoice/document number must be 1–16 characters.');
 if(!date)throw Error('Enter a valid invoice date.');
 if(val('documentType')!=='invoice')throw Error('Convert the quotation to an invoice before e-Invoice JSON export.');
 if(earlyRcmCodes.includes(supply)&&docDate<'2026-12-15')throw Error('RCMDOM/RCMIMP production early adoption is available only for document dates from 15-12-2026.');
 if(['SEZWPA','SEZWPNA'].includes(supply)&&docDate<'2027-01-01')throw Error('This SEZ supply code is available from 01-01-2027 (Schema 1.2).');
 if(newCodes.includes(supply)&&version!=='1.2')throw Error('This supply code requires Schema 1.2.');
 const sellerGstin=val('sellerGstin').toUpperCase(),buyerGstin=val('einvoiceBuyerGstin').toUpperCase();
 const rcmDom=supply==='RCMDOM',rcmImp=supply==='RCMIMP',rcmSelf=rcmDom||rcmImp;
 const sellerState=val('einvoiceSellerState')||sellerGstin.slice(0,2),buyerState=val('einvoiceBuyerState');
 const rcmSupplierState=rcmImp?'96':buyerState,rcmRecipientState=sellerGstin.slice(0,2),rcmOriginCountry=val('einvoiceRcmOriginCountry').toUpperCase();
 const isExport=['EXPWP','EXPWOP'].includes(supply),isSez=['SEZWP','SEZWOP','SEZWPA','SEZWPNA'].includes(supply);
 if(!rcmSelf){
  if(!isGSTIN(sellerGstin))throw Error('Enter a valid supplier GSTIN.');
  if(!isExport&&!isGSTIN(buyerGstin))throw Error('Enter a valid recipient GSTIN for B2B, SEZ and deemed export.');
  if(!val('einvoiceSellerAddress')||!val('einvoiceSellerLoc')||!/^[0-9]{6}$/.test(val('einvoiceSellerPin'))||!/^[0-9]{2}$/.test(sellerState))throw Error('Complete supplier address, city, 6-digit PIN and 2-digit state code.');
  if(!val('einvoiceBuyerAddress')||!val('einvoiceBuyerLoc')||(!isExport&&!/^[0-9]{6}$/.test(val('einvoiceBuyerPin'))))throw Error(isExport?'Complete foreign recipient address and city.':'Complete recipient address, city and 6-digit PIN.');
  if(!isExport&&!/^[0-9]{2}$/.test(buyerState))throw Error('Enter recipient state code.');
  if(sellerGstin.slice(0,2)!==sellerState)throw Error('Supplier GSTIN state prefix does not match supplier state code.');
  if(!isExport&&buyerGstin.slice(0,2)!==buyerState)throw Error('Recipient GSTIN state prefix does not match recipient state code.');
  if(isSez&&!buyerGstin)throw Error('SEZ supply requires recipient GSTIN.');
 }else{
  if(docType!=='INV')throw Error('RCMDOM/RCMIMP self-invoices must use document type INV.');
  if(!isGSTIN(sellerGstin))throw Error('Enter your registered business GSTIN; it becomes the self-invoice recipient GSTIN.');
  if(!val('seller')||!val('einvoiceSellerAddress')||!val('einvoiceSellerLoc')||!/^[0-9]{6}$/.test(val('einvoiceSellerPin')))throw Error('Complete your business name, registered address, city and 6-digit PIN.');
  if(!/^[0-9]{2}$/.test(rcmRecipientState)||sellerState!==rcmRecipientState)throw Error('Your business state code must match the first two digits of your GSTIN.');
  if(!val('buyer')||!val('einvoiceBuyerAddress')||!val('einvoiceBuyerLoc'))throw Error('Enter the unregistered/overseas supplier name, address and city in the Customer fields.');
  if(rcmDom&&(!/^[0-9]{2}$/.test(rcmSupplierState)||!/^[0-9]{6}$/.test(val('einvoiceBuyerPin'))))throw Error('For RCMDOM, enter the Indian supplier state and 6-digit PIN in the Customer location fields.');
  if(rcmImp&&(!/^[A-Z]{2}$/.test(rcmOriginCountry)||rcmOriginCountry==='IN'))throw Error('For RCMIMP, enter the service supplier origin country as a two-letter country code other than IN.');
 }
 const pos=val('einvoicePos')||(isExport?'96':(rcmSelf?rcmRecipientState:buyerState));
 if(!/^[0-9]{2}$/.test(pos))throw Error('Place of supply must be a 2-digit state code.');
 const intra=rcmSelf?(!rcmImp&&rcmSupplierState===pos):val('invoiceSupplyType')==='intra',specialIgst=!rcmSelf&&val('einvoiceIgstOnIntra')==='Y';
 const zeroRated=isExport||isSez,zeroRatedWithPayment=['EXPWP','SEZWP','SEZWPA','SEZWPNA'].includes(supply);
 const taxSupplierState=rcmSelf?rcmSupplierState:sellerState,taxPosState=rcmSelf?pos:buyerState;
 if(!zeroRated&&!specialIgst&&intra&&taxSupplierState!==taxPosState)throw Error('Different supplier/place-of-supply states: use inter-state (IGST).');
 if(!zeroRated&&!specialIgst&&!intra&&taxSupplierState===taxPosState)throw Error('Same supplier/place-of-supply states: use intra-state (CGST + SGST).');
 const rows=Array.from(document.querySelectorAll('[data-invoice-line]')).map((row,i)=>{const g=n=>row.querySelector('[data-line-field="'+n+'"]')?.value||'';return {SlNo:String(i+1),desc:clean(g('description')),hsn:clean(g('hsn')),unit:clean(g('unit'))||'NOS',type:g('type'),qty:Number(g('qty')),rate:Number(g('rate')),discount:round(Number(g('discount'))||0),gst:Number(g('gstRate'))};});
 if(!rows.length||rows.some(x=>!x.desc||!x.hsn||!Number.isFinite(x.qty)||x.qty<=0||!Number.isFinite(x.rate)||x.rate<0||!Number.isFinite(x.discount)||x.discount<0||x.discount>round(x.qty*x.rate)||![0,0.5,1,2,3,5,12,18,28,40].includes(x.gst)))throw Error('Every invoice line needs description, HSN/SAC, positive quantity, valid item discount, rate and supported GST rate.');
 if(rcmImp&&rows.some(x=>x.type!=='service'||!/^99(?:[0-9]{2}|[0-9]{4}|[0-9]{6})$/.test(x.hsn)))throw Error('Every RCMIMP item must be a service with a 4-, 6- or 8-digit SAC beginning with 99.');
 const discount=num('einvoiceDiscount'),other=num('einvoiceOtherCharges'),cess=num('einvoiceCess');
 const taxableBeforeInvoiceDiscount=round(rows.reduce((n,x)=>n+round(round(x.qty*x.rate)-x.discount),0));
 if(discount>taxableBeforeInvoiceDiscount)throw Error('Invoice-level discount cannot exceed taxable value after item discounts.');
 let cgst=0,sgst=0,igst=0,cessAllocated=0;
 const items=rows.map((x,i)=>{
  const grossLine=round(x.qty*x.rate),lineDiscount=round(x.discount),ass=round(grossLine-lineDiscount),tax=round(ass*x.gst/100);
  const lineC=(!zeroRated&&intra&&!specialIgst)?round(tax/2):0,lineS=lineC;
  // Exports and SEZ supplies are zero-rated; payment variants carry IGST only.
  const lineI=zeroRated?(zeroRatedWithPayment?tax:0):((!intra||specialIgst)?tax:0);
  const weight=taxableBeforeInvoiceDiscount>0?ass/taxableBeforeInvoiceDiscount:1/rows.length;
  const lineCess=i===rows.length-1?round(cess-cessAllocated):round(cess*weight);
  cessAllocated=round(cessAllocated+lineCess);
  cgst+=lineC;sgst+=lineS;igst+=lineI;
  // Keep each item total aligned with the actual tax components sent to IRP.
  const itemTax=round(lineC+lineS+lineI);
  return {SlNo:x.SlNo,PrdDesc:x.desc.slice(0,300),IsServc:x.type==='service'?'Y':'N',HsnCd:x.hsn,Qty:round(x.qty),Unit:x.unit,UnitPrice:round(x.rate),TotAmt:grossLine,Discount:lineDiscount,AssAmt:ass,GstRt:x.gst,CesRt:0,CesAmt:0,CesNonAdvlAmt:lineCess,StateCesRt:0,StateCesAmt:0,StateCesNonAdvlAmt:0,OthChrg:0,CgstRt:lineC?x.gst/2:0,SgstRt:lineS?x.gst/2:0,IgstAmt:lineI,CgstAmt:lineC,SgstAmt:lineS,TotItemVal:round(ass+itemTax+lineCess),...(rcmImp?{OrgCntry:rcmOriginCountry}:{})};
 });
 cgst=round(cgst);sgst=round(sgst);igst=round(igst);
 const taxable=round(items.reduce((n,x)=>n+x.AssAmt,0)),cessTotal=round(cessAllocated),total=round(taxable+cgst+sgst+igst+cessTotal+other-discount);
 const payload={Version:version,TranDtls:{TaxSch:'GST',SupTyp:supply,RegRev:rcmSelf?'Y':(val('einvoiceReverseCharge')||'N'),IgstOnIntra:specialIgst?'Y':'N'},DocDtls:{Typ:docType,No:docNo,Dt:date},SellerDtls:rcmSelf?{Gstin:'URP',LglNm:val('buyer').slice(0,100),TrdNm:val('buyer').slice(0,100),Addr1:val('einvoiceBuyerAddress').slice(0,100),Loc:val('einvoiceBuyerLoc').slice(0,50),...(rcmDom?{Pin:Number(val('einvoiceBuyerPin')),Stcd:rcmSupplierState}:{Stcd:'96'})}:{Gstin:sellerGstin,LglNm:val('seller').slice(0,100),TrdNm:val('seller').slice(0,100),Addr1:val('einvoiceSellerAddress').slice(0,100),Loc:val('einvoiceSellerLoc').slice(0,50),Pin:Number(val('einvoiceSellerPin')),Stcd:sellerState},BuyerDtls:rcmSelf?{Gstin:sellerGstin,LglNm:val('seller').slice(0,100),Pos:pos,Addr1:val('einvoiceSellerAddress').slice(0,100),Loc:val('einvoiceSellerLoc').slice(0,50),Pin:Number(val('einvoiceSellerPin')),Stcd:rcmRecipientState}:{Gstin:isExport?'URP':buyerGstin,LglNm:val('buyer').slice(0,100),Pos:pos,Addr1:val('einvoiceBuyerAddress').slice(0,100),Loc:val('einvoiceBuyerLoc').slice(0,50),Pin:isExport?999999:Number(val('einvoiceBuyerPin')),Stcd:isExport?'96':buyerState},ItemList:items,ValDtls:{AssVal:taxable,CgstVal:cgst,SgstVal:sgst,IgstVal:igst,CesVal:cessTotal,StCesVal:0,Discount:discount,OthChrg:other,RndOffAmt:0,TotInvVal:total}};
 if(isExport)payload.ExpDtls={ShipBNo:val('einvoiceShipBillNo'),ShipBDt:dateOut(val('einvoiceShipBillDate')),Port:val('einvoicePort').toUpperCase(),RefClm:val('einvoiceRefundClaim')||'N',ForCur:val('einvoiceCurrency').toUpperCase()||'INR',CntCode:val('einvoiceCountry').toUpperCase()||'IN'};
 const ewb={};
 if(val('einvoiceTransporterGstin'))ewb.TransId=val('einvoiceTransporterGstin').toUpperCase();
 if(val('einvoiceTransporterName'))ewb.TransName=val('einvoiceTransporterName').slice(0,100);
 if(num('einvoiceDistance'))ewb.Distance=Math.min(4000,num('einvoiceDistance'));
 if(val('einvoiceTransportDocNo'))ewb.TransDocNo=val('einvoiceTransportDocNo');
 if(val('einvoiceTransportDocDate'))ewb.TransDocDt=dateOut(val('einvoiceTransportDocDate'));
 if(val('einvoiceTransportMode'))ewb.TransMode=val('einvoiceTransportMode');
 if(val('einvoiceVehicleNo')){ewb.VehNo=val('einvoiceVehicleNo').toUpperCase();ewb.VehType=val('einvoiceVehicleType')||'R';}
 if(Object.keys(ewb).length&&!rcmSelf)payload.EwbDtls=ewb;
 return payload;
}
function download(name,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function active(){return read()[currentNo()]||null;}
function render(){
 const r=active(),el=$('einvoiceResult');if(!el)return;
 if(!r){el.innerHTML='<p class="note">No IRP response saved for this invoice number.</p>';return;}
 el.innerHTML='<div class="einvoice-success"><b>'+ (r.cancelled?'Cancellation response imported':'IRP response imported — signature not cryptographically verified here')+'</b><p>IRN: <code>'+esc(r.IRN)+'</code></p><p>Ack No: '+esc(r.AckNo)+' · Ack Date: '+esc(r.AckDt)+'</p>'+(r.cancelled?'<p>Cancelled on: '+esc(r.CancelDate)+'</p>':'<p>Status: Active IRN record</p>')+'<button id="downloadSignedEInvoice" class="outline" type="button">Download response backup</button></div>';
 $('downloadSignedEInvoice').addEventListener('click',()=>download('freekaam-einvoice-'+currentNo()+'.json',r.rawResponse));
}
$('exportEInvoiceJson').addEventListener('click',()=>{try{const p=build();download('freekaam-INV-01-'+currentNo()+'.json',p);$('einvoiceStatus').textContent='Schema '+p.Version+' JSON downloaded. Report it manually to an authorised IRP. This does not create an IRN.';}catch(e){alert(e.message);}});
$('importEInvoiceResponse').addEventListener('click',()=>$('einvoiceResponseFile').click());
$('einvoiceResponseFile').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{
 if(file.size>5*1024*1024)throw Error('File is larger than 5 MB.');
 const raw=JSON.parse(await file.text()),d=raw?.data?.Data||raw?.Data||raw?.data||raw,irn=d?.Irn||d?.IRN||d?.irn,ack=d?.AckNo||d?.ackNo,ackDt=d?.AckDt||d?.ackDt,qr=d?.SignedQRCode||d?.signedQRCode,si=d?.SignedInvoice||d?.signedInvoice;
 if(!/^[A-Fa-f0-9]{64}$/.test(String(irn||''))||!ack||!qr)throw Error('Successful IRP response must contain a 64-character IRN, AckNo and SignedQRCode.');
 if(!currentNo())throw Error('Enter invoice/document number before importing.');
 const all=read();if(Object.values(all).some(x=>x.IRN===String(irn)&&x.invoiceNo!==currentNo()))throw Error('This IRN is already saved against another invoice number.');
 all[currentNo()]={IRN:String(irn),AckNo:String(ack),AckDt:String(ackDt||''),SignedQRCode:String(qr),SignedInvoice:si||null,rawResponse:raw,invoiceNo:currentNo(),importedAt:new Date().toISOString(),cancelled:false};write(all);render();$('einvoiceStatus').textContent='IRP signed response stored locally. Verify QR/signature with official verifier.';
 }catch(err){alert('Import failed: '+err.message);}finally{e.target.value='';}});
$('importEInvoiceCancel').addEventListener('click',()=>$('einvoiceCancelFile').click());
$('einvoiceCancelFile').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{
 if(file.size>2*1024*1024)throw Error('File is larger than 2 MB.');
 const raw=JSON.parse(await file.text()),d=raw?.data?.Data||raw?.Data||raw?.data||raw,irn=d?.Irn||d?.IRN||d?.irn,cancelDate=d?.CancelDate||d?.cancelDate||d?.CancelDt;
 if(!/^[A-Fa-f0-9]{64}$/.test(String(irn||''))||!cancelDate)throw Error('Cancellation response must include the matching IRN and CancelDate.');
 const all=read(),key=currentNo(),r=all[key];if(!r||r.IRN!==String(irn))throw Error('No saved IRP response for this invoice matches the cancellation IRN.');
 r.cancelled=true;r.CancelDate=String(cancelDate);r.cancelResponse=raw;r.cancelledAt=new Date().toISOString();write(all);render();$('einvoiceStatus').textContent='Cancellation response recorded. This does not itself cancel an IRN; cancellation must first be completed on the IRP.';
 }catch(err){alert('Cancellation import failed: '+err.message);}finally{e.target.value='';}});
$('invoiceNo').addEventListener('input',render);
$('einvoiceDocType').addEventListener('change',()=>{if(typeof window.invoice==='function')window.invoice();});
window.addEventListener('beforeprint',()=>{const r=active(),preview=$('invoicePreview');if(!preview)return;preview.querySelector('.einvoice-print')?.remove();if(!r)return;const s=document.createElement('section');s.className='einvoice-print';s.innerHTML='<hr><b>GST e-Invoice '+(r.cancelled?'(cancelled)':'')+'</b><p>IRN: '+esc(r.IRN)+'</p><p>Ack No: '+esc(r.AckNo)+' · Ack Date: '+esc(r.AckDt)+'</p><div id="einvoicePrintQr"></div><small>Verify this signed QR using the official e-Invoice QR verifier. FreeKaam does not cryptographically verify the signature.</small><p class="einvoice-payload"></p>';s.querySelector('.einvoice-payload').textContent=r.SignedQRCode;preview.append(s);const qrTarget=$('einvoicePrintQr');if(window.QRCode){try{new QRCode(qrTarget,{text:r.SignedQRCode,width:150,height:150,correctLevel:QRCode.CorrectLevel.M});}catch{qrTarget.textContent='QR image could not be generated; use the signed payload below.';}}else{qrTarget.textContent='QR image library is unavailable offline; use the signed payload below.';}});
window.addEventListener('afterprint',()=>$('invoicePreview')?.querySelector('.einvoice-print')?.remove());
render();
})();