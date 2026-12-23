// Runs the real worker code against a stand-in for the Claude API.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import worker from '../worker/src/index.js';

const ORIGIN = 'https://kudos.example';
let server, env, reply, seen;
before(async () => {
  server = http.createServer((req, res) => {
    let b = ''; req.on('data', (c) => (b += c)).on('end', () => {
      seen = { url: req.url, headers: req.headers, body: JSON.parse(b) };
      res.writeHead(reply.status ?? 200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(reply.status ? { type: 'error', error: { type: 'x', message: 'x' } } : {
        id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-6', stop_reason: reply.stop ?? 'end_turn', stop_sequence: null,
        content: reply.out ? [{ type: 'text', text: JSON.stringify(reply.out) }] : [], usage: { input_tokens: 1, output_tokens: 1 },
      }));
    });
  });
  await new Promise((r) => server.listen(0, r));
  env = { ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: `http://127.0.0.1:${server.address().port}`, ALLOWED_ORIGINS: ORIGIN, MODEL: 'claude-opus-5-6' };
});
after(() => server.close());

const call = async (path, body, origin = ORIGIN, e = env) => {
  const r = await worker.fetch(new Request(`https://w.dev${path}`, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }), e);
  return [r.status, await r.json(), r];
};
const base = { ok: true, message: '', suggestion: '' };

test('warm returns a rewrite and a shorter one', async () => {
  reply = { out: { ...base, warm: 'You helped me ship.', shorter: 'You helped.' } };
  const [status, body, r] = await call('/kudos/warm', { kind: 0, note: 'u helped me ship' });
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true, warm: 'You helped me ship.', shorter: 'You helped.' });
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(seen.body.fallbacks, 'default');
  assert.equal(seen.body.output_config.format.type, 'json_schema');
  assert.match(seen.body.messages[0].content, /Helped me/);
});
test('a rewrite over 280 bytes falls back to the shorter one', async () => {
  reply = { out: { ...base, warm: 'é'.repeat(200), shorter: 'Merci!' } };
  assert.deepEqual((await call('/kudos/warm', { kind: 0, note: 'merci' }))[1], { ok: true, warm: 'Merci!', shorter: '' });
});
test('flagged notes and refusals come back friendly', async () => {
  reply = { out: { ok: false, message: 'Try a kinder wording.', suggestion: 'Thanks for trying.' } };
  assert.equal((await call('/kudos/check', { kind: 0, note: 'meh' }))[1].suggestion, 'Thanks for trying.');
  reply = { stop: 'refusal' };
  assert.equal((await call('/kudos/check', { kind: 0, note: 'bad' }))[1].ok, false);
});
test('rejects bad input, other origins and rate-limited visitors', async () => {
  assert.equal((await call('/kudos/warm', { kind: 9, note: 'x' }))[0], 400);
  assert.equal((await call('/kudos/warm', { kind: 0, note: '' }))[0], 400);
  assert.equal((await call('/kudos/warm', { kind: 0, note: 'é'.repeat(141) }))[0], 400);
  assert.equal((await call('/kudos/warm', { kind: 0, note: 'x' }, 'https://evil.example'))[0], 403);
  assert.equal((await call('/kudos/warm', { kind: 0, note: 'x' }, ORIGIN, { ...env, LIMITER: { limit: async () => ({ success: false }) } }))[0], 429);
});
test('an API failure is reported so the app can send the original', async () => {
  reply = { status: 400 };
  assert.deepEqual((await call('/kudos/warm', { kind: 0, note: 'x' })).slice(0, 2), [502, { error: 'ai_unavailable' }]);
});
