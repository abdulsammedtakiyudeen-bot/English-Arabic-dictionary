(() => {
  'use strict';

  const INSTALLED_KEY = 'ald_pwa_installed_v3';
  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true;

  const writeFlag = key => {
    try { localStorage.setItem(key, '1'); } catch {}
  };

  // Remove the older inline banner on learn.html so visitors see one prompt only.
  const removeLegacyBanner = () => {
    document.getElementById('ald-install-bar')?.remove();
  };
  removeLegacyBanner();

  if (isStandalone()) {
    writeFlag(INSTALLED_KEY);
    return;
  }

  let deferredPrompt = null;
  let banner = null;
  let help = null;

  function hideBanner(installed = false) {
    if (installed) writeFlag(INSTALLED_KEY);
    if (banner) banner.hidden = true;
    document.body.classList.remove('has-install-banner');
  }

  function showInstallHelp() {
    if (!help) return;
    const ua = navigator.userAgent;
    const isiOS = /iphone|ipad|ipod/i.test(ua);
    const isAndroid = /android/i.test(ua);
    if (isiOS) {
      help.textContent = 'To install on iPhone or iPad: open this page in Safari, tap Share, choose “Add to Home Screen”, then confirm.';
    } else if (isAndroid) {
      help.textContent = 'To install on Android: open your browser menu (⋮), then choose “Install app” or “Add to Home screen”. If you do not see the option, try Chrome and make sure the page has finished loading.';
    } else {
      help.textContent = 'To install: open your browser menu and choose “Install app” or “Add to Home screen”, if your browser offers that option.';
    }
    help.classList.add('is-open');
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
          <span>Keep learning with a quicker, app-like experience.</span>
        </div>
        <button class="ald-install-button" id="aldInstallAction" type="button">↓ Install App</button>
        <button class="ald-install-close" id="aldInstallClose" type="button" aria-label="Hide installation banner">×</button>
      </div>
      <div class="ald-install-help" id="aldInstallHelp" role="status" aria-live="polite"></div>`;
    document.body.prepend(banner);
    help = banner.querySelector('#aldInstallHelp');
    document.body.classList.add('has-install-banner');

    banner.querySelector('#aldInstallClose').addEventListener('click', () => hideBanner(false));
    banner.querySelector('#aldInstallAction').addEventListener('click', async () => {
      if (!deferredPrompt) {
        showInstallHelp();
        return;
      }
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (!choice || choice.outcome !== 'accepted') showInstallHelp();
        // Do not mark as installed here. The appinstalled event or standalone
        // display-mode check is the confirmation that installation completed.
      } catch {
        showInstallHelp();
      }
    });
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
