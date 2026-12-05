(() => {
  'use strict';
  const lifetimePanel = document.getElementById('lifetimePromo');
  const adSlots = [...document.querySelectorAll('.ad-slot')];
  if (!lifetimePanel) return;

  function setAdVisibility(isPremium) {
    // Preserve the existing ad-placeholder visibility behaviour.
    adSlots.forEach(slot => { slot.hidden = Boolean(isPremium); });
  }

  // Guests and free members can see Lifetime Access. The Support panel is
  // deliberately outside this check, so it remains visible to every member.
  lifetimePanel.hidden = false;
  setAdVisibility(false);

  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_PUBLISHABLE_KEY) return;

  try {
    const client = window.supabase.createClient(
      window.SUPABASE_URL,
      window.SUPABASE_PUBLISHABLE_KEY,
      { auth: { storage: window.localStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
    );

    async function updatePromotion() {
      const { data: { user }, error: authError } = await client.auth.getUser();
      if (authError || !user) {
        lifetimePanel.hidden = false;
        setAdVisibility(false);
        return;
      }

      const { data: profile, error } = await client
        .from('profiles')
        .select('membership,premium_until,premium_lifetime')
        .eq('id', user.id)
        .maybeSingle();

      if (error || !profile) {
        // If membership cannot be confirmed, avoid showing a purchase prompt.
        lifetimePanel.hidden = true;
        return;
      }

      const membership = String(profile.membership || 'free').toLowerCase();
      const expiry = profile.premium_until ? new Date(profile.premium_until) : null;
      const activePremium = membership === 'premium' && (
        profile.premium_lifetime === true ||
        (expiry && !Number.isNaN(expiry.getTime()) && expiry.getTime() > Date.now())
      );

      lifetimePanel.hidden = Boolean(activePremium);
      setAdVisibility(Boolean(activePremium));
    }

    updatePromotion().catch(() => {
      // Keep the support panel available; hide purchase prompt if status is unknown.
      lifetimePanel.hidden = true;
    });
  } catch {
    lifetimePanel.hidden = true;
  }
})();
