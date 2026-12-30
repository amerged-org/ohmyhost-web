/* Shared, consent-gated analytics for the public website and Mintlify docs. */
export function startSiteAnalytics(appendPaidCampaign, creatorCampaign) {
  if (!['ohmyho.st', 'docs.ohmyho.st'].includes(location.hostname) || globalThis.omhAnalytics) return;
  globalThis.omhAnalytics = true;
  const id = 'G-C1PWJM238R';
  const consent = (name = 'omh_analytics') => {
    const prefix = name + '=';
    const matches = document.cookie.split(';').map(value => value.trim()).filter(value => value.startsWith(prefix));
    return matches.length === 1 ? matches[0].slice(prefix.length) : undefined;
  };
  const conversionCookie = 'omh_ga_conversions';
  const sinceCookie = 'omh_ga_conversions_since';
  const conversionAllowed = () => {
    const since = consent(sinceCookie);
    return consent(conversionCookie) === 'v1.granted' && /^\d{13}$/.test(since || '') && Number(since) <= Date.now() && Number(since) > 0;
  };
  const knownChoice = value => ['v1.granted', 'v1.denied'].includes(value);
  const conversionChoiceKnown = () => consent(conversionCookie) === 'v1.denied' || conversionAllowed();
  const storePreference = (name, value, maxAge = 15552000) => {
    document.cookie = name + '=' + value + '; Domain=ohmyho.st; Path=/; Max-Age=' + maxAge + '; Secure; SameSite=Lax';
  };
  const clean = value => { try { const url = new globalThis.URL(value); return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin + url.pathname : ''; } catch { return ''; } };
  // Rebuild the measurement URL from known public campaign labels. Never copy the raw query.
  const pageLocation = (action = false) => {
    const target = new globalThis.URL(location.origin + location.pathname);
    const query = new globalThis.URL(location.href).searchParams;
    const hints = query.getAll('r');
    const source = document.querySelector('meta[name="ohmyhost-signup-source"]')?.content;
    // Only an actual entry counts as a creator landing. Subsequent actions can use
    // the same Worker-selected source, including on an internal navigation.
    const supplied = (hints.length === 1 && hints[0] === source) || (action && !hints.length);
    const creator = location.hostname === 'ohmyho.st' && supplied && creatorCampaign(source);
    if (creator) {
      for (const [key, value] of Object.entries(creator)) target.searchParams.set(key, value);
    } else {
      appendPaidCampaign(query, target.searchParams);
    }
    return target.href;
  };
  let loaded = false, lastPage = '', granted = consent() === 'v1.granted', conversionsGranted = conversionAllowed(), footerButton;
  const placeSettings = () => {
    if (!footerButton) return;
    const footer = document.querySelector('footer .fbot') || document.querySelector('#footer button[aria-label="Switch to system theme"]')?.parentElement || document.querySelector('#footer > div') || document.querySelector('footer, #footer');
    if (footer && footerButton.parentElement !== footer) footer.appendChild(footerButton);
  };
  globalThis['ga-disable-' + id] = !granted;
  function tag() { globalThis.dataLayer = globalThis.dataLayer || []; globalThis.dataLayer.push(arguments); }
  // This closed interface never forwards caller-provided URLs, campaign values or identifiers.
  globalThis.trackAcquisition = (name, context) => {
    if (!loaded || consent() !== 'v1.granted') return;
    if (!['cta_click', 'prompt_copy_success', 'prompt_copy_failure'].includes(name)) return;
    const cta = context?.cta;
    if (!['login', 'prompt_nav', 'prompt_page'].includes(cta)) return;
    const fields = { send_to: id, cta, page_group: location.pathname === '/' ? 'home' : 'other', page_location: pageLocation(true) };
    if (name === 'cta_click') {
      // A tag callback confirms processing, not delivery. Give its transport one
      // bounded turn before leaving; blocked or cold tags never hold sign-in.
      tag('event', name, fields);
      return new Promise(resolve => setTimeout(resolve, 150));
    }
    tag('event', name, fields);
  };
  const page = () => {
    placeSettings();
    if (!loaded) return;
    if (consent() !== 'v1.granted') { globalThis['ga-disable-' + id] = true; return; }
    const path = location.origin + location.pathname;
    if (path === lastPage) return;
    const previous = lastPage || clean(document.referrer);
    lastPage = path;
    const measured = pageLocation();
    tag('set', { page_location: measured, page_referrer: previous });
    tag('event', 'page_view', { send_to: id, page_location: measured, page_title: document.title, page_referrer: previous });
  };
  const start = () => {
    if (consent() !== 'v1.granted') return;
    globalThis['ga-disable-' + id] = false;
    if (!loaded) {
      loaded = true;
      tag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      tag('js', new Date());
      tag('config', id, { send_page_view: false, page_location: pageLocation(), page_referrer: clean(document.referrer), cookie_domain: 'ohmyho.st', cookie_expires: 15552000, allow_google_signals: false, allow_ad_personalization_signals: false });
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.appendChild(script);
    }
    page();
  };
  const clearCookies = () => {
    for (const part of document.cookie.split(';')) {
      const name = part.trim().split('=')[0];
      if (name === '_ga' || name.startsWith('_ga_')) {
        for (const domain of ['', '; Domain=ohmyho.st', '; Domain=' + location.hostname]) document.cookie = name + '=; Path=/; Max-Age=0; Secure; SameSite=Lax' + domain;
      }
    }
  };
  const clearReceipts = () => {
    try { globalThis.localStorage.removeItem('omh_conversion_receipts_v1'); } catch { /* Storage can be unavailable. */ }
  };
  const sync = () => {
    placeSettings();
    const next = consent() === 'v1.granted';
    const nextConversions = conversionAllowed();
    if (next === granted && nextConversions === conversionsGranted) return;
    const stopPages = granted && !next;
    if (conversionsGranted && !nextConversions) clearReceipts();
    granted = next;
    conversionsGranted = nextConversions;
    globalThis['ga-disable-' + id] = !granted;
    if (!granted && !conversionsGranted) clearCookies();
    if (granted) start();
    else if (stopPages && loaded) location.reload();
  };
  const mount = () => {
    let notice = document.getElementById('cookie-notice');
    if (!notice) { notice = document.createElement('aside'); notice.id = 'cookie-notice'; document.body.appendChild(notice); }
    notice.setAttribute('aria-label', 'Cookie preferences');
    notice.innerHTML = '';
    const text = document.createElement('span');
    const existingPageChoice = knownChoice(consent());
    text.innerHTML = (existingPageChoice
      ? 'Your page analytics choice is saved. You can separately choose whether Google Analytics measures confirmed signups and first payments.'
      : 'Choose whether Google Analytics measures site visits and, separately, confirmed signups and first payments.') + ' <a href="https://ohmyho.st/cookies" aria-label="Cookie policy details">Details</a>';
    notice.appendChild(text);

    const dialog = document.createElement('dialog');
    dialog.id = 'omh-cookie-dialog';
    dialog.setAttribute('aria-labelledby', 'omh-cookie-title');
    const title = document.createElement('h2'); title.id = 'omh-cookie-title'; title.textContent = 'Cookie preferences'; dialog.appendChild(title);
    const intro = document.createElement('p'); intro.textContent = 'Choose either, both or neither. You can change your choices here at any time.'; dialog.appendChild(intro);
    const essential = document.createElement('div'); essential.className = 'omh-cookie-option';
    essential.innerHTML = '<div><strong>Essential</strong><p>Required for sign-in and saving your choice.</p></div><span class="omh-cookie-required">Always on</span>';
    dialog.appendChild(essential);
    const option = (key, label, description) => {
      const row = document.createElement('div'); row.className = 'omh-cookie-option';
      const copy = document.createElement('div');
      copy.innerHTML = '<label for="' + key + '-toggle">' + label + '</label><p id="' + key + '-description">' + description + '</p>';
      row.appendChild(copy);
      const input = document.createElement('input'); input.id = key + '-toggle'; input.type = 'checkbox'; input.setAttribute('role', 'switch'); input.setAttribute('aria-describedby', key + '-description'); row.appendChild(input);
      dialog.appendChild(row);
      return input;
    };
    const toggle = option('omh-analytics', 'Page analytics', 'Google Analytics measures website and documentation visits, login-link clicks and prompt copies.');
    const conversions = option('omh-conversions', 'Signup and first-payment analytics', 'Share confirmed signups and first subscription payments with Google Analytics. Payments include the subscription amount before tax, currency and a random transaction reference. We include recognized campaign labels and exclude names, emails and account or billing IDs.');
    const actions = document.createElement('div'); actions.className = 'omh-cookie-actions'; dialog.appendChild(actions);
    document.body.appendChild(dialog);
    const button = (parent, key, label, action) => {
      const node = document.createElement('button'); node.id = key; node.type = 'button'; node.textContent = label; node.addEventListener('click', action); parent.appendChild(node); return node;
    };
    const choose = (allow, allowConversions) => {
      storePreference('omh_analytics', allow ? 'v1.granted' : 'v1.denied');
      if (allowConversions) {
        const since = conversionAllowed() ? consent(sinceCookie) : String(Date.now());
        storePreference(sinceCookie, since);
        storePreference(conversionCookie, 'v1.granted');
      } else {
        storePreference(conversionCookie, 'v1.denied');
        storePreference(sinceCookie, '', 0);
      }
      if (!allowConversions) clearReceipts();
      if (!allow && !allowConversions) clearCookies();
      notice.hidden = knownChoice(consent()) && conversionChoiceKnown();
      if (dialog.open) dialog.close();
      footerButton.focus({ preventScroll: true });
      sync();
    };
    const dismiss = () => {
      if (!knownChoice(consent()) || !conversionChoiceKnown()) choose(consent() === 'v1.granted', conversionAllowed());
      else { dialog.close(); notice.hidden = true; footerButton.focus({ preventScroll: true }); }
    };
    const close = button(dialog, 'omh-cookie-close', '×', dismiss); close.setAttribute('aria-label', 'Close cookie settings');
    dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
    const openSettings = () => { notice.hidden = true; toggle.checked = consent() === 'v1.granted'; conversions.checked = conversionAllowed(); dialog.showModal(); };
    if (existingPageChoice) button(notice, 'omh-keep-preferences', 'Keep my choice', dismiss);
    else {
      button(notice, 'omh-analytics-accept', 'Allow page analytics', () => choose(true, conversionAllowed()));
      button(notice, 'omh-analytics-decline', 'Decline both', () => choose(false, false));
    }
    button(notice, 'omh-analytics-edit', 'Choose settings', openSettings);
    button(actions, 'omh-analytics-off', 'Turn off all', () => choose(false, false));
    button(actions, 'omh-analytics-save', 'Save preferences', () => choose(toggle.checked, conversions.checked));
    footerButton = document.createElement('button'); footerButton.id = 'omh-analytics-settings'; footerButton.type = 'button'; footerButton.setAttribute('aria-label', 'Cookie settings'); footerButton.setAttribute('title', 'Cookie settings');
    footerButton.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9 4 4 0 0 0 4 4 4 4 0 0 0 5 5Z"/><path d="M8 8h.01M7 14h.01M12 12h.01M12 17h.01M17 15h.01"/></svg>';
    footerButton.addEventListener('click', openSettings);
    placeSettings();
    notice.hidden = existingPageChoice && (conversionChoiceKnown() || !granted);
    if (!conversionAllowed()) clearReceipts();
    if (granted) start();
  };
  for (const method of ['pushState', 'replaceState']) {
    const original = history[method];
    history[method] = function (...args) { const result = original.apply(this, args); setTimeout(page, 0); return result; };
  }
  globalThis.addEventListener('popstate', () => setTimeout(page, 0));
  // Detect preference changes made on the other host before sending further events.
  globalThis.addEventListener('focus', sync);
  globalThis.setInterval(sync, 1000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
}
