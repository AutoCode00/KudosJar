import { h, bytes, label, nameOf, saveName, jarPath, plural, cleanTag, ext } from '../dom.js';
import { jarvis, pill, avatar, mix } from '../art.js';
import { KINDS, MAX_NOTE, CHAIN } from '../config.js';
import { counts, groups, wall, lastSent, live } from '../chain/index.js';
import { wallet, onWallet, sendKudos, readError, errorText, switchChain, hasWallet } from '../chain/wallet.js';
import { warm, check } from '../ai.js';
import { personFrom } from '../person.js';
import { gsap, calm, dropNote, wobble } from '../anim.js';
import { tryConnect } from '../chrome.js';

const NAMES = ['Who', 'Why', 'Note', 'Send'];

export default function app(_, query, onCleanup) {
  const s = { step: 0, to: '', kind: -1, note: '', tag: cleanTag(query.get('g')), jar: null, options: null, busy: false, checked: '', phase: 'idle', tx: '' };
  const linked = personFrom(query.get('to'));
  if (linked) { s.to = linked.address; if (query.get('n') && !nameOf(s.to)) saveName(s.to, query.get('n')); s.step = 1; }

  const body = h('div.glass-in'), dots = h('ol.dots'), side = h('div.side');
  const card = h('section.glass.composer', { 'aria-label': 'Write a kudos' }, h('header', h('h1', 'Send kudos'), dots), body);
  const self = () => s.to && s.to === wallet.account;
  let gone = false;

  // ---- recipient's jar beside the card
  let jarEl = jarvis({ mood: 'hopeful' });
  function drawSide() {
    const n = s.jar ? s.jar.reduce((a, b) => a + b, 0) : 0;
    jarEl = jarvis({ kinds: mix(s.jar || []), total: n, mood: s.to && n ? 'happy' : 'hopeful', seed: s.to || 'jarvis' });
    side.replaceChildren(jarEl, h('div.tagline', s.to ? [h('strong', label(s.to)), h('span', s.jar ? (n ? plural(n, 'note') : 'No notes yet') : live ? 'Opening the jar…' : 'Jar preview')] : [h('strong', 'Jarvis'), h('span', 'Waiting for a name')]));
  }
  async function loadJar() {
    const to = s.to;
    s.jar = null; drawSide();
    if (!to) return;
    const c = await counts(to).catch(() => null);
    if (to === s.to && !gone && s.phase === 'idle') { s.jar = c; drawSide(); }
  }

  // ---- steps
  const field = (text, input, hint) => h('label.field', h('span', text), input, hint && h('small', hint));
  const bar = (back, next) => h('div.bar', back ? h('button.btn.btn-ghost', { type: 'button', onclick: () => to(s.step - 1) }, 'Back') : h('span'), next);

  function who() {
    const err = h('p.err', { role: 'alert' });
    const name = h('input', { value: s.to ? nameOf(s.to) : '', maxlength: 24, placeholder: 'Nina', autocomplete: 'off' });
    const addr = h('input', { value: s.to, placeholder: '0x… or a jar link', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'who-err', oninput: () => {
      const p = personFrom(addr.value);
      err.textContent = '';
      if (p && p.address !== s.to) { s.to = p.address; name.value = p.name || nameOf(p.address); loadJar(); } else if (!p) { s.to = ''; s.jar = null; drawSide(); }
    } });
    err.id = 'who-err';
    const people = h('div.people'), list = h('datalist', { id: 'tags' });
    const tag = h('input', { value: s.tag, maxlength: 31, placeholder: 'botchain-hackathon', autocomplete: 'off', list: 'tags', onchange: () => { s.tag = tag.value = cleanTag(tag.value); find(); } });
    const find = async () => {
      const t = s.tag;
      people.replaceChildren();
      if (!t || !live) return;
      const ks = await wall(t, 0, 60).catch(() => []);
      if (t !== s.tag) return;
      const seen = [...new Set(ks.filter((k) => !k.hidden).flatMap((k) => [k.to, k.from]))].filter((a) => a !== wallet.account).slice(0, 8);
      people.replaceChildren(...seen.map((a) => h('button.person', { type: 'button', onclick: () => { addr.value = a; s.to = a; name.value = nameOf(a); err.textContent = ''; loadJar(); } }, avatar(a), label(a))));
      if (!seen.length) people.append(h('small', 'Nobody on this wall yet. You’d be starting it.'));
    };
    groups(12).then((gs) => list.append(...gs.map((g) => h('option', { value: g.tag })))).catch(() => {});
    find();
    return h('form.step', { onsubmit: (e) => {
      e.preventDefault();
      s.tag = cleanTag(tag.value);
      const p = personFrom(addr.value);
      if (!p) { err.textContent = addr.value ? 'That isn’t a wallet address or a jar link.' : 'Paste their wallet address or jar link first.'; return addr.focus(); }
      s.to = p.address;
      if (self()) { err.textContent = 'Nice try 😄 Pick someone else.'; return; }
      saveName(s.to, name.value); drawSide(); to(1);
    } },
    h('h2', 'Who made a difference?'),
    field('Wallet or jar link', addr), err,
    h('div.two', field('What you call them', name, 'Saved in this browser only'), field('Community (optional)', tag, 'Adds the note to that wall')), list, people,
    bar(false, h('button.btn.btn-light', 'Next')));
  }

  function why() {
    return h('div.step', h('h2', `Why ${label(s.to)}?`),
      h('div.kinds-pick', { role: 'group', 'aria-label': 'Kudos type' }, KINDS.map((k) => pill(k.id, '', 'button', { type: 'button', 'aria-pressed': String(s.kind === k.id), 'aria-label': `${k.name}. ${k.hint}`, onclick: () => { s.kind = k.id; s.options = null; to(2); } }))),
      h('p.hint', s.kind >= 0 ? KINDS[s.kind].hint : 'Pick the sticker that fits best.'),
      bar(true, h('button.btn.btn-light', { type: 'button', disabled: s.kind < 0, onclick: () => to(2) }, 'Next')));
  }

  function write() {
    const left = h('span.left'), msg = h('p.msg', { role: 'status' }), hand = h('p.hand', { dir: 'auto' }), pick = h('div.versions');
    const area = h('textarea', { rows: 4, 'aria-label': 'Your note', dir: 'auto', placeholder: KINDS[s.kind].ask, oninput: () => { s.note = area.value; count(); } });
    area.value = s.note;
    const ai = h('button.btn.btn-sm.btn-glass', { type: 'button', onclick: async () => {
      if (!ok()) return;
      const mine = s.note.trim(), kind = s.kind;
      ai.disabled = true; ai.textContent = 'Warming up…'; msg.textContent = '';
      try {
        const r = await warm(kind, mine);
        if (gone || s.step !== 2) return;
        if (!r.ok) flagged(msg, r, use); else { s.options = { mine, warm: r.warm, shorter: r.shorter }; versions(); }
      } catch { msg.textContent = 'The AI helper isn’t available right now. Your own words are good, send those.'; }
      ai.textContent = '✨ Make it warmer'; count();
    } }, '✨ Make it warmer');
    const next = h('button.btn.btn-light', { type: 'button', onclick: () => { if (ok()) { s.note = s.note.trim(); to(3); } } }, 'Next');
    const ok = () => { const n = bytes(s.note.trim()); return n > 0 && n <= MAX_NOTE; };
    const count = () => {
      const n = bytes(s.note.trim());
      left.textContent = `${n} / ${MAX_NOTE}`; left.classList.toggle('over', n > MAX_NOTE);
      left.title = 'Accents and emoji use more than one';
      hand.textContent = s.note.trim() || KINDS[s.kind].ask; hand.classList.toggle('ghost', !s.note.trim());
      ai.disabled = next.disabled = !ok();
    };
    const use = (t) => { s.note = area.value = t; count(); versions(); };
    const versions = () => {
      if (!s.options) return pick.replaceChildren();
      const o = s.options;
      pick.replaceChildren(...[['Yours', o.mine], ['Warmer', o.warm], ['Shorter', o.shorter]].filter(([, t]) => t).map(([n, t]) => h('button.version', { type: 'button', 'aria-pressed': String(t === s.note.trim()), onclick: () => use(t) }, h('small', n), h('span', t))));
    };
    count(); versions();
    return h('div.step', h('h2', 'Say it your way'),
      h('div.write', h('div', h('div.areabox', area, left), h('div.under', ai, msg)), h('div.paper', pill(s.kind, '.mini'), hand)),
      pick, bar(true, next));
  }

  function flagged(box, r, use) {
    box.replaceChildren(r.message, ' ', r.suggestion && h('button.linkish', { type: 'button', onclick: () => { box.replaceChildren(); use(r.suggestion); } }, `Use “${r.suggestion}”`));
  }

  function send() {
    const paper = h('div.paper.final', h('span.to', `To: ${label(s.to)}`), pill(s.kind, '.mini'), h('p.hand', { dir: 'auto' }, s.note));
    const msg = h('p.msg', { role: 'status' });
    const btn = h('button.btn.btn-light', { type: 'button' });
    const back = h('button.btn.btn-ghost', { type: 'button', onclick: () => to(2) }, 'Back');
    const draw = () => {
      btn.disabled = s.busy || !live; back.disabled = s.busy;
      if (s.busy) return;
      btn.textContent = !live ? 'Send kudos' : !hasWallet() ? 'Get MetaMask' : !wallet.account ? 'Connect wallet' : wallet.chainId !== CHAIN.id ? 'Switch to BOT Chain' : s.phase === 'failed' ? 'Try again' : 'Send kudos';
      if (!live) msg.textContent = 'The KudosJar contract isn’t on mainnet yet, so sending is off.';
      else if (!hasWallet()) msg.textContent = 'Sending needs a wallet. Reading jars and walls doesn’t.';
    };
    const say = (t) => { s.busy = true; btn.textContent = t; draw(); msg.textContent = ''; };
    btn.onclick = async () => {
      if (!hasWallet()) return window.open('https://metamask.io/download/', '_blank', 'noopener');
      if (!wallet.account) { await tryConnect(); return draw(); }
      if (wallet.chainId !== CHAIN.id) { await switchChain().catch((e) => { msg.textContent = errorText(e); }); return draw(); }
      if (self()) { msg.textContent = 'Nice try 😄 Pick someone else.'; return; }
      try {
        say('Checking…');
        const last = await lastSent(wallet.account, s.to).catch(() => 0);
        if (last && Date.now() / 1000 < last + 86400) return stop(tooSoon());
        const key = `${s.kind}|${s.note}`;
        if (s.checked !== key) {
          const r = await check(s.kind, s.note).catch(() => ({ ok: true })); // helper offline: the sender's words go as they are
          if (!r.ok) { stop(''); return flagged(msg, r, (t) => { s.note = t; s.options = null; to(2); }); }
          s.checked = key;
        }
        say('Confirm in your wallet…');
        const tx = await sendKudos(s.to, s.kind, s.note, s.tag);
        s.tx = tx.hash; s.phase = 'sending';
        say('Sending…');
        msg.replaceChildren('On its way. ', ext(`${CHAIN.scan}/tx/${tx.hash}`, 'See the transaction ↗'));
        await tx.wait();
        s.phase = 'sent';
        dispatchEvent(new Event('kudos-sent'));
        if (gone) return;
        gsap.to(card, { rotation: 0, duration: calm() ? 0 : 0.2 });
        await dropNote(paper, jarEl);
        s.jar ??= [0, 0, 0, 0, 0]; s.jar[s.kind]++;
        drawSide(); wobble(jarEl); done();
      } catch (e) {
        const r = readError(e);
        s.phase = 'failed';
        stop(r.type === 'TooSoon' ? tooSoon() : errorText(e));
      }
    };
    const tooSoon = () => `You thanked ${label(s.to)} today. Come back tomorrow.`;
    const stop = (t) => { s.busy = false; draw(); msg.textContent = t; };
    unwatch?.(); unwatch = onWallet(() => { if (!s.busy) { msg.textContent = ''; draw(); } });
    draw();
    return h('div.step', h('h2', 'Ready to drop it in?'), paper, h('p.hint', s.tag ? `Goes to their jar and the ${s.tag} wall. ` : 'Goes to their jar. ', 'It’s public and stays on BOT Chain.'), msg, h('div.bar', back, btn));
  }

  function done() {
    s.busy = false;
    body.replaceChildren(h('div.step.done', h('h2', `It’s in ${nameOf(s.to) ? `${nameOf(s.to)}’s` : 'their'} jar`), h('p.hint', 'Anyone can read it now. Send them the link so they see it.'),
      h('div.row', h('a.btn.btn-light', { href: jarPath(s.to) }, 'See the jar'), h('button.btn.btn-glass', { type: 'button', onclick: () => { Object.assign(s, { step: 0, to: '', kind: -1, note: '', options: null, phase: 'idle', jar: null }); drawSide(); to(0); } }, 'Thank someone else')),
      ext(`${CHAIN.scan}/tx/${s.tx}`, 'Transaction ↗', '.linkish')));
    body.querySelector('a').focus();
  }

  let unwatch;
  const views = [who, why, write, send];
  function to(i, first) {
    if (s.busy) return;
    const dir = i >= s.step ? 1 : -1;
    s.step = i; s.phase = 'idle';
    dots.replaceChildren(...NAMES.map((n, j) => h('li', { 'aria-current': j === i && 'step', class: j < i ? 'past' : null }, h('span', n))));
    const v = views[i]();
    body.replaceChildren(v);
    if (first) return;
    if (card.getBoundingClientRect().top < 64) scrollTo({ top: 0 });
    if (!calm()) gsap.from(v, { x: 40 * dir, opacity: 0, duration: 0.35, ease: 'power2.out' });
    (v.querySelector('input,textarea,.pill') || v.querySelector('.btn-light'))?.focus({ preventScroll: true });
  }
  onCleanup(() => { gone = true; unwatch?.(); });
  to(s.step, true); drawSide(); loadJar();
  return h('div.compose', h('div.table', card, side));
}
