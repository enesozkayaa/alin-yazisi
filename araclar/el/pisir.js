// =============================================================
// Alın Yazısı - birinci şahıs EL modelini üretir (Node): node araclar/el/pisir.js → eller-veri.js
// SAĞ el: +X başparmak yanı, +Y parmak yönü, +Z avuç içi, bilek (0,0,0). Sol el oyunda aynalanır.
// Kemikler: 0 avuç · 1-3 işaret · 4-6 orta · 7-9 yüzük · 10-12 serçe · 13-15 başparmak · 16 önkol
// =============================================================
const fs = require('fs'), path = require('path'), Y = require('./yontu.js'), { smin, smax, kis, yumusak, V, rkoni, kapsul, kure } = Y;
const RAD = Math.PI / 180;
const PAR = [
  { P: [0.0262, 0.0880, -0.0035], yay: 8, L: [0.0415, 0.0245, 0.0182], r: [0.0099, 0.0088, 0.0077, 0.0063] },
  { P: [0.0060, 0.0912, -0.0050], yay: 1.5, L: [0.0455, 0.0280, 0.0192], r: [0.0101, 0.0090, 0.0079, 0.0065] },
  { P: [-0.0134, 0.0866, -0.0040], yay: -5, L: [0.0420, 0.0265, 0.0187], r: [0.0095, 0.0085, 0.0075, 0.0061] },
  { P: [-0.0306, 0.0775, -0.0010], yay: -13.5, L: [0.0325, 0.0187, 0.0167], r: [0.0083, 0.0074, 0.0065, 0.0053] },
], BUK = [7, 18, 25];
// zincir: noktalar ve kemik eksenleri (Y kemik boyunca, Z avuç yönü, X = Y × Z büküm ekseni)
for (const p of PAR) { p.N = [p.P]; p.E = []; const f = p.yay * RAD; for (let k = 0; k < 3; k++) { const b = BUK[k] * RAD, y = [Math.sin(f) * Math.cos(b), Math.cos(f) * Math.cos(b), Math.sin(b)], z = [-Math.sin(f) * Math.sin(b), -Math.cos(f) * Math.sin(b), Math.cos(b)]; p.E.push([V.x(y, z), y, z]); p.N.push(V.t(p.N[k], V.s(y, p.L[k]))); } }
const BAS = { N: [[0.0165, 0.0150, 0.0050], [0.0425, 0.0480, 0.0140], [0.0590, 0.0745, 0.0175], [0.0672, 0.0948, 0.0178]], r: [0.0132, 0.0112, 0.0103, 0.0077], E: [], L: [] };
for (let k = 0; k < 3; k++) { const d = V.c(BAS.N[k + 1], BAS.N[k]), y = V.n(d); let z = [-0.66, 0.34, 0.67]; z = V.n(V.c(z, V.s(y, V.d(z, y)))); BAS.E.push([V.x(y, z), y, z]); BAS.L.push(V.l(d)); }

// ---------- Biçimler ----------
const EKS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function elp(c, r, E = EKS) { const [X, Yy, Z] = E, ia = 1 / r[0], ib = 1 / r[1], ic = 1 / r[2]; return (x, y, z) => { const px = x - c[0], py = y - c[1], pz = z - c[2], a = (px * X[0] + py * X[1] + pz * X[2]) * ia, b = (px * Yy[0] + py * Yy[1] + pz * Yy[2]) * ib, g = (px * Z[0] + py * Z[1] + pz * Z[2]) * ic, k0 = Math.hypot(a, b, g), k1 = Math.hypot(a * ia, b * ib, g * ic); return k0 * (k0 - 1) / (k1 || 1e-9); }; }
const kutR = (c, h, r) => (x, y, z) => { const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, g = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(g, 0)) + Math.min(Math.max(a, b, g), 0) - r; };
const git = (p, E, x, y, z) => [0, 1, 2].map(i => p[i] + E[0][i] * x + E[1][i] * y + E[2][i] * z);
// parmak: üç boğum, eklem şişliği, avuç yanında etler, tırnak yatağı
function parmak(p, bas) {
  const { N, E, r, L } = p, l = [], ek = (f, k) => l.push([f, k]);
  ek(rkoni(N[0], N[1], r[0], r[1]), 0); ek(rkoni(N[1], N[2], r[1] * 0.985, r[2]), 0.003); ek(rkoni(N[2], N[3], r[2] * 0.985, r[3]), 0.003);
  if (!bas) ek(elp(git(N[1], E[1], 0, -0.001, -0.0009), [r[1] * 1.075, 0.0092, r[1] * 1.03], E[1]), 0.0035);
  ek(elp(git(N[2], E[2], 0, -0.0005, -0.0005), [r[2] * 1.07, 0.0072, r[2] * 1.02], E[2]), 0.0030);
  if (!bas) ek(elp(git(N[0], E[0], 0, L[0] * 0.60, r[0] * 0.24), [r[0] * 0.86, L[0] * 0.29, r[0] * 0.86], E[0]), 0.004);
  ek(elp(git(N[1], E[1], 0, L[1] * 0.50, r[1] * 0.24), [r[1] * 0.86, L[1] * 0.33, r[1] * 0.84], E[1]), 0.0035);
  ek(elp(git(N[2], E[2], 0, L[2] * 0.62, r[3] * 0.24), [r[3] * 1.13, L[2] * 0.62, r[3] * 1.02], E[2]), 0.0035);
  const tC = git(N[2], E[2], 0, L[2] * 0.80, -r[3] * 0.86), tw = r[3] * (bas ? 0.90 : 0.86), tl = bas ? 0.0082 : 0.0064; p.t = { C: tC, w: tw, l: tl };
  return (x, y, z) => {
    let d = l[0][0](x, y, z); for (let i = 1; i < l.length; i++) d = smin(d, l[i][0](x, y, z), l[i][1]);
    const px = x - tC[0], py = y - tC[1], pz = z - tC[2], e = E[2], c = -(px * e[2][0] + py * e[2][1] + pz * e[2][2]); if (c > -0.004) { const a = (px * e[0][0] + py * e[0][1] + pz * e[0][2]) / tw, b = (px * e[1][0] + py * e[1][1] + pz * e[1][2]) / tl, s = Math.pow(Math.pow(Math.abs(a), 2.6) + Math.pow(Math.abs(b), 2.8), 1 / 2.7) - 1; d += 0.00050 * Math.exp(-((s / 0.17) ** 2)) * yumusak(1.05, 0.7, b) - 0.00015 * yumusak(0.1, -0.2, s); }
    return d;
  };
}
const F = PAR.map(p => parmak(p, false)), FB = (() => { const p = { ...BAS }, f = parmak(p, true); BAS.t = p.t; return f; })();
// avuç: el tarağı kemikleri, etli yanlar, çukur, bilek, önkol
const KOK = [[0.0125, 0.0120, -0.0010], [0.0030, 0.0100, -0.0020], [-0.0065, 0.0110, -0.0010], [-0.0145, 0.0140, 0.0010]];
const tarak = PAR.map((p, i) => rkoni(KOK[i], p.P, 0.0120, p.r[0] * 1.04)), dolgu = kutR([-0.0015, 0.0480, 0.0015], [0.0355, 0.0400, 0.0112], 0.0100), kiris = PAR.map((p, i) => kapsul([KOK[i][0] * 0.7, 0.012, -0.0105], [p.P[0], p.P[1] - 0.006, p.P[2] - p.r[0] * 0.93], 0.0016)), bogum = PAR.map(p => kure([p.P[0], p.P[1] - 0.001, p.P[2] - 0.0018], p.r[0] * 1.01));
const basET = V.n([0.62, 0.78, 0.10]), etB = elp([0.0225, 0.0320, 0.0110], [0.0150, 0.0290, 0.0142], [V.x(basET, [0, 0, 1]), basET, [0, 0, 1]].map(V.n)), etS = elp([-0.0265, 0.0330, 0.0075], [0.0128, 0.0330, 0.0128]), cukur = elp([-0.0010, 0.0520, 0.0310], [0.0210, 0.0300, 0.0190]), yastik = PAR.map((p, i) => elp([p.P[0] * 0.98, p.P[1] - 0.0085, 0.0062], [0.0092, 0.0105, 0.0082]));
const perde = kapsul([0.0405, 0.0520, 0.0110], [0.0290, 0.0790, 0.0010], 0.0050), ulna = kure([-0.0205, -0.0120, -0.0100], 0.0085);
function onkol(x, y, z) { const t = kis(-y / 0.05, -0.3, 1.2), a = 0.0258 + 0.0030 * t, b = 0.0178 + 0.0030 * t, q = Math.hypot(x / a, z / b); return Math.max((q - 1) * Math.min(a, b), y - 0.020); }
function el(x, y, z) {
  let d = tarak[0](x, y, z); for (let i = 1; i < 4; i++) d = smin(d, tarak[i](x, y, z), 0.011); d = smin(d, dolgu(x, y, z), 0.011); d = smin(d, onkol(x, y, z), 0.022); d = smin(d, etB(x, y, z), 0.012); d = smin(d, etS(x, y, z), 0.012); for (const f of yastik) d = smin(d, f(x, y, z), 0.008); d = smax(d, -cukur(x, y, z), 0.014);
  for (const f of bogum) d = smin(d, f(x, y, z), 0.005); let k = 1; for (const f of kiris) k = Math.min(k, f(x, y, z)); d = smin(d, k, 0.0055); d = smin(d, ulna(x, y, z), 0.012);
  let p = F[0](x, y, z); for (let i = 1; i < 4; i++) p = smin(p, F[i](x, y, z), 0.0012); d = smin(d, p, 0.0075); d = smin(d, perde(x, y, z), 0.013); return smin(d, FB(x, y, z), 0.0085);
}
// ---------- Örgü ----------
const t0 = Date.now(); let m = Y.orgu(el, [[-0.060, -0.046, -0.034], [0.086, 0.192, 0.048]], 0.00135); const ham = m.I.length / 3;
const enYakin = (p, N) => { let en = 9, s = 0, k = 0; for (let i = 0; i < 3; i++) { const a = N[i], b = N[i + 1], u = V.c(b, a), l2 = V.d(u, u), t = kis(V.d(V.c(p, a), u) / l2, 0, 1), d = V.l(V.c(p, V.t(a, V.s(u, t)))); if (d < en) { en = d; s = i; k = t; } } return [en, s, k]; };
m = Y.sadelestir(m, +process.argv[2] || 6400, (x, y, z) => { const p = [x, y, z]; let en = 9; for (const q of [...PAR, BAS]) { const c = V.c(p, q.t.C); en = Math.min(en, V.l(c)); } return en < 0.0115 ? 7 : y > 0.095 || x > 0.046 ? 2.4 : y < 0.0 ? 0.5 : 1; });
Y.oturt(m, el, 2, 0.0015); Y.normaller(m, el, 0.0009); Y.karartma(m, el, [0.003, 0.007, 0.014, 0.026]);
{ let ters = 0; const P = m.P, N = m.N; for (let i = 0; i < m.I.length; i += 3) { const [a, b, c] = [m.I[i] * 3, m.I[i + 1] * 3, m.I[i + 2] * 3], n = V.x([0, 1, 2].map(k => P[b + k] - P[a + k]), [0, 1, 2].map(k => P[c + k] - P[a + k])); if (n[0] * N[a] + n[1] * N[a + 1] + n[2] * N[a + 2] < 0) ters++; } if (ters > m.I.length / 6) for (let i = 0; i < m.I.length; i += 3) { const s = m.I[i + 1]; m.I[i + 1] = m.I[i + 2]; m.I[i + 2] = s; } console.log('ters', ters); }
// ---------- Köşe bilgileri: ağırlık, parmak yeri, tırnak ----------
const n = m.P.length / 3, KI = new Uint8Array(n * 4), KW = new Uint8Array(n * 4), EL = new Uint8Array(n * 4), TR = new Int8Array(n * 2);
for (let i = 0; i < n; i++) {
  const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], N = [m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]], w = new Map([[0, 1]]), ek = (k, v) => { if (v > 0.002) w.set(k, (w.get(k) || 0) + v); };
  const par = PAR.map((q, f) => { const [d, s, t] = enYakin(p, q.N), r = q.r[s] + (q.r[s + 1] - q.r[s]) * t, c = V.c(p, q.N[s]); let a = V.d(c, q.E[s][1]); for (let k = 0; k < s; k++) a += q.L[k]; return { f, d: d - r, s, a, av: V.d(N, q.E[s][2]) }; }).sort((a, b) => a.d - b.d);
  const [bd, bs, bt] = enYakin(p, BAS.N), br = BAS.r[bs] + (BAS.r[bs + 1] - BAS.r[bs]) * bt, be = bd - br; let ba = V.d(V.c(p, BAS.N[bs]), BAS.E[bs][1]); for (let k = 0; k < bs; k++) ba += BAS.L[k];
  // başparmak payı
  const uc = yumusak(BAS.L[0] - 0.016, BAS.L[0] - 0.002, ba) * yumusak(0.006, 0.001, be - Math.max(0, par[0].d) * 0.9), kokP = yumusak(-0.006, 0.026, ba) * yumusak(0.0100, 0.0000, be) * (p[0] > 0.004 ? yumusak(0.004, 0.014, p[0]) : 0), bw = Math.max(uc, kokP); let bol = 1;
  if (bw > 0) { const m1 = yumusak(BAS.L[0] - 0.0095, BAS.L[0] + 0.0095, ba), m2 = yumusak(BAS.L[0] + BAS.L[1] - 0.0085, BAS.L[0] + BAS.L[1] + 0.0085, ba); w.set(0, 1 - bw); ek(13, bw * (1 - m1)); ek(14, bw * m1 * (1 - m2)); ek(15, bw * m1 * m2); bol = 1 - bw; }
  // parmak payları
  const w2 = 0.5 * yumusak(0.0045, 0, par[1].d - par[0].d); let top = 0; [[par[0], 1 - w2], [par[1], w2]].forEach(([q, v]) => { const g = PAR[q.f], ka = q.av > 0 ? 0.005 * q.av : 0.003 * q.av, m0 = yumusak(-0.0115 + ka, 0.0125 + ka, q.a) * v * bol, m1 = yumusak(g.L[0] - 0.0078, g.L[0] + 0.0078, q.a), m2 = yumusak(g.L[0] + g.L[1] - 0.0066, g.L[0] + g.L[1] + 0.0066, q.a), k = 1 + q.f * 3; top += m0; ek(k, m0 * (1 - m1)); ek(k + 1, m0 * m1 * (1 - m2)); ek(k + 2, m0 * m1 * m2); });
  w.set(0, Math.max(0, w.get(0) - top)); const on = yumusak(0.010, -0.020, p[1]); if (on > 0) { w.set(0, w.get(0) * (1 - on)); ek(16, on); }
  const s = [...w].filter(a => a[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), T = s.reduce((a, b) => a + b[1], 0); let kal = 255; s.forEach(([k, v], j) => { const q = j === s.length - 1 ? kal : Math.min(kal, Math.round(v / T * 255)); KI[i * 4 + j] = k; KW[i * 4 + j] = q; kal -= q; });
  // parmak boyunca yer (0 kök · 1 · 2 eklem · 3 uç), avuç yanı, karartma, hangi parmak
  const basMi = uc > 0.5, q = basMi ? BAS : PAR[par[0].f], ss = basMi ? bs : par[0].s, a = basMi ? ba : par[0].a; let yer = 0, g = a; for (let k = 0; k < 3; k++) { if (g <= q.L[k] || k === 2) { yer = k + g / q.L[k]; break; } g -= q.L[k]; } const parmakta = basMi || par[0].a > 0.004, pal = parmakta ? V.d(N, q.E[ss][2]) : N[2];
  EL[i * 4] = Math.round(kis(yer / 3.4, 0, 1) * 255); EL[i * 4 + 1] = Math.round((pal * 0.5 + 0.5) * 255); EL[i * 4 + 2] = Math.round(kis(m.A[i], 0, 1) * 255); EL[i * 4 + 3] = basMi ? 200 : parmakta ? 20 + par[0].f * 40 : 255;
  const c = V.c(p, q.t.C), e = q.E[2]; TR[i * 2] = Math.round(kis(V.d(c, e[0]) / q.t.w / 4, -1, 1) * 127); TR[i * 2 + 1] = Math.round(kis(V.d(c, e[1]) / q.t.l / 4, -1, 1) * 127);
}
// ---------- Paketle ----------
const OL = 0.2, P16 = new Int16Array(n * 3), N8 = new Int8Array(n * 3); for (let i = 0; i < n * 3; i++) { P16[i] = Math.round(m.P[i] / OL * 32767); N8[i] = Math.round(m.N[i] * 127); }
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), yv = v => +v.toFixed(5), kemik = [[0, 0, 0, ...EKS.flat()]]; for (const q of [...PAR, BAS]) for (let k = 0; k < 3; k++) kemik.push([...q.N[k], ...q.E[k].flat()].map(yv)); kemik.push([0, 0, 0, ...EKS.flat()]);
const cikti = { n, ol: OL, kemik, boy: [...PAR, BAS].map(q => q.L.map(yv)), yari: [...PAR, BAS].map(q => q.r), P: b64(P16), N: b64(N8), E: b64(EL), T: b64(TR), KI: b64(KI), KW: b64(KW), I: b64(Uint16Array.from(m.I)) };
fs.writeFileSync(path.join(__dirname, '../../eller-veri.js'), '// Bu dosya elle yazılmaz: araclar/el/pisir.js üretir (birinci şahıs el modeli). Açan: eller.js\nconst EllerVeri = ' + JSON.stringify(cikti) + ';\n');
console.log('ham üçgen', ham, '→', m.I.length / 3, 'köşe', n, 'dosya KB', Math.round(fs.statSync(path.join(__dirname, '../../eller-veri.js')).size / 1024), Date.now() - t0, 'ms');
