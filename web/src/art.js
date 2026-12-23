// All artwork is drawn here: Jarvis, stickers, avatars and the polaroid scenes.
import { h } from './dom.js';
import { KINDS } from './config.js';

export const INK = { mint: '#62ECB5', teal: '#1395A1', cobalt: '#1537B3', lilac: '#C9B6FF', sun: '#FFD23F' };
const FOLD = { mint: '#3CC48F', teal: '#0D717B', cobalt: '#0E2784', lilac: '#A48CEB', sun: '#E3B21C' };

export const pill = (kind, cls = '', tag = 'span', props = {}) =>
  h(`${tag}.pill.pill-${KINDS[kind].key}${cls}`, props, h('span', KINDS[kind].name));

function rng(seed) {
  let s = 0;
  for (const c of String(seed)) s = (Math.imul(s, 31) + c.charCodeAt(0)) | 0;
  return () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
}

let uid = 0;
/** kinds: array of kind ids, one per folded note inside. mood: 'happy' | 'hopeful'. */
export function jarvis({ kinds = [], total = kinds.length, mood = 'happy', hat = total >= 10, seed = 'jarvis' } = {}) {
  const id = `j${uid++}`, r = rng(seed), shown = kinds.slice(0, 28);
  let notes = '';
  shown.forEach((k, i) => {
    const key = KINDS[k].key, row = Math.floor(i / 4), col = i % 4;
    const wide = Math.min(4, shown.length - row * 4); // centre a short top row
    const x = 150 + (col - (wide - 1) / 2) * 48 + (row % 2 ? 8 : -4) + (r() - 0.5) * 16, y = 306 - row * 25 + (r() - 0.5) * 10, a = (r() - 0.5) * 70;
    notes += `<g class="jn" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})"><rect x="-27" y="-19" width="54" height="38" rx="4" fill="${INK[key]}"/><path d="M-27 -15a4 4 0 0 1 4-4H23a4 4 0 0 1 4 4L0 5Z" fill="${FOLD[key]}"/></g>`;
  });
  const glow = Math.min(0.25 + total * 0.04, 0.95);
  const mouth = mood === 'hopeful' ? 'M139 214q11 7 22 0' : 'M134 210q16 19 32 0';
  const brow = mood === 'hopeful' ? '<path d="M100 172q9-8 18-5M182 167q9-3 18 5" stroke="#1b2b2a" stroke-width="4" fill="none" stroke-linecap="round"/>' : '';
  const party = hat ? `<g class="jhat" transform="rotate(9 150 12)"><path d="M112 12 150-66 188 12Z" fill="#9967FF"/><path d="M124-12l44 24h20L139-43ZM112 12l5-10 18 10Z" fill="#FFD23F"/><circle cx="150" cy="-68" r="11" fill="#62ECB5"/></g>` : '';
  return h('div.jarvis', { role: 'img', 'aria-label': `Jarvis the jar, ${total} notes inside`, html: `
<svg viewBox="-20 -84 340 452" fill="none" aria-hidden="true">
<defs>
<linearGradient id="${id}g" x1="40" y1="80" x2="260" y2="330" gradientUnits="userSpaceOnUse"><stop stop-color="#fff"/><stop offset=".5" stop-color="#DDF3EE"/><stop offset="1" stop-color="#B9DCDD"/></linearGradient>
<linearGradient id="${id}c" x1="0" y1="8" x2="0" y2="62" gradientUnits="userSpaceOnUse"><stop stop-color="#E9BE86"/><stop offset="1" stop-color="#B67E45"/></linearGradient>
<radialGradient id="${id}r"><stop stop-color="#FFE9A3"/><stop offset="1" stop-color="#FFE9A3" stop-opacity="0"/></radialGradient>
<clipPath id="${id}p"><path d="M96 80C64 94 46 114 46 150v138a42 42 0 0 0 42 42h124a42 42 0 0 0 42-42V150c0-36-18-56-50-70Z"/></clipPath>
</defs>
<ellipse cx="150" cy="350" rx="104" ry="11" fill="#000" opacity=".22"/>
<g class="jbody">
<path d="M92 76C58 91 38 112 38 150v138a50 50 0 0 0 50 50h124a50 50 0 0 0 50-50V150c0-38-20-59-54-74Z" fill="url(#${id}g)" stroke="#8FBFC0" stroke-width="3"/>
<g clip-path="url(#${id}p)"><ellipse class="jglow" cx="150" cy="250" rx="150" ry="140" fill="url(#${id}r)" opacity="${glow}"/><g class="jnotes">${notes}</g></g>
<path d="M58 152c0-26 12-42 32-53" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M57 178v52" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".85"/>
<path d="M243 170v106a34 34 0 0 1-22 32" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
<g class="jface"><ellipse cx="150" cy="198" rx="72" ry="37" fill="#F3FBF9" opacity="${shown.length > 14 ? 0.9 : 0}"/>${brow}
<g class="jeyes"><circle cx="112" cy="192" r="8.5" fill="#1b2b2a"/><circle cx="188" cy="192" r="8.5" fill="#1b2b2a"/><circle cx="115" cy="189" r="2.8" fill="#fff"/><circle cx="191" cy="189" r="2.8" fill="#fff"/></g>
<ellipse cx="94" cy="211" rx="12" ry="7.5" fill="#FF8FA3" opacity=".75"/><ellipse cx="206" cy="211" rx="12" ry="7.5" fill="#FF8FA3" opacity=".75"/>
<path d="${mouth}" stroke="#1b2b2a" stroke-width="4.5" stroke-linecap="round"/></g>
<rect x="80" y="56" width="140" height="27" rx="13" fill="#E6F6F3" stroke="#8FBFC0" stroke-width="3"/><path d="M98 65h62" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
<g class="jcork"><path d="M98 18a10 10 0 0 1 10-10h84a10 10 0 0 1 10 10l-5 40H103Z" fill="url(#${id}c)"/><path d="M116 24h7M150 20h10M176 32h8M128 42h10M166 47h6" stroke="#8D5B2C" stroke-width="4" stroke-linecap="round" opacity=".5"/>${party}</g>
</g></svg>` });
}
/** Turn per-kind counts into a shuffled list of notes for the jar. */
export function mix(counts) {
  const left = [...counts], out = [];
  while (out.length < 28 && left.some(Boolean)) for (let k = 0; k < 5; k++) if (left[k] > 0) { left[k]--; out.push(k); }
  return out;
}

export function avatar(seed, cls = '') {
  const r = rng(seed.toLowerCase()), c = Object.values(INK), a = Math.floor(r() * 5), b = (a + 1 + Math.floor(r() * 4)) % 5;
  const dx = (r() - 0.5) * 8, dy = (r() - 0.5) * 6, face = ['#14211f', '#fff', '#fff', '#14211f', '#14211f'][a];
  const mouth = ['q6 7 12 0', 'q6 3 12 0', 'q6 9 12 0q-6 3-12 0'][Math.floor(r() * 3)];
  return h('span.avatar' + cls, { 'aria-hidden': 'true', html: `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="${c[a]}"/><circle cx="${(8 + r() * 32).toFixed(0)}" cy="${(38 + r() * 14).toFixed(0)}" r="${(15 + r() * 9).toFixed(0)}" fill="${c[b]}"/><g transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)})" fill="${face}"><circle cx="17" cy="21" r="2.6"/><circle cx="31" cy="21" r="2.6"/><path d="M18 28${mouth}" fill="none" stroke="${face}" stroke-width="2.4" stroke-linecap="round"/></g></svg>` });
}

const S = {
  call: `<rect width="200" height="200" fill="#131B4A"/><rect x="24" y="20" width="68" height="78" rx="4" fill="#26379A"/><circle cx="70" cy="46" r="13" fill="#FFE9A3"/><circle cx="64" cy="42" r="12" fill="#26379A"/><path d="M58 20v78M24 60h68" stroke="#131B4A" stroke-width="5"/><path d="M0 150h200v50H0Z" fill="#8A5A3B"/><path d="M0 150h200v7H0Z" fill="#A97249"/><rect x="66" y="82" width="106" height="70" rx="6" fill="#0A0F2B"/><rect x="72" y="88" width="94" height="56" rx="2" fill="#62ECB5"/><path d="M52 152h134l8 10H44Z" fill="#C9CEDF"/><rect x="77" y="94" width="40" height="44" rx="3" fill="#1395A1"/><rect x="121" y="94" width="40" height="44" rx="3" fill="#C9B6FF"/><circle cx="97" cy="112" r="9" fill="#F6C9A4"/><path d="M82 138c1-19 29-19 30 0Z" fill="#FFD23F"/><circle cx="141" cy="112" r="9" fill="#8D5B3E"/><path d="M126 138c1-19 29-19 30 0Z" fill="#1537B3"/><path d="M88 108q9-14 18 0" stroke="#3b2417" stroke-width="5" fill="none"/><path d="M20 140h24v18a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8Z" fill="#fff"/><path d="M44 145c11 0 11 14 0 14" stroke="#fff" stroke-width="4" fill="none"/><path d="M28 132q-5-7 1-13M37 132q-5-7 1-13" stroke="#fff" stroke-width="2.5" opacity=".5" fill="none"/>`,
  chairs: `<rect width="200" height="200" fill="#F7E7C6"/><rect x="36" y="14" width="128" height="58" rx="3" fill="#fff"/><path d="M50 58l22-18 16 10 26-24 34 20" stroke="#1537B3" stroke-width="5" fill="none"/><path d="M0 98h200v102H0Z" fill="#E3BE80"/>${[[22, 104], [82, 104], [142, 104], [6, 148], [142, 148]].map(([x, y]) => `<path d="M${x + 4} ${y}h32v26h-32ZM${x} ${y + 26}h40v8h-40ZM${x + 4} ${y + 34}v14M${x + 36} ${y + 34}v14" fill="#1395A1" stroke="#0D717B" stroke-width="3"/>`).join('')}<path d="M100 134l24-36" stroke="#7A4B33" stroke-width="9" stroke-linecap="round"/><circle cx="92" cy="130" r="15" fill="#7A4B33"/><path d="M76 128c0-24 32-24 32 0q-16-10-32 0Z" fill="#1c120d"/><path d="M66 200c0-66 52-66 52 0Z" fill="#9967FF"/>`,
  goose: `<rect width="200" height="200" fill="#2A2A33"/><rect x="18" y="22" width="164" height="118" fill="#EAF7FF"/><rect x="18" y="108" width="164" height="32" fill="#86D9A6"/><ellipse cx="94" cy="100" rx="38" ry="23" fill="#fff" stroke="#BFD0DA" stroke-width="2"/><path d="M118 96c16-6 6-40 14-52 7-10 22-3 19 8-3 9-14 7-13 20 1 20-8 36-24 38Z" fill="#fff" stroke="#BFD0DA" stroke-width="2"/><circle cx="142" cy="50" r="2.6" fill="#111"/><path d="M150 48l17 5-17 5Z" fill="#FF9B3D"/><path d="M68 96q20 18 44 2" stroke="#BFD0DA" stroke-width="3" fill="none"/><path d="M86 122v12h-8M102 122v12h-8" stroke="#FF9B3D" stroke-width="4" fill="none"/><path d="M0 200v-22q24-24 48 0 8-22 34-18t28 18q22-24 50 0 14-14 40-6v28Z" fill="#101016"/>`,
  bread: `<rect width="200" height="200" fill="#C9B6FF"/><rect x="18" y="18" width="164" height="112" rx="4" fill="#fff"/><path d="M34 112V36M34 112h132" stroke="#222" stroke-width="3"/><path d="M42 102q34-4 52-28t62-30" stroke="#FF5D73" stroke-width="4" fill="none"/><text x="44" y="52" font-family="Caveat Variable" font-size="24" font-weight="700" fill="#1537B3">gas = flour</text><path d="M0 164h200v36H0Z" fill="#7E5CD6"/><path d="M42 166c-16-42 22-46 58-46s74 4 58 46Z" fill="#D98E45"/><path d="M66 134l10 18M94 128l8 22M124 130l6 20" stroke="#F8D9A5" stroke-width="6" stroke-linecap="round"/>`,
  boxes: `<rect width="200" height="200" fill="#FF9B7A"/><path d="M0 150h200v50H0Z" fill="#D8694A"/><path d="M20 40h160v14H20Z" fill="#FFD23F"/><path d="M20 54h20v14a10 10 0 0 1-20 0ZM60 54h20v14a10 10 0 0 1-20 0ZM100 54h20v14a10 10 0 0 1-20 0ZM140 54h20v14a10 10 0 0 1-20 0Z" fill="#fff"/><path d="M28 54v110M172 54v110" stroke="#8E3E26" stroke-width="5"/><rect x="42" y="112" width="58" height="52" fill="#D9A066"/><path d="M66 112h10v52H66Z" fill="#F1D3A6"/><rect x="104" y="128" width="50" height="36" fill="#C48A4F"/><path d="M125 128h8v36h-8Z" fill="#F1D3A6"/><rect x="58" y="80" width="42" height="32" fill="#E5B47E"/><path d="M75 80h8v32h-8Z" fill="#F8E3C1"/><circle cx="131" cy="98" r="11" fill="#F6C9A4"/><path d="M112 128c2-24 36-24 38 0Z" fill="#1537B3"/>`,
  sender: `<rect width="100" height="110" fill="#FFD23F"/><circle cx="50" cy="46" r="20" fill="#F6C9A4"/><path d="M28 46c-4-34 48-34 44 0-8-12-34-14-44 0Z" fill="#5B2E1B"/><circle cx="43" cy="48" r="2.4"/><circle cx="57" cy="48" r="2.4"/><path d="M44 56q6 6 12 0" stroke="#111" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M14 110c2-46 70-46 72 0Z" fill="#1537B3"/>`,
  friend: `<rect width="100" height="110" fill="#62ECB5"/><path d="M24 78V44c0-34 52-34 52 0v34Z" fill="#1c120d"/><circle cx="50" cy="48" r="19" fill="#8D5B3E"/><path d="M31 44q20-4 26-16 4 12 12 16-2-18-19-18T31 44Z" fill="#1c120d"/><circle cx="43" cy="50" r="2.4"/><circle cx="57" cy="50" r="2.4"/><path d="M43 57q7 8 14 0Z" fill="#fff"/><path d="M14 110c2-46 70-46 72 0Z" fill="#C9B6FF"/>`,
};
export const scene = (name, box = '0 0 200 200') => h('div.scene', { 'aria-hidden': 'true', html: `<svg viewBox="${box}" preserveAspectRatio="xMidYMid slice">${S[name]}</svg>` });
export const polaroid = (inner, caption, cls = '') => h('figure.polaroid' + cls, h('div.photo', inner), caption && h('figcaption', caption));
export const loop = (d, box, cls = '') => h('div.loop' + cls, { 'aria-hidden': 'true', html: `<svg viewBox="${box}" fill="none" preserveAspectRatio="none"><path d="${d}" vector-effect="non-scaling-stroke"/></svg>` });

export const logo = () => h('span.mark', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 32 32"><rect x="10" y="2" width="12" height="7" rx="2" fill="#D9A066"/><path d="M9 9h14c4 2 5 5 5 8v7a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6v-7c0-3 1-6 5-8Z" fill="#DDF3EE"/><path d="M4 23v1a6 6 0 0 0 6 6h12a6 6 0 0 0 6-6v-1Z" fill="#62ECB5"/><circle cx="12" cy="17" r="1.7" fill="#14211f"/><circle cx="20" cy="17" r="1.7" fill="#14211f"/><path d="M13.500 20q2.500 2.400 5 0" stroke="#14211f" stroke-width="1.500" fill="none" stroke-linecap="round"/></svg>` });
