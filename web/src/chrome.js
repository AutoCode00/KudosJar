// Navbar and the polaroid footer.
import { h, ext, short, copy, pathNow, toast, plural, url } from './dom.js';
import { jarvis, polaroid, pill, loop, logo, mix } from './art.js';
import { LINKS, CONTRACT_ADDRESS, CHAIN } from './config.js';
import { wallet, onWallet, connect, disconnect, switchChain, errorText } from './chain/wallet.js';
import { total } from './chain/index.js';
import botLogo from './assets/bot-chain.svg';

export const tryConnect = async () => {
  try { await connect(); return true; } catch (e) { toast(errorText(e)); return false; }
};

function walletButton() {
  const slot = h('div.wallet');
  const draw = () => {
    if (!wallet.account) return slot.replaceChildren(h('button.btn.btn-sm.btn-light', { onclick: tryConnect }, h('span', 'Connect', h('span.wide', ' wallet'))));
    if (wallet.chainId !== CHAIN.id) return slot.replaceChildren(h('button.btn.btn-sm.btn-violet', { onclick: () => switchChain().catch((e) => toast(errorText(e))) }, 'Switch to BOT Chain'));
    const menu = h('div.menu', { hidden: true },
      h('a', { href: `/j/${wallet.account}` }, 'Open my jar'),
      h('button', { onclick: () => copy(wallet.account, 'Address copied') }, 'Copy address'),
      h('button', { onclick: disconnect }, 'Disconnect'));
    const b = h('button.btn.btn-sm.btn-ghost', { 'aria-expanded': 'false', onclick: () => { menu.hidden = !menu.hidden; b.setAttribute('aria-expanded', String(!menu.hidden)); } }, h('i.dot'), short(wallet.account));
    slot.replaceChildren(b, menu);
  };
  onWallet(draw);
  document.addEventListener('click', (e) => { const m = slot.querySelector('.menu'); if (m && (!slot.contains(e.target) || e.target.closest('.menu'))) m.hidden = true; });
  document.addEventListener('keydown', (e) => { const m = slot.querySelector('.menu'); if (m && e.key === 'Escape') m.hidden = true; });
  draw();
  return slot;
}

const items = [['Send', '/app', /^\/app/], ['Jars', '/jars', /^\/j/], ['Wall', '/w/all', /^\/w/]];
const links = items.map(([t, href]) => h('a', { href }, t));
const el = h('header.nav', h('nav.nav-in', { 'aria-label': 'Main' },
  h('a.brand', { href: '/', 'aria-label': 'Kudos Jar home' }, logo()), h('i.rule'), h('div.links', links),
  h('div.right', h('a.say', { href: '/app' }, 'Say thanks!'), h('i.rule.wide'), walletButton())));
const stick = () => el.classList.toggle('stuck', scrollY > 40 || /^\/(j\/|privacy)/.test(pathNow())); // solid bar over light pages
addEventListener('scroll', stick, { passive: true });
export const nav = {
  el,
  refresh() { stick(); links.forEach((a, i) => (items[i][2].test(pathNow()) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))); },
};

export function footer() {
  const jarPhoto = h('div.jar-photo', jarvis({ kinds: mix([3, 3, 3, 3, 2]), hat: false }));
  const caption = h('span', CONTRACT_ADDRESS ? 'counting notes…' : 'the jar opens soon');
  const count = () => total().then((n) => {
    caption.textContent = n ? `${plural(n, 'note')} and counting` : CONTRACT_ADDRESS ? 'waiting for note number one' : 'the jar opens soon';
  }).catch(() => { caption.textContent = 'every note, kept'; });
  count();
  addEventListener('kudos-sent', count);

  const one = polaroid(jarPhoto, caption, '.f1');
  const two = h('a.polaroid.f2', { href: LINKS.botchain, target: '_blank', rel: 'noopener', 'aria-label': 'BOT Chain website' },
    h('div.photo.bot', h('img', { src: botLogo, alt: 'BOT Chain', width: 1031, height: 205 })), h('figcaption', 'thanks for keeping every note ♥'));
  const three = h('div.polaroid.f3', h('div.photo.receipt',
    h('strong', 'KudosJar'),
    CONTRACT_ADDRESS
      ? h('button.addr', { onclick: () => copy(CONTRACT_ADDRESS, 'Contract address copied'), 'aria-label': 'Copy contract address' }, short(CONTRACT_ADDRESS), h('span', 'Copy'))
      : h('span.addr', 'Mainnet address coming soon'),
    LINKS.contract ? ext(LINKS.contract, 'View on explorer ↗', '.btn.btn-sm.btn-violet') : h('span.btn.btn-sm.btn-violet.off', 'View on explorer ↗')),
  h('figcaption', 'where the jar lives'));

  return h('footer.footer',
    h('div.board', loop('M20 120C120 -20 250 20 240 130S110 230 150 110 420 -10 480 110 380 250 400 120 640 -30 700 90 850 190 880 60', '0 0 900 240'),
      h('div.pin.p1', pill(0, '.mini'), one), h('div.pin.p2', pill(4, '.mini'), two), h('div.pin.p3', pill(3, '.mini'), three)),
    h('nav.foot-links', { 'aria-label': 'Footer' },
      h('a', { href: '/app' }, 'Send'), h('a', { href: '/jars' }, 'Jars'), h('a', { href: '/w/all' }, 'Wall'), h('a', { href: '/#faq' }, 'FAQ'),
      ext(LINKS.docs, 'BOT Chain docs'), ext(LINKS.faucet, 'Faucet'), ext(LINKS.telegram, 'Telegram'), h('a', { href: '/privacy' }, 'Privacy')),
    h('p.fine', '© 2026 Kudos Jar · say it while it matters'));
}
