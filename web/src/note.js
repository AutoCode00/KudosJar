import { h, ago, label, jarPath, toast } from './dom.js';
import { avatar, pill } from './art.js';
import { hideNote, errorText } from './chain/wallet.js';

const tilt = (id) => ((id * 37) % 5) - 2;

/** One note. `hide`: 'recipient' | 'curator' shows the hide button. */
export function noteCard(k, { hide, showTo = false, onHide } = {}) {
  const card = h('article.note', { style: `--tilt:${tilt(k.id) * 0.7}deg` },
    pill(k.kind, '.mini'),
    h('p.hand', { dir: 'auto' }, k.note),
    h('footer', avatar(k.from), h('span.who',
      h('a', { href: jarPath(k.from) }, label(k.from)),
      showTo && [' to ', h('a', { href: jarPath(k.to) }, label(k.to))]),
    h('time', { datetime: new Date(k.at * 1000).toISOString() }, ago(k.at))));
  if (hide) {
    const b = h('button.hide', { onclick: async () => {
      if (b.dataset.sure) {
        b.disabled = true; b.textContent = 'Hiding…';
        try { await (await hideNote(k.id, hide === 'curator')).wait(); card.remove(); toast('Hidden from the jar and the walls'); onHide?.(k); }
        catch (e) { toast(errorText(e)); b.disabled = false; b.textContent = 'Hide note'; delete b.dataset.sure; }
      } else { b.dataset.sure = '1'; b.textContent = 'Hide for good?'; }
    } }, 'Hide note');
    card.append(b);
  }
  return card;
}

/** Masonry that keeps newest-first reading order across columns. */
export function masonry(columns) {
  const small = matchMedia('(max-width: 720px)');
  const el = h('div.masonry'); let cards = [];
  const lay = () => {
    const cols = [...Array(small.matches ? 1 : columns)].map(() => h('div.col'));
    cards.filter((c) => !c.gone).forEach((c, i) => cols[i % cols.length].append(c));
    el.replaceChildren(...cols);
  };
  small.addEventListener('change', lay);
  return { el, add(more) { cards.push(...more); lay(); }, drop(c) { c.gone = true; } };
}

export const failBox = (retry) => h('div.empty', h('p', 'BOT Chain didn’t answer.'), h('button.btn.btn-sm.btn-dark', { onclick: retry }, 'Try again'));
