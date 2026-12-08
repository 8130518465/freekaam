(() => {
  'use strict';
  const REGISTRY_KEY = 'freekaam.companyRegistry.v1';
  const ACTIVE_KEY = 'freekaam.activeCompany.v1';
  const DATA_KEYS = [
    'freekaam.invoiceDrafts.v1','freekaam.cashbook.v1','freekaam.operations.v1',
    'freekaam.issuedInvoices.v1','freekaam.purchaseInvoices.v1','freekaam.accounting.v1',
    'freekaam.gstr2b.v1','freekaam.tdsImport.v1','freekaam.parties.v1',
    'freekaam.ledgers.v1','freekaam.audit.v1','freekaam.einvoice.responses.v2'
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
    registry = {version:1, companies:[{id,name:'My Business',mailingName:'My Business',address:'',state:'',pin:'',country:'India',mobile:'',email:'',gstin:'',pan:'',financialYear:'2026-27',booksFrom:(window.FreeKaamDates?.today?.()||(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()),maintainAccounts:true,inventory:true,createdAt:new Date().toISOString()}]};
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
    if (!registry.companies.length) registry.companies.push({id:activeId,name:'My Business',mailingName:'My Business',country:'India',financialYear:'2026-27',booksFrom:(window.FreeKaamDates?.today?.()||(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()),maintainAccounts:true,inventory:true,createdAt:new Date().toISOString()});
    rawSet.call(localStorage, ACTIVE_KEY, activeId);
    rawSet.call(localStorage, REGISTRY_KEY, JSON.stringify(registry));
  }
  // Move legacy unscoped records into the currently active company once.
  // This also preserves older e-Invoice IRP response history when upgrading.
  for (const key of DATA_KEYS) {
    const companyKey = 'freekaam.company.' + activeId + '.' + key;
    const legacy = rawGet.call(localStorage, key);
    if (rawGet.call(localStorage, companyKey) === null && legacy !== null) {
      rawSet.call(localStorage, companyKey, legacy);
      rawRemove.call(localStorage, key);
    }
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
  const BACKUP_ITERATIONS = 310000;
  const bytesToBase64 = bytes => {
    let binary=''; for(let i=0;i<bytes.length;i++) binary+=String.fromCharCode(bytes[i]);
    return btoa(binary);
  };
  const base64ToBytes = value => Uint8Array.from(atob(value),c=>c.charCodeAt(0));
  const deriveBackupKey = async (password,salt) => {
    const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:BACKUP_ITERATIONS,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  };
  const backupAll = async password => {
    const data = {};
    for (const company of registry.companies) {
      data[company.id] = {};
      for (const key of DATA_KEYS) {
        const raw=rawGet.call(localStorage,'freekaam.company.'+company.id+'.'+key);
        if(raw===null){data[company.id][key]=null;continue;}
        try{data[company.id][key]=JSON.parse(raw);}
        catch{throw new Error('Saved data for '+company.name+' could not be read ('+key+'). No backup was created; do not clear browser data.');}
      }
    }
    const payload = {format:'freekaam-all-companies-backup',version:1,exportedAt:new Date().toISOString(),registry,data};
    const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    const key=await deriveBackupKey(password,salt);
    const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(payload)));
    const envelope={format:'freekaam-encrypted-all-companies-backup',version:1,algorithm:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:BACKUP_ITERATIONS,salt:bytesToBase64(salt),iv:bytesToBase64(iv),ciphertext:bytesToBase64(new Uint8Array(encrypted))};
    const blob = new Blob([JSON.stringify(envelope)],{type:'application/json'});
    const url = URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url; a.download='freekaam-encrypted-companies-'+(window.FreeKaamDates?.today?.()||(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})())+'.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const mount = () => {
    const nav = document.querySelector('.tabs');
    if (!nav || document.getElementById('companyManager')) return;
    const section = document.createElement('section');
    section.id='companyManager'; section.className='company-manager';
    section.innerHTML = `
      <div class="company-topline"><div><p class="eyebrow">WORKSPACE CONTROL CENTER</p><h2>Manage your businesses</h2><p class="company-note">Switch between business books without mixing invoices, vouchers, inventory or reports.</p></div><span class="company-local-tag">PRIVATE · ON THIS DEVICE</span></div>
      <div class="company-dashboard">
        <article class="company-tool-card company-search-card"><div class="company-card-heading"><span class="company-icon">⌕</span><div><h3>Find a company</h3><p>Look up business profiles linked to a mobile number</p></div></div><label class="company-field-label" for="companyMobileLookup">Registered mobile number</label><div class="company-search-row"><input id="companyMobileLookup" type="tel" inputmode="numeric" maxlength="15" placeholder="Enter mobile number"><button id="companyMobileFind" class="primary" type="button">Search companies</button></div><p class="company-helper">Searches only the company profiles saved in this browser. No OTP or online lookup.</p><div id="companySearchResult" class="company-search-result" aria-live="polite">Enter a mobile number to find matching businesses.</div></article>
        <article class="company-tool-card company-current-card"><div class="company-card-heading"><span class="company-icon">▦</span><div><h3>Current workspace</h3><p>Choose which company's books you want to open</p></div></div><label class="company-field-label" for="companySelect">Active company</label><select id="companySelect" class="company-select"></select><div id="companyCurrentDetails" class="company-current-details"></div><div class="company-current-actions"><button id="companyEditToggle" class="outline" type="button">Edit current company</button><button id="companyNewToggle" class="outline" type="button">＋ Add company</button><button id="companyBackupAll" class="outline" type="button">↓ Backup all</button><label class="outline company-restore">↑ Restore backup<input id="companyRestoreAll" type="file" accept="application/json,.json" hidden></label></div></article>
      </div>
      <form id="companyCreateForm" class="company-create" hidden>
        <h3>Create Company</h3>
        <div class="form-grid">
          <label>Company name *<input name="name" maxlength="120" required placeholder="e.g. Rahul Traders"></label>
          <label>Mailing name<input name="mailingName" maxlength="120" placeholder="Name on invoices"></label>
          <label>Mobile number<input name="mobile" maxlength="15" inputmode="tel" placeholder="Optional"></label>
          <label>Email<input name="email" maxlength="120" type="email"></label>
          <label class="wide">Address<textarea name="address" maxlength="500" rows="2"></textarea></label>
          <label>City / town<input name="city" maxlength="80" data-india-city data-state-target="[name=state]" placeholder="Type city, e.g. Ghaziabad" autocomplete="off"></label>
          <label>State<input name="state" maxlength="80" data-india-state placeholder="Type state, e.g. Uttar Pradesh" autocomplete="off"></label>
          <label>State code<input name="stateCode" maxlength="2" inputmode="numeric" placeholder="09"></label>
          <label>PIN code<input name="pin" maxlength="6" inputmode="numeric" placeholder="6-digit PIN"></label>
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
    const footer=document.querySelector('footer');
    if(footer?.parentNode) footer.parentNode.insertBefore(section,footer);
    else nav.parentNode.appendChild(section);
    const select = section.querySelector('#companySelect');
    const renderCurrent = () => {
      const company=registry.companies.find(c=>c.id===activeId);
      const details=section.querySelector('#companyCurrentDetails');
      if(!company){details.textContent='No active company selected.';return;}
      details.innerHTML='<div class="company-current-name">'+esc(company.name)+'</div><div class="company-meta-grid"><span><small>FINANCIAL YEAR</small><b>'+esc(company.financialYear||'—')+'</b></span><span><small>MOBILE</small><b>'+esc(company.mobile||'Not added')+'</b></span><span><small>GSTIN</small><b>'+esc(company.gstin||'Not registered')+'</b></span><span><small>LOCATION</small><b>'+esc([company.city,company.state,company.pin].filter(Boolean).join(', ')||'Not added')+'</b></span><span><small>BOOKS FROM</small><b>'+esc(company.booksFrom||'—')+'</b></span></div>'
    };
    const refresh = (mobileFilter='') => {
      const digits=String(mobileFilter||'').replace(/\D/g,'');
      const matches=digits?registry.companies.filter(c=>String(c.mobile||'').replace(/\D/g,'')===digits):registry.companies;
      select.innerHTML=registry.companies.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')||'<option value="">No companies created yet</option>';
      if(registry.companies.some(c=>c.id===activeId))select.value=activeId;
      const result=section.querySelector('#companySearchResult');
      if(digits){
        result.classList.toggle('is-empty',!matches.length);
        result.innerHTML=matches.length?'<b>'+matches.length+' matching business'+(matches.length===1?'':'es')+'</b><div class="company-match-list">'+matches.map(c=>'<button type="button" class="company-match" data-company-open="'+esc(c.id)+'"><span><b>'+esc(c.name)+'</b><small>'+esc(c.mobile||'')+'</small></span><span>Open →</span></button>').join('')+'</div>':'<b>No matching company found</b><span>Check the number or create a new company profile.</span>';
      }else{
        result.classList.remove('is-empty');
        result.textContent=registry.companies.length+' business profile(s) saved on this device. Enter a mobile number to search.';
      }
      section.querySelector('#companyStatus').textContent=registry.companies.length+' company profile(s) available on this device.';
      renderCurrent();
    };
    refresh();
    const findCompanies=()=>refresh(section.querySelector('#companyMobileLookup').value);
    section.querySelector('#companyMobileFind').addEventListener('click',findCompanies);
    section.querySelector('#companySearchResult').addEventListener('click',event=>{const button=event.target.closest('[data-company-open]');if(!button)return;activeId=button.dataset.companyOpen;rawSet.call(localStorage,ACTIVE_KEY,activeId);location.reload();});
    section.querySelector('#companyMobileLookup').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();findCompanies();}});
    select.addEventListener('change',()=>{if(!select.value)return;activeId=select.value;rawSet.call(localStorage,ACTIVE_KEY,activeId);location.reload();});
    let editingCompanyId=null;
    const companyForm=section.querySelector('#companyCreateForm');
    window.FreeKaamLocations?.attach(section);
    const setCompanyForm=(company)=>{for(const name of ['name','mailingName','mobile','email','address','city','state','stateCode','pin','country','gstin','pan','financialYear','booksFrom'])companyForm.elements[name].value=company?.[name]??'';companyForm.elements.maintainAccounts.checked=company?.maintainAccounts!==false;companyForm.elements.inventory.checked=company?.inventory!==false;};
    section.querySelector('#companyNewToggle').addEventListener('click',()=>{if(!companyForm.hidden){companyForm.hidden=true;return;}editingCompanyId=null;companyForm.reset();companyForm.elements.country.value='India';companyForm.elements.booksFrom.value=(window.FreeKaamDates?.today?.()||(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})());companyForm.querySelector('h3').textContent='Create Company';companyForm.querySelector('[type="submit"]').textContent='Create and open company';companyForm.hidden=false;companyForm.elements.name.focus();});
    section.querySelector('#companyEditToggle').addEventListener('click',()=>{const company=registry.companies.find(c=>c.id===activeId);if(!company)return;editingCompanyId=company.id;setCompanyForm(company);companyForm.querySelector('h3').textContent='Edit Company Profile';companyForm.querySelector('[type="submit"]').textContent='Save changes and open company';companyForm.hidden=false;companyForm.elements.name.focus();});
    section.querySelector('#companyCancel').addEventListener('click',()=>{companyForm.hidden=true;editingCompanyId=null;});
    companyForm.addEventListener('submit',event=>{
      event.preventDefault(); const f=event.currentTarget, v=Object.fromEntries(new FormData(f).entries());
      const name=String(v.name||'').trim(); if(!name)return;
      const mobile=String(v.mobile||'').replace(/\D/g,'');
      const gstin=String(v.gstin||'').trim().toUpperCase(),pan=String(v.pan||'').trim().toUpperCase(),stateCode=String(v.stateCode||'').trim(),pin=String(v.pin||'').trim();
      if(gstin&&!/^[0-9A-Z]{15}$/.test(gstin)){alert('GSTIN must contain 15 letters/numbers.');return;}
      if(pan&&!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)){alert('Enter a valid 10-character PAN.');return;}
      if(stateCode&&!/^[0-9]{2}$/.test(stateCode)){alert('State code must contain two digits.');return;}
      if(gstin&&stateCode&&gstin.slice(0,2)!==stateCode){alert('GSTIN first two digits must match the supplier state code.');return;}
      if(pin&&!/^[0-9]{6}$/.test(pin)){alert('PIN code must contain six digits.');return;}
      // One owner/mobile number may manage multiple companies on this same device.
      const old=editingCompanyId?registry.companies.find(c=>c.id===editingCompanyId):null;
      if(editingCompanyId&&!old){alert('Company profile no longer exists. Refresh and try again.');return;}
      const company={...(old||{}),id:old?.id||makeId(),name,mailingName:String(v.mailingName||name).trim(),mobile,email:String(v.email||'').trim(),address:String(v.address||'').trim(),city:String(v.city||'').trim(),state:String(v.state||'').trim(),stateCode,pin,country:String(v.country||'India').trim(),gstin,pan,financialYear:String(v.financialYear||'2026-27'),booksFrom:String(v.booksFrom||''),maintainAccounts:f.elements.maintainAccounts.checked,inventory:f.elements.inventory.checked,createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
      if(old){const index=registry.companies.findIndex(c=>c.id===old.id);registry.companies[index]=company;}else registry.companies.push(company);
      saveRegistry(); activeId=company.id; rawSet.call(localStorage,ACTIVE_KEY,activeId); location.reload();
    });
    section.querySelector('#companyBackupAll').addEventListener('click',async()=>{try{const password=prompt('Create a password for this encrypted backup (minimum 12 characters). Keep it safe; it cannot be recovered.');if(password===null)return;if(password.length<12)throw new Error('Use a backup password of at least 12 characters.');const confirmPassword=prompt('Re-enter the backup password.');if(confirmPassword===null)return;if(password!==confirmPassword)throw new Error('Passwords do not match.');await backupAll(password);alert('Encrypted all-company backup downloaded. Keep the password separately; it cannot be reset.');}catch(error){alert('Backup failed: '+error.message);}});
    section.querySelector('#companyRestoreAll').addEventListener('change',async event=>{
      const file=event.target.files?.[0]; if(!file)return;
      try{
        if(file.size>16*1024*1024)throw new Error('Backup file exceeds 16 MB.');
        let p=JSON.parse(await file.text());
        if(p?.format==='freekaam-encrypted-all-companies-backup'){
          if(p.version!==1||p.algorithm!=='AES-256-GCM'||p.kdf!=='PBKDF2-SHA256'||p.iterations!==BACKUP_ITERATIONS||typeof p.salt!=='string'||typeof p.iv!=='string'||typeof p.ciphertext!=='string')throw new Error('Unsupported encrypted backup format.');
          const password=prompt('Enter the password used when this backup was created.');if(password===null){event.target.value='';return;}
          try{const key=await deriveBackupKey(password,base64ToBytes(p.salt));const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:base64ToBytes(p.iv)},key,base64ToBytes(p.ciphertext));p=JSON.parse(new TextDecoder().decode(clear));}
          catch{throw new Error('Wrong password or damaged backup. No company data was changed.');}
        }
        if(p?.format!=='freekaam-all-companies-backup'||p.version!==1||!p.registry||p.registry.version!==1||!Array.isArray(p.registry.companies)||p.registry.companies.length<1||p.registry.companies.length>100||!p.data||typeof p.data!=='object'||Array.isArray(p.data))throw new Error('Unsupported or empty all-companies backup.');
        const allowed=new Set(DATA_KEYS),ids=new Set();
        for(const c of p.registry.companies){
          if(!c||typeof c.id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(c.id)||ids.has(c.id)||typeof c.name!=='string'||!c.name.trim()||c.name.length>120||!p.data[c.id]||typeof p.data[c.id]!=='object'||Array.isArray(p.data[c.id])||Object.keys(p.data[c.id]).some(k=>!allowed.has(k)))throw new Error('Backup contains an invalid or duplicate company/data section.');
          for(const field of ['mailingName','address','city','state','stateCode','pin','country','mobile','email','gstin','pan','financialYear','booksFrom']){
            if(c[field]!==undefined&&(typeof c[field]!=='string'||c[field].length>500))throw new Error('Backup contains invalid company profile details ('+field+').');
          }
          for(const field of ['maintainAccounts','inventory']){
            if(c[field]!==undefined&&typeof c[field]!=='boolean')throw new Error('Backup contains an invalid company setting ('+field+').');
          }
          if(DATA_KEYS.some(key=>!Object.prototype.hasOwnProperty.call(p.data[c.id],key)))throw new Error('Backup is incomplete: a company data section is missing. No data was changed.');
          ids.add(c.id);
        }
        if(Object.keys(p.data).some(id=>!ids.has(id)))throw new Error('Backup contains data for an unknown company.');
        const restoreEntries=[];
        for(const c of p.registry.companies)for(const key of DATA_KEYS){
          const storageKey='freekaam.company.'+c.id+'.'+key,value=p.data[c.id][key];
          let serialized=null;
          if(value!==null){serialized=JSON.stringify(value);if(typeof serialized!=='string')throw new Error('Backup contains data that cannot be restored ('+key+').');}
          restoreEntries.push({storageKey,value:serialized});
        }
        const registryJson=JSON.stringify(p.registry),nextActiveId=p.registry.companies[0].id;
        const estimatedBytes=restoreEntries.reduce((n,x)=>n+(x.value?.length||0)*2,registryJson.length*2+nextActiveId.length*2);
        if(estimatedBytes>12*1024*1024)throw new Error('Backup is too large for a safe browser restore. Keep the JSON backup and use a browser profile with sufficient storage.');
        if(!confirm('Restore '+p.registry.companies.length+' company profile(s)? This will REPLACE matching company records on this device. Export your current all-company backup first.')){event.target.value='';return;}
        const touchedKeys=[...restoreEntries.map(x=>x.storageKey),REGISTRY_KEY,ACTIVE_KEY],before=new Map(touchedKeys.map(key=>[key,rawGet.call(localStorage,key)]));
        try{
          for(const entry of restoreEntries){if(entry.value===null)rawRemove.call(localStorage,entry.storageKey);else rawSet.call(localStorage,entry.storageKey,entry.value);}
          rawSet.call(localStorage,REGISTRY_KEY,registryJson);
          rawSet.call(localStorage,ACTIVE_KEY,nextActiveId);
        }catch(writeError){
          let rollbackError=null;
          for(const key of touchedKeys){try{rawRemove.call(localStorage,key);}catch(error){rollbackError=error;}}
          for(const [key,value] of before){if(value===null)continue;try{rawSet.call(localStorage,key,value);}catch(error){rollbackError=error;}}
          registry=safeParse(rawGet.call(localStorage,REGISTRY_KEY),registry);
          activeId=rawGet.call(localStorage,ACTIVE_KEY)||activeId;
          throw new Error('Restore failed; previous company data '+(rollbackError?'could not be fully restored: '+rollbackError.message:'was restored')+'. '+writeError.message);
        }
        registry=p.registry;activeId=nextActiveId;
        alert('All company data restored. FreeKaam will now open the first company.'); location.reload();
      }catch(error){alert('Restore failed: '+error.message);}
      event.target.value='';
    });
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
  window.FreeKaamCompanies={getCompanies:()=>registry.companies.map(c=>({...c})),getCurrentCompany:()=>({...registry.companies.find(c=>c.id===activeId)})};
})();