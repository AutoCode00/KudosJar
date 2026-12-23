import { getAddress } from 'ethers';
import { cleanName } from './dom.js';

/** Accepts an address, or any text/URL that contains a /j/0x… link. */
export function personFrom(text) {
  const t = (text || '').trim();
  const m = t.match(/^(0x[0-9a-f]{40})$/i) || t.match(/\/j\/(0x[0-9a-f]{40})(?![0-9a-f])/i);
  if (!m) return null;
  let name = '';
  try { name = cleanName(new URL(t).searchParams.get('n')); } catch { /* bare address */ }
  try { return { address: getAddress(m[1]), name }; } catch { return null; } // bad checksum
}
