// Deploys KudosJar. Reads PRIVATE_KEY from .env (never commit it).
//   npm run deploy:testnet      npm run deploy:mainnet
//   node scripts/deploy.mjs mainnet --dry-run     simulates only, no key needed
import { readFileSync, existsSync } from 'node:fs';
import { ethers } from 'ethers';

const NETS = {
  testnet: { rpc: 'https://rpc.bohr.life', chainId: 968, scan: 'https://scan.bohr.life', symbol: 'tBOT' },
  mainnet: { rpc: 'https://rpc.botchain.ai', chainId: 677, scan: 'https://scan.botchain.ai', symbol: 'BOT' },
};
const net = NETS[process.argv[2]];
if (!net) { console.error('Usage: node scripts/deploy.mjs <testnet|mainnet> [--dry-run]'); process.exit(1); }

const root = new URL('../', import.meta.url);
if (existsSync(new URL('.env', root))) process.loadEnvFile(new URL('.env', root));
const { abi, bytecode } = JSON.parse(readFileSync(new URL('build/KudosJar.json', root)));

const request = new ethers.FetchRequest(net.rpc);
if (process.env.HTTPS_PROXY && process.argv.includes('--dry-run')) {
  // Node's fetch honours NODE_USE_ENV_PROXY; ethers' own http client does not.
  request.getUrlFunc = async (req) => {
    const r = await fetch(req.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: req.body });
    return { statusCode: r.status, statusMessage: r.statusText, headers: {}, body: new Uint8Array(await r.arrayBuffer()) };
  };
}
const provider = new ethers.JsonRpcProvider(request, net.chainId, { staticNetwork: true });
const live = Number(await provider.send('eth_chainId', []));
if (live !== net.chainId) throw new Error(`RPC reports chain ${live}, expected ${net.chainId}`);

const from = '0x00000000000000000000000000000000000000aa';
const gas = BigInt(await provider.send('eth_estimateGas', [{ from, data: bytecode }]));
const fee = await provider.getFeeData();
const cost = ethers.formatEther(gas * (fee.gasPrice ?? 0n));
console.log(`chain ${live} · deploy gas ${gas} · about ${cost} ${net.symbol}`);
if (process.argv.includes('--dry-run')) {
  const code = await provider.send('eth_call', [{ from, data: bytecode }, 'latest']);
  console.log(`dry run ok, runtime code ${(code.length - 2) / 2} bytes`);
  process.exit(0);
}

if (!process.env.PRIVATE_KEY) throw new Error('Set PRIVATE_KEY in .env');
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
console.log('deploying from', wallet.address);
const c = await new ethers.ContractFactory(abi, bytecode, wallet).deploy();
console.log('tx', `${net.scan}/tx/${c.deploymentTransaction().hash}`);
await c.waitForDeployment();
console.log(`\nKudosJar: ${await c.getAddress()}\n${net.scan}/address/${await c.getAddress()}`);
console.log('Now paste the address into web/src/config.js (CONTRACT_ADDRESS) and README.md.');
