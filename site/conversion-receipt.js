// Embedded only in the receipt document. The portal supplies a server-confirmed event, never a URL.
export function startConversionReceipt(appendPaidCampaign) {
  const parentOrigin = 'https://app.ohmyho.st';
  const receiptUrl = 'https://ohmyho.st/analytics/conversion-receipt';
  const stream = 'G-C1PWJM238R';
  if (location.href !== receiptUrl || globalThis.parent === globalThis || document.referrer) return;
  const granted = () => {
    const cookies = document.cookie.split(';').map(part => part.trim());
    const single = name => {
      const prefix = name + '=';
      const matches = cookies.filter(part => part.startsWith(prefix));
      return matches.length === 1 ? matches[0].slice(prefix.length) : '';
    };
    const since = single('omh_ga_conversions_since');
    return single('omh_ga_conversions') === 'v1.granted' && /^\d{13}$/u.test(since) && Number(since) > 0 && Number(since) <= Date.now();
  };
  const reply = message => globalThis.parent.postMessage({ ...message, version: 1 }, parentOrigin);
  const receiptId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
  const approvedId = value => typeof value === 'string' && value.length === 36 && receiptId.test(value);
  function tag() { globalThis.dataLayer = globalThis.dataLayer || []; globalThis.dataLayer.push(arguments); }

  function campaignConfig(campaign) {
    const fields = {
      utm_source: 'campaign_source', utm_medium: 'campaign_medium', utm_campaign: 'campaign_name',
      utm_id: 'campaign_id', utm_content: 'campaign_content', utm_term: 'campaign_term',
    };
    const raw = new globalThis.URLSearchParams(), safe = new globalThis.URLSearchParams();
    for (const key of Object.keys(fields)) {
      const value = campaign?.[key];
      if (typeof value === 'string' && value.length <= 64) raw.set(key, value);
    }
    appendPaidCampaign(raw, safe);
    return Object.fromEntries(Array.from(safe, ([key, value]) => [fields[key], value]));
  }

  function cohortFields(message, signupCampaign) {
    const raw = new globalThis.URLSearchParams(), safe = new globalThis.URLSearchParams();
    const creative = signupCampaign.campaign_content ?? message.acquisition_creative;
    const context = signupCampaign.campaign_term ?? message.acquisition_context;
    if (typeof creative === 'string' && creative.length <= 64) raw.set('utm_content', creative);
    if (typeof context === 'string' && context.length <= 64) raw.set('utm_term', context);
    appendPaidCampaign(raw, safe, 'cohort');
    const fields = {};
    if (safe.has('utm_content')) fields.acquisition_creative = safe.get('utm_content');
    if (safe.has('utm_term')) fields.acquisition_context = safe.get('utm_term');
    return fields;
  }

  function loadTag() {
    return new Promise(resolve => {
      const script = document.createElement('script');
      const finish = ok => { globalThis.clearTimeout(timer); resolve(ok); };
      const timer = setTimeout(() => { script.remove(); finish(false); }, 5000);
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.onload = () => finish(true);
      script.onerror = () => finish(false);
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + stream;
      document.head.appendChild(script);
    });
  }

  async function record(message) {
    if (!granted()) return 'no_consent';
    if (!navigator.locks) return 'unavailable';
    // Serialize tabs before claiming the receipt; sign_up has no GA transaction_id.
    return navigator.locks.request('omh_conversion_receipts_v1', async () => {
      if (!granted()) return 'no_consent';
      const key = 'omh_conversion_receipts_v1';
      const now = Date.now();
      const stored = Object.entries(JSON.parse(globalThis.localStorage.getItem(key) || '{}'));
      const ledger = Object.fromEntries(stored
        .filter(([id, expiry]) => approvedId(id) && Number.isFinite(expiry) && expiry > now));
      if (Object.keys(ledger).length !== stored.length) globalThis.localStorage.setItem(key, JSON.stringify(ledger));
      if (ledger[message.receipt_id]) return 'duplicate';
      if (!await loadTag()) return 'unavailable';
      if (!granted()) { globalThis['ga-disable-' + stream] = true; return 'no_consent'; }
      ledger[message.receipt_id] = now + 180 * 86400000;
      globalThis.localStorage.setItem(key, JSON.stringify(ledger));
      tag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      tag('js', new Date());
      const signupCampaign = message.event === 'sign_up' ? campaignConfig(message.campaign) : {};
      tag('config', stream, {
        send_page_view: false, page_location: receiptUrl, page_referrer: '', page_title: 'ohmyho.st',
        cookie_domain: 'ohmyho.st', cookie_expires: 15552000, allow_google_signals: false,
        allow_ad_personalization_signals: false, ...signupCampaign,
      });
      const fields = { send_to: stream, page_location: receiptUrl, page_referrer: '', page_title: 'ohmyho.st', ...cohortFields(message, signupCampaign) };
      if (message.event === 'purchase') Object.assign(fields, {
        transaction_id: message.receipt_id, value: message.value, currency: message.currency,
        items: [{ item_id: 'subscription', price: message.value, quantity: 1 }],
      });
      // Acknowledges local tag processing, not delivery to Google's servers.
      await new Promise(resolve => {
        const timer = setTimeout(resolve, 2000);
        tag('event', message.event, { ...fields, event_callback: () => { globalThis.clearTimeout(timer); resolve(); } });
      });
      return 'queued';
    });
  }

  let handled = false;
  globalThis.addEventListener('message', async event => {
    if (event.origin !== parentOrigin || event.source !== globalThis.parent || handled) return;
    const m = event.data;
    if (m?.type !== 'omh.conversion.record' || m.version !== 1 || !approvedId(m.receipt_id)) return;
    handled = true;
    const result = status => reply({ type: 'omh.conversion.result', receipt_id: m.receipt_id, status });
    if (m.event !== 'sign_up' && m.event !== 'purchase') return result('invalid');
    if (m.event === 'purchase' && typeof Intl.supportedValuesOf !== 'function') return result('unavailable');
    if (m.event === 'purchase' && (!Number.isFinite(m.value) || m.value <= 0 || m.value > Number.MAX_SAFE_INTEGER ||
        typeof m.currency !== 'string' || !Intl.supportedValuesOf('currency').includes(m.currency))) return result('invalid');
    try { result(await record(m)); } catch { result('unavailable'); }
  });
  reply({ type: 'omh.conversion.ready' });
}
