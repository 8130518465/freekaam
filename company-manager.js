(() => {
  'use strict';
  const REGISTRY_KEY = 'freekaam.companyRegistry.v1';
  const ACTIVE_KEY = 'freekaam.activeCompany.v1';
  const DATA_KEYS = [
    'freekaam.invoiceDrafts.v1','freekaam.cashbook.v1','freekaam.operations.v1',
    'freekaam.issuedInvoices.v1','freekaam.purchaseInvoices.v1','freekaam.accounting.v1',
    'freekaam.gstr2b.v1','freekaam.tdsImport.v1','freekaam.parties.v1',
    'freekaam.ledgers.v1','freekaam.audit.v1'
  ];
  const rawGet = Storage.prototype.getItem;
  const rawSet = Storage.prototype.setItem;
  const rawRemove = Storage.prototype.removeItem;
  const rawClear = Storage.prototype.clear;
  const safeParse = (s, fallback) => { try { return JSON.parse(s) ?? fallback; } catch { return fallback; } };
  const makeId = () => globalThis.crypto?.randomUUID?.() || ('co-' + Date.now() + '-' + Math.random().toString(36).slice(2,8));
  let registry = safeParse(rawGet.call(localStorage, REGISTRY_KEY), null);
  if (!registry || registry.version !== 1 || !Array.isArray(registry.companies)) {
    const id = makeId();
    registry = {version:1, companies:[{id,name:'My Business',mailingName:'My Business',address:'',state:'',pin:'',country:'India',mobile:'',email:'',gstin:'',pan:'',financialYear:'2026-27',booksFrom:new Date().toISOString().slice(0,10),maintainAccounts:true,inventory:true,createdAt:new Date().toISOString()}]};
    rawSet.call(localStorage, REGISTRY_KEY, JSON.stringify(registry));
    rawSet.call(localStorage, ACTIVE_KEY, id);
    for (const key of DATA_KEYS) {
      const legacy = rawGet.call(localStorage, key);
      if (legacy !== null) {
        rawSet.call(localStorage, 'freekaam.company.' + id + '.' + key, legacy);
        rawRemove.call(localStorage, key);
      }
    }
  }
  let activeId = rawGet.call(localStorage, ACTIVE_KEY);
  if (!registry.companies.some(c => c.id === activeId)) {
    activeId = registry.companies[0]?.id || makeId();
    if (!registry.companies.length) registry.companies.push({id:activeId,name:'My Business',mailingName:'My Business',country:'India',financialYear:'2026-27',booksFrom:new Date().toISOString().slice(0,10),maintainAccounts:true,inventory:true,createdAt:new Date().toISOString()});
    rawSet.call(localStorage, ACTIVE_KEY, activeId);
    rawSet.call(localStorage, REGISTRY_KEY, JSON.stringify(registry));
  }
  const scoped = key => DATA_KEYS.includes(String(key)) ? 'freekaam.company.' + activeId + '.' + key : key;
  Storage.prototype.getItem = function(key) { return rawGet.call(this, scoped(key)); };
  Storage.prototype.setItem = function(key,value) { return rawSet.call(this, scoped(key),value); };
  Storage.prototype.removeItem = function(key) { return rawRemove.call(this, scoped(key)); };
  Storage.prototype.clear = function() {
    if (this !== localStorage) return rawClear.call(this);
    for (const key of DATA_KEYS) rawRemove.call(this, scoped(key));
  };
  const saveRegistry = () => rawSet.call(localStorage, REGISTRY_KEY, JSON.stringify(registry));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const backupAll = () => {
    const data = {};
    for (const company of registry.companies) {
      data[company.id] = {};
      for (const key of DATA_KEYS) data[company.id][key] = safeParse(rawGet.call(localStorage,'freekaam.company.'+company.id+'.'+key), null);
    }
    const payload = {format:'freekaam-all-companies-backup',version:1,exportedAt:new Date().toISOString(),registry,data};
    const blob = new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url; a.download='freekaam-all-companies-'+new Date().toISOString().slice(0,10)+'.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const mount = () => {
    const nav = document.querySelector('.tabs');
    if (!nav || document.getElementById('companyManager')) return;
    const section = document.createElement('section');
    section.id='companyManager'; section.className='company-manager';
    section.innerHTML = `
      <div class="company-topline"><div><p class="eyebrow">BUSINESS DATA WORKSPACE</p><h2>Company Selection</h2><p class="company-note">Each company keeps its own books, parties, stock, vouchers and reports on this device.</p></div><span class="company-local-tag">LOCAL · FREE</span></div>
      <div class="company-controls"><label>Find companies by mobile<input id="companyMobileLookup" type="tel" inputmode="numeric" maxlength="15" placeholder="Enter registered mobile number"></label><button id="companyMobileFind" class="outline" type="button">Find my companies</button><label>Current company<select id="companySelect"></select></label><button id="companyNewToggle" class="outline" type="button">+ Create Company</button><button id="companyBackupAll" class="outline" type="button">Backup all companies</button><label class="outline company-restore">Restore all companies<input id="companyRestoreAll" type="file" accept="application/json,.json" hidden></label></div>
      <form id="companyCreateForm" class="company-create" hidden>
        <h3>Create Company</h3>
        <div class="form-grid">
          <label>Company name *<input name="name" maxlength="120" required placeholder="e.g. Rahul Traders"></label>
          <label>Mailing name<input name="mailingName" maxlength="120" placeholder="Name on invoices"></label>
          <label>Mobile number<input name="mobile" maxlength="15" inputmode="tel" placeholder="Optional"></label>
          <label>Email<input name="email" maxlength="120" type="email"></label>
          <label class="wide">Address<textarea name="address" maxlength="500" rows="2"></textarea></label>
          <label>State<input name="state" maxlength="80" placeholder="Uttar Pradesh"></label>
          <label>PIN code<input name="pin" maxlength="10" inputmode="numeric"></label>
          <label>Country<input name="country" maxlength="60" value="India"></label>
          <label>GSTIN (optional)<input name="gstin" maxlength="15"></label>
          <label>PAN (optional)<input name="pan" maxlength="10"></label>
          <label>Financial year<select name="financialYear"><option>2026-27</option><option>2025-26</option><option>2027-28</option><option>2028-29</option></select></label>
          <label>Books beginning from<input name="booksFrom" type="date" required></label>
          <label class="company-check"><input name="maintainAccounts" type="checkbox" checked> Maintain accounts</label>
          <label class="company-check"><input name="inventory" type="checkbox" checked> Maintain inventory</label>
        </div>
        <div class="company-actions"><button class="primary" type="submit">Create and open company</button><button id="companyCancel" class="outline" type="button">Cancel</button></div>
        <p class="company-note">Company data stays in this browser profile. A mobile number is a local identifier only; it is not OTP verification or online account recovery.</p>
      </form>
      <p id="companyStatus" class="company-note" aria-live="polite"></p>`;
    nav.parentNode.insertBefore(section, nav);
    const select = section.querySelector('#companySelect');
    const refresh = (mobileFilter='') => {
      const digits=String(mobileFilter||'').replace(/\\D/g,'');
      const matches=digits?registry.companies.filter(c=>String(c.mobile||'').replace(/\\D/g,'')===digits):registry.companies;
      select.innerHTML = matches.length ? matches.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('') : '<option value="">No company found for this mobile number</option>';
      if(matches.some(c=>c.id===activeId)) select.value=activeId;
      else if(matches.length===1) select.value=matches[0].id;
      section.querySelector('#companyStatus').textContent=digits
        ? matches.length+' company profile(s) match this mobile number on this device. Select a company to open it.'
        : registry.companies.length+' company profile(s) on this device.';
    };
    refresh();
    const findCompanies=()=>refresh(section.querySelector('#companyMobileLookup').value);
    section.querySelector('#companyMobileFind').addEventListener('click',findCompanies);
    section.querySelector('#companyMobileLookup').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();findCompanies();}});
    select.addEventListener('change',()=>{if(!select.value)return;activeId=select.value;rawSet.call(localStorage,ACTIVE_KEY,activeId);location.reload();});
    section.querySelector('#companyNewToggle').addEventListener('click',()=>{const f=section.querySelector('#companyCreateForm');f.hidden=!f.hidden;if(!f.hidden){f.elements.booksFrom.value=new Date().toISOString().slice(0,10);f.elements.name.focus();}});
    section.querySelector('#companyCancel').addEventListener('click',()=>section.querySelector('#companyCreateForm').hidden=true);
    section.querySelector('#companyCreateForm').addEventListener('submit',event=>{
      event.preventDefault(); const f=event.currentTarget, v=Object.fromEntries(new FormData(f).entries());
      const name=String(v.name||'').trim(); if(!name)return;
      const mobile=String(v.mobile||'').replace(/\D/g,'');
      // One owner/mobile number may manage multiple companies on this same device.
      const company={id:makeId(),name,mailingName:String(v.mailingName||name).trim(),mobile,email:String(v.email||'').trim(),address:String(v.address||'').trim(),state:String(v.state||'').trim(),pin:String(v.pin||'').trim(),country:String(v.country||'India').trim(),gstin:String(v.gstin||'').trim().toUpperCase(),pan:String(v.pan||'').trim().toUpperCase(),financialYear:String(v.financialYear||'2026-27'),booksFrom:String(v.booksFrom||''),maintainAccounts:f.elements.maintainAccounts.checked,inventory:f.elements.inventory.checked,createdAt:new Date().toISOString()};
      registry.companies.push(company); saveRegistry(); activeId=company.id; rawSet.call(localStorage,ACTIVE_KEY,activeId); location.reload();
    });
    section.querySelector('#companyBackupAll').addEventListener('click',backupAll);
    section.querySelector('#companyRestoreAll').addEventListener('change',async event=>{
      const file=event.target.files?.[0]; if(!file)return;
      try{
        if(file.size>16*1024*1024)throw new Error('Backup file exceeds 16 MB.');
        const p=JSON.parse(await file.text());
        if(p?.format!=='freekaam-all-companies-backup'||p.version!==1||!p.registry||!Array.isArray(p.registry.companies)||!p.data||typeof p.data!=='object')throw new Error('Unsupported all-companies backup.');
        const allowed=new Set(DATA_KEYS);
        for(const c of p.registry.companies){
          if(!c||typeof c.id!=='string'||!c.name||!p.data[c.id]||Object.keys(p.data[c.id]).some(k=>!allowed.has(k)))throw new Error('Backup contains an invalid company or data section.');
        }
        for(const c of p.registry.companies)for(const key of DATA_KEYS){const value=p.data[c.id][key];const storageKey='freekaam.company.'+c.id+'.'+key;if(value===null||value===undefined)rawRemove.call(localStorage,storageKey);else rawSet.call(localStorage,storageKey,JSON.stringify(value));}
        registry=p.registry; saveRegistry(); activeId=registry.companies[0].id; rawSet.call(localStorage,ACTIVE_KEY,activeId); alert('All company data restored. FreeKaam will now open the first company.'); location.reload();
      }catch(error){alert('Restore failed: '+error.message);}
      event.target.value='';
    });
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
  window.FreeKaamCompanies={getCompanies:()=>registry.companies.map(c=>({...c})),getCurrentCompany:()=>({...registry.companies.find(c=>c.id===activeId)})};
})();