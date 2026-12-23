import { BrowserProvider, Contract, Interface, getAddress, toQuantity } from 'ethers';
import { CHAIN, CONTRACT_ADDRESS } from '../config.js';
import { abi, tagBytes } from './index.js';

const found = new Map();
addEventListener('eip6963:announceProvider', (e) => found.set(e.detail.info.rdns, e.detail.provider));
dispatchEvent(new Event('eip6963:requestProvider'));
const eth = () => found.get('io.metamask') || window.ethereum || [...found.values()][0];

export const wallet = { account: '', chainId: 0 };
const subs = new Set();
export const onWallet = (fn) => { subs.add(fn); return () => subs.delete(fn); };
const set = (patch) => { Object.assign(wallet, patch); subs.forEach((f) => f(wallet)); };
export const hasWallet = () => Boolean(eth());

let bound;
function bind(p) {
  if (bound === p) return;
  bound = p;
  p.on?.('accountsChanged', ([a]) => set({ account: a ? getAddress(a) : '' }));
  p.on?.('chainChanged', (id) => set({ chainId: Number(id) }));
}

export async function restore() {
  await new Promise((r) => setTimeout(r, 50)); // let wallets announce themselves
  const p = eth();
  if (!p || !localStorage.getItem('kudos-connected')) return;
  bind(p);
  const [a] = await p.request({ method: 'eth_accounts' }).catch(() => []);
  if (a) set({ account: getAddress(a), chainId: Number(await p.request({ method: 'eth_chainId' })) });
}

export async function connect() {
  const p = eth();
  if (!p) throw Object.assign(new Error('no wallet'), { code: 'NO_WALLET' });
  bind(p);
  const [a] = await p.request({ method: 'eth_requestAccounts' });
  localStorage.setItem('kudos-connected', '1');
  set({ account: getAddress(a), chainId: Number(await p.request({ method: 'eth_chainId' })) });
  await switchChain();
}

export function disconnect() {
  localStorage.removeItem('kudos-connected');
  set({ account: '' });
}

export async function switchChain() {
  const p = eth();
  const chainId = toQuantity(CHAIN.id);
  if (Number(await p.request({ method: 'eth_chainId' })) !== CHAIN.id) {
    try {
      await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] });
    } catch (e) {
      if (e.code !== 4902 && e.data?.originalError?.code !== 4902) throw e;
      await p.request({
        method: 'wallet_addEthereumChain',
        params: [{ chainId, chainName: CHAIN.name, nativeCurrency: CHAIN.currency, rpcUrls: [CHAIN.rpc], blockExplorerUrls: [CHAIN.scan] }],
      });
      await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] });
    }
  }
  const now = Number(await p.request({ method: 'eth_chainId' }));
  set({ chainId: now });
  if (now !== CHAIN.id) throw Object.assign(new Error('wrong network'), { code: 'WRONG_CHAIN' });
}

const iface = new Interface(abi);
const contract = async () => new Contract(CONTRACT_ADDRESS, abi, await new BrowserProvider(eth(), CHAIN.id).getSigner(wallet.account));

export const sendKudos = async (to, kind, note, tag) => (await contract()).send(to, kind, note, tagBytes(tag));
export const hideNote = async (id, asCurator) => { const c = await contract(); return asCurator ? c.curatorHide(id) : c.hide(id); };

// -> { type: 'rejected' | 'wallet' | 'chain' | 'funds' | contract error name | 'failed', args }
export function readError(e) {
  if (e?.code === 'NO_WALLET') return { type: 'wallet' };
  if (e?.code === 'WRONG_CHAIN') return { type: 'chain' };
  if (e?.code === 'ACTION_REJECTED' || e?.code === 4001 || e?.info?.error?.code === 4001) return { type: 'rejected' };
  if (e?.code === 'INSUFFICIENT_FUNDS') return { type: 'funds' };
  if (e?.revert) return { type: e.revert.name, args: e.revert.args };
  for (const d of [e?.data, e?.info?.error?.data, e?.info?.error?.data?.data, e?.info?.error?.data?.result]) {
    if (typeof d === 'string' && d.length >= 10) { const x = iface.parseError(d); if (x) return { type: x.name, args: x.args }; }
  }
  return { type: 'failed' };
}
export const errorText = (e) => ({
  wallet: 'You need MetaMask to do that. Reading jars and walls works without it.',
  chain: 'Switch to BOT Chain to continue.',
  rejected: 'You closed the request in your wallet. Nothing was sent.',
  funds: 'Not enough BOT for gas in this wallet.',
  SelfKudos: 'Nice try 😄 Pick someone else.',
  BadNote: 'That note is empty or too long.',
  AlreadyHidden: 'That note is already hidden.',
  NotAllowed: 'This wallet can’t do that.',
}[readError(e).type] || 'The transaction didn’t go through. Nothing was lost, try again.');
