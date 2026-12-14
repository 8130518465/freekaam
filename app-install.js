/* Add the native browser PWA install prompt when the browser supports it. */
(() => {
  'use strict';
  let deferredPrompt = null;
  let installButton = null;

  function addButton() {
    if (installButton || window.matchMedia('(display-mode: standalone)').matches) return;
    installButton = document.createElement('button');
    installButton.type = 'button';
    installButton.id = 'freeKaamInstallApp';
    installButton.textContent = '⬇ Install FreeKaam';
    installButton.setAttribute('aria-label', 'Install FreeKaam on this device');
    installButton.style.cssText = [
      'position:fixed',
      'right:14px',
      'bottom:14px',
      'z-index:9998',
      'min-height:46px',
      'padding:11px 16px',
      'border:1px solid #a9df52',
      'border-radius:999px',
      'background:#c7f36b',
      'color:#16210d',
      'font:800 13px system-ui,sans-serif',
      'box-shadow:0 8px 24px #0004',
      'cursor:pointer'
    ].join(';');
    installButton.addEventListener('click', async () => {
      if (!deferredPrompt) {
        window.location.href = './download.html';
        return;
      }
      installButton.disabled = true;
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') installButton.remove();
      } catch {
        window.location.href = './download.html';
      } finally {
        deferredPrompt = null;
        if (installButton?.isConnected) installButton.disabled = false;
      }
    });
    document.body.appendChild(installButton);
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    addButton();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installButton?.remove();
    installButton = null;
  });
})();
