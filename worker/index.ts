/**
 * Cloudflare Worker for the Learning Center.
 *
 * - Serves the built site (dist/) as static files.
 * - Keeps the machines added or changed on the Edit machines page in Workers KV, as one
 *   document. Anyone can read it (GET /api/machines): the site merges it into the lineup.
 * - Only someone with the editor password can change it. The password is the GitHub secret
 *   EDITOR_PASSWORD; the deploy workflow copies it to this Worker. Changing it logs everyone out.
 * - Every publish is kept as a version (the last 30), with who did it, so any change can be
 *   rolled back from the Edit page.
 * - GET /download/offline returns the single-file offline copy with the current machines in it.
 */
import { EMPTY_DOC, MAX_DOC_BYTES, checkDoc, type LiveDoc } from '../src/lib/machineCheck';

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  LC: KVNamespace;
  EDITOR_PASSWORD?: string;
}

interface VersionInfo {
  v: number;
  at: string; // ISO time
  by: string;
  note: string;
  machines: number; // machines added or changed
  hidden: number;
}

const COOKIE = 'nt_lc';
const MAX_AGE = 60 * 60 * 12;
const KEEP_VERSIONS = 30;
const MAX_BY = 100;
const MAX_NOTE = 500;

const byOf = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, MAX_BY) : '');
const noteOf = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, MAX_NOTE) : '');

// ---------------------------------------------------------------------------
// helpers

const enc = new TextEncoder();

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

async function hmac(keyText: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(keyText), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Constant-time comparison (on SHA-256 digests, so lengths match). */
async function same(a: string, b: string): Promise<boolean> {
  const [da, db] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const x = new Uint8Array(da);
  const y = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/** The signing key includes the password, so changing the password ends every session. */
const sessionKey = (env: Env) => `nt-lc-session:${env.EDITOR_PASSWORD ?? ''}`;

async function makeCookie(env: Env): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const body = `editor.${exp}`;
  const sig = await hmac(sessionKey(env), body);
  return `${COOKIE}=${body}.${sig}; Path=/api; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Strict`;
}

async function isEditor(req: Request, env: Env): Promise<boolean> {
  if (!env.EDITOR_PASSWORD) return false;
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(req.headers.get('cookie') ?? '');
  if (!m) return false;
  const [role, exp, sig] = m[1].split('.');
  if (role !== 'editor' || !/^\d+$/.test(exp ?? '') || Number(exp) < Date.now() / 1000) return false;
  return same(await hmac(sessionKey(env), `${role}.${exp}`), sig ?? '');
}

/** POSTs must be same-site JSON calls from the page itself. */
function badPost(req: Request): boolean {
  return req.headers.get('x-requested-with') !== 'nt-learning-center' || !(req.headers.get('content-type') ?? '').startsWith('application/json');
}

async function readIndex(env: Env): Promise<VersionInfo[]> {
  return ((await env.LC.get('lc:index', 'json')) as VersionInfo[] | null) ?? [];
}

async function readCurrent(env: Env, cacheTtl?: number): Promise<string> {
  const text = cacheTtl ? await env.LC.get('lc:current', { type: 'text', cacheTtl }) : await env.LC.get('lc:current', 'text');
  return text ?? JSON.stringify(EMPTY_DOC);
}

/** Store `doc` as the next version and make it current. */
async function save(env: Env, index: VersionInfo[], doc: Omit<LiveDoc, 'version' | 'updated' | 'by' | 'note'>, by: string, note: string) {
  const v = (index[0]?.v ?? 0) + 1;
  const at = new Date().toISOString();
  const full: LiveDoc = { version: v, updated: at, by, note, machines: doc.machines, hidden: doc.hidden, series: doc.series };
  const text = JSON.stringify(full);
  const info: VersionInfo = { v, at, by, note, machines: Object.keys(doc.machines).length, hidden: doc.hidden.length };
  await env.LC.put(`lc:v:${v}`, text);
  await env.LC.put('lc:current', text);
  const next = [info, ...index];
  for (const old of next.slice(KEEP_VERSIONS)) await env.LC.delete(`lc:v:${old.v}`);
  await env.LC.put('lc:index', JSON.stringify(next.slice(0, KEEP_VERSIONS)));
  return { info, doc: full };
}

/** Put the machines into the offline page, as a script the site reads before it draws. */
export function injectLive(html: string, docText: string): string {
  const safe = docText.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const tag = `<script>window.__NT_LIVE__=${safe};</script>`;
  if (html.includes('<!--nt-live-->')) return html.replace('<!--nt-live-->', () => tag);
  return html.replace('</head>', () => `${tag}</head>`);
}

// ---------------------------------------------------------------------------
// API

async function api(req: Request, env: Env, path: string): Promise<Response> {
  const method = req.method;

  if (path === '/api/machines' && method === 'GET') {
    return new Response(await readCurrent(env, 60), {
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' },
    });
  }

  if (path === '/api/session' && method === 'GET') {
    return json({ editor: await isEditor(req, env), configured: Boolean(env.EDITOR_PASSWORD) });
  }

  if (path === '/api/login' && method === 'POST') {
    if (badPost(req)) return json({ error: 'bad request' }, 400);
    if (!env.EDITOR_PASSWORD) return json({ error: 'not-configured' }, 503);
    let password = '';
    try {
      password = String(((await req.json()) as { password?: unknown }).password ?? '');
    } catch {
      return json({ error: 'bad request' }, 400);
    }
    if (!(await same(password, env.EDITOR_PASSWORD))) {
      await new Promise((r) => setTimeout(r, 800)); // slow down guessing
      return json({ error: 'wrong-password' }, 401);
    }
    return json({ editor: true }, 200, { 'set-cookie': await makeCookie(env) });
  }

  if (path === '/api/logout' && method === 'POST') {
    return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
  }

  if (!(await isEditor(req, env))) return json({ error: 'login' }, 401);

  if (path === '/api/admin/versions' && method === 'GET') {
    return json({ versions: await readIndex(env), current: JSON.parse(await readCurrent(env)) });
  }

  if (path === '/api/admin/publish' && method === 'POST') {
    if (badPost(req)) return json({ error: 'bad request' }, 400);
    if (Number(req.headers.get('content-length') ?? '0') > MAX_DOC_BYTES) return json({ error: 'too-large' }, 413);
    let body: { base?: unknown; by?: unknown; note?: unknown; doc?: unknown };
    try {
      body = await req.json();
    } catch {
      return json({ error: 'bad request' }, 400);
    }
    const by = byOf(body.by);
    if (!by) return json({ error: 'invalid', problems: [{ where: { en: 'Updated by', ja: '更新者' }, what: { en: 'Enter your name.', ja: '名前を入力してください。' } }] }, 422);
    const problems = checkDoc(body.doc);
    if (problems.length) return json({ error: 'invalid', problems }, 422);
    const index = await readIndex(env);
    const current = index[0]?.v ?? 0;
    if (Number(body.base ?? 0) !== current) return json({ error: 'stale', current }, 409);
    const doc = body.doc as LiveDoc;
    const saved = await save(env, index, { machines: doc.machines, hidden: doc.hidden, series: doc.series }, by, noteOf(body.note));
    return json({ ok: true, version: saved.info, doc: saved.doc });
  }

  if (path === '/api/admin/rollback' && method === 'POST') {
    if (badPost(req)) return json({ error: 'bad request' }, 400);
    let target = 0;
    let by = '';
    let note = '';
    try {
      const b = (await req.json()) as { v?: unknown; by?: unknown; note?: unknown };
      target = Number(b.v);
      by = byOf(b.by);
      note = noteOf(b.note);
    } catch {
      return json({ error: 'bad request' }, 400);
    }
    if (!by) return json({ error: 'invalid', problems: [{ where: { en: 'Updated by', ja: '更新者' }, what: { en: 'Enter your name.', ja: '名前を入力してください。' } }] }, 422);
    const index = await readIndex(env);
    let old: LiveDoc | null = null;
    if (target === 0) old = EMPTY_DOC; // back to the built-in lineup
    else if (index.some((x) => x.v === target)) {
      const text = await env.LC.get(`lc:v:${target}`, 'text');
      old = text ? (JSON.parse(text) as LiveDoc) : null;
    }
    if (!old) return json({ error: 'not-found' }, 404);
    const saved = await save(env, index, { machines: old.machines, hidden: old.hidden, series: old.series }, by, note || (target === 0 ? 'Back to the built-in lineup' : `Rolled back to version ${target}`));
    return json({ ok: true, version: saved.info, doc: saved.doc });
  }

  return json({ error: 'not-found' }, 404);
}

async function offline(req: Request, env: Env): Promise<Response> {
  const base = await env.ASSETS.fetch(new Request(new URL('/offline-base.html', req.url)));
  if (!base.ok) return new Response('The offline copy is not built yet.', { status: 404 });
  const html = injectLive(await base.text(), await readCurrent(env));
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-disposition': 'attachment; filename="Nakamura-Tome Learning Center (offline).html"',
      'cache-control': 'no-store',
    },
  });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, env, url.pathname);
      if (url.pathname === '/download/offline' && req.method === 'GET') return await offline(req, env);
    } catch (e) {
      return json({ error: 'server', detail: String(e).slice(0, 200) }, 500);
    }
    return env.ASSETS.fetch(req);
  },
};
