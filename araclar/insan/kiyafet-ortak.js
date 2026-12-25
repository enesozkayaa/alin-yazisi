// =============================================================
// Kıyafet pişirme yardımcıları: tüp alanları, temiz kesim, dikiş payı, uv, birleştirme, örtü haritası
// =============================================================
const fs = require('fs'), path = require('path');
const Y = require('./yontu.js'), B = require('./beden.js'), Ku = require('./kumas.js'); const { kis, yumusak, V, smin, smax, rkoni, elips, kapsul, kure, kutu, fbm } = Y;
const S = B.S, E = B.E, W = B.W, DEPO = path.join(__dirname, 'pisen');

// ---------- Tüp: yüksekliğe göre genişliği değişen elips kesitli gövde  [[y, en, derinlik, zMerkez, (xMerkez)], ...] (y artan) ----------
function tup(L) {
  const n = L.length, al = (y, k) => { if (y <= L[0][0]) return L[0][k] || 0; if (y >= L[n - 1][0]) return L[n - 1][k] || 0; let i = 0; while (y > L[i + 1][0]) i++; const p0 = L[Math.max(0, i - 1)], p1 = L[i], p2 = L[i + 1], p3 = L[Math.min(n - 1, i + 2)], t = (y - p1[0]) / (p2[0] - p1[0]), a = p1[k] || 0, b = p2[k] || 0, m1 = ((b - (p0[k] || 0)) / (p2[0] - p0[0] || 1)) * (p2[0] - p1[0]), m2 = (((p3[k] || 0) - a) / (p3[0] - p1[0] || 1)) * (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * b + (t3 - t2) * m2; };
  const ust = L[n - 1][0], alt = L[0][0];
  return (x, y, z) => { const a = al(y, 1), b = al(y, 2), c = al(y, 3), x0 = al(y, 4), u = x - x0, w = z - c, k0 = Math.hypot(u / a, w / b), k1 = Math.hypot(u / (a * a), w / (b * b)); const d = k1 < 1e-9 ? -Math.min(a, b) : k0 * (k0 - 1) / k1; return Math.max(d, y - ust - 0.02, alt - 0.02 - y); };
}
// Kol yönünde konum: 0 omuz, 0.285 dirsek, 0.537 bilek
const kolT = (x, y, z) => { const px = Math.abs(x) - S[0], py = y - S[1], pz = z - S[2], t = px * B.kolY[0] + py * B.kolY[1]; if (t < 0.285) return t; const q = (Math.abs(x) - E[0]) * B.onY[0] + (y - E[1]) * B.onY[1] + (z - E[2]) * B.onY[2]; return Math.max(0.285, 0.285 + q); };
const kolAyir = (x, y) => (Math.abs(x) - S[0]) * 0.94 - (y - S[1]) * 0.05 * 0;                     // >0: kol tarafı
const kolu = (r0, r1, r2, r3 = r2) => { const O = V.t(S, V.s(B.kolY, -0.01)), M2 = V.t(E, V.s(B.onY, 0.13)), a = rkoni(O, E, r0, r1), b = rkoni(E, M2, r1, r2), c = rkoni(M2, V.t(W, V.s(B.onY, 0.05)), r2, r3); return (x, y, z) => smin(a(x, y, z), smin(b(x, y, z), c(x, y, z), 0.02), 0.03); };
const ayna = f => (x, y, z) => f(Math.abs(x), y, z);
// Bacak ekseni
const bacX = y => y > 0.885 ? 0.096 : y > 0.512 ? 0.112 - (y - 0.512) / 0.373 * 0.016 : 0.112 + (0.512 - y) / 0.428 * 0.012, bacZ = y => y > 0.885 ? 0.002 : y > 0.512 ? 0.012 - (y - 0.512) / 0.373 * 0.010 : 0.012 - (0.512 - y) / 0.428 * 0.038;
// paça: [[y, yarıçapX, yarıçapZ, zKayma], ...]
function paca(L) { return tup(L.map(([y, a, b, c]) => [y, a, b ?? a, bacZ(y) + (c || 0), bacX(y)])); }

// ---------- Temiz kesim: g(x,y,z) > 0 kalır ----------
function kirp(m, g) {
  const P = Array.from(m.P), n = P.length / 3, G = new Float64Array(n); for (let i = 0; i < n; i++) G[i] = g(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const kes = (a, b) => { let t = G[a] / (G[a] - G[b]); return t; };
  for (let i = 0; i < m.I.length; i += 3) for (let e = 0; e < 3; e++) { const a = m.I[i + e], b = m.I[i + (e + 1) % 3]; if (G[a] * G[b] >= 0) continue; const t = kes(a, b); if (t < 0.28) { for (let k = 0; k < 3; k++) P[a * 3 + k] += (P[b * 3 + k] - P[a * 3 + k]) * t; G[a] = 0; } else if (t > 0.72) { for (let k = 0; k < 3; k++) P[b * 3 + k] += (P[a * 3 + k] - P[b * 3 + k]) * (1 - t); G[b] = 0; } }
  const I = [], yeni = new Map(), ara = (a, b) => { const k = a < b ? a * n + b : b * n + a; let v = yeni.get(k); if (v === undefined) { const t = kes(a, b); v = P.length / 3; for (let e = 0; e < 3; e++) P.push(P[a * 3 + e] + (P[b * 3 + e] - P[a * 3 + e]) * t); yeni.set(k, v); } return v; };
  for (let i = 0; i < m.I.length; i += 3) { const v = [m.I[i], m.I[i + 1], m.I[i + 2]], s = v.map(q => G[q]); if (s.every(q => q >= 0) ) { if (s.some(q => q > 0)) I.push(...v); continue; } if (s.every(q => q <= 0)) continue; const c = []; for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3]; if (G[a] >= 0) c.push(a); if (G[a] * G[b] < 0) c.push(ara(a, b)); } for (let q = 1; q + 1 < c.length; q++) I.push(c[0], c[q], c[q + 1]); }
  return Y.sikistir({ P: new Float64Array(P), I: new Uint32Array(I) });
}
// Açık kenar köşeleri
function kenarlar(m) { const n = m.P.length / 3, S2 = new Map(); for (let i = 0; i < m.I.length; i += 3) for (let e = 0; e < 3; e++) { const a = m.I[i + e], b = m.I[i + (e + 1) % 3], k = a < b ? a * n + b : b * n + a, v = S2.get(k); if (v) v.s++; else S2.set(k, { a, b, s: 1 }); } const l = []; S2.forEach(v => { if (v.s === 1) l.push([v.a, v.b]); }); return l; }
// Kumaş kalınlığı: açık kenarları içeri kıvır (paylar). Doku dikişinde ikiye ayrılmış köşeler aynı yerdeyse uç sayılmaz
function kivir(m, t = 0.004, ic = 0.012) {
  const nn = m.P.length / 3, gr = new Int32Array(nn), GM = new Map(), ES = new Map(), kn = (a, b) => { const x = gr[a], y = gr[b]; return x < y ? x * nn + y : y * nn + x; }; for (let i = 0; i < nn; i++) { const k = Math.round(m.P[i * 3] * 2e4) + ',' + Math.round(m.P[i * 3 + 1] * 2e4) + ',' + Math.round(m.P[i * 3 + 2] * 2e4); let q = GM.get(k); if (q === undefined) { q = GM.size; GM.set(k, q); } gr[i] = q; } for (let i = 0; i < m.I.length; i += 3) for (let e = 0; e < 3; e++) { const k = kn(m.I[i + e], m.I[i + (e + 1) % 3]); ES.set(k, (ES.get(k) || 0) + 1); }
  const l = kenarlar(m).filter(([a, b]) => ES.get(kn(a, b)) === 1); if (!l.length) return m; const P = Array.from(m.P), N = Array.from(m.N), A = m.A ? Array.from(m.A) : null, U = m.U ? Array.from(m.U) : null, I = Array.from(m.I), n0 = P.length / 3, yon = new Map();
  // kenardan içeri doğru yön: kenara komşu üçgenin ortası
  const ek = (i, d) => { const v = yon.get(i) || [0, 0, 0]; yon.set(i, [v[0] + d[0], v[1] + d[1], v[2] + d[2]]); }, ken = new Set(l.map(([a, b]) => a * n0 + b));
  for (let i = 0; i < m.I.length; i += 3) for (let e = 0; e < 3; e++) { const a = m.I[i + e], b = m.I[i + (e + 1) % 3], c = m.I[i + (e + 2) % 3]; if (!ken.has(a * n0 + b)) continue; const pa = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], pb = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], pc = [P[c * 3], P[c * 3 + 1], P[c * 3 + 2]], ab = V.n(V.c(pb, pa)); let d = V.c(pc, pa); d = V.n(V.c(d, V.s(ab, V.d(d, ab)))); ek(gr[a], d); ek(gr[b], d); }
  const y1 = new Map(), y2 = new Map(); new Set(l.flat()).forEach(i => { const D = V.n(yon.get(gr[i])), nr = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; const q1 = V.c(V.t(p, V.s(D, -0.0015)), V.s(nr, t)), q2 = V.c(V.t(p, V.s(D, ic)), V.s(nr, t * 1.1)); const dis = V.s(D, -1); y1.set(i, P.length / 3); P.push(...q1); N.push(...V.n(V.c(V.s(dis, 0.7), V.s(nr, 0.7)))); y2.set(i, P.length / 3); P.push(...q2); N.push(...V.s(nr, -1)); if (A) A.push(A[i] * 0.75, A[i] * 0.35); if (U) U.push(U[i * 2], U[i * 2 + 1], U[i * 2] + 0.004, U[i * 2 + 1] + 0.01); });
  l.forEach(([a, b]) => { const a1 = y1.get(a), b1 = y1.get(b), a2 = y2.get(a), b2 = y2.get(b); if (a1 === undefined || b1 === undefined) return; I.push(b, a, a1, b, a1, b1, b1, a1, a2, b1, a2, b2); });
  return { ...m, P: new Float64Array(P), N: new Float64Array(N), A: A ? new Float64Array(A) : null, U: U ? new Float64Array(U) : null, I: new Uint32Array(I) };
}

// ---------- Yakın köşe araması ----------
function yakin(P, h = 0.02) { const H = new Map(), n = P.length / 3, k = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + (c + 512); for (let i = 0; i < n; i++) { const q = k(Math.floor(P[i * 3] / h), Math.floor(P[i * 3 + 1] / h), Math.floor(P[i * 3 + 2] / h)); let l = H.get(q); if (!l) H.set(q, l = []); l.push(i); } return (x, y, z, r, f) => { const a = Math.floor((x - r) / h), b = Math.floor((x + r) / h), c = Math.floor((y - r) / h), d = Math.floor((y + r) / h), e = Math.floor((z - r) / h), g = Math.floor((z + r) / h); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (let l = e; l <= g; l++) { const L = H.get(k(i, j, l)); if (L) for (const v of L) { const D = (P[v * 3] - x) ** 2 + (P[v * 3 + 1] - y) ** 2 + (P[v * 3 + 2] - z) ** 2; if (D < r * r) f(v, D); } } }; }
// Ayrıntılı ağdan sade ağa normal ve kıvrım gölgesi taşı
function tasi(sade, ince, r = 0.016, guc = 1) {
  const n = ince.P.length / 3, kom = Array.from({ length: n }, () => []); for (let i = 0; i < ince.I.length; i += 3) for (let e = 0; e < 3; e++) kom[ince.I[i + e]].push(ince.I[i + (e + 1) % 3]);
  let C = new Float64Array(n); for (let i = 0; i < n; i++) { const l = kom[i]; if (!l.length) continue; let x = 0, y = 0, z = 0, L = 0; l.forEach(j => { x += ince.P[j * 3] - ince.P[i * 3]; y += ince.P[j * 3 + 1] - ince.P[i * 3 + 1]; z += ince.P[j * 3 + 2] - ince.P[i * 3 + 2]; L += Math.hypot(ince.P[j * 3] - ince.P[i * 3], ince.P[j * 3 + 1] - ince.P[i * 3 + 1], ince.P[j * 3 + 2] - ince.P[i * 3 + 2]); }); C[i] = (x * ince.N[i * 3] + y * ince.N[i * 3 + 1] + z * ince.N[i * 3 + 2]) / (L || 1); }
  for (let t = 0; t < 3; t++) { const D = new Float64Array(n); for (let i = 0; i < n; i++) { let s = C[i], w = 1; for (const j of kom[i]) { s += C[j]; w++; } D[i] = s / w; } C = D; }
  const ara = yakin(ince.P, 0.02), m = sade.P.length / 3, N = new Float64Array(m * 3), A = new Float64Array(m), sN = Y.agNormal({ ...sade }).N;
  for (let i = 0; i < m; i++) { let x = 0, y = 0, z = 0, w = 0, c = 0; for (let R = r; w === 0 && R < 0.1; R *= 1.7) ara(sade.P[i * 3], sade.P[i * 3 + 1], sade.P[i * 3 + 2], R, (v, d) => { const dn = ince.N[v * 3] * sN[i * 3] + ince.N[v * 3 + 1] * sN[i * 3 + 1] + ince.N[v * 3 + 2] * sN[i * 3 + 2]; if (dn < 0.1) return; const q = Math.exp(-d / (R * R) * 5); x += ince.N[v * 3] * q; y += ince.N[v * 3 + 1] * q; z += ince.N[v * 3 + 2] * q; c += C[v] * q; w += q; }); if (!w) { x = sN[i * 3]; y = sN[i * 3 + 1]; z = sN[i * 3 + 2]; w = 1; } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; A[i] = kis(1 - c / w * 5.5 * guc, 0.25, 1); }
  sade.N = N; sade.A = A; return sade;
}

// ---------- UV: kol, bacak ve gövde çevresine silindir gibi sar (metre) ----------
function uvSil(m, o = {}) {
  const n = m.P.length / 3, nT = m.I.length / 3, P = [], N = [], A = [], U = [], I = [], har = new Map();
  const bol = o.bolge || ((x, y, z) => { if (Math.abs(x) > 0.15 && kolT(x, y, z) > 0.0 && B.kolP(Math.abs(x), y, z) < B.govdeP(Math.abs(x), y, z) - 0.012) return x > 0 ? 1 : 2; if (y < (o.kasik ?? 0.80) && !o.etek) return x > 0 ? 3 : 4; return 0; });
  const uv = (b, x, y, z) => {
    if (b === 1 || b === 2) { const s = b === 1 ? 1 : -1, X = x * s, t = kolT(X, y, z), on = t > 0.285, O = on ? E : S, D = on ? B.onY : B.kolY, q = [X - O[0], y - O[1], z - O[2]], e1 = V.n(V.c([0, 0, 1], V.s(D, D[2]))), e2 = V.x(D, e1), a = Math.atan2(V.d(q, e2), -V.d(q, e1)) * s; return [a, -t, o.rKol ?? 0.055]; }
    if (b >= 3) { const cx = bacX(y) * (b === 3 ? 1 : -1), cz = bacZ(y), s = b === 3 ? 1 : -1; return [Math.atan2((x - cx) * s, z - cz) * s, y, o.rBacak ?? 0.08]; }
    return [Math.atan2(x, z + 0.005), y, o.rGovde ?? 0.155];
  };
  const kose = (v, b, sar) => { const k = v * 64 + b * 8 + sar + 2; let i = har.get(k); if (i !== undefined) return i; i = P.length / 3; const x = m.P[v * 3], y = m.P[v * 3 + 1], z = m.P[v * 3 + 2], q = uv(b, x, y, z); P.push(x, y, z); N.push(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]); A.push(m.A ? m.A[v] : 1); U.push((q[0] + sar * 2 * Math.PI) * q[2], q[1]); har.set(k, i); return i; };
  for (let t = 0; t < nT; t++) { const v = [m.I[t * 3], m.I[t * 3 + 1], m.I[t * 3 + 2]], c = [0, 1, 2].map(k => (m.P[v[0] * 3 + k] + m.P[v[1] * 3 + k] + m.P[v[2] * 3 + k]) / 3), b = bol(...c), a = v.map(q => uv(b, m.P[q * 3], m.P[q * 3 + 1], m.P[q * 3 + 2])[0]), sar = [0, 0, 0]; const mx = Math.max(...a); for (let e = 0; e < 3; e++) if (mx - a[e] > Math.PI) sar[e] = 1; I.push(...v.map((q, e) => kose(q, b, sar[e]))); }
  return { ...m, P: new Float64Array(P), N: new Float64Array(N), A: new Float64Array(A), U: new Float64Array(U), I: new Uint32Array(I) };
}
// Kutu izdüşümü uv (sert parçalar)
function uvKutu(m) { if (m.U) return m; const P = [], N = [], A = [], U = [], I = [], har = new Map(), K = [], M = []; const nT = m.I.length / 3; for (let t = 0; t < nT; t++) { const v = [m.I[t * 3], m.I[t * 3 + 1], m.I[t * 3 + 2]]; let nx = 0, ny = 0, nz = 0; v.forEach(q => { nx += m.N[q * 3]; ny += m.N[q * 3 + 1]; nz += m.N[q * 3 + 2]; }); const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), b = ax > ay && ax > az ? (nx > 0 ? 0 : 1) : ay > az ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5; v.forEach(q => { const k = q * 8 + b; let i = har.get(k); if (i === undefined) { i = P.length / 3; const x = m.P[q * 3], y = m.P[q * 3 + 1], z = m.P[q * 3 + 2]; P.push(x, y, z); N.push(m.N[q * 3], m.N[q * 3 + 1], m.N[q * 3 + 2]); A.push(m.A ? m.A[q] : 1); if (m.K) K.push(m.K[q]); if (m.M) M.push(m.M[q]); U.push(...(b === 0 ? [-z, y] : b === 1 ? [z, y] : b === 2 ? [x, -z] : b === 3 ? [x, z] : b === 4 ? [x, y] : [-x, y])); har.set(k, i); } I.push(i); }); } return { ...m, P: new Float64Array(P), N: new Float64Array(N), A: new Float64Array(A), U: new Float64Array(U), K: m.K ? K : null, M: m.M ? M : null, I: new Uint32Array(I) }; }

// Parçaları birleştir: her parça {m, k: kemik ağırlığı (ad | [[ad, w]] | null=bedene göre), mk: [r,g,b] maske}
function birlestir(L) { const P = [], N = [], A = [], U = [], I = [], K = [], M = []; const uvVar = L.every(p => p.m.U); L.forEach(({ m, k, mk }) => { const o = P.length / 3, n = m.P.length / 3; for (let i = 0; i < n; i++) { P.push(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]); N.push(m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]); A.push(m.A ? m.A[i] : 1); if (uvVar) U.push(m.U[i * 2], m.U[i * 2 + 1]); K.push(m.K && m.K[i] ? m.K[i] : k || null); M.push(m.M && m.M[i] ? m.M[i] : mk || null); } for (const v of m.I) I.push(v + o); }); return { P: new Float64Array(P), N: new Float64Array(N), A: new Float64Array(A), U: uvVar ? new Float64Array(U) : null, I: new Uint32Array(I), K, M }; }
// x'e göre aynala (sağ taraf): kemik adlarındaki L → R
function aynala(m, k) { const P = Float64Array.from(m.P), N = Float64Array.from(m.N), I = Uint32Array.from(m.I), U = m.U ? Float64Array.from(m.U) : null; for (let i = 0; i < P.length; i += 3) { P[i] *= -1; N[i] *= -1; } if (U) for (let i = 0; i < U.length; i += 2) U[i] *= -1; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } const r = s => (typeof s === 'string' ? s.replace(/L$/, 'R') : s && s.map(([a, w]) => [a.replace(/L$/, 'R'), w])); return { ...m, P, N, I, U, K: m.K ? m.K.map(r) : null, ks: r(k) }; }
const cift = p => { const a = aynala(p.m, p.k); return [p, { ...p, m: a, k: a.ks }]; };

// ---------- Beden ızgarası (bir kez hesaplanır, diskte durur) ----------
let IZ = null;
function bedenIzgara() {
  if (IZ) return IZ; const f = path.join(DEPO, 'izgara.f32'), kaynak = Math.max(fs.statSync(path.join(__dirname, 'beden.js')).mtimeMs, fs.statSync(path.join(__dirname, 'yontu.js')).mtimeMs), a = [-0.66, -0.05, -0.30], b = [0.66, 1.90, 0.32], h = 0.0125;
  const n = [0, 1, 2].map(e => Math.ceil((b[e] - a[e]) / h) + 1); let D;
  if (fs.existsSync(f) && fs.statSync(f).mtimeMs > kaynak) { const q = fs.readFileSync(f); D = new Float32Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength)); }
  if (!D || D.length !== n[0] * n[1] * n[2]) { const g = B.beden(B.YUZLER[0]); D = new Float32Array(n[0] * n[1] * n[2]); const yy = n[0]; for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = Math.floor(n[0] / 2) - 1; i < n[0]; i++) { const x = a[0] + i * h, v = g(x, a[1] + j * h, a[2] + k * h); D[i + yy * (j + n[1] * k)] = v; const q = Math.round((-x - a[0]) / h); if (q >= 0) D[q + yy * (j + n[1] * k)] = v; } fs.writeFileSync(f, Buffer.from(D.buffer)); }
  const sx = n[0], sxy = n[0] * n[1]; IZ = (x, y, z) => { const u = kis((x - a[0]) / h, 0, n[0] - 1.001), v = kis((y - a[1]) / h, 0, n[1] - 1.001), w = kis((z - a[2]) / h, 0, n[2] - 1.001), X = u | 0, Y2 = v | 0, Z = w | 0, p = X + sx * Y2 + sxy * Z, s = u - X, t = v - Y2, r = w - Z; const c0 = (D[p] * (1 - s) + D[p + 1] * s) * (1 - t) + (D[p + sx] * (1 - s) + D[p + sx + 1] * s) * t, c1 = (D[p + sxy] * (1 - s) + D[p + sxy + 1] * s) * (1 - t) + (D[p + sxy + sx] * (1 - s) + D[p + sxy + sx + 1] * s) * t; return c0 * (1 - r) + c1 * r; }; return IZ;
}
// Örtü haritası: bu kıyafet bedenin hangi köşelerini tamamen örtüyor?
function ortu(ince, pay = 0.030, uzak = 0.075, kolsuz = false, kat = 1.7, ek = null) {
  const J = JSON.parse(fs.readFileSync(path.join(DEPO, 'govde.json'))), b = fs.readFileSync(path.join(DEPO, 'govde.bin')), n = J.n, pos = new Uint16Array(b.buffer.slice(b.byteOffset + J.yer[0][0], b.byteOffset + J.yer[0][0] + n * 6)), nor = new Int8Array(b.buffer.slice(b.byteOffset + J.yer[1][0], b.byteOffset + J.yer[1][0] + n * 4)), out = Buffer.alloc(Math.ceil(n / 8)); let say = 0;
  const kn = new Set(); kenarlar(ince).forEach(([a, c]) => { kn.add(a); kn.add(c); }); const kP = []; kn.forEach(i => kP.push(ince.P[i * 3], ince.P[i * 3 + 1], ince.P[i * 3 + 2])); const ara = yakin(ince.P, 0.03), araK = yakin(kP, 0.05), iz = bedenIzgara(), kB = []; for (let i = 0; i < kP.length; i += 3) kB.push((pay + kat * Math.max(0, iz(kP[i], kP[i + 1], kP[i + 2]) - 0.008)) ** 2);      // bol duran kenarın altı daha geniş açık kalır
  for (let i = 0; i < n; i++) { const p = [0, 1, 2].map(e => J.lo[e] + pos[i * 3 + e] / 65535 * (J.hi[e] - J.lo[e])), N = [nor[i * 4] / 127, nor[i * 4 + 1] / 127, nor[i * 4 + 2] / 127]; let var_ = false, kenar = false; if (ek && ek(...p)) { out[i >> 3] |= 1 << (i & 7); say++; continue; } if (kolsuz && Math.abs(p[0]) > 0.185 && kolT(...p) > -0.03) continue; ara(p[0], p[1], p[2], uzak, (v, d) => { if (var_) return; const q = [ince.P[v * 3] - p[0], ince.P[v * 3 + 1] - p[1], ince.P[v * 3 + 2] - p[2]], l = Math.sqrt(d) || 1e-9; if (V.d(q, N) > l * 0.55 || l < 0.012) var_ = true; }); if (!var_) continue; araK(p[0], p[1], p[2], 0.20, (v, d) => { if (d < kB[v]) kenar = true; }); if (kenar) continue; out[i >> 3] |= 1 << (i & 7); say++; }
  return { b64: out.toString('base64'), say };
}
module.exports = { Y, B, Ku, tup, kolT, kolu, ayna, bacX, bacZ, paca, kirp, kenarlar, kivir, yakin, tasi, uvSil, uvKutu, birlestir, aynala, cift, bedenIzgara, ortu, S, E, W, kis, yumusak, V, smin, smax, rkoni, elips, kapsul, kure, kutu, fbm };
