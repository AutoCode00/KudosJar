// The one place to set addresses.
export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || ''; // <- KudosJar on BOT Chain mainnet
export const WORKER_URL = import.meta.env.VITE_WORKER_URL || ''; // <- https://kudos-jar.<you>.workers.dev

export const CHAIN = {
  id: 677,
  name: 'BOT Chain',
  rpc: import.meta.env.VITE_RPC_URL || 'https://rpc.botchain.ai',
  scan: 'https://scan.botchain.ai',
  currency: { name: 'BOT', symbol: 'BOT', decimals: 18 },
};

export const LINKS = {
  botchain: 'https://botchain.ai',
  docs: 'https://dev-docs.botchain.ai/',
  faucet: 'https://faucet.botchain.ai/basic',
  telegram: 'https://t.me/BOTChainNetwork',
  contract: CONTRACT_ADDRESS ? `${CHAIN.scan}/address/${CONTRACT_ADDRESS}` : '',
};

export const MAX_NOTE = 280; // bytes, enforced by the contract
export const KINDS = [
  { id: 0, name: 'Helped me', key: 'mint', hint: 'They got you unstuck.', ask: 'What were you stuck on, and what did they do?' },
  { id: 1, name: 'Taught me', key: 'teal', hint: 'You know something now because of them.', ask: 'What do you understand now that you didn’t before?' },
  { id: 2, name: 'Great work', key: 'cobalt', hint: 'They made something worth pointing at.', ask: 'What did they make, and what’s good about it?' },
  { id: 3, name: 'Made me laugh', key: 'lilac', hint: 'They made a long day shorter.', ask: 'What did they say or do?' },
  { id: 4, name: 'Showed up', key: 'sun', hint: 'They were there when it counted.', ask: 'Where were you when they turned up?' },
];
