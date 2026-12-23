// Compiles KudosJar with solc-js (no compiler download) and writes the ABI the site uses.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import solc from 'solc';

const root = new URL('../', import.meta.url);
const input = {
  language: 'Solidity',
  sources: { 'KudosJar.sol': { content: readFileSync(new URL('contracts/KudosJar.sol', root), 'utf8') } },
  settings: {
    evmVersion: 'paris',
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
  },
};
const out = JSON.parse(solc.compile(JSON.stringify(input)));
for (const e of out.errors ?? []) console.error(e.formattedMessage);
if (out.errors?.some((e) => e.severity === 'error')) process.exit(1);

const c = out.contracts['KudosJar.sol'].KudosJar;
mkdirSync(new URL('build/', root), { recursive: true });
mkdirSync(new URL('web/src/chain/', root), { recursive: true });
writeFileSync(new URL('build/KudosJar.json', root),
  JSON.stringify({ abi: c.abi, bytecode: '0x' + c.evm.bytecode.object, compiler: solc.version(), settings: input.settings.optimizer, evmVersion: 'paris' }, null, 2));
writeFileSync(new URL('web/src/chain/abi.json', root), JSON.stringify(c.abi));
console.log(`KudosJar compiled with ${solc.version()} (paris), ${c.evm.bytecode.object.length / 2} bytes`);
