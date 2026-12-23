import { h, label, jarPath, plural, ago } from '../dom.js';
import { jarvis, pill, polaroid, scene, avatar, loop, mix } from '../art.js';
import { KINDS } from '../config.js';
import { groups, wall, weekTop, received, counts, live } from '../chain/index.js';
import { wallet } from '../chain/wallet.js';
import { gsap, ScrollTrigger, calm, wobble } from '../anim.js';
import { noteCard, failBox } from '../note.js';
import { tryConnect } from '../chrome.js';
import { topList } from './wall.js';

const paper = (text, kind, cls = '') => h('div.paper' + cls, kind != null && pill(kind, '.mini'), h('p.hand', text));
const band = (cls) => h('div.band.' + cls, { 'aria-hidden': 'true' });

function hero() {
  const card = (cls, title, href, ...kids) => h('article.glass.' + cls, { 'data-float': true }, h('h2', h('a', { href, draggable: 'false' }, title)), h('div.glass-in', kids));
  return h('section.hero', h('div.wrap',
    h('p.meta', h('i.dot'), 'On BOT Chain · forever-friendly'),
    h('h1.h1', { 'data-lines': true, 'data-now': true }, 'Kudos Jar'),
    h('p.sub', 'A public jar of thank-yous — for the people who helped, taught and showed up.'),
    h('div.cards',
      card('c1', 'Why people thank', '/app', h('div.stack', KINDS.map((k) => pill(k.id, `.d${k.id}`, 'span', { 'data-drop': true })))),
      card('c2', 'How a note travels', '/#story',
        h('div.travel', { 'data-draw': '1.1', html: '<svg viewBox="0 0 330 300" fill="none" aria-hidden="true"><path d="M52 262C150 280 150 60 92 72S70 214 168 214 262 40 206 24 150 150 262 168" stroke="#6d6d6d" stroke-width="1.5"/><circle cx="52" cy="262" r="5" fill="#8a8a8a"/><circle cx="262" cy="168" r="5" fill="#8a8a8a"/></svg>' }),
        h('div.mug.m1', scene('sender', '0 0 100 110')), h('div.mug.m2', scene('friend', '0 0 100 110')), h('span.scribble', 'thank you!')),
      card('c3', 'Jars off-screen', '/#full', polaroid(scene('goose'), 'the goose slide', '.o1'), h('div.o2', jarvis({ kinds: [3, 0, 4, 1, 2, 3, 0, 4, 1, 2, 3], hat: false })))),
  ));
}

const STEPS = [
  ['Pick your person', 'Paste a wallet, open their jar link, or find them on a community wall. You’ll see their jar before you write.'],
  ['Say what they did', 'Choose a sticker and write up to 280 characters in your own words. If it comes out stiff, ask for a warmer version.'],
  ['Drop it in', 'Send one transaction. The note folds up, lands in their jar, and anyone can read it from then on.'],
];
function howItWorks(onCleanup) {
  const jar = jarvis({ kinds: [0, 1, 4, 2, 3, 0], hat: false });
  const sticker = pill(0, '.on-paper');
  const note = h('div.paper.stage-note', h('span.to', 'To: Nina'), sticker, h('p.hand', 'You stayed on the call until it worked.'));
  const stage = h('div.stage', { 'aria-hidden': 'true' }, h('div.ring'), jar, note);
  let now = -1;
  const show = (i, quick) => {
    if (i === now) return;
    now = i;
    items.forEach((li, j) => { li.classList.toggle('open', j === i); li.firstChild.setAttribute('aria-expanded', String(j === i)); });
    const q = quick || calm() ? 0 : 0.6, hand = note.querySelector('.hand');
    gsap.killTweensOf([note, sticker, hand]);
    gsap.to([sticker, hand], { opacity: i ? 1 : 0, duration: q / 2 });
    if (i === 1 && q) gsap.from(sticker, { y: -120, rotation: 40, duration: 0.8, ease: 'bounce.out', clearProps: 'transform' });
    if (i < 2) gsap.to(note, { x: 0, y: 0, scale: 1, rotation: i ? 4 : -5, opacity: 1, duration: q, ease: 'back.out(1.4)' });
    else {
      const a = stage.getBoundingClientRect();
      gsap.timeline()
        .to(note, { y: -a.height * 0.42, x: a.width * 0.2, rotation: -8, scale: 0.5, duration: q, ease: 'power2.out' })
        .to(note, { y: -a.height * 0.05, scale: 0.12, opacity: 0, rotation: 60, duration: q * 0.7, ease: 'power2.in' })
        .add(() => q && now === 2 && wobble(jar));
    }
  };
  const items = STEPS.map(([t, d], i) => h('li', h('button', { onclick: () => { clearInterval(timer); show(i); }, 'aria-expanded': 'false' }, t), h('div.fold', h('p', d))));
  let timer;
  const st = calm() ? null : ScrollTrigger.create({ trigger: stage, start: 'top 70%', end: 'bottom 10%', onToggle: (s) => { clearInterval(timer); if (s.isActive) timer = setInterval(() => show((now + 1) % 3), 4200); } });
  onCleanup(() => { clearInterval(timer); st?.kill(); });
  show(0, true);
  return h('div.block', h('h3.h3', 'How a kudos works'), h('div.how', h('ol.steps', items), stage));
}

function communities() {
  const grid = h('div.shelf');
  const add = h('a.shelf-card.add', { href: '/app' }, h('h4', 'What’s next?'), h('div.shelf-in', h('span.sticker-text', h('b', 'YOUR'), h('b', 'CREW'), h('b', 'HERE'))), h('p', 'Add a community tag when you send'));
  const load = () => groups(5).then((gs) => {
    grid.replaceChildren(...gs.map((g) => h('a.shelf-card', { href: `/w/${g.tag}` }, h('h4', g.tag), h('div.shelf-in', jarvis({ kinds: mix(Array(5).fill(Math.ceil(Math.min(g.notes, 25) / 5))).slice(0, g.notes), total: g.notes, seed: g.tag })), h('p', plural(g.notes, 'note')))), add);
    ScrollTrigger.refresh();
  }).catch(() => grid.replaceChildren(failBox(load)));
  grid.append(add); load();
  return h('div.block', h('h3.h3', 'Communities filling jars'), grid);
}

function realNotes() {
  const deck = h('div.deck'), more = h('button.btn.btn-line', { hidden: true }, 'Next note');
  const load = () => wall('all', 0, 20).then((ks) => {
    const cards = ks.filter((k) => !k.hidden).slice(0, 8).map((k) => h('article.quote', pill(k.kind, '.mini'), h('p', { dir: 'auto' }, k.note), h('footer', avatar(k.from), h('span', h('strong', label(k.from)), h('small', 'to ', h('a', { href: jarPath(k.to) }, label(k.to)), ` · ${ago(k.at)}`)))));
    if (!cards.length) return deck.replaceChildren(h('div.empty', h('div.small-jar', jarvis({ mood: 'hopeful' })), h('p', live ? 'No notes on BOT Chain yet. The first one can be yours.' : 'Notes appear here once the jar opens on BOT Chain.'), h('a.btn.btn-dark', { href: '/app' }, 'Write a note')));
    const place = () => cards.forEach((c, i) => { c.style.zIndex = 20 - i; c.inert = i > 0; gsap.to(c, { rotation: [-3, 2.5, -1.5, 4][i % 4] * (i ? 1 : 0.8), x: 0, y: -Math.min(i, 3) * 9, opacity: i < 4 ? 1 : 0, duration: calm() ? 0 : 0.5, ease: 'power3.out' }); });
    deck.replaceChildren(...cards); place();
    more.hidden = cards.length < 2;
    more.onclick = () => {
      const c = cards.shift(); cards.push(c);
      if (calm()) return place();
      gsap.to(c, { x: 420, rotation: 18, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: place });
    };
    ScrollTrigger.refresh();
  }).catch(() => deck.replaceChildren(failBox(load)));
  load();
  return h('div.block.center', h('h3.h3', 'What people actually wrote'), deck, more);
}

function difference(onCleanup) {
  return h('section.white', h('div.wrap',
    h('h2.h2', { 'data-lines': true }, 'Where thanks makes a difference'),
    h('p.lead', 'Most thank-yous disappear into a chat. A jar keeps the good ones where the person, their team and their next collaborator can find them.'),
    howItWorks(onCleanup), communities(), realNotes()));
}

function story() {
  const chapter = (title, paras, ...art) => h('div.chapter', h('div.words', h('h3.h3', title), paras.map((p) => h('p', p))), h('div.collage', art));
  return h('section.black', { id: 'story' }, h('div.wrap',
    h('h2.h2', { 'data-lines': true }, 'How a note finds its jar'),
    chapter('Someone helps', ['It’s usually small. A second pair of eyes at midnight. A diagram on a napkin. One person in the third row who came to your talk.', 'You mean to say something about it. Then the week moves on.'],
      polaroid(scene('call'), 'still on the call at 2am', '.k1'), polaroid(scene('chairs'), 'one person came. it counted', '.k2'), pill(4, '.k3')),
    chapter('You say it well', ['Start with whatever comes out. If you want help, the AI warmer keeps your facts and works on the wording. It adds nothing you didn’t say.', 'You see both versions side by side. You pick one, edit it, or ignore the warmer entirely.'],
      h('div.k4', h('small', 'Example, before'), paper('thx for the help w the contract, u saved me', 0)), h('div.k5', h('small', 'After'), paper('Thank you for helping me with the contract. You really did save me.', 0))),
    chapter('It stays forever', ['The note is stored in a contract on BOT Chain, with who sent it and when. No account to close, no feed to scroll past it.', h('span.bright', 'Their jar gets a little brighter each time.')],
      h('div.k6', { 'data-polaroid': true }, jarvis({ kinds: mix([4, 4, 4, 4, 4]), total: 20 })), h('div.ticket', h('b', 'Stored with every note'), h('dl', ['from', 'to', 'sticker', 'note', 'community', 'time'].flatMap((x) => [h('dt', x), h('dd', '✓')]))))));
}

const EXAMPLE = [[0, 'You explained the error without making me feel slow.'], [3, 'The goose slide. I still can’t look at a goose.'], [1, 'I finally get gas fees because of your bread story.'], [2, 'That landing page made us all look good.'], [4, 'You stayed to fold chairs.'], [0, 'You sent the exact link I needed.']];
function fullJar() {
  const box = h('div.full');
  const draw = (name, href, kinds, total, notes, example) => {
    const n = notes.map(([k, t]) => paper(t, k));
    box.replaceChildren(
      h('div.fcol', n[0], h('div.tile', scene('bread')), n[3]),
      h('div.fcol', h('a.jar-tile', { href }, jarvis({ kinds, total }), h('strong', name), h('span', plural(total, 'note'))), n[1], h('div.tile', scene('boxes'))),
      h('div.fcol', h('div.tile', scene('call')), n[2], n[4], n[5]));
    box.nextSibling.textContent = example ? 'An example jar, to show how one looks once it fills up.' : 'This one is real. Tap the jar to read all of it.';
    ScrollTrigger.refresh();
  };
  const sample = () => draw('Nina’s jar', '/app', mix([2, 1, 1, 1, 1]), 6, EXAMPLE, true);
  const el = h('section.white', { id: 'full' }, h('div.wrap', h('h2.h2', { 'data-lines': true }, 'What a full jar looks like'), box, h('p.caption')));
  sample();
  weekTop('all').then(async ([top]) => {
    if (!top || top.count < 3) return;
    const [ks, c] = await Promise.all([received(top.who, 0, 12), counts(top.who)]);
    const vis = ks.filter((k) => !k.hidden);
    draw(label(top.who), jarPath(top.who), mix(c), c.reduce((a, b) => a + b, 0), vis.slice(0, 6).map((k) => [k.kind, k.note]), false);
  }).catch(() => {});
  return el;
}

function week() {
  return h('section.grey', h('div.wrap', h('h2.h2', { 'data-lines': true }, 'This week’s most appreciated'), topList('all'), h('a.btn.btn-line', { href: '/w/all' }, 'See the whole wall')));
}

const FAQ = [
  ['Is it public?', 'Yes. Notes are stored on BOT Chain, so anyone can read them and they can’t be deleted. You can hide any note you receive. It leaves your jar and the walls, but the raw transaction stays on the chain.'],
  ['Does AI change my meaning?', 'No. It only sees what you typed, it’s told to add nothing, and nothing is sent until you approve the wording. You can also skip it.'],
  ['Why one per day?', 'You can thank the same person once every 24 hours. It keeps jars honest: ten notes from ten people say more than ten from one. You can thank as many different people as you like.'],
  ['Is it free?', 'You pay network gas in BOT, usually a tiny amount. There’s no fee on top, no token and no tipping.'],
];
const faq = () => h('section.white.faq', { id: 'faq' }, h('div.wrap', h('h2.h2', { 'data-lines': true }, 'Fair questions'),
  h('div.qa', FAQ.map(([q, a], i) => h('details', { open: i === 0, name: 'faq' }, h('summary', q), h('p', a))))));

function finale() {
  const mine = h('button.btn.btn-glass', { onclick: async () => {
    if (wallet.account || (await tryConnect())) dispatchEvent(new CustomEvent('go', { detail: `/j/${wallet.account}` }));
  } }, 'Open my jar');
  return h('section.finale', h('div.wrap', h('h2.h2', { 'data-lines': true }, 'Let’s thank someone'), h('div.row', h('a.btn.btn-dark', { href: '/app' }, 'Send kudos'), mine)));
}

export default function home(_, __, onCleanup) {
  return h('div.home', hero(), band('b1'), difference(onCleanup), band('b2'), story(), band('b3'), fullJar(), week(), faq(), finale());
}
