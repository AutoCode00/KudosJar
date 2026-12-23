import { h, label, jarPath, plural, cleanTag } from '../dom.js';
import { avatar, pill, jarvis } from '../art.js';
import { KINDS } from '../config.js';
import { wall as readWall, weekTop, groups, weekNow, curator, live } from '../chain/index.js';
import { wallet, onWallet } from '../chain/wallet.js';
import { noteCard, masonry, failBox } from '../note.js';

/** Top 5 for this week, with the stickers each person got. */
export function topList(tag, onData) {
  const el = h('ol.top');
  const load = () => Promise.all([weekTop(tag), readWall(tag, 0, 100)]).then(([top, notes]) => {
    onData?.(top.reduce((n, p) => n + p.count, 0));
    if (!top.length) return el.replaceChildren(h('li.empty', h('p', live ? 'Nobody has been thanked this week yet.' : 'The ranking starts when the jar opens on BOT Chain.'), h('a.btn.btn-sm.btn-dark', { href: '/app' }, 'Be the first')));
    const max = top[0].count;
    el.replaceChildren(...top.slice(0, 5).map((p, i) => {
      const got = notes.filter((k) => k.to === p.who && !k.hidden && Math.floor(k.at / 604800) === weekNow());
      return h('li', h('a', { href: jarPath(p.who) },
        h('span.rank', i + 1), avatar(p.who), h('span.name', label(p.who)),
        h('span.kinds', KINDS.map((k) => [k, got.filter((g) => g.kind === k.id).length]).filter(([, n]) => n).map(([k, n]) => h(`span.count.pill-${k.key}`, { title: k.name, 'aria-label': `${n} ${k.name}` }, n))),
        h('span.sum', plural(p.count, 'note')), h('i.meter', { style: `--w:${p.count / max}` })));
    }));
  }).catch(() => el.replaceChildren(failBox(load)));
  load();
  return el;
}

const PAGE = 24;
export default function wall(tag = 'all', _, onCleanup) {
  const all = tag === 'all';
  const stat = h('p.lead', all ? 'Every note on BOT Chain, newest first.' : `Notes tagged ${tag}, newest first.`);
  const grid = masonry(3), more = h('button.btn.btn-line', { hidden: true }, 'Older notes'), feed = h('div', grid.el);
  let from = 0, seen = [], boss = '';
  const card = (k) => { const c = noteCard(k, { showTo: true, hide: boss && boss === wallet.account && 'curator', onHide: () => grid.drop(c) }); return c; };
  const load = async () => {
    more.disabled = true;
    try {
      const ks = await readWall(tag, from, PAGE);
      from += PAGE;
      const vis = ks.filter((k) => !k.hidden);
      seen.push(...vis);
      if (!seen.length && ks.length < PAGE) return feed.replaceChildren(h('div.empty', h('div.small-jar', jarvis({ mood: 'hopeful' })), h('p', live ? 'No notes on this wall yet.' : 'This wall fills up once the jar opens on BOT Chain.'), h('a.btn.btn-dark', { href: `/app${all ? '' : `?g=${tag}`}` }, 'Write the first one')));
      grid.add(vis.map(card));
      more.hidden = ks.length < PAGE;
    } catch { feed.replaceChildren(failBox(() => { feed.replaceChildren(grid.el); load(); })); }
    more.disabled = false;
  };
  more.onclick = load;
  curator().then((c) => { boss = c; redraw(); }).catch(() => {});
  const redraw = () => { if (boss && boss === wallet.account && seen.length) { const fresh = masonry(3); fresh.add(seen.map(card)); grid.el.replaceWith(fresh.el); grid.el = fresh.el; grid.add = fresh.add; grid.drop = fresh.drop; } };
  onCleanup(onWallet(redraw));

  const chips = h('div.chips', h('a.chip', { href: '/w/all', 'aria-current': all && 'page' }, 'Everyone'));
  groups(12).then((gs) => chips.append(...gs.map((g) => h('a.chip', { href: `/w/${g.tag}`, 'aria-current': g.tag === tag && 'page' }, g.tag)))).catch(() => {});
  const input = h('input', { name: 'tag', placeholder: 'community-tag', 'aria-label': 'Open another community wall', autocomplete: 'off', maxlength: 31 });
  const open = h('form.inline', { onsubmit: (e) => { e.preventDefault(); const t = cleanTag(input.value); if (t) dispatchEvent(new CustomEvent('go', { detail: `/w/${t}` })); } }, input, h('button.btn.btn-sm.btn-glass', 'Open wall'));
  load();
  return h('div.wall',
    h('section.black.top-pad', h('div.wrap', h('p.meta', h('i.dot'), 'Community wall'), h('h1.h2', { 'data-lines': true }, all ? 'Everyone' : tag), stat, h('div.wall-tools', chips, open))),
    h('div.band.b1', { 'aria-hidden': 'true' }),
    h('section.white.tight', h('div.wrap.wide-wrap',
      h('div.split', h('h2.h3', 'Most appreciated this week'), h('a.btn.btn-dark', { href: `/app${all ? '' : `?g=${tag}`}` }, 'Send kudos')),
      topList(tag, (n) => { if (n) stat.textContent = `${plural(n, 'thank-you')} sent this week.`; }),
      h('h2.h3.gap', 'Newest notes'), feed, h('div.center', more))));
}
