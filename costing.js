(()=>{'use strict';
const $=id=>document.getElementById(id);
const units={
 kg:{group:'mass',factor:1000,label:'kg'},g:{group:'mass',factor:1,label:'g'},quintal:{group:'mass',factor:100000,label:'quintal'},tonne:{group:'mass',factor:1000000,label:'tonne'},
 litre:{group:'volume',factor:1000,label:'L'},ml:{group:'volume',factor:1,label:'ml'},
 metre:{group:'length',factor:100,label:'m'},cm:{group:'length',factor:1,label:'cm'},ft:{group:'length',factor:30.48,label:'ft'},
 sqft:{group:'area',factor:1,label:'sq ft'},sqm:{group:'area',factor:10.7639104167,label:'sq m'},
 cubicft:{group:'capacity',factor:1,label:'cft'},cubicm:{group:'capacity',factor:35.3146667,label:'m³'}
};
const money=n=>'₹'+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=id=>Number($(id).value);
function unitInfo(id){const key=$(id).value;if(units[key])return units[key];if(key==='dozen')return {group:'count',factor:12,label:'dozen'};if(key==='piece')return {group:'count',factor:1,label:key};if(key==='bottle'||key==='bag'||key==='case'||key==='box'||key==='pan'||key==='truck')return {group:key,factor:1,label:key};if(key==='custom'){const name=$('costCustomName').value.trim();const factor=num('costCustomFactor');return {group:'custom:'+name.toLowerCase(),factor,label:name||'custom unit'};}return null;}
function calculate(){const error=$('costError'),results=$('costResults'),breakdown=$('costBreakdown');error.textContent='';results.hidden=true;breakdown.textContent='';
const qty=num('costQty'),price=num('costPrice'),gst=num('costGst'),freight=num('costFreight'),loading=num('costLoading'),other=num('costOther'),waste=num('costWaste'),targetQty=num('costTargetQty');
const vals=[qty,price,gst,freight,loading,other,waste,targetQty];if(vals.some(v=>!Number.isFinite(v)||v<0)||qty<=0||targetQty<=0||waste>=100){error.textContent='Check quantities, amounts and wastage. Quantity must be above zero and wastage below 100%.';return;}
const from=unitInfo('costUnit'),to=unitInfo('costTargetUnit');if(!from||!to||!Number.isFinite(from.factor)||!Number.isFinite(to.factor)||from.factor<=0||to.factor<=0){error.textContent='Enter a valid custom unit name and conversion factor.';return;}
if(from.group!==to.group){error.textContent='These units cannot be converted automatically. Choose compatible units or use the same unit on both sides. For pack sizes, first convert the purchase into the actual pieces / kg / litres received.';return;}
const total=price+gst+freight+loading+other,receivedBase=qty*from.factor,usableBase=receivedBase*(1-waste/100),targetBase=targetQty*to.factor;
if(usableBase<=0){error.textContent='Usable quantity must be above zero.';return;}
const costPerBase=total/usableBase,unitCost=costPerBase*targetBase;
const selling=Number($('costSellingPrice').value)||0,unitProfit=selling-unitCost,margin=selling>0?unitProfit/selling*100:0,markup=unitCost>0?unitProfit/unitCost*100:0;$('costUnitProfit').textContent=money(unitProfit);$('costMargin').textContent=margin.toFixed(2)+'%';$('costMarkup').textContent=markup.toFixed(2)+'%';$('costTotal').textContent=money(total);$('costUsable').textContent=(usableBase/to.factor).toLocaleString('en-IN',{maximumFractionDigits:4})+' '+to.label;$('costPerUnit').textContent=money(unitCost);
$('costResults').hidden=false;
const name=$('costName').value.trim()||'Product',category=$('costCategory').value.trim();
breakdown.textContent=name+(category?' · '+category:'')+': '+qty.toLocaleString('en-IN')+' '+from.label+' purchase; '+money(total)+' total landed cost ('+money(price)+' purchase + '+money(gst)+' GST + '+money(freight)+' freight + '+money(loading)+' loading + '+money(other)+' other); '+waste+'% wastage; cost = '+money(unitCost)+' per '+targetQty+' '+to.label+'.';
}
$('calculateCost')?.addEventListener('click',calculate);
$('resetCost')?.addEventListener('click',()=>{['costName','costCategory','costCustomName'].forEach(id=>$(id).value='');$('costSellingPrice').value='0';$('costQty').value='1';['costPrice','costGst','costFreight','costLoading','costOther','costWaste'].forEach(id=>$(id).value='0');$('costUnit').value='kg';$('costTargetUnit').value='kg';$('costTargetQty').value='1';$('costCustomFactor').value='1';$('costResults').hidden=true;$('costError').textContent='';$('costBreakdown').textContent='';});
function syncTargetUnits(){const from=unitInfo('costUnit');const target=$('costTargetUnit');for(const o of target.options){const info=units[o.value]||(o.value==='piece'||o.value==='dozen'?{group:'count'}:(['bottle','bag','case','box','pan','truck'].includes(o.value)?{group:o.value}:null));o.hidden=!!from&&!!info&&info.group!==from.group;}if(target.selectedOptions[0]?.hidden)target.value=$('costUnit').value;}
$('costUnit')?.addEventListener('change',syncTargetUnits);
$('costCustomName')?.addEventListener('input',syncTargetUnits);
syncTargetUnits();
})();
