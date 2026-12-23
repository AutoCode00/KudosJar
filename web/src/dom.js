import { gsap } from 'gsap';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (path) => BASE + path;
export const pathNow = () => location.pathname.slice(BASE.length) || '/';

// h('div.card', { onclick }, 'text', node) - strings always become text nodes, so notes can't inject markup.
export function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v; // only ever our own artwork
    else if (k === 'value') el.value = v;
    else if (k === 'href' && v.startsWith('/')) el.setAttribute(k, url(v));
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((k) => k != null && k !== false));
  return el;
}
export const ext = (href, label, cls = '') => h('a' + cls, { href, target: '_blank', rel: 'noopener' }, label);

export const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const plural = (n, one, many = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
export const bytes = (s) => new TextEncoder().encode(s).length;
export function ago(at) {
  const s = Date.now() / 1000 - at;
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return plural(Math.round(s / 3600), 'hour') + ' ago';
  if (s < 604800) return plural(Math.round(s / 86400), 'day') + ' ago';
  return new Date(at * 1000).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Nicknames live only in this browser (and in jar links people choose to share).
const NAMES = 'kudos-names';
const names = () => { try { return JSON.parse(localStorage.getItem(NAMES)) || {}; } catch { return {}; } };
export const cleanName = (s) => (s || '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 24);
export const nameOf = (a) => names()[a.toLowerCase()] || '';
export const label = (a) => nameOf(a) || short(a);
export function saveName(a, name) {
  const all = names();
  if (cleanName(name)) all[a.toLowerCase()] = cleanName(name); else delete all[a.toLowerCase()];
  try { localStorage.setItem(NAMES, JSON.stringify(all)); } catch { /* private mode */ }
}
export const jarPath = (a) => `/j/${a}${nameOf(a) ? `?n=${encodeURIComponent(nameOf(a))}` : ''}`;

export const cleanTag = (s) => (s || '').toLowerCase().trim().replace(/^#/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 31);

let box;
export function toast(msg) {
  box ??= document.body.appendChild(h('div.toasts', { role: 'status', 'aria-live': 'polite' }));
  const t = h('div.toast', msg);
  box.append(t);
  gsap.from(t, { y: 16, opacity: 0, duration: 0.3 });
  gsap.to(t, { opacity: 0, delay: 3.6, duration: 0.4, onComplete: () => t.remove() });
}
export async function copy(text, done = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Copying is blocked in this browser'); }
}
