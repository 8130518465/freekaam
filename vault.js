/* FreeKaam encrypted local-data vault and application gate. */
(() => {
  'use strict';

  const cryptoVault = window.FreeKaamVaultCrypto;
  const storage = window.localStorage;
  const native = {
    getItem: Storage.prototype.getItem,
    setItem: Storage.prototype.setItem,
    removeItem: Storage.prototype.removeItem,
    key: Storage.prototype.key
  };
  const META_KEY = cryptoVault.META_KEY;
  const PREFIX = cryptoVault.PREFIX;
  const APP_SCRIPTS = [
    './date-utils.js',
    './csv-export.js',
    './india-locations.js',
    './company-manager.js',
    './app.js',
    './costing.js',
    './accounting.js',
    './vendor/qrcode.min.js',
    './einvoice.js'
  ];

  let vaultKey = null;
  let adapterInstalled = false;
  let appLoaded = false;
  let overlay = null;
  let idleTimer = null;
  let hiddenAt = 0;
  let currentMeta = null;

  const rawGet = key => native.getItem.call(storage, key);
  const rawSet = (key, value) => native.setItem.call(storage, key, value);
  const clearVaultKey = () => { if (Array.isArray(vaultKey)) vaultKey.fill(0); vaultKey = null; };

  function storageKeys() {
    const keys = [];
    for (let i = 0; i < storage.length; i++) {
      const name = native.key.call(storage, i);
      if (name !== null && name !== META_KEY) keys.push(name);
    }
    return keys;
  }

  function passwordIsStrong(password) {
    return password.length >= 12 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /[0-9]/.test(password) &&
      /[^A-Za-z0-9]/.test(password);
  }

  function createOverlay() {
    if (overlay) return overlay;
    const style = document.createElement('style');
    style.textContent = [
      '.fk-vault-overlay{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:22px;background:radial-gradient(circle at 15% 10%,#1c3655 0,#101b2b 42%,#09111d 100%);font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#edf4ff}',
      '.fk-vault-card{width:min(100%,470px);padding:clamp(24px,5vw,38px);border:1px solid #314863;border-radius:22px;background:#101f31;box-shadow:0 26px 80px #0009}',
      '.fk-vault-brand{font-size:12px;letter-spacing:.18em;font-weight:900;color:#c7f36b;text-transform:uppercase}',
      '.fk-vault-card h1{font-size:clamp(27px,5vw,34px);line-height:1.12;margin:12px 0 10px;color:#fff}',
      '.fk-vault-lead{color:#bdcada;line-height:1.55;font-size:14px}',
      '.fk-vault-form{display:grid;gap:12px;margin-top:22px}',
      '.fk-vault-form label{display:grid;gap:7px;font-weight:700;font-size:13px;color:#e5edf6}',
      '.fk-vault-form input{width:100%;min-height:48px;border:1px solid #536982;border-radius:10px;background:#091523;color:#fff;padding:12px 14px;font-size:16px;outline:none}',
      '.fk-vault-form input:focus{border-color:#c7f36b;box-shadow:0 0 0 3px #c7f36b22}',
      '.fk-vault-submit{min-height:48px;border:0;border-radius:10px;background:#c7f36b;color:#16210d;font-size:15px;font-weight:900;cursor:pointer;margin-top:4px}',
      '.fk-vault-submit:disabled{opacity:.6;cursor:wait}',
      '.fk-vault-error{min-height:20px;color:#ffb7a9;font-size:13px;line-height:1.45}',
      '.fk-vault-warning{margin-top:18px;padding:13px 14px;border:1px solid #735e36;border-radius:12px;background:#44351f55;color:#f1d8a7;font-size:12px;line-height:1.5}',
      '.fk-vault-security{margin-top:14px;color:#91a6bd;font-size:11px;line-height:1.5}',
      '.fk-vault-lock{position:fixed;right:14px;top:14px;z-index:9999;border:1px solid #506780;border-radius:999px;background:#101f31;color:#f1f6fc;padding:9px 14px;font:700 12px system-ui;box-shadow:0 5px 18px #0004;cursor:pointer}',
      '.fk-vault-lock:hover{border-color:#c7f36b}',
      '@media(max-width:520px){.fk-vault-card{padding:24px 20px}.fk-vault-lock{top:8px;right:8px;padding:8px 11px}}'
    ].join('');
    document.head.appendChild(style);
    overlay = document.createElement('div');
    overlay.className = 'fk-vault-overlay';
    overlay.id = 'freeKaamVaultGate';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'fkVaultHeading');
    document.body.appendChild(overlay);
    return overlay;
  }

  function showGate(mode, errorText = '', statusText = '') {
    const node = createOverlay();
    const setup = mode === 'setup';
    const heading = setup ? 'Protect your business data' : 'Unlock your business data';
    const intro = setup
      ? 'Create a master password for this device. Your existing FreeKaam records will be encrypted in this browser before the app opens.'
      : 'Enter your FreeKaam vault password to decrypt your business records on this device.';
    const confirmField = setup
      ? '<label>Confirm master password<input id="fkVaultConfirm" type="password" autocomplete="new-password" minlength="12" maxlength="256" required></label>'
      : '';
    const warning = setup
      ? '<div class="fk-vault-warning"><strong>Important:</strong> This password cannot be reset. If you forget it, FreeKaam cannot decrypt this device records. Export a password-encrypted backup and store both passwords safely.</div>'
      : '<div class="fk-vault-warning"><strong>Keep your password safe.</strong> FreeKaam does not upload this password or your business records to a server. A forgotten password cannot be recovered.</div>';
    node.innerHTML =
      '<section class="fk-vault-card">' +
      '<div class="fk-vault-brand">FreeKaam · Private local vault</div>' +
      '<h1 id="fkVaultHeading">' + heading + '</h1>' +
      '<p class="fk-vault-lead">' + intro + '</p>' +
      '<form class="fk-vault-form" id="fkVaultForm">' +
      '<label>' + (setup ? 'Create master password' : 'Master password') +
      '<input id="fkVaultPassword" type="password" autocomplete="' + (setup ? 'new-password' : 'current-password') + '" minlength="' + (setup ? '12' : '1') + '" maxlength="256" required></label>' +
      confirmField +
      '<button class="fk-vault-submit" id="fkVaultSubmit" type="submit">' + (setup ? 'Create vault and encrypt data' : 'Unlock FreeKaam') + '</button>' +
      '<div class="fk-vault-error" id="fkVaultError" role="alert"></div>' +
      '<div class="fk-vault-error" id="fkVaultStatus" aria-live="polite"></div>' +
      '</form>' + warning +
      '<p class="fk-vault-security">AES-256-GCM encryption · PBKDF2-HMAC-SHA256 · 310,000 iterations · Data remains on this device.</p>' +
      '</section>';
    node.querySelector('#fkVaultError').textContent = errorText;
    node.querySelector('#fkVaultStatus').textContent = statusText;

    const form = node.querySelector('#fkVaultForm');
    const input = node.querySelector('#fkVaultPassword');
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (form.dataset.busy === '1') return;
      form.dataset.busy = '1';
      const button = node.querySelector('#fkVaultSubmit');
      button.disabled = true;
      node.querySelector('#fkVaultError').textContent = '';
      node.querySelector('#fkVaultStatus').textContent = setup ? 'Preparing encrypted vault…' : 'Checking password…';
      window.setTimeout(async () => {
        try {
          if (setup) {
            const password = input.value;
            const confirm = node.querySelector('#fkVaultConfirm').value;
            if (!passwordIsStrong(password)) throw new Error('Use at least 12 characters with uppercase and lowercase letters, a number and a symbol.');
            if (password !== confirm) throw new Error('The two passwords do not match.');
            const created = cryptoVault.createMetadata(password);
            currentMeta = created.meta;
            vaultKey = created.keyBits;
            rawSet(META_KEY, JSON.stringify(currentMeta));
            await finishMigration();
          } else {
            const metaRaw = rawGet(META_KEY);
            if (!metaRaw) throw new Error('Vault settings are missing. Do not clear browser data; contact support before changing anything.');
            const meta = JSON.parse(metaRaw);
            const keyBits = cryptoVault.unlock(input.value, meta);
            currentMeta = meta;
            vaultKey = keyBits;
            await finishMigration();
          }
          installAdapter();
          node.remove();
          overlay = null;
          await loadApplication();
        } catch (error) {
          clearVaultKey();
          // If the first migration already wrote its verifier, never create a new
          // salt/key on retry. Resume the existing migration using the same password.
          if (setup) {
            try {
              const persisted = JSON.parse(rawGet(META_KEY) || 'null');
              if (persisted?.state === 'migrating') {
                node.remove();
                overlay = null;
                showGate(
                  'unlock',
                  error?.message || 'The first-time migration was interrupted.',
                  'Migration is paused. Free up device space, then enter the same master password to resume. Do not clear site data.'
                );
                return;
              }
            } catch {}
          }
          node.querySelector('#fkVaultError').textContent = error?.message || 'Vault operation failed.';
          node.querySelector('#fkVaultStatus').textContent =
            error?.name === 'QuotaExceededError'
              ? 'Browser storage is full. Free up device storage and retry with the same password. Do not clear FreeKaam site data.'
              : '';
          button.disabled = false;
          form.dataset.busy = '0';
          input.value = '';
          if (setup) node.querySelector('#fkVaultConfirm').value = '';
          input.focus();
        }
      }, 20);
    });
    input.focus();
  }

  async function finishMigration() {
    if (!vaultKey || !currentMeta) throw new Error('Vault key is unavailable.');
    currentMeta.state = 'migrating';
    rawSet(META_KEY, JSON.stringify(currentMeta));
    const keys = storageKeys();
    for (const name of keys) {
      const raw = rawGet(name);
      if (raw === null) continue;
      if (raw.startsWith(PREFIX)) {
        cryptoVault.decrypt(vaultKey, raw, name);
      } else {
        rawSet(name, cryptoVault.encrypt(vaultKey, raw, name));
      }
    }
    currentMeta.state = 'ready';
    rawSet(META_KEY, JSON.stringify(currentMeta));
  }

  function installAdapter() {
    if (adapterInstalled) return;
    cryptoVault.installStorageAdapter(storage, Storage, () => vaultKey);
    adapterInstalled = true;
  }

  function loadScript(path) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = path;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load ' + path + '. Check your connection and refresh the page.'));
      document.body.appendChild(script);
    });
  }

  async function loadApplication() {
    if (appLoaded) return;
    try {
      for (const path of APP_SCRIPTS) await loadScript(path);
      appLoaded = true;
      addLockButton();
      resetIdleTimer();
      document.addEventListener('pointerdown', resetIdleTimer, { passive: true });
      document.addEventListener('keydown', resetIdleTimer, { passive: true });
      document.addEventListener('touchstart', resetIdleTimer, { passive: true });
      document.addEventListener('visibilitychange', handleVisibility);
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(registration => registration.update().catch(() => {})).catch(() => {});
    } catch (error) {
      clearVaultKey();
      showGate('unlock', error.message);
    }
  }

  function addLockButton() {
    if (document.getElementById('fkVaultLockNow')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'fkVaultLockNow';
    button.className = 'fk-vault-lock';
    button.textContent = '🔒 Lock data';
    button.title = 'Lock encrypted FreeKaam data on this device';
    button.addEventListener('click', lockVault);
    document.body.appendChild(button);
  }

  function resetIdleTimer() {
    if (!vaultKey) return;
    if (idleTimer) window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(lockVault, 10 * 60 * 1000);
  }

  function handleVisibility() {
    if (document.hidden) {
      hiddenAt = Date.now();
      return;
    }
    if (hiddenAt && Date.now() - hiddenAt >= 5 * 60 * 1000) {
      lockVault();
    } else {
      resetIdleTimer();
    }
    hiddenAt = 0;
  }

  function lockVault() {
    if (!vaultKey) return;
    if (idleTimer) window.clearTimeout(idleTimer);
    idleTimer = null;
    clearVaultKey();
    // Drop decrypted records from the DOM and JS heap, then restart at the unlock gate.
    window.location.reload();
  }

  function start() {
    const metaRaw = rawGet(META_KEY);
    if (!metaRaw) {
      const keys = storageKeys();
      const hasEncrypted = keys.some(name => (rawGet(name) || '').startsWith(PREFIX));
      if (hasEncrypted) {
        showGate('blocked', 'Encrypted records were found without their vault settings. Do not reset, clear or reinstall this browser data. Contact support for recovery guidance.');
        overlay.querySelector('#fkVaultForm').remove();
        return;
      }
      showGate('setup');
      return;
    }
    try {
      const meta = JSON.parse(metaRaw);
      if (!meta || !['ready', 'migrating'].includes(meta.state)) throw new Error('The vault metadata is damaged or unsupported. Do not clear browser data.');
      showGate('unlock');
    } catch (error) {
      showGate('blocked', error.message);
      overlay.querySelector('#fkVaultForm').remove();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
