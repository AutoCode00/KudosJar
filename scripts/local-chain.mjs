// Local chain for trying the app without spending gas: `npm run chain`.
// Pretends to be chain 677, deploys KudosJar and adds a few sample notes.
import { readFileSync } from 'node:fs';
import ganache from 'ganache';
import { ethers } from 'ethers';

const { abi, bytecode } = JSON.parse(readFileSync(new URL('../build/KudosJar.json', import.meta.url)));
const mnemonic = 'test test test test test test test test test test test junk';
const server = ganache.server({ chain: { chainId: 677, networkId: 677, hardfork: 'merge' }, wallet: { mnemonic, totalAccounts: 12 }, logging: { quiet: true } });
await server.listen(8545);
const provider = new ethers.BrowserProvider(server.provider, 677);
const signers = await Promise.all([...Array(12).keys()].map((i) => provider.getSigner(i)));
const jar = await (await new ethers.ContractFactory(abi, bytecode, signers[0]).deploy()).waitForDeployment();
const tag = (s) => ethers.encodeBytes32String(s);
const seed = process.argv.includes('--empty') ? [] : [
  [1, 2, 0, 'You stayed on the call until my contract finally verified. I would have given up at midnight.', 'botchain-hackathon'],
  [3, 2, 1, 'Your drawing of how storage slots work is still pinned above my desk.', 'botchain-hackathon'],
  [4, 2, 4, 'Nobody else came to the Tuesday demo. You did, and you asked a real question.', 'design-guild'],
  [5, 2, 3, 'The goose slide. I still cannot look at a goose.', 'botchain-hackathon'],
  [6, 2, 2, 'That landing page made our whole team look better than we are.', 'botchain-hackathon'],
  [7, 2, 0, 'You lent me your testnet tokens and never brought it up again.', ''],
  [2, 3, 2, 'Your pull request notes read like a letter from a friend.', 'botchain-hackathon'],
  [4, 3, 0, 'You found the missing semicolon that ate my Saturday.', 'design-guild'],
  [5, 3, 1, 'I finally understand gas because of your bakery story.', 'botchain-hackathon'],
  [2, 4, 4, 'You flew in for one day just to help us pack up the booth.', 'design-guild'],
  [6, 4, 3, 'Your out-of-office replies deserve a prize.', 'botchain-hackathon'],
  [3, 5, 2, 'The sound design on that demo gave me goosebumps.', 'botchain-hackathon'],
  [8, 6, 1, 'Thank you for reading my docs out loud until they made sense.', 'botchain-hackathon'],
];
for (const [a, b, kind, note, group] of seed)
  await (await jar.connect(signers[a]).send(signers[b].address, kind, note, group ? tag(group) : ethers.ZeroHash)).wait();
console.log(JSON.stringify({ rpc: 'http://127.0.0.1:8545', contract: await jar.getAddress(), people: signers.map((s) => s.address) }, null, 1));
