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

 
/* One-tap referral sharing integration */
(() => {
  'use strict';
  const button = document.getElementById('shareFreeKaam');
  const status = document.getElementById('shareStatus');
  if (!button || !status) return;

  const shareUrl = 'https://freekaam.onrender.com/?utm_source=freekaam&utm_medium=referral&utm_campaign=first-20-users&utm_content=homepage-share-button';
  const shareData = {
    title: 'FreeKaam — free business tools',
    text: 'Free tools for GST, invoices, product costing, cashbook, stock and salary. No signup or subscription.',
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
