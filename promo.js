(() => {
  'use strict';

  const section = document.getElementById('premiumPromo');
  const lifetimeCard = document.getElementById('lifetimeAccessCard');
  const adSlots = [...document.querySelectorAll('.ad-slot')];
  if (!section || !lifetimeCard) return;

  section.hidden = false;
  lifetimeCard.hidden = false;

  function setAdVisibility(isPremium) {
    adSlots.forEach(slot => { slot.hidden = Boolean(isPremium); });
  }

  function showFreeState() {
    lifetimeCard.hidden = false;
    setAdVisibility(false);
  }

  async function updateMembership(client) {
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) {
      // Do not display a purchase offer when membership could not be verified.
      lifetimeCard.hidden = true;
      setAdVisibility(false);
      return;
    }
    if (!authData?.user) {
      showFreeState();
      return;
    }

    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('membership,premium_until,premium_lifetime')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      lifetimeCard.hidden = true;
      setAdVisibility(false);
      return;
    }

    const membership = String(profile.membership || 'free').toLowerCase();
    const expiry = profile.premium_until ? new Date(profile.premium_until) : null;
    const activePremium = membership === 'premium' && (
      profile.premium_lifetime === true ||
      (expiry && !Number.isNaN(expiry.getTime()) && expiry.getTime() > Date.now())
    );

    lifetimeCard.hidden = Boolean(activePremium);
    setAdVisibility(Boolean(activePremium));
  }

  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_PUBLISHABLE_KEY) {
    showFreeState();
    return;
  }

  try {
    const client = window.supabase.createClient(
      window.SUPABASE_URL,
      window.SUPABASE_PUBLISHABLE_KEY,
      { auth: { storage: window.localStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
    );

    updateMembership(client).catch(() => {
      lifetimeCard.hidden = true;
      setAdVisibility(false);
    });
    client.auth.onAuthStateChange(() => {
      updateMembership(client).catch(() => {
        lifetimeCard.hidden = true;
        setAdVisibility(false);
      });
    });
  } catch {
    lifetimeCard.hidden = true;
    setAdVisibility(false);
  }
})();
