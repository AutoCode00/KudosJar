import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ganache from 'ganache';
import { ethers } from 'ethers';

const { abi, bytecode } = JSON.parse(readFileSync(new URL('../build/KudosJar.json', import.meta.url)));
const iface = new ethers.Interface(abi);
const TAG = ethers.encodeBytes32String('botchain-hackathon');
let eip, jar, s;

beforeEach(async () => {
  eip = ganache.provider({ chain: { hardfork: 'merge' }, logging: { quiet: true } });
  const p = new ethers.BrowserProvider(eip, undefined, { cacheTimeout: -1 });
  s = await Promise.all([0, 1, 2, 3].map((i) => p.getSigner(i)));
  jar = await (await new ethers.ContractFactory(abi, bytecode, s[0]).deploy()).waitForDeployment();
});

const send = async (from, to, kind = 0, note = 'thank you', group = TAG) =>
  (await jar.connect(from).send(to.address ?? to, kind, note, group)).wait();
const fails = async (promise, name) => {
  const err = await promise.then(() => null, (e) => e);
  assert.ok(err, `expected ${name}`);
  const data = err.data?.result ?? err.data ?? err.info?.error?.data?.result ?? err.info?.error?.data;
  assert.equal(iface.parseError(data)?.name, name);
};
const week = async () => Math.floor(Number((await jar.kudos(0))[5]) / 604800);

test('a kudos lands in the jar, on the wall and in the counts', async () => {
  const r = await send(s[1], s[2], 3, 'you made me laugh');
  assert.equal(iface.parseLog(r.logs[0]).args.kind, 3n);
  const [ids, items] = await jar.receivedOf(s[2].address, 0, 10);
  assert.deepEqual([...ids], [0n]);
  assert.equal(items[0].note, 'you made me laugh');
  assert.equal(items[0].from, s[1].address);
  assert.deepEqual([...(await jar.countsOf(s[2].address))], [0n, 0n, 0n, 1n, 0n]);
  assert.equal((await jar.sentOf(s[1].address, 0, 10))[0].length, 1);
  for (const g of [TAG, ethers.ZeroHash]) {
    const [people, counts] = await jar.weekTop(g, await week());
    assert.deepEqual([...people], [s[2].address]);
    assert.deepEqual([...counts], [1n]);
  }
  assert.deepEqual([...(await jar.groupsOf(0, 5))[0]], [TAG]);
  assert.equal(await jar.total(), 1n);
});

test('validation', async () => {
  await fails(send(s[1], s[1]), 'SelfKudos');
  await fails(send(s[1], ethers.ZeroAddress), 'BadRecipient');
  await fails(send(s[1], s[2], 5), 'BadKind');
  await fails(send(s[1], s[2], 0, ''), 'BadNote');
  await fails(send(s[1], s[2], 0, 'x'.repeat(281)), 'BadNote');
  await send(s[1], s[2], 4, 'x'.repeat(280));
});

test('one kudos per pair per 24h', async () => {
  await send(s[1], s[2]);
  await fails(send(s[1], s[2]), 'TooSoon');
  await send(s[1], s[3]);
  await send(s[2], s[1]);
  await eip.request({ method: 'evm_increaseTime', params: [86400 - 60] });
  await eip.request({ method: 'evm_mine', params: [] });
  await fails(send(s[1], s[2]), 'TooSoon');
  await eip.request({ method: 'evm_increaseTime', params: [120] });
  await eip.request({ method: 'evm_mine', params: [] });
  await send(s[1], s[2]);
});

test('only the recipient or curator can hide, and hidden notes leave the counts', async () => {
  await send(s[1], s[2], 0, 'secret');
  await send(s[3], s[2], 1, 'open');
  await fails(jar.connect(s[1]).hide(0), 'NotAllowed');
  await fails(jar.connect(s[1]).curatorHide(0), 'NotAllowed');
  await fails(jar.connect(s[2]).hide(9), 'NoSuchNote');
  await (await jar.connect(s[2]).hide(0)).wait();
  await fails(jar.connect(s[2]).hide(0), 'AlreadyHidden');
  const [, items] = await jar.receivedOf(s[2].address, 0, 10);
  assert.equal(items[1].hidden, true);
  assert.equal(items[1].note, '');
  assert.deepEqual([...(await jar.countsOf(s[2].address))], [0n, 1n, 0n, 0n, 0n]);
  assert.equal((await jar.weekTop(TAG, await week()))[1][0], 1n);
  await (await jar.connect(s[0]).curatorHide(1)).wait();
  assert.equal((await jar.weekTop(ethers.ZeroHash, await week()))[1][0], 0n);
});

test('paging is newest first and safe out of range', async () => {
  for (const i of [0, 1, 3]) await send(s[i], s[2], 0, `n${i}`, i === 0 ? ethers.ZeroHash : TAG);
  assert.deepEqual([...(await jar.wallOf(ethers.ZeroHash, 0, 2))[0]], [2n, 1n]);
  assert.deepEqual([...(await jar.wallOf(ethers.ZeroHash, 2, 9))[0]], [0n]);
  assert.deepEqual([...(await jar.wallOf(TAG, 0, 9))[0]], [2n, 1n]);
  assert.equal((await jar.receivedOf(s[2].address, 99, 9))[0].length, 0);
  assert.equal((await jar.wallOf(TAG, 0, ethers.MaxUint256))[0].length, 2);
});

test('curator can be handed over', async () => {
  await fails(jar.connect(s[1]).setCurator(s[1].address), 'NotAllowed');
  await (await jar.connect(s[0]).setCurator(s[1].address)).wait();
  assert.equal(await jar.curator(), s[1].address);
});
