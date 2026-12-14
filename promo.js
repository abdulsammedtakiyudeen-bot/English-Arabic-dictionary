(() => {
  'use strict';
  const lifetimePanel = document.getElementById('lifetimePromo');
  const adSlots = [...document.querySelectorAll('.ad-slot')];
  const premiumNav = document.querySelector('a.nav-item[href="./premium.html"]');

  // Avoid briefly showing a purchase offer while membership is being checked.
  if (lifetimePanel) lifetimePanel.hidden = true;

  function setAdVisibility(isPremium) {
    adSlots.forEach(slot => { slot.hidden = Boolean(isPremium); });
  }

  function setPremiumNavigation(isPremium) {
    if (!premiumNav) return;
    premiumNav.hidden = Boolean(isPremium);
    if (isPremium) premiumNav.setAttribute('aria-hidden', 'true');
    else premiumNav.removeAttribute('aria-hidden');
  }

  function isActivePremium(profile) {
    if (!profile) return false;
    const membership = String(profile.membership || '').trim().toLowerCase();
    if (profile.premium_lifetime === true) return true;
    const expiry = profile.premium_until ? new Date(profile.premium_until) : null;
    return membership === 'premium' && Boolean(
      expiry && !Number.isNaN(expiry.getTime()) && expiry.getTime() > Date.now()
    );
  }

  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_PUBLISHABLE_KEY) {
    // If account status cannot be checked, do not display an upgrade offer.
    setPremiumNavigation(false);
    return;
  }

  try {
    const client = window.supabase.createClient(
      window.SUPABASE_URL,
      window.SUPABASE_PUBLISHABLE_KEY,
      { auth: { storage: window.localStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
    );

    async function updatePromotion() {
      const { data: { user }, error: authError } = await client.auth.getUser();
      if (authError) return; // Keep offer hidden if account status is uncertain.

      if (!user) {
        if (lifetimePanel) lifetimePanel.hidden = false;
        setPremiumNavigation(false);
        setAdVisibility(false);
        return;
      }

      const { data: profile, error } = await client
        .from('profiles')
        .select('membership,premium_until,premium_lifetime')
        .eq('id', user.id)
        .maybeSingle();

      if (error) return; // Fail closed: never show an upgrade offer on a failed check.

      const activePremium = isActivePremium(profile);
      if (lifetimePanel) lifetimePanel.hidden = activePremium;
      setPremiumNavigation(activePremium);
      setAdVisibility(activePremium);
    }

    updatePromotion().catch(() => {
      // Keep the purchase offer hidden until membership can be verified.
    });
  } catch {
    // Keep the purchase offer hidden if Supabase cannot initialise.
  }
})();
