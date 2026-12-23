import { getAddress } from 'ethers';
import { toBlob } from 'html-to-image';
import { h, short, label, nameOf, saveName, cleanName, plural, copy, jarPath, toast, url } from '../dom.js';
import { jarvis, mix, pill, logo } from '../art.js';
import { KINDS } from '../config.js';
import { received, receivedCount, counts, curator, live } from '../chain/index.js';
import { wallet, onWallet } from '../chain/wallet.js';
import { noteCard, masonry, failBox } from '../note.js';
import { wobble } from '../anim.js';

const PAGE = 24;

async function shareCard(who, name, c, notes) {
  const n = c.reduce((a, b) => a + b, 0);
  const card = h('div.share-card', h('div.share-left', h('p', logo(), 'Kudos Jar'), h('h2', name), h('p.big', plural(n, 'thank-you')), h('div.share-kinds', KINDS.filter((k) => c[k.id]).map((k) => h('span', pill(k.id, '.mini'), ` × ${c[k.id]}`)))),
    h('div.share-right', jarvis({ kinds: mix(c), total: n, seed: who }), notes[0] && h('div.paper', pill(notes[0].kind, '.mini'), h('p.hand', notes[0].note))));
  const off = h('div.offstage', { 'aria-hidden': 'true' }, card);
  document.body.append(off);
  try { return await toBlob(card, { width: 1200, height: 630, pixelRatio: 2 }); } finally { off.remove(); }
}

export default function jar(raw, query, onCleanup) {
  let who;
  try { who = getAddress(raw.toLowerCase()); } catch { who = raw; }
  const given = cleanName(query.get('n'));
  if (given && !nameOf(who)) saveName(who, given);
  const name = nameOf(who) || short(who);

  const jarSlot = h('div.jar-slot', jarvis({ mood: 'hopeful' })), stat = h('p.lead', live ? 'Opening the jar…' : 'This jar opens when the contract is on BOT Chain.'), kinds = h('ul.tally');
  const grid = masonry(2), feed = h('div', grid.el), more = h('button.btn.btn-line', { hidden: true }, 'Older notes');
  const share = h('button.btn.btn-glass', { disabled: true }, 'Share this jar');
  let from = 0, size = 0, seen = [], c = [0, 0, 0, 0, 0], boss = '';

  const mine = () => wallet.account === who;
  const role = () => (mine() ? 'recipient' : boss && boss === wallet.account ? 'curator' : null);
  const card = (k) => { const el = noteCard(k, { hide: role(), onHide: (x) => { grid.drop(el); seen = seen.filter((y) => y.id !== x.id); c[x.kind]--; tally(); } }); return el; };

  function tally() {
    const n = c.reduce((a, b) => a + b, 0), hat = [100, 50, 10].find((m) => n >= m);
    jarSlot.replaceChildren(jarvis({ kinds: mix(c), total: n, mood: n ? 'happy' : 'hopeful', seed: who }));
    if (hat) jarSlot.append(h('span.badge', `${hat}+ notes`));
    stat.textContent = n ? plural(n, 'thank-you') : live ? 'No notes yet' : 'This jar opens when the contract is on BOT Chain.';
    kinds.replaceChildren(...KINDS.filter((k) => c[k.id]).map((k) => h('li', pill(k.id, '.mini'), h('b', c[k.id]))));
    share.disabled = !n;
    share.textContent = mine() ? 'Share my jar' : 'Share this jar';
    if (!n && !seen.length) feed.replaceChildren(h('div.empty', h('p', live ? (mine() ? 'No notes yet. Share your jar so people know where to drop one.' : 'No notes yet. Yours could be the first.') : 'Nothing to read yet.'),
      mine() ? h('button.btn.btn-dark', { onclick: copyLink }, 'Copy my jar link') : h('a.btn.btn-dark', { href: sendHref }, 'Write the first note')));
  }
  const load = async () => {
    more.disabled = true;
    try {
      const first = from === 0;
      const [ks, cs, n] = await Promise.all([received(who, from, PAGE), first ? counts(who) : c, first ? receivedCount(who) : size]);
      from += PAGE; size = n; c = cs;
      const vis = ks.filter((k) => !k.hidden);
      seen.push(...vis);
      if (first) { tally(); if (seen.length) wobble(jarSlot); }
      grid.add(vis.map(card));
      more.hidden = from >= size;
    } catch { feed.replaceChildren(failBox(() => { feed.replaceChildren(grid.el); load(); })); }
    more.disabled = false;
  };
  more.onclick = load;

  const sendHref = `/app?to=${who}${nameOf(who) ? `&n=${encodeURIComponent(nameOf(who))}` : ''}`;
  const link = () => location.origin + url(jarPath(who));
  const copyLink = () => copy(link(), 'Jar link copied');
  share.onclick = async () => {
    share.disabled = true; share.textContent = 'Drawing the card…';
    try {
      const blob = await shareCard(who, name, c, seen);
      const file = new File([blob], 'kudos-jar.png', { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], url: link() });
      else { const a = h('a', { href: URL.createObjectURL(blob), download: 'kudos-jar.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Card saved as PNG'); }
    } catch (e) { if (e.name !== 'AbortError') toast('Couldn’t draw the card. Copy the link instead.'); }
    share.disabled = false; share.textContent = mine() ? 'Share my jar' : 'Share this jar';
  };

  const redraw = () => { if (!seen.length) return tally(); const fresh = masonry(2); fresh.add(seen.map(card)); grid.el.replaceWith(fresh.el); Object.assign(grid, fresh); share.textContent = mine() ? 'Share my jar' : 'Share this jar'; };
  onCleanup(onWallet(redraw));
  curator().then((a) => { boss = a; if (role() === 'curator') redraw(); }).catch(() => {});
  load();

  return h('div.jarpage', h('div.jar-grid',
    h('aside.black', h('div.sticky', jarSlot, h('h1.h2', name), nameOf(who) && h('button.addr', { onclick: () => copy(who, 'Address copied') }, short(who), h('span', 'Copy')), stat, kinds,
      h('div.row', h('a.btn.btn-light', { href: sendHref }, 'Drop a note in'), share, h('button.btn.btn-ghost', { onclick: copyLink }, 'Copy link')))),
    h('section.white', h('div.pad', feed, h('div.center', more)))));
}
