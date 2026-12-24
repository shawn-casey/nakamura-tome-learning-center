// The Worker's machine storage, login and offline download, with an in-memory KV. Made-up machines only.
import { describe, expect, it } from 'vitest';
import { MODEL_BY_ID } from '../src/data/models';
import { SPECS } from '../src/data/specs';
import { recordOf } from '../src/lib/machineCheck';
import worker, { injectLive } from './index';

function memoryKv() {
  const m = new Map<string, string>();
  return {
    m,
    async get(key: string, type?: string | { type?: string }) {
      const v = m.get(key);
      if (v === undefined) return null;
      return (typeof type === 'string' ? type : type?.type) === 'json' ? JSON.parse(v) : v;
    },
    async put(key: string, value: string) {
      m.set(key, value);
    },
    async delete(key: string) {
      m.delete(key);
    },
  };
}

const OFFLINE = '<html><head><title>x</title><!--nt-live--></head><body></body></html>';
const env = (password: string | undefined = 'editor-pw') => ({
  ASSETS: { fetch: async (r: Request) => (new URL(r.url).pathname === '/offline-base.html' ? new Response(OFFLINE) : new Response('asset')) },
  LC: memoryKv(),
  EDITOR_PASSWORD: password,
});
type Env = ReturnType<typeof env>;
const call = (e: Env, path: string, init: RequestInit = {}) => worker.fetch(new Request(`https://lc.example${path}`, init), e as never);
const POST = { 'content-type': 'application/json', 'x-requested-with': 'nt-learning-center' };

async function login(e: Env): Promise<string> {
  const res = await call(e, '/api/login', { method: 'POST', headers: POST, body: JSON.stringify({ password: 'editor-pw' }) });
  expect(res.status).toBe(200);
  return /nt_lc=[^;]+/.exec(res.headers.get('set-cookie') ?? '')![0];
}

const machine = (summary: string) => ({ ...recordOf(MODEL_BY_ID['wy-150v'], SPECS['wy-150v']), id: 'xx-100', name: 'XX-100', plainName: 'XX-100', summary: { en: summary, ja: summary } });
const doc = (summary: string) => ({ version: 0, machines: { 'xx-100': machine(summary) }, hidden: [], series: [] });
const publish = (e: Env, cookie: string, base: number, body: object) =>
  call(e, '/api/admin/publish', { method: 'POST', headers: { ...POST, cookie }, body: JSON.stringify({ base, by: 'Tester', note: 'test', ...body }) });

describe('Learning Center worker', () => {
  it('serves an empty lineup change before anything is saved', async () => {
    const res = await call(env(), '/api/machines');
    expect(await res.json()).toEqual({ version: 0, machines: {}, hidden: [], series: [] });
  });

  it('says when no editor password is set, and refuses to log in', async () => {
    const e = env('');
    expect(await (await call(e, '/api/session')).json()).toEqual({ editor: false, configured: false });
    expect((await call(e, '/api/login', { method: 'POST', headers: POST, body: JSON.stringify({ password: '' }) })).status).toBe(503);
  });

  it('needs the editor password to publish', async () => {
    const e = env();
    expect((await publish(e, '', 0, { doc: doc('A') })).status).toBe(401);
    const wrong = await call(e, '/api/login', { method: 'POST', headers: POST, body: JSON.stringify({ password: 'nope' }) });
    expect(wrong.status).toBe(401);
    const cookie = await login(e);
    expect(await (await call(e, '/api/session', { headers: { cookie } })).json()).toEqual({ editor: true, configured: true });
    // a changed password ends the session
    expect((await publish({ ...e, EDITOR_PASSWORD: 'new-pw' }, cookie, 0, { doc: doc('A') })).status).toBe(401);
  });

  it('publishes, keeps versions, refuses stale or invalid changes, and rolls back', async () => {
    const e = env();
    const cookie = await login(e);
    const first = await publish(e, cookie, 0, { doc: doc('First.') });
    expect(first.status).toBe(200);
    expect(((await first.json()) as { doc: { version: number } }).doc.version).toBe(1);
    expect((await publish(e, cookie, 0, { doc: doc('Stale.') })).status).toBe(409);
    const bad = await publish(e, cookie, 1, { doc: { ...doc('x'), machines: { 'xx-100': { ...machine('x'), summary: { en: 'Only English', ja: '' } } } } });
    expect(bad.status).toBe(422);
    expect(JSON.stringify(await bad.json())).toContain('Japanese is missing');
    expect((await publish(e, cookie, 1, { by: '  ', doc: doc('No name.') })).status).toBe(422);
    expect((await publish(e, cookie, 1, { doc: doc('Second.') })).status).toBe(200);
    const live = (await (await call(e, '/api/machines')).json()) as { version: number; machines: Record<string, { summary: { en: string } }> };
    expect(live.version).toBe(2);
    expect(live.machines['xx-100'].summary.en).toBe('Second.');

    const back = await call(e, '/api/admin/rollback', { method: 'POST', headers: { ...POST, cookie }, body: JSON.stringify({ v: 1, by: 'Tester' }) });
    expect(back.status).toBe(200);
    const after = (await (await call(e, '/api/machines')).json()) as { version: number; machines: Record<string, { summary: { en: string } }> };
    expect(after.version).toBe(3);
    expect(after.machines['xx-100'].summary.en).toBe('First.');

    const versions = (await (await call(e, '/api/admin/versions', { headers: { cookie } })).json()) as { versions: { v: number; by: string }[] };
    expect(versions.versions.map((v) => v.v)).toEqual([3, 2, 1]);
    expect(versions.versions[0].by).toBe('Tester');

    const empty = await call(e, '/api/admin/rollback', { method: 'POST', headers: { ...POST, cookie }, body: JSON.stringify({ v: 0, by: 'Tester' }) });
    expect(((await empty.json()) as { doc: { machines: object } }).doc.machines).toEqual({});
  });

  it('puts the machines into the offline download safely', async () => {
    const e = env();
    const cookie = await login(e);
    await publish(e, cookie, 0, { doc: doc('Has </script> in it.') });
    const res = await call(e, '/download/offline');
    expect(res.headers.get('content-disposition')).toContain('attachment');
    const html = await res.text();
    expect(html).toContain('window.__NT_LIVE__=');
    expect(html).not.toContain('</script> in it');
    expect(html.match(/<\/script>/g)?.length).toBe(1);
    expect(injectLive('<head></head>', '{}')).toBe('<head><script>window.__NT_LIVE__={};</script></head>');
  });

  it('passes other paths to the static site', async () => {
    expect(await (await call(env(), '/#/lineup')).text()).toBe('asset');
  });
});
