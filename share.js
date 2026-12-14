/* One-tap, privacy-respecting referral sharing for FreeKaam. */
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

  function track(name, method) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, { method, campaign: 'first-20-users' });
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
          track('referral_share_success', 'native_share');
        } catch (error) {
          if (error && error.name === 'AbortError') {
            announce('Sharing cancelled.');
          } else {
            const copied = await copyLink();
            announce(copied ? 'FreeKaam link copied. Send it to a shopkeeper or freelancer.' : 'Could not open sharing. Please copy the website link.');
            if (copied) track('referral_share_success', 'copy_fallback');
          }
        }
      } else {
        const copied = await copyLink();
        announce(copied ? 'FreeKaam link copied. Send it to a shopkeeper or freelancer.' : 'Could not copy automatically. Please copy https://freekaam.onrender.com/');
        if (copied) track('referral_share_success', 'copy_link');
      }
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  });
})();
