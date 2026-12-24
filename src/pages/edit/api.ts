// Calls to the Learning Center Worker for the Edit machines page.
import type { LiveDoc, Problem } from '../../lib/machineCheck';

export interface VersionInfo {
  v: number;
  at: string;
  by: string;
  note: string;
  machines: number;
  hidden: number;
}

export type Session = { state: 'unavailable' } | { state: 'off' } | { state: 'login' } | { state: 'editor' };

const POST = { 'content-type': 'application/json', 'x-requested-with': 'nt-learning-center' };

export async function getSession(): Promise<Session> {
  try {
    const res = await fetch('/api/session', { headers: { accept: 'application/json' } });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return { state: 'unavailable' };
    const s = (await res.json()) as { editor?: boolean; configured?: boolean };
    if (!s.configured) return { state: 'off' };
    return s.editor ? { state: 'editor' } : { state: 'login' };
  } catch {
    return { state: 'unavailable' };
  }
}

export async function login(password: string): Promise<'ok' | 'wrong' | 'off' | 'error'> {
  try {
    const res = await fetch('/api/login', { method: 'POST', headers: POST, body: JSON.stringify({ password }) });
    if (res.ok) return 'ok';
    if (res.status === 401) return 'wrong';
    if (res.status === 503) return 'off';
    return 'error';
  } catch {
    return 'error';
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch('/api/logout', { method: 'POST', headers: POST, body: '{}' });
  } catch {
    /* ignore */
  }
}

export async function getVersions(): Promise<{ versions: VersionInfo[]; current: LiveDoc } | 'login' | 'error'> {
  try {
    const res = await fetch('/api/admin/versions', { headers: { accept: 'application/json' }, cache: 'no-store' });
    if (res.status === 401) return 'login';
    if (!res.ok) return 'error';
    return (await res.json()) as { versions: VersionInfo[]; current: LiveDoc };
  } catch {
    return 'error';
  }
}

export type SaveResult =
  | { ok: true; doc: LiveDoc; version: VersionInfo }
  | { ok: false; reason: 'stale' | 'login' | 'error'; problems?: undefined }
  | { ok: false; reason: 'invalid'; problems: Problem[] };

async function send(path: string, body: object): Promise<SaveResult> {
  try {
    const res = await fetch(path, { method: 'POST', headers: POST, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as { doc?: LiveDoc; version?: VersionInfo; problems?: Problem[] };
    if (res.ok && data.doc && data.version) return { ok: true, doc: data.doc, version: data.version };
    if (res.status === 409) return { ok: false, reason: 'stale' };
    if (res.status === 401) return { ok: false, reason: 'login' };
    if (res.status === 422 && data.problems) return { ok: false, reason: 'invalid', problems: data.problems };
    return { ok: false, reason: 'error' };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export const publish = (base: number, doc: LiveDoc, by: string, note: string) =>
  send('/api/admin/publish', { base, by, note, doc: { machines: doc.machines, hidden: doc.hidden, series: doc.series } });

export const rollback = (v: number, by: string, note: string) => send('/api/admin/rollback', { v, by, note });

// "Updated by" is remembered on this computer.
const BY_KEY = 'ntlc.editor.by';
export function savedBy(): string {
  try {
    return localStorage.getItem(BY_KEY) ?? '';
  } catch {
    return '';
  }
}
export function rememberBy(by: string) {
  try {
    localStorage.setItem(BY_KEY, by);
  } catch {
    /* storage blocked */
  }
}
