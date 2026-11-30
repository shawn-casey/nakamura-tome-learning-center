// Tiny localStorage wrapper. Storage can be missing or blocked, so every call
// is wrapped and falls back to in-memory values.

const KEY = 'ntlc.v1';

interface Saved {
  best: Record<string, number>; // practice mode -> best score 0..1
  lessonDone: number[];
  marks?: Record<string, number>; // other progress marks, e.g. "cut:2", "soft:quiz" -> time
  name?: string; // name printed on the certificate
  kv?: Record<string, string>; // small saved form drafts
}

const fallback: Saved = { best: {}, lessonDone: [] };

function read(): Saved {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

function write(s: Saved) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    Object.assign(fallback, s);
  }
}

export function getBest(mode: string): number | null {
  const v = read().best[mode];
  return typeof v === 'number' ? v : null;
}

export function saveBest(mode: string, score: number) {
  const s = read();
  if (!(mode in s.best) || score > s.best[mode]) {
    s.best[mode] = score;
    write(s);
  }
}

export function getLessonDone(): number[] {
  return read().lessonDone;
}

export function markLesson(step: number) {
  const s = read();
  if (!s.lessonDone.includes(step)) {
    s.lessonDone.push(step);
    write(s);
  }
}

export function getMarks(): Record<string, number> {
  return read().marks ?? {};
}

export function mark(key: string) {
  const s = read();
  s.marks = s.marks ?? {};
  if (!s.marks[key]) {
    s.marks[key] = Date.now();
    write(s);
  }
}

export function getName(): string {
  return read().name ?? '';
}

export function setName(name: string) {
  const s = read();
  s.name = name;
  write(s);
}

export function getKV(key: string): string | null {
  return read().kv?.[key] ?? null;
}

export function setKV(key: string, value: string) {
  const s = read();
  s.kv = { ...(s.kv ?? {}), [key]: value };
  write(s);
}
