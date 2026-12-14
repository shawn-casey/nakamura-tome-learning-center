// Read a STEP/IGES file in the browser and estimate the turning envelope.
// The file never leaves the computer: OpenCascade (occt-import-js, LGPL-2.1)
// runs as WebAssembly from this site's own /occt folder.

export interface ProfilePoint {
  z: number; // along the turning axis, from 0
  r: number; // largest radius at that position
}

export interface StepShape {
  dia: number; // largest turning diameter, model units
  len: number; // length along the turning axis
  axis: string; // which axis was taken as the turning axis
  roundness: number; // 0 = perfectly round, larger = more off-axis features
  nonRound: boolean; // flats, slots or other non-round features on the outside
  profile: ProfilePoint[];
  points: number;
}

type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Eigenvectors of a symmetric 3x3 matrix (Jacobi rotations). */
function eigenvectors(m: number[][]): V3[] {
  const a = m.map((r) => [...r]);
  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let sweep = 0; sweep < 30; sweep++) {
    for (const [p, q] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      if (Math.abs(a[p][q]) < 1e-12) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const tt = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(tt * tt + 1);
      const s = tt * c;
      for (let k = 0; k < 3; k++) {
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = a[p][k];
        const aqk = a[q][k];
        a[p][k] = c * apk - s * aqk;
        a[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = v[k][p];
        const vkq = v[k][q];
        v[k][p] = c * vkp - s * vkq;
        v[k][q] = s * vkp + c * vkq;
      }
    }
  }
  return [0, 1, 2].map((j) => norm([v[0][j], v[1][j], v[2][j]]));
}

const SECTORS = 24;
const BINS = 64;

interface AxisFit {
  axis: V3;
  label: string;
  score: number;
  shape: Omit<StepShape, 'axis' | 'points'>;
}

function fitAxis(pts: Float64Array, n: number, axis: V3, label: string): AxisFit {
  // basis perpendicular to the axis
  const helper: V3 = Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = norm(cross(axis, helper));
  const w = cross(axis, u);
  let zmin = Infinity, zmax = -Infinity, umin = Infinity, umax = -Infinity, wmin = Infinity, wmax = -Infinity;
  for (let i = 0; i < n; i++) {
    const p: V3 = [pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]];
    const z = dot(p, axis), a = dot(p, u), b = dot(p, w);
    if (z < zmin) zmin = z;
    if (z > zmax) zmax = z;
    if (a < umin) umin = a;
    if (a > umax) umax = a;
    if (b < wmin) wmin = b;
    if (b > wmax) wmax = b;
  }
  const cu = (umin + umax) / 2;
  const cw = (wmin + wmax) / 2;
  const len = zmax - zmin || 1;
  const binMax = new Float64Array(BINS * SECTORS);
  const binHas = new Uint8Array(BINS * SECTORS);
  const profile = new Float64Array(BINS);
  let rMax = 0;
  for (let i = 0; i < n; i++) {
    const p: V3 = [pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]];
    const z = dot(p, axis);
    const a = dot(p, u) - cu;
    const b = dot(p, w) - cw;
    const r = Math.hypot(a, b);
    const bi = Math.min(BINS - 1, Math.floor(((z - zmin) / len) * BINS));
    const si = Math.min(SECTORS - 1, Math.floor(((Math.atan2(b, a) + Math.PI) / (2 * Math.PI)) * SECTORS));
    const k = bi * SECTORS + si;
    if (r > binMax[k]) binMax[k] = r;
    binHas[k] = 1;
    if (r > profile[bi]) profile[bi] = r;
    if (r > rMax) rMax = r;
  }
  // roundness: in each well-covered slice, how far the outline is from a circle
  const ratios: number[] = [];
  for (let bi = 0; bi < BINS; bi++) {
    let cnt = 0, hi = 0, lo = Infinity;
    for (let si = 0; si < SECTORS; si++) {
      const k = bi * SECTORS + si;
      if (!binHas[k]) continue;
      cnt++;
      hi = Math.max(hi, binMax[k]);
      lo = Math.min(lo, binMax[k]);
    }
    if (cnt >= SECTORS * 0.6 && hi > rMax * 0.15) ratios.push((hi - lo) / hi);
  }
  ratios.sort((x, y) => x - y);
  const median = ratios.length ? ratios[Math.floor(ratios.length / 2)] : 1;
  const offRound = ratios.length ? ratios.filter((x) => x > 0.06).length / ratios.length : 1;
  // a turned part has many round slices; penalize axes with few usable slices
  const coverage = ratios.length / BINS;
  const score = median + (coverage < 0.08 ? 1 : 0);
  const prof: ProfilePoint[] = [];
  for (let bi = 0; bi < BINS; bi++) if (profile[bi] > 0) prof.push({ z: ((bi + 0.5) / BINS) * len, r: profile[bi] });
  return {
    axis,
    label,
    score,
    shape: { dia: rMax * 2, len, roundness: median, nonRound: offRound > 0.12, profile: prof },
  };
}

/** Pick the turning axis among the model's principal axes and X/Y/Z, then measure the envelope. */
export function analyzePositions(arrays: ArrayLike<number>[]): StepShape {
  let n = 0;
  for (const a of arrays) n += Math.floor(a.length / 3);
  // cap the work for very large meshes by striding
  const stride = Math.max(1, Math.ceil(n / 400000));
  const pts = new Float64Array(Math.ceil(n / stride) * 3);
  let m = 0, idx = 0;
  for (const a of arrays) {
    for (let i = 0; i + 2 < a.length; i += 3) {
      if (idx++ % stride) continue;
      pts[m * 3] = a[i];
      pts[m * 3 + 1] = a[i + 1];
      pts[m * 3 + 2] = a[i + 2];
      m++;
    }
  }
  if (m < 4) throw new Error('empty');
  const mean: V3 = [0, 0, 0];
  for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) mean[k] += pts[i * 3 + k] / m;
  const cov = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < m; i++) {
    const d = [pts[i * 3] - mean[0], pts[i * 3 + 1] - mean[1], pts[i * 3 + 2] - mean[2]];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cov[r][c] += (d[r] * d[c]) / m;
  }
  const cands: { axis: V3; label: string }[] = [
    { axis: [1, 0, 0], label: 'X' },
    { axis: [0, 1, 0], label: 'Y' },
    { axis: [0, 0, 1], label: 'Z' },
    ...eigenvectors(cov).map((axis, i) => ({ axis, label: `PCA${i + 1}` })),
  ];
  const fits = cands.map((c) => fitAxis(pts, m, c.axis, c.label));
  fits.sort((a, b) => a.score - b.score);
  const best = fits[0];
  return { ...best.shape, axis: best.label, points: m };
}

interface OcctMesh {
  attributes: { position: { array: number[] } };
}
interface OcctResult {
  success: boolean;
  meshes: OcctMesh[];
}
interface OcctModule {
  ReadStepFile(content: Uint8Array, params: object | null): OcctResult;
  ReadIgesFile(content: Uint8Array, params: object | null): OcctResult;
}

let occt: Promise<OcctModule> | null = null;

function loadOcct(): Promise<OcctModule> {
  if (!occt) {
    occt = new Promise<OcctModule>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'occt/occt-import-js.js';
      s.async = true;
      s.onload = () => {
        const factory = (window as unknown as { occtimportjs?: (o: object) => Promise<OcctModule> }).occtimportjs;
        if (!factory) return reject(new Error('load'));
        factory({ locateFile: (f: string) => `occt/${f}` }).then(resolve, reject);
      };
      s.onerror = () => reject(new Error('load'));
      document.head.appendChild(s);
    }).catch((e) => {
      occt = null;
      throw e;
    });
  }
  return occt;
}

/** Read a STEP (or IGES) file locally and return the turning envelope. */
export async function readCadFile(file: File): Promise<StepShape> {
  const lib = await loadOcct();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const params = { linearUnit: 'millimeter', linearDeflectionType: 'bounding_box_ratio', linearDeflection: 0.002, angularDeflection: 0.12 };
  const isIges = /\.(igs|iges)$/i.test(file.name);
  const res = isIges ? lib.ReadIgesFile(bytes, params) : lib.ReadStepFile(bytes, params);
  if (!res.success || !res.meshes.length) throw new Error('parse');
  return analyzePositions(res.meshes.map((mm) => mm.attributes.position.array));
}
