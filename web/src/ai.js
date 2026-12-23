import { WORKER_URL } from './config.js';

export const aiReady = Boolean(WORKER_URL);
async function post(path, body) {
  const r = await fetch(WORKER_URL.replace(/\/$/, '') + path, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(r.status === 429 ? 'slow_down' : 'ai_unavailable');
  return r.json();
}
export const warm = (kind, note) => post('/kudos/warm', { kind, note });
export const check = (kind, note) => post('/kudos/check', { kind, note });
