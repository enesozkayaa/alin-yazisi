// Gerçek insan eklem ölçülerine en yakın, yere kaymadan basan, tamamen düzgün adım eğrisi (en küçük kareler)
const D = Math.PI / 180, { sin, cos, max, min, abs, PI, sqrt, floor, hypot, atan2, acos } = Math;
const G = { a: 0.4072, b: 0.4183, ha: 0.1136, zb: 0.1192, zh: -0.0506, uy: 0.9365, tl: 0.062 };
const yum = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, kes = x => x - floor(x);
function bilek(eg) { const c = cos(eg), s = sin(eg); return eg >= 0 ? [G.ha * s - G.zb * c, G.ha * c + G.zb * s] : [G.zh - G.zb + G.ha * s - G.zh * c, G.ha * c + G.zh * s]; }
const ara = (L, u) => { u = kes(u) * 100; let i = 0; while (i < L.length - 2 && L[i + 1][0] < u) i++; const a = L[i], b = L[i + 1]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); };
const yumusakNorm = (L, n = 4) => { const N = 200, o = []; for (let i = 0; i < N; i++) { let t = 0, w = 0; for (let k = -n; k <= n; k++) { const g = Math.exp(-(k * k) / (n * n * 0.35)); t += ara(L, (i + k) / N) * g; w += g; } o.push(t / w); } return u => { const q = kes(u) * N, i = floor(q), f = q - i; return o[i % N] * (1 - f) + o[(i + 1) % N] * f; }; };
const NORM = {
  yuru: { uyluk: [[0, 26], [5, 25.5], [10, 23], [20, 15], [30, 5], [40, -5], [50, -14], [54, -16.5], [58, -16], [63, -10], [70, 6], [80, 21], [87, 26.5], [94, 27], [100, 26]], diz: [[0, 6], [5, 12], [10, 18], [14, 20.5], [20, 19], [25, 15], [30, 11], [35, 8], [40, 6], [45, 8], [50, 14], [55, 26], [60, 40], [65, 54], [70, 63], [73, 64.5], [76, 62], [80, 53], [85, 35], [90, 16], [95, 6], [100, 6]], ayak: [[0, 22], [4, 12], [8, 1], [11, 0], [34, 0], [42, -7], [48, -20], [54, -40], [60, -61], [63, -65], [68, -58], [74, -38], [80, -15], [86, 2], [92, 15], [97, 21.5], [100, 22]] },
  kos: { uyluk: [[0, 31], [5, 29], [10, 23], [15, 13], [20, 2], [25, -9], [30, -19], [35, -24], [40, -21], [48, -6], [55, 14], [62, 32], [70, 43], [77, 45], [85, 41], [93, 35], [100, 31]], diz: [[0, 17], [5, 30], [10, 40], [15, 43], [20, 38], [25, 28], [30, 19], [34, 18], [40, 33], [47, 66], [54, 94], [60, 103], [66, 98], [73, 74], [80, 43], [87, 18], [92, 11], [96, 12], [100, 17]], ayak: [[0, 7], [4, 2], [8, 0], [14, -2], [20, -16], [26, -42], [31, -64], [37, -86], [45, -103], [53, -100], [62, -70], [70, -35], [78, -6], [86, 8], [94, 10], [100, 7]] },
};
// periyodik kübik B-eğri
const taban = (n, u) => { const q = kes(u) * n, i = floor(q), t = q - i, w = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]; return [i, w]; };
const egri = (P, o, n, u) => { const [i, w] = taban(n, u); let s = 0; for (let k = 0; k < 4; k++) s += w[k] * P[o + (i + k - 1 + n) % n]; return s; };
function coz(ay) {
  const n = ay.n || 28, nm = {}; for (const e of ['uyluk', 'diz', 'ayak']) nm[e] = yumusakNorm(ay.norm[e], ay.yumN || 3); const M = 100, L = ay.L, be = ay.be, tp = u => ay.tp * D * yum(be - 0.13 * (ay.tpG || 1), be + 0.01, u);
  // değişkenler: uyluk n, diz n, ayak n, h0 c1 s1 c2 s2, xb
  const P = new Float64Array(3 * n + 6); for (let e = 0; e < 3; e++) for (let i = 0; i < n; i++) P[e * n + i] = nm[['uyluk', 'diz', 'ayak'][e]](i / n); P[3 * n] = ay.h0; P[3 * n + 1] = -ay.h1 * cos(4 * PI * ay.hf); P[3 * n + 2] = -ay.h1 * sin(4 * PI * ay.hf); P[3 * n + 5] = ay.xb;
  const Y = (P, u) => { const o = 3 * n; return P[o] + P[o + 1] * cos(4 * PI * u) + P[o + 2] * sin(4 * PI * u) + P[o + 3] * cos(8 * PI * u) + P[o + 4] * sin(8 * PI * u); };
  // yanal: ayak orta çizgiye yakın basar (kalça 9 cm dışarıda), leğen sağa sola salınır ve basan bacağın yanı hafif yüksektir
  const R = ay.r || 0, yanal = u => { const p = u < be ? 0 : (u - be) / (1 - be); return 0.09 + 0.018 * (1 - 0.5 * R) * sin(2 * PI * (u - 0.06)) - (0.060 - 0.026 * R) - (0.018 + 0.016 * R) * sin(PI * p); }, yat = u => 0.09 * sin(0.050 * (1 - 0.3 * R) * (ay.gg ?? 1) * sin(2 * PI * u - 0.3)), one = -0.0243 * (0.028 + 0.105 * R);
  const fk = (P, u) => { const t = egri(P, 0, n, u) * D, k = egri(P, n, n, u) * D, p = egri(P, 2 * n, n, u) * D, hy = Y(P, u) + yat(u), hx = ay.kdon * cos(2 * PI * (u - 0.02)) + one, dy = G.a * cos(t) + G.b * cos(t - k), xl = yanal(u); return { t, k, p, hy, hx, ax: hx + G.a * sin(t) + G.b * sin(t - k), ay: hy - sqrt(max(1e-4, dy * dy - xl * xl)) }; };
  const artik = P => {
    const r = []; const N = M; for (let i = 0; i < N; i++) {
      const u = i / N, q = fk(P, u); r.push((q.t / D - nm.uyluk(u)) / 4, (q.k / D - nm.diz(u)) / 5, (q.p / D - nm.ayak(u)) / (u > ay.duz[0] && u < ay.duz[1] ? 0.25 : 5));
      if (u <= be) { const b = bilek(-q.p), T = tp(u), X = P[3 * n + 5] - L * u + b[0] + G.tl * (1 - cos(T)), Yy = b[1] + G.tl * sin(T); r.push((q.ax - X) / (ay.bg || 0.0004), (q.ay - Yy) / (ay.bg || 0.0004)); }
      else { const c = cos(q.p), s = sin(q.p), par = q.ay + G.zb * s - G.ha * c, top = q.ay + G.zh * s - G.ha * c, k = max(0, ay.acik * yum(be, be + 0.08, u) * (1 - yum(0.93, 1, u)) - par), k2 = max(0, ay.acik * 0.6 * yum(be, be + 0.08, u) * (1 - yum(0.95, 1, u)) - top); r.push(k / 0.002, k2 / 0.002); }
      r.push(max(0, (ay.kmin || 9) - q.k / D) / 0.5);
    }
    for (let e = 0; e < 3; e++) for (let i = 0; i < n; i++) { const o = e * n, a = P[o + i], b = P[o + (i + 1) % n], c = P[o + (i + 2) % n], d = P[o + (i + 3) % n]; r.push((d - 3 * c + 3 * b - a) * (ay.duzg || 0.05)); }
    const hg = ay.hg || 0.004; r.push((P[3 * n] - ay.h0) / (ay.h0g || 0.006), P[3 * n + 3] / 0.002, P[3 * n + 4] / 0.002, (P[3 * n + 1] + ay.h1 * cos(4 * PI * ay.hf)) / hg, (P[3 * n + 2] + ay.h1 * sin(4 * PI * ay.hf)) / hg, (P[3 * n + 5] - ay.xb) / 0.05); return r;
  };
  let lam = 1e-2, r0 = artik(P), c0 = r0.reduce((s, x) => s + x * x, 0); const m = P.length;
  for (let it = 0; it < 90; it++) {
    const J = []; for (let j = 0; j < m; j++) { const h = j < 3 * n ? 1e-3 : 1e-6, s = P[j]; P[j] = s + h; const r1 = artik(P); P[j] = s; J.push(r1.map((x, i) => (x - r0[i]) / h)); }
    const A = Array.from({ length: m }, () => new Float64Array(m + 1)); for (let a = 0; a < m; a++) { for (let b = a; b < m; b++) { let s = 0; const x = J[a], y = J[b]; for (let i = 0; i < x.length; i++) s += x[i] * y[i]; A[a][b] = A[b][a] = s; } let s = 0; for (let i = 0; i < r0.length; i++) s += J[a][i] * r0[i]; A[a][m] = -s; }
    let ok = false; for (let den = 0; den < 6 && !ok; den++) { const B = A.map((q, i) => { const z = Float64Array.from(q); z[i] *= 1 + lam; z[i] += 1e-9; return z; }); for (let c = 0; c < m; c++) { let p = c; for (let i = c + 1; i < m; i++) if (abs(B[i][c]) > abs(B[p][c])) p = i; [B[c], B[p]] = [B[p], B[c]]; for (let i = c + 1; i < m; i++) { const f = B[i][c] / B[c][c]; if (f) for (let j = c; j <= m; j++) B[i][j] -= f * B[c][j]; } } const x = new Float64Array(m); for (let i = m - 1; i >= 0; i--) { let s = B[i][m]; for (let j = i + 1; j < m; j++) s -= B[i][j] * x[j]; x[i] = s / B[i][i]; }
      const Q = P.map((v, i) => v + x[i]), r1 = artik(Q), c1 = r1.reduce((s, x) => s + x * x, 0); if (c1 < c0) { P.set(Q); const d = (c0 - c1) / c0; r0 = r1; c0 = c1; lam *= 0.3; ok = true; if (d < 1e-6) it = 99; } else lam *= 5; }
    if (!ok) break;
  }
  let kay = 0; const O = []; for (let i = 0; i < 200; i++) { const u = i / 200, q = fk(P, u); if (u <= be) { const b = bilek(-q.p), T = tp(u); kay = max(kay, hypot(q.ax - (P[3 * n + 5] - L * u + b[0] + G.tl * (1 - cos(T))), q.ay - (b[1] + G.tl * sin(T)))); } O.push({ u, uyluk: q.t / D, diz: q.k / D, ayak: q.p / D, h: q.hy, ax: q.ax, ay: q.ay }); }
  const rms = e => sqrt(O.reduce((s, q) => s + (q[e] - nm[e](q.u)) ** 2, 0) / O.length);
  return { P, O, nm, xb: P[3 * n + 5], H: Array.from(P.slice(3 * n, 3 * n + 5)), kay, rms: ['uyluk', 'diz', 'ayak'].map(e => +rms(e).toFixed(2)), maliyet: c0, L, be, fk: u => fk(P, u), tp, Y: u => Y(P, u) };
}
module.exports = { coz, NORM, G, bilek, yum, kes, D };
