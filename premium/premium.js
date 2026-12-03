(() => {
  'use strict';
  const api = 'https://sussyrakas.onrender.com/patreon-premium';
  const form = document.querySelector('#connect'), message = document.querySelector('#message');
  const query = new URLSearchParams(location.search);
  const fragment = location.hash.slice(1);
  history.replaceState(null, '', location.pathname);
  if (document.body.dataset.page === 'callback') {
    const code = query.get('code'), state = query.get('state');
    if (!code || !/^[A-Za-z0-9_-]{43}$/.test(state ?? '')) {
      message.textContent = 'Sign-in did not finish. Return to Minecraft and click Enable Premium again.';
      return;
    }
    form.action = api + '/oauth/finish';
    form.elements.namedItem('code').value = code;
    form.elements.namedItem('state').value = state;
    HTMLFormElement.prototype.submit.call(form);
    return;
  }
  const ticket = new URLSearchParams(fragment).get('pair');
  if (/^[A-Za-z0-9_-]{43}$/.test(ticket ?? '')) {
    message.textContent = 'Continue only if you just clicked Enable Premium in your own Minecraft client. Your Core tier or TriCore unlocks Premium.';
    form.action = api + '/oauth/start';
    form.elements.namedItem('ticket').value = ticket;
    form.hidden = false;
    return;
  }
  const results = new Map([
    ['enabled','Premium is enabled. You can close this tab and return to Minecraft.'],
    ['not-eligible','Patreon did not report an eligible membership for this Core. Subscribe to its tier or TriCore with this account, then return to Minecraft.'],
    ['expired','This sign-in expired or was already used. Return to Minecraft and click Enable Premium again.'],
    ['retry','Patreon verification is temporarily unavailable. Return to Minecraft and try again.']
  ]);
  if (results.has(fragment)) message.textContent = results.get(fragment);
})();