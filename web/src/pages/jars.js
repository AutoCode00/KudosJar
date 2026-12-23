import { h } from '../dom.js';
import { jarvis, mix } from '../art.js';
import { topList } from './wall.js';
import { personFrom } from '../person.js';
import { wallet } from '../chain/wallet.js';
import { tryConnect } from '../chrome.js';

export default function jars() {
  const err = h('p.err', { role: 'alert' });
  const input = h('input', { name: 'who', placeholder: '0x… or a jar link', 'aria-label': 'Wallet address or jar link', autocomplete: 'off', spellcheck: 'false' });
  const go = (detail) => dispatchEvent(new CustomEvent('go', { detail }));
  return h('div.jars',
    h('section.black.top-pad', h('div.wrap.jars-top',
      h('div', h('h1.h2', { 'data-lines': true }, 'Open a jar'), h('p.lead', 'Every wallet on BOT Chain already has one. Paste an address to look inside.'),
        h('form.inline.big', { onsubmit: (e) => { e.preventDefault(); const p = personFrom(input.value); if (p) go(`/j/${p.address}${p.name ? `?n=${encodeURIComponent(p.name)}` : ''}`); else err.textContent = 'That isn’t a wallet address or a jar link.'; } }, input, h('button.btn.btn-light', 'Open jar')), err,
        h('button.linkish', { onclick: async () => { if (wallet.account || (await tryConnect())) go(`/j/${wallet.account}`); } }, 'Open my own jar')),
      jarvis({ kinds: mix([2, 2, 2, 2, 2]), hat: false }))),
    h('div.band.b2.flip', { 'aria-hidden': 'true' }),
    h('section.white.tight', h('div.wrap', h('h2.h3', 'Filling up this week'), topList('all'))));
}
