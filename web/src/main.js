import '@fontsource-variable/inter/opsz.css';
import '@fontsource-variable/instrument-sans/wdth.css';
import '@fontsource-variable/caveat/index.css';
import './styles.css';
import { h, pathNow, url, toast } from './dom.js';
import { nav, footer } from './chrome.js';
import { animatePage } from './anim.js';
import { restore } from './chain/wallet.js';
import home from './pages/home.js';
import app from './pages/app.js';
import jar from './pages/jar.js';
import jars from './pages/jars.js';
import wall from './pages/wall.js';
import privacy from './pages/privacy.js';

const routes = [
  [/^\/$/, home, 'Kudos Jar'],
  [/^\/app\/?$/, app, 'Send kudos · Kudos Jar'],
  [/^\/j\/(0x[0-9a-fA-F]{40})\/?$/, jar, 'A jar of thank-yous · Kudos Jar'],
  [/^\/jars\/?$/, jars, 'Jars · Kudos Jar'],
  [/^\/w(?:\/([a-z0-9-]{1,31}))?\/?$/, wall, 'Community wall · Kudos Jar'],
  [/^\/privacy\/?$/, privacy, 'Privacy · Kudos Jar'],
];
const lost = () => h('section.page.lost', h('h1.h2', 'This shelf is empty'), h('p.lead', 'There’s no page at this address.'), h('a.btn.btn-light', { href: '/' }, 'Back to the jar'));

const main = document.querySelector('#main');
let cleanup = [];

function render(first) {
  cleanup.forEach((f) => f?.());
  cleanup = [];
  const [match, page, title] = routes.map(([re, p, t]) => [pathNow().match(re), p, t]).find(([m]) => m) || [[], lost, 'Not found · Kudos Jar'];
  document.title = title;
  const view = page(match[1], new URLSearchParams(location.search), (f) => cleanup.push(f));
  main.replaceChildren(view);
  nav.refresh();
  cleanup.push(animatePage(view));
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) requestAnimationFrame(() => target.scrollIntoView());
  else scrollTo(0, 0);
  if (!first) main.focus({ preventScroll: true });
}

export function go(path) { history.pushState(null, '', url(path)); render(); }

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.origin !== location.origin) return;
  if (a.classList.contains('skip')) return;
  e.preventDefault();
  const same = a.pathname === location.pathname && a.search === location.search;
  if (same && a.hash) { history.replaceState(null, '', a.href); document.getElementById(a.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }); return; }
  history.pushState(null, '', a.href);
  render();
});
addEventListener('popstate', () => render());
addEventListener('go', (e) => go(e.detail));

document.querySelector('#nav').replaceWith(nav.el);
document.querySelector('#footer').replaceWith(footer());
await document.fonts.ready;
render(true);
restore().catch(() => toast('Your wallet didn’t answer. Try connecting again.'));
