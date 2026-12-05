(() => {
  'use strict';

  const INSTALLED_KEY = 'ald_pwa_installed_v2';
  const DISMISSED_KEY = 'ald_install_bar_dismissed_v2';
  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true;

  const readFlag = key => {
    try { return localStorage.getItem(key) === '1'; } catch { return false; }
  };
  const writeFlag = key => {
    try { localStorage.setItem(key, '1'); } catch {}
  };

  if (isStandalone()) {
    writeFlag(INSTALLED_KEY);
    return;
  }
  if (readFlag(INSTALLED_KEY) || readFlag(DISMISSED_KEY)) return;

  let deferredPrompt = null;
  let banner, help;

  function hideBanner(installed = false) {
    if (installed) writeFlag(INSTALLED_KEY);
    if (banner) banner.hidden = true;
    document.body.classList.remove('has-install-banner');
  }

  function createBanner() {
    if (document.getElementById('aldInstallBanner')) return;
    banner = document.createElement('aside');
    banner.id = 'aldInstallBanner';
    banner.setAttribute('aria-label', 'Install Arabic Learning Dictionary');
    banner.innerHTML = `
      <div class="ald-install-inner">
        <span class="ald-install-logo" aria-hidden="true">بِ</span>
        <div class="ald-install-copy">
          <strong>Install Arabic Learning Dictionary</strong>
          <span>Enjoy a quicker, app-like learning experience.</span>
        </div>
        <button class="ald-install-button" id="aldInstallAction" type="button">↓ Install App</button>
        <button class="ald-install-close" id="aldInstallClose" type="button" aria-label="Dismiss installation banner">×</button>
      </div>
      <div class="ald-install-help" id="aldInstallHelp" role="status" aria-live="polite"></div>`;
    document.body.prepend(banner);
    help = banner.querySelector('#aldInstallHelp');
    document.body.classList.add('has-install-banner');

    banner.querySelector('#aldInstallClose').addEventListener('click', () => {
      writeFlag(DISMISSED_KEY);
      hideBanner(false);
    });

    banner.querySelector('#aldInstallAction').addEventListener('click', async () => {
      if (deferredPrompt) {
        try {
          deferredPrompt.prompt();
          const choice = await deferredPrompt.userChoice;
          if (choice && choice.outcome === 'accepted') {
            hideBanner(true);
          }
        } catch {
          showInstallHelp();
        } finally {
          deferredPrompt = null;
        }
      } else {
        showInstallHelp();
      }
    });
  }

  function showInstallHelp() {
    if (!help) return;
    const isiOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    help.textContent = isiOS
      ? 'To install: tap the Share button in Safari, choose “Add to Home Screen”, then confirm.'
      : 'To install: open your browser menu (⋮) and choose “Install app” or “Add to Home screen”. The exact wording depends on your browser.';
    help.classList.toggle('is-open');
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    const button = document.getElementById('aldInstallAction');
    if (button) button.textContent = '↓ Install App';
  });

  window.addEventListener('appinstalled', () => hideBanner(true));

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createBanner, { once: true });
  } else {
    createBanner();
  }
})();
