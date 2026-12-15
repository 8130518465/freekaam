(() => {
  'use strict';
  const MEASUREMENT_ID = 'G-HG41FD4J1T';
  const CONSENT_KEY = 'freekaam_analytics_consent_v1';
  let loaded = false;
  let activeTool = null;
  let interacted = false;
  let lastToolEventAt = 0;
  let initialToolTracked = false;

  const pageTool = (() => {
    const path = location.pathname.toLowerCase();
    if (path.includes('gst-calculator')) return 'gst_calculator';
    if (path.includes('invoice-maker')) return 'invoice_maker';
    if (path.includes('product-cost')) return 'product_cost_calculator';
    if (path.includes('cashbook')) return 'cashbook';
    if (path.includes('salary-calculator')) return 'salary_calculator';
    if (path.includes('stock-register')) return 'stock_register';
    if (path.includes('accounting-tools')) return 'accounting_tools';
    return null;
  })();

  function consentValue() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (_) { return null; }
  }
  function saveConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (_) {}
  }
  function send(name, params = {}) {
    if (!loaded || typeof window.gtag !== 'function') return;
    window.gtag('event', name, { ...params, page_path: location.pathname });
  }
  function trackInitialTool() {
    if (!loaded || initialToolTracked) return;
    initialToolTracked = true;
    if (pageTool) {
      activeTool = pageTool;
      send('tool_landing_page_view', { tool_name: pageTool });
      return;
    }
    const panel = document.querySelector('.panel.active');
    if (panel) {
      activeTool = toolName(panel);
      send('tool_open', { tool_name: activeTool, entry_point: 'default_panel' });
      lastToolEventAt = Date.now();
    }
  }

  function startAnalytics() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, {
      send_page_view: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
    document.head.appendChild(script);
    trackInitialTool();
  }

  function getBanner() {
    let banner = document.getElementById('freekaam-analytics-consent');
    if (banner) return banner;
    const style = document.createElement('style');
    style.textContent = `
      #freekaam-analytics-consent{position:fixed;z-index:99999;left:16px;right:16px;bottom:16px;max-width:760px;margin:auto;padding:16px;background:#101a2c;color:#f8fafc;border:1px solid #34445f;border-radius:14px;box-shadow:0 12px 40px #0005;font:14px/1.5 system-ui,sans-serif}
      #freekaam-analytics-consent p{margin:0 0 12px;color:#dbe4f0}
      #freekaam-analytics-consent strong{color:#fff}
      #freekaam-analytics-consent .fk-consent-actions{display:flex;gap:8px;flex-wrap:wrap}
      #freekaam-analytics-consent button{border:1px solid #60718d;border-radius:9px;padding:9px 14px;font-weight:650;cursor:pointer}
      #freekaam-analytics-consent .fk-accept{background:#d9f99d;color:#17230b;border-color:#d9f99d}
      #freekaam-analytics-consent .fk-reject{background:transparent;color:#fff}
      #freekaam-analytics-settings{background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;padding:0}
      @media(max-width:480px){#freekaam-analytics-consent{left:10px;right:10px;bottom:10px}}
    `;
    document.head.appendChild(style);
    banner = document.createElement('section');
    banner.id = 'freekaam-analytics-consent';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Analytics preferences');
    banner.setAttribute('aria-live', 'polite');
    banner.innerHTML = '<p><strong>Help improve FreeKaam?</strong> Allow privacy-conscious Google Analytics to measure page visits and which tools are used. We do not send invoice details, names, phone numbers, GSTINs, amounts or other form entries to analytics. Analytics stays off unless you choose Accept.</p><div class="fk-consent-actions"><button type="button" class="fk-accept">Accept analytics</button><button type="button" class="fk-reject">Reject analytics</button></div>';
    banner.querySelector('.fk-accept').addEventListener('click', () => {
      saveConsent('accepted');
      banner.remove();
      startAnalytics();
    });
    banner.querySelector('.fk-reject').addEventListener('click', () => {
      saveConsent('rejected');
      banner.remove();
    });
    document.body.appendChild(banner);
    return banner;
  }
  function showConsent() {
    getBanner();
  }
  function settingsLink() {
    const footer = document.querySelector('footer');
    if (!footer || document.getElementById('freekaam-analytics-settings')) return;
    const link = document.createElement('button');
    link.id = 'freekaam-analytics-settings';
    link.type = 'button';
    link.textContent = 'Analytics / privacy settings';
    link.addEventListener('click', () => {
      const existing = document.getElementById('freekaam-analytics-consent');
      if (existing) existing.remove();
      showConsent();
    });
    footer.appendChild(document.createTextNode(' · '));
    footer.appendChild(link);
  }
  function toolName(panel) {
    if (!panel) return pageTool || 'unknown';
    const names = {
      gst: 'gst_calculator', invoice: 'invoice_maker', salary: 'salary_calculator',
      costing: 'product_cost_calculator', ledger: 'cashbook', operations: 'stock_register',
      accounting: 'accounting_tools', reports: 'business_reports', templates: 'excel_toolkit',
      purchase: 'purchase_invoice'
    };
    return names[panel.id] || panel.id || 'unknown';
  }
  function markTool(tool, eventName, extra = {}) {
    if (!tool || tool === 'unknown') return;
    activeTool = tool;
    if (eventName === 'tool_interaction' || eventName === 'tool_action') interacted = true;
    send(eventName, { tool_name: tool, ...extra });
    lastToolEventAt = Date.now();
  }

  document.addEventListener('click', event => {
    const tab = event.target.closest && event.target.closest('.tab[data-tab]');
    if (tab) {
      const panel = document.getElementById(tab.dataset.tab);
      markTool(toolName(panel), 'tool_open', { entry_point: 'main_tab' });
      interacted = false;
      return;
    }
    const growthCta = event.target.closest && event.target.closest('[data-growth-cta]');
    if (growthCta) {
      send('growth_landing_cta_click', {
        cta_name: growthCta.getAttribute('data-growth-cta') || 'unknown',
        campaign: new URLSearchParams(location.search).get('utm_campaign') || 'direct'
      });
    }
    const cta = event.target.closest && event.target.closest('a[href*="#"]');
    if (cta && pageTool) {
      send('tool_cta_click', { tool_name: pageTool, cta_target: cta.getAttribute('href') || '' });
    }
    const button = event.target.closest && event.target.closest('button');
    if (button && button.id === 'shareFreeKaam') {
      send('referral_share_click', {
        share_method: typeof navigator.share === 'function' ? 'native_share' : 'copy_link'
      });
    }
    if (button) {
      const panel = button.closest && button.closest('.panel');
      const tool = panel ? toolName(panel) : pageTool;
      if (tool && button.id) markTool(tool, 'tool_action', { action_name: button.id });
    }
  }, true);

  document.addEventListener('input', event => {
    const panel = event.target.closest && event.target.closest('.panel');
    if (!panel) return;
    const tool = toolName(panel);
    if (tool === 'gst_calculator' || tool === 'salary_calculator' || tool === 'product_cost_calculator') {
      if (!interacted) markTool(tool, 'tool_interaction', { interaction_type: 'input' });
    } else if (!interacted) {
      markTool(tool, 'tool_interaction', { interaction_type: 'input' });
    }
  }, true);
  document.addEventListener('change', event => {
    const panel = event.target.closest && event.target.closest('.panel');
    if (panel && !interacted) markTool(toolName(panel), 'tool_interaction', { interaction_type: 'change' });
  }, true);

  window.addEventListener('pagehide', () => {
    if (activeTool) send('tool_exit', { tool_name: activeTool, interacted });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && activeTool && Date.now() - lastToolEventAt > 1000) {
      send('tool_exit', { tool_name: activeTool, interacted });
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    settingsLink();
    const saved = consentValue();
    if (saved === 'accepted') startAnalytics();
    else if (saved !== 'rejected') showConsent();
  });
  if (document.readyState !== 'loading') {
    settingsLink();
    const saved = consentValue();
    if (saved === 'accepted') startAnalytics();
    else if (saved !== 'rejected') showConsent();
  }
})();
