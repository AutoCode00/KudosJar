import { Contract, FetchRequest, JsonRpcProvider, ZeroHash, decodeBytes32String, encodeBytes32String } from 'ethers';
import abi from './abi.json';
import { CHAIN, CONTRACT_ADDRESS } from '../config.js';

export const live = Boolean(CONTRACT_ADDRESS);
export { abi };

const request = new FetchRequest(CHAIN.rpc);
request.timeout = 15000;
const provider = new JsonRpcProvider(request, CHAIN.id, { staticNetwork: true });
const jar = live ? new Contract(CONTRACT_ADDRESS, abi, provider) : null;

export const tagBytes = (tag) => (tag && tag !== 'all' ? encodeBytes32String(tag) : ZeroHash);
export const tagText = (b) => { if (b === ZeroHash) return ''; try { return decodeBytes32String(b); } catch { return ''; } };
export const weekNow = () => Math.floor(Date.now() / 1000 / 604800);

// Read struct fields by index: `.at` on an ethers Result is Array.prototype.at.
const list = ([ids, items]) => ids.map((id, i) => {
  const k = items[i];
  return { id: Number(id), from: k[0], to: k[1], kind: Number(k[2]), note: k[3], tag: tagText(k[4]), at: Number(k[5]), hidden: k[6] };
});

export const total = async () => (live ? Number(await jar.total()) : 0);
export const received = async (who, from = 0, n = 24) => (live ? list(await jar.receivedOf(who, from, n)) : []);
export const receivedCount = async (who) => (live ? Number(await jar.receivedCount(who)) : 0);
export const wall = async (tag, from = 0, n = 24) => (live ? list(await jar.wallOf(tagBytes(tag), from, n)) : []);
export const counts = async (who) => (live ? (await jar.countsOf(who)).map(Number) : [0, 0, 0, 0, 0]);
export const lastSent = async (from, to) => (live ? Number(await jar.lastSent(from, to)) : 0);
export const curator = async () => (live ? jar.curator() : '');
export const weekTop = async (tag) => {
  if (!live) return [];
  const [people, n] = await jar.weekTop(tagBytes(tag), weekNow());
  return people.map((who, i) => ({ who, count: Number(n[i]) })).filter((p) => p.count).sort((a, b) => b.count - a.count);
};
export const groups = async (n = 12) => {
  if (!live) return [];
  const [tags, notes] = await jar.groupsOf(0, n);
  return tags.map((t, i) => ({ tag: tagText(t), notes: Number(notes[i]) })).filter((g) => /^[a-z0-9-]+$/.test(g.tag));
};
