// =============================================================
// TİPLERİ BİRLEŞTİR: parçalar → tek ağ (kemik ağırlıkları, görünmeyen iç yüzler atılır, vücut ölçüsü,
// yumuşak gölge, uzak modeller) → sıkıştırılmış veri
// =============================================================
const fs = require('fs'), path = require('path'), zlib = require('zlib'), v8 = require('v8');
const K = require('./giysi-ortak.js'), { Y, B, V, kis, yumusak, kolT, aynala, DEPO, PI, yerlestir } = K, { TIP, ESYA } = require('./tipler.js'), { pacaBagla } = require('./paca.js'), { kaba } = require('./kaba.js'), bati = require('./giysiler.js'), J = B.J;
const KEM = [...B.KEMIK, 'is1L', 'is2L', 'dg1L', 'dg2L', 'bpL', 'is1R', 'is2R', 'dg1R', 'dg2R', 'bpR', 'sapka', 'ek', 'topuz', 'horoz', ...Array.from({ length: 8 }, (_, i) => 'e' + i), ...Array.from({ length: 8 }, (_, i) => 'f' + i), 'kolTL', 'kolTR'], KN = Object.fromEntries(KEM.map((k, i) => [k, i]));
const ay = p => [-p[0], p[1], p[2]], KEP = { is1: B.elD(0.088, 0.030, -0.002), is2: B.elD(0.126, 0.034, 0.010), dg1: B.elD(0.0885, -0.009, -0.002), dg2: B.elD(0.1285, -0.011, 0.010), bp: B.elD(0.044, 0.050, 0.018) };
// toplu tabancanın sağ eldeki yeri (bağlama duruşunda)
const SILAH = { Z: ay(B.elA), Y: ay(B.elT), p: ay(B.elD(0.060, 0.004, 0.0275)) }; SILAH.X = V.x(SILAH.Y, SILAH.Z);
const KOLSUZ = new Set(['suveter', 'corap', 'corap_kisa', 'canta_sirt']);
const sagAd = k => (typeof k === 'string' ? k.replace(/L$/, 'R') : k && k.map(([a, w]) => [a.replace(/L$/, 'R'), w]));

// ================= Kemik ağırlıkları =================
const burgu = (L, x, y, z) => { const o = []; for (const [k, w] of L) { if (k === 'kolL' || k === 'kolR') { const f = yumusak(0.03, 0.24, kolT(x, y, z)); o.push([k, w * (1 - f)], ['kolT' + k[3], w * f]); } else o.push([k, w]); } return o; };
const bed = (x, y, z, o) => burgu(B.agirlik(x, y, z, o).map(([k, w]) => [B.KEMIK[k], w]), x, y, z);
const dortle = L => { const t = {}; L.forEach(([k, w]) => { if (w > 0.002) t[k] = (t[k] || 0) + w; }); const l = Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((q, e) => q + e[1], 0) || 1; return l.map(([k, w]) => [k, w / s]); };
function halka(x, y, z, [y0, ym]) { const q = (Math.atan2(x, z + 0.008) / (2 * PI) * 8 + 8) % 8, i = Math.floor(q) % 8, f = q - Math.floor(q), j = (i + 1) % 8, u = yumusak(y0, y0 - 0.16, y), a = yumusak(ym + 0.10, ym - 0.10, y); return [['kalca', 1 - u], ['e' + i, u * (1 - a) * (1 - f)], ['e' + j, u * (1 - a) * f], ['f' + i, u * a * (1 - f)], ['f' + j, u * a * f]]; }
const KOLK = /^(kol|on|el)/, BACK = /^(uyluk|baldir|ayak|parmak)/;
function etekli(x, y, z, E, kol) { const L = bed(x, y, z, kol ? { elYok: 1, uzunKol: 1 } : { kolYok: 1 }), sx = 0.255 + 0.08 * yumusak(0.92, 0.80, y), kp = Math.max(yumusak(sx, sx + 0.05, Math.abs(x)), yumusak(1.02, 1.15, y)), g = L.filter(([k]) => !BACK.test(k)).map(([k, w]) => [k, KOLK.test(k) ? w * kp : w]); if (!g.reduce((t, e) => t + e[1], 0)) g.push(['bel', 1]); if (y > E[0] + 0.04) return dortle(g); const a = g.filter(([k]) => KOLK.test(k)), ak = a.reduce((t, e) => t + e[1], 0), top = 1 - ak, gec = yumusak(E[0] + 0.04, E[0] - 0.04, y), go = g.filter(([k]) => !KOLK.test(k)), gt = go.reduce((t, e) => t + e[1], 0) || 1; return dortle([...a, ...go.map(([k, w]) => [k, w / gt * top * (1 - gec)]), ...halka(x, y, z, E).map(([k, w]) => [k, w * top * gec])]); }
function agirlikF(k, ad, E, sag) {
  if (sag) k = sagAd(k); if (Array.isArray(k)) return k[0][1] > 0 ? () => k : (x, y, z) => bed(x, y, z, { kolYok: 1 });
  switch (k) {
    case 'etek': return (x, y, z) => etekli(x, y, z, E, false);
    case 'cubbe': return (x, y, z) => etekli(x, y, z, E, true);
    case 'sal': return (x, y, z) => { const L = bed(x, y, z, { elYok: 1 }).filter(([q]) => !BACK.test(q)); return dortle(L.map(([q, w]) => (KOLK.test(q) ? [q, w * 0.72] : [q, w])).concat([['gogus', 0.28 * L.reduce((t, [q, w]) => t + (KOLK.test(q) ? w : 0), 0)]])); };
    case 'bandana': return (x, y, z) => { const f = yumusak(1.475, 1.525, y); return dortle([['boyun', f * 0.6], ...bed(x, y, z, { kolYok: 1 }).filter(([q]) => q !== 'boyun' && q !== 'bas').map(([q, w]) => [q, w * (1 - f * 0.6)])]); };
    case 'ayakkabi': return (x, y, z) => { const s = x > 0 ? 'L' : 'R', a = yumusak(0.150, 0.075, y - z * 0.10), p = yumusak(0.070, 0.115, z) * a; return dortle([['baldir' + s, 1 - a], ['ayak' + s, a - p], ['parmak' + s, p]]); };
    case 'pant': return (x, y, z) => bed(x, y, z, { elYok: 1, kolYok: 1 }).map(([q, w]) => [q.replace(/^(ayak|parmak)/, 'baldir'), w]);      // paça ayakla dönmez
    case undefined: return (x, y, z) => bed(x, y, z, { elYok: 1, kolYok: KOLSUZ.has(ad) });
    case 'yuz': case null: return (x, y, z) => bed(x, y, z, { kolYok: 1 });
    default: if (KN[k] === undefined) throw new Error('kemik yok: ' + k); return () => [[k, 1]];
  }
}
// Kol ile gövde arasındaki kumaş (cübbe, palto): ağırlıklar ağ üstünde yayılır → kol inince yırtılmaz, esner
const KOLALTI = (x, y) => 0.75 * yumusak(1.02, 1.12, y) * yumusak(1.44, 1.34, y) * yumusak(0.13, 0.18, x), DIRSEK = (x, y, z) => { if (x < 0.22) return 0; const t = kolT(x, y, z); return 0.75 * yumusak(0.13, 0.20, t) * yumusak(0.46, 0.38, t); };
// eteğin hep örttüğü uyluk inceltilir: diz kalkınca kumaşın içinden çıkmaz
function etekAltiBacak(m) { const a = J.uyluk, b = J.diz; for (let i = 0; i < m.P.length; i += 3) { const y = m.P[i + 1], f = 0.44 * yumusak(b[1] + 0.045, b[1] + 0.150, y); if (!f) continue; const s = m.P[i] < 0 ? -1 : 1, t = kis((y - b[1]) / (a[1] - b[1]), 0, 1), x = s * (b[0] + (a[0] - b[0]) * t), z = b[2] + (a[2] - b[2]) * t; m.P[i] += (x - m.P[i]) * f; m.P[i + 2] += (z - m.P[i + 2]) * f; } }
function agirlikYay(m, w, F) {
  const n = w.length, g = new Int32Array(n), M = new Map(); let u = 0; for (let i = 0; i < n; i++) { const k = Math.round(m.P[i * 3] * 1e4) + ',' + Math.round(m.P[i * 3 + 1] * 1e4) + ',' + Math.round(m.P[i * 3 + 2] * 1e4); let q = M.get(k); if (q === undefined) { q = u++; M.set(k, q); } g[i] = q; }
  const ad = [...new Set(w.flatMap(l => l.map(e => e[0])))], no = Object.fromEntries(ad.map((a, i) => [a, i])), S = ad.length, f = new Float64Array(u), kom = Array.from({ length: u }, () => new Set()); let A = new Float64Array(u * S);
  for (let i = 0; i < n; i++) { const q = g[i], x = Math.abs(m.P[i * 3]), y = m.P[i * 3 + 1]; for (let a = 0; a < S; a++) A[q * S + a] = 0; w[i].forEach(([k, v]) => { A[q * S + no[k]] = v; }); f[q] = F(x, y, m.P[i * 3 + 2]); }
  for (let t = 0; t < m.I.length; t += 3) for (let e = 0; e < 3; e++) { const a = g[m.I[t + e]], b = g[m.I[t + (e + 1) % 3]]; if (a !== b) { kom[a].add(b); kom[b].add(a); } }
  for (let t = 0; t < 16; t++) { const Y2 = A.slice(); for (let q = 0; q < u; q++) { if (!f[q] || !kom[q].size) continue; for (let a = 0; a < S; a++) { let s = 0; for (const v of kom[q]) s += A[v * S + a]; Y2[q * S + a] = A[q * S + a] * (1 - f[q]) + f[q] * s / kom[q].size; } } A = Y2; }
  for (let i = 0; i < n; i++) if (f[g[i]]) w[i] = dortle(ad.map((a, j) => [a, A[g[i] * S + j]]));
}
// giysilerin gerçek uçları (örtülen yüzler atılınca oluşan kesikler sayılmaz)
function kenarlar(h) {
  const n = h.VP.length, g = new Int32Array(n), M = new Map(); let m = 0; for (let i = 0; i < n; i++) { const k = h.VP[i] + ',' + Math.round(h.P[i * 3] * 2e4) + ',' + Math.round(h.P[i * 3 + 1] * 2e4) + ',' + Math.round(h.P[i * 3 + 2] * 2e4); let q = M.get(k); if (q === undefined) { q = m++; M.set(k, q); } g[i] = q; }
  const s = new Map(), u = new Uint8Array(m); for (let t = 0; t < h.I.length; t += 3) for (let e = 0; e < 3; e++) { const a = g[h.I[t + e]], b = g[h.I[t + (e + 1) % 3]]; if (a === b) continue; const k = Math.min(a, b) * m + Math.max(a, b); s.set(k, (s.get(k) || 0) + 1); } s.forEach((v, k) => { if (v === 1) { u[Math.floor(k / m)] = 1; u[k % m] = 1; } }); h.KE = Uint8Array.from({ length: n }, (_, i) => u[g[i]]);
}
// ten maskesi: [saçlı deri, sakal gölgesi, kızarıklık]
function tenMaske(x0, y, z, bas) {
  const x = Math.abs(x0), g = (cx, cy, cz, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r)); if (!bas) return [0, 0, 0.35 * g(J.dirsek[0], J.dirsek[1], -0.05, 0.05) + 0.12];
  const k = 0.62 * g(0, 1.66, 0.105, 0.021) + 0.42 * g(0.045, 1.662, 0.07, 0.028) + 0.7 * g(0.08, 1.685, 0, 0.03) + 0.25 * g(0, 1.47, 0.05, 0.07), kd = yumusak(-0.006, 0.010, y - bati.cizgi(z)) * (z > 0.02 || x < 0.0725 || y > 1.72 ? 1 : 0), sk = yumusak(0.004, -0.008, bati.sakalAlan(x, y, z)) * yumusak(-0.004, 0.016, z - 0.004 + (y - 1.62) * 0.10) * yumusak(1.560, 1.590, y - 0.10 * Math.max(0, 0.055 - z)); return [kd, kis(sk, 0, 1), kis(k, 0, 1)];
}

// ================= Işın ızgarası =================
class Isin {
  constructor(P, I, h = 0.03) { this.P = P; this.I = I; this.h = h; const H = this.H = new Map(); for (let t = 0; t < I.length / 3; t++) { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) { const v = P[I[t * 3 + k] * 3 + e]; if (v < lo[e]) lo[e] = v; if (v > hi[e]) hi[e] = v; } const a = lo.map(v => Math.floor(v / h)), b = hi.map(v => Math.floor(v / h)); for (let i = a[0]; i <= b[0]; i++) for (let j = a[1]; j <= b[1]; j++) for (let l = a[2]; l <= b[2]; l++) { const q = (i + 200) * 160000 + (j + 200) * 400 + l + 200; const L = H.get(q); if (L) L.push(t); else H.set(q, [t]); } } this.gor = new Int32Array(I.length / 3).fill(-1); this.no = 0; }
  // en yakın çarpma: kabul(t, uzaklık, u, v) doğruysa sayılır
  at(o, d, en, kabul) { const { P, I, h, H, gor } = this, no = ++this.no; let iyi = en, bul = -1, bu = 0, bv = 0; const n = Math.ceil(en / (h * 0.5)); let son = -1; for (let s = 0; s <= n; s++) { const f = Math.min(en, s * h * 0.5); if (f > iyi + h) break; const ci = Math.floor((o[0] + d[0] * f) / h), cj = Math.floor((o[1] + d[1] * f) / h), cl = Math.floor((o[2] + d[2] * f) / h), q = (ci + 200) * 160000 + (cj + 200) * 400 + cl + 200; if (q === son) continue; son = q; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { if (Math.abs(a) + Math.abs(b) + Math.abs(c) > 1) continue; const L = H.get(q + a * 160000 + b * 400 + c); if (!L) continue; for (const t of L) { if (gor[t] === no) continue; gor[t] = no; const A = I[t * 3] * 3, B2 = I[t * 3 + 1] * 3, C = I[t * 3 + 2] * 3, e1x = P[B2] - P[A], e1y = P[B2 + 1] - P[A + 1], e1z = P[B2 + 2] - P[A + 2], e2x = P[C] - P[A], e2y = P[C + 1] - P[A + 1], e2z = P[C + 2] - P[A + 2], px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue; const id = 1 / det, tx = o[0] - P[A], ty = o[1] - P[A + 1], tz = o[2] - P[A + 2], u = (tx * px + ty * py + tz * pz) * id; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * id; if (v < 0 || u + v > 1) continue; const w = (e2x * qx + e2y * qy + e2z * qz) * id; if (w > 1e-5 && w < iyi && (!kabul || kabul(t, w, u, v))) { iyi = w; bul = t; bu = u; bv = v; } } } } return bul < 0 ? null : [bul, iyi, bu, bv]; }
}
const teget = n => { const a = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = V.n(V.x(a, n)); return [u, V.x(n, u)]; };

// ================= Vücut ölçüsü: kemik başına çarpıtma =================
function carpit(T) {
  const o = { gov: [1, 1], omuz: 1, kol: 1, on: 1, el: 1, bacak: 1, baldir: 1, ayak: 1, boyun: 1, bas: 1, gobek: 0, ...T.olcu }, M = {}, JY = {}; if (!T.kadin) { o.omuz *= 0.955; o.kol *= 0.96; }
  // M[k]: { S: 3x3, j: eski eklem, y: yeni eklem, R }
  const cap = (d, r) => { const m = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m.push(r * ((i === j ? 1 : 0) - d[i] * d[j]) + d[i] * d[j]); return m; }, kos = (a, b, c) => [a, 0, 0, 0, b, 0, 0, 0, c], koy = (k, j, y, S) => { M[k] = { S, j, y }; JY[k] = y; };
  const [sx, sz] = o.gov, kx = sx * 0.5 + o.bacak * 0.5, kz = sz * 0.6 + o.bacak * 0.4, ek = (p, a, b) => [p[0] * a, p[1], p[2] * b];
  koy('kalca', J.kalca, J.kalca, kos(kx, 1, kz)); koy('bel', J.bel, ek(J.bel, sx, sz), kos(sx, 1, sz)); koy('gogus', J.gogus, ek(J.gogus, sx, sz), kos(sx, 1, sz)); koy('boyun', J.boyun, ek(J.boyun, 1, sz), kos(o.boyun, 1, o.boyun)); koy('bas', J.bas, J.bas, kos(o.bas, o.bas, o.bas)); koy('sapka', J.bas, J.bas, kos(o.bas, o.bas, o.bas)); koy('ek', [0, 0, 0], [0, 0, 0], kos(1, 1, 1));
  for (const s of ['L', 'R']) {
    const c = p => (s === 'L' ? p : ay(p)), os = [J.omuz[0] * o.omuz, J.omuz[1], J.omuz[2] * sz], kay = V.c(os, J.omuz), k2 = (ad, j, S) => koy(ad + s, c(j), c(V.t(j, kay)), S), kd = c(B.kolY), od = c(B.onY);
    koy('kopru' + s, c(J.kopru), c([J.kopru[0] * o.omuz, J.kopru[1], J.kopru[2] * sz]), kos(o.omuz, 1, sz)); k2('kol', J.omuz, cap(kd, o.kol)); k2('kolT', J.omuz, cap(kd, o.kol)); k2('on', J.dirsek, cap(od, o.on)); k2('onT', J.dirsek, cap(od, o.on)); k2('el', J.elBilek, kos(o.el, o.el, o.el));
    const el = V.t(J.elBilek, kay); for (const p of ['is1', 'is2', 'dg1', 'dg2', 'bp']) koy(p + s, c(KEP[p]), c(V.t(el, V.s(V.c(KEP[p], J.elBilek), o.el))), kos(o.el, o.el, o.el));
    const ux = J.uyluk[0] * kx, bk = V.c([ux, J.uyluk[1], J.uyluk[2]], J.uyluk); koy('uyluk' + s, c(J.uyluk), c([ux, J.uyluk[1], J.uyluk[2]]), kos(o.bacak, 1, o.bacak)); const dy = V.t(J.diz, bk); koy('baldir' + s, c(J.diz), c(dy), kos(o.baldir, 1, o.baldir));
    // topuklu ayakkabı: ayak öne eğilir, taban yere düz basar
    const by = V.t(J.bilek, bk), eg = Math.atan2(T.okce[1], 0.150 * o.ayak), cs = Math.cos(eg) * o.ayak, sn = Math.sin(eg) * o.ayak, RA = [o.ayak, 0, 0, 0, cs, -sn, 0, sn, cs]; koy('ayak' + s, c(J.bilek), c(by), RA); const pf = V.c(J.parmak, J.bilek), py = V.t(by, [pf[0] * o.ayak, pf[1] * cs - pf[2] * sn, pf[1] * sn + pf[2] * cs]); koy('parmak' + s, c(J.parmak), c(py), kos(o.ayak, o.ayak, o.ayak));
  }
  const sg = [0, 1, 2].map(e => SILAH.p[e]), se = M.elR, sgY = V.t(se.y, V.s(V.c(sg, se.j), o.el)), sil = q => V.t(sg, [0, 1, 2].map(e => q[0] * SILAH.X[e] + q[1] * SILAH.Y[e] + q[2] * SILAH.Z[e])), silY = q => V.t(sgY, V.c(sil(q), sg)); koy('topuz', sil([0, 0.0545, 0.0275]), silY([0, 0.0545, 0.0275]), kos(1, 1, 1)); koy('horoz', sil([0, 0.056, -0.013]), silY([0, 0.056, -0.013]), kos(1, 1, 1)); M.silah = { S: kos(1, 1, 1), j: sg, y: sgY };
  for (let i = 0; i < 8; i++) { koy('e' + i, [0, 0, 0], [0, 0, 0], kos(kx, 1, kz)); koy('f' + i, [0, 0, 0], [0, 0, 0], kos(kx, 1, kz)); }
  const uyg = (m, p) => { const x = p[0] - m.j[0], y = p[1] - m.j[1], z = p[2] - m.j[2], S = m.S; return [m.y[0] + S[0] * x + S[1] * y + S[2] * z, m.y[1] + S[3] * x + S[4] * y + S[5] * z, m.y[2] + S[6] * x + S[7] * y + S[8] * z]; };
  // göbek: önde bombe; altında kumaş göbekten düz iner
  const gb = (p, L, asi) => { if (!o.gobek) return 0; const w = L.reduce((t, [k, v]) => t + (/^(kalca|bel|gogus|e\d|f\d)/.test(k) ? v : 0), 0), y = p[1], yy = y > 1.09 ? Math.exp(-(((y - 1.09) / 0.115) ** 2)) : asi ? 1 : Math.exp(-(((y - 1.09) / 0.12) ** 2)); return o.gobek * w * yy * yumusak(-0.02, 0.10, p[2]) * (1 - 0.55 * Math.min(1, Math.abs(p[0]) / 0.2) ** 2); };
  return { M, JY, o, uyg, gb };
}
function ters3(m) { const [a, b, c, d, e, f, g, h, i] = m, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); return [(e * i - f * h) / D, (c * h - b * i) / D, (b * f - c * e) / D, (f * g - d * i) / D, (a * i - c * g) / D, (c * d - a * f) / D, (d * h - e * g) / D, (b * g - a * h) / D, (a * e - b * d) / D]; }

// ================= Üçgen listesi sadeleştirme (köşe üretmez, dikişleri kaynatıp geri açar) =================
function seyrek({ P, N, U, KE, D }, I0, hedef, W, esnek = 1) {
  const kim = new Map(), g = new Map(), uy = []; for (const i of I0) { if (g.has(i)) continue; const k = Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4); let q = kim.get(k); if (q === undefined) { q = uy.length; kim.set(k, q); uy.push([]); } g.set(i, q); uy[q].push(i); }
  const Q = new Float64Array(uy.length * 3); uy.forEach((l, q) => { for (let e = 0; e < 3; e++) Q[q * 3 + e] = P[l[0] * 3 + e]; }); const I = [], as = []; for (let t = 0; t < I0.length; t += 3) { const a = g.get(I0[t]), b = g.get(I0[t + 1]), c = g.get(I0[t + 2]); if (a === b || b === c || a === c) continue; I.push(a, b, c); as.push(t); }
  // kaba: köşe izini tutmak için üçgen sırası korunmaz → her yeni üçgende köşeye en uygun eş seçilir
  const r = kaba(Q, I, hedef, { W, esnek, asil: q => uy[q].some(i => KE[i]), uc2: q => uy[q].some(i => D[i] < 0.0015), nor: (q, m) => { let en = -1; for (const i of uy[q]) en = Math.max(en, N[i * 3] * m[0] + N[i * 3 + 1] * m[1] + N[i * 3 + 2] * m[2]); return en; } }), J2 = []; for (let t = 0; t < r.length; t += 3) { const p = [r[t], r[t + 1], r[t + 2]].map(q => [Q[q * 3], Q[q * 3 + 1], Q[q * 3 + 2]]), n = V.n(V.x(V.c(p[1], p[0]), V.c(p[2], p[0]))); const sec = []; for (let e = 0; e < 3; e++) { const l = uy[r[t + e]]; let en = l[0], ed = 1e9; for (const v of l) { let d = 1 - (N[v * 3] * n[0] + N[v * 3 + 1] * n[1] + N[v * 3 + 2] * n[2]); if (sec.length) { const o = sec[0], uz = V.l(V.c(p[e], p[0])), du = Math.hypot(U[v * 2] - U[o * 2], U[v * 2 + 1] - U[o * 2 + 1]); d += Math.max(0, du / (uz + 0.01) - 1.5) * 2; } if (d < ed) { ed = d; en = v; } } sec.push(en); } J2.push(...sec); }
  return J2;
}

// ================= Ayrıntı payları =================
// Parça başına [yakın, orta, uzak] oranı (görünen ham üçgene göre): her parça kendi payını korur, biri ötekinin üçgenini yiyemez
const PAYLAR = [[/^(gozler|gozluk|yaka|kravat|bant_)/, 1, 0.40, 0.12], [/^bas/, 0.72, 0.26, 0.08], [/^el_kol/, 0.62, 0.22, 0.06], [/^el/, 0.88, 0.26, 0.06], [/^ortu/, 0.90, 0.36, 0.10], [/^sac/, 0.85, 0.34, 0.09], [/^(mokasen|spor)/, 0.75, 0.22, 0.05], [/^canta/, 0.75, 0.32, 0.09], [/^etek/, 1, 0.42, 0.10], [/^corap/, 0.55, 0.24, 0.06], [/^./, 0.50, 0.21, 0.055]], payi = ad => PAYLAR.find(([r]) => r.test(ad));
function parcaSeyrek(h, L, ham, liste, kd, W, esnek) {
  const g = new Map(), o = []; for (let t = 0; t < liste.length; t += 3) { const q = h.VP[liste[t]]; let l = g.get(q); if (!l) g.set(q, l = []); l.push(liste[t], liste[t + 1], liste[t + 2]); }
  g.forEach((l, q) => { const n0 = ham.get(q), hd = Math.max(Math.ceil(n0 * (/^gomlek/.test(L[q].ad) && n0 < 900 ? [0, 1, 0.75, 0.35] : L[q].mal === 'bag' ? [0, 1, 0.45, 0.10] : payi(L[q].ad))[kd]), Math.min(n0, [0, 40, 16, 6][kd])), r = hd >= l.length / 3 ? l : seyrek(h, l, hd, W, esnek); for (const i of r) o.push(i); }); return o;
}
// ================= Bir tip =================
function topBirlestir(P0) {   // [{m, ...}] → tek dizi (parça sınırlarıyla)
  const n = P0.reduce((t, p) => t + p.m.P.length / 3, 0), r = { P: new Float64Array(n * 3), N: new Float64Array(n * 3), A: new Float64Array(n), U: new Float64Array(n * 2), D: new Float64Array(n), D2: new Float64Array(n).fill(9), W: new Array(n), I: [], TP: [], VP: new Int32Array(n) }; let o = 0;
  P0.forEach((p, q) => { const m = p.m, k = m.P.length / 3; r.P.set(m.P, o * 3); r.N.set(m.N, o * 3); r.A.set(m.A, o); r.U.set(m.U, o * 2); r.D.set(m.D, o); if (m.D2) r.D2.set(m.D2, o); for (let i = 0; i < k; i++) { r.W[o + i] = p.w[i]; r.VP[o + i] = q; } for (let i = 0; i < m.I.length; i += 3) { r.I.push(m.I[i] + o, m.I[i + 1] + o, m.I[i + 2] + o); r.TP.push(q); } o += k; }); return r;
}
function parcalari(T, no) {
  const E = T.etek || [1.00, 0.66, 0.39], sapkali = T.parca.some(p => /^(sapka|sarik)/.test(p[0])), L = [];
  T.parca.forEach(([ad, mal, kat, ek = {}]) => K.al(ad).forEach(p => {
    const mt = mal[p.mal]; if (!mt) throw new Error(T.ad + ' ' + ad + ' malzeme yok: ' + p.mal); let m = { ...p.m, P: Float64Array.from(p.m.P), N: Float64Array.from(p.m.N) }; const sag = !!m.sag; if (!m.D) m.D = new Float64Array(m.P.length / 3).fill(9);
    if (/^silah_uzak/.test(ad)) m = { ...yerlestir(m, [SILAH.X, SILAH.Y, SILAH.Z], SILAH.p), A: m.A, U: m.U, D: m.D };
    // şapkanın altındaki saç yatık durur
    if (sapkali && /^sac_/.test(ad)) for (let i = 0; i < m.P.length; i += 3) { const y = m.P[i + 1], f = yumusak(1.715, 1.745, y); if (!f) continue; const d = B.yalinBas(m.P[i], y, m.P[i + 2]), g = V.n(Y.egim(B.yalinBas, m.P[i], y, m.P[i + 2], 0.002)), k = Math.max(0, d - 0.0045) * f; for (let e = 0; e < 3; e++) m.P[i + e] -= g[e] * k; }
    const n = m.P.length / 3, F = T.etek && !p.k && /^(hirka|suveter|gomlek)/.test(ad) ? (x, y, z) => etekli(x, y, z, E, !KOLSUZ.has(ad)) : agirlikF(p.k, ad, E, sag), w = new Array(n); for (let i = 0; i < n; i++) w[i] = m.K && m.K[i] ? dortle(burgu(typeof m.K[i] === 'string' ? [[m.K[i], 1]] : m.K[i], m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2])) : dortle(F(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]));
    if (/^(suveter|hirka)$/.test(ad)) w.forEach((l, i) => { w[i] = dortle(l.map(([q, v]) => [q.replace(/^(uyluk|baldir)[LR]$/, 'kalca'), v])); });      // örgünün ucu kalçayla durur, bacağı izlemez
    if (ad === 'corap' && T.etek) etekAltiBacak(m, w);
    if (p.k === 'cubbe') agirlikYay(m, w, KOLALTI); else if (/^(gomlek|hirka)/.test(ad) && !p.k) agirlikYay(m, w, ad === 'hirka' ? (x, y, z) => Math.max(DIRSEK(x, y, z), 0.6 * KOLALTI(x, y)) : DIRSEK);
    if (p.k === 'pant') w.forEach((l, i) => { const a = yumusak(0.160, 0.072, m.P[i * 3 + 1]), s = m.P[i * 3] > 0 ? 'L' : 'R'; w[i] = dortle([...l.map(([q, v]) => [q.replace(/^(ayak|parmak)/, 'baldir'), v * (1 - a)]), ...(a > 0.002 ? [['ayak' + s, a]] : [])]); });      // paçanın ucu ayakkabının üstünde durur ve onunla döner: ayakkabı içinden fırlamaz
    let q = { ad, mal: p.mal, m, w, mt, kat: ek.katMal?.[p.mal] ?? kat, az: ek.azMal?.[p.mal] || ek.az || 0, k: p.k, bas: ad.startsWith('bas') && p.mal === 'ten', deri: mt.d === 4 && (mt.s === 10 || mt.s === 11), sapka: p.k === 'sapka', silah: /^silah_uzak/.test(ad), asi: p.k === 'etek' || p.k === 'cubbe' };
    if (p.k === 'pant') q = pacali(q); L.push(q);
  }));
  return { L, E };
}
// Pantolon: iki paça ayrılır, iç dikiş kapanır
function pacali(q) {
  const m = q.m, n = m.P.length / 3, x = { n, u: m.I.length / 3, u1: 0, P: Float32Array.from(m.P), N: new Int16Array(n * 4), K: new Uint8Array(n * 4), W: new Uint8Array(n * 4), M: new Uint8Array(n * 4), U: Float32Array.from(m.U), I: n > 65535 ? new Uint32Array(m.I) : new Uint16Array(m.I) }, KNO = B.KNO;
  for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) x.N[i * 4 + e] = Math.round(m.N[i * 3 + e] * 32767); let kal = 255; q.w[i].forEach(([k, w], j) => { x.K[i * 4 + j] = KNO[k]; const v = j ? Math.round(w * 255) : 0; x.W[i * 4 + j] = v; kal -= v; }); x.W[i * 4] = kal; x.M[i * 4] = Math.round(m.A[i] * 255); x.M[i * 4 + 1] = Math.round(kis(m.D[i] / 0.06, 0, 1) * 255); }
  pacaBagla(x, [0.80, 1.00, 0.045, 0.795]); const y = x.n, r = { P: Float64Array.from(x.P), N: new Float64Array(y * 3), A: new Float64Array(y), U: Float64Array.from(x.U), D: new Float64Array(y), I: Uint32Array.from(x.I.subarray(0, x.u * 3)) }, w = new Array(y); for (let i = 0; i < y; i++) { const N = V.n([x.N[i * 4], x.N[i * 4 + 1], x.N[i * 4 + 2]]); for (let e = 0; e < 3; e++) r.N[i * 3 + e] = N[e]; r.A[i] = x.M[i * 4] / 255; r.D[i] = x.M[i * 4 + 1] / 255 * 0.06; w[i] = []; for (let e = 0; e < 4; e++) if (x.W[i * 4 + e]) w[i].push([B.KEMIK[x.K[i * 4 + e]], x.W[i * 4 + e] / 255]); } return { ...q, m: r, w };
}
// Üst katmanın dışına taşan alt kumaş içeri çekilir: hiçbir giysi ötekinin içinden çıkmaz
function altla(h, L) {
  const is_ = new Isin(h.P, h.I), n = h.P.length / 3, kat = L.map(p => (p.sapka || p.silah || p.k === 'ek' || [9, 12, 13, 15, 21].includes(p.mt.s) ? -1 : p.kat)), PAY = 0.0040, it = new Float64Array(n), un = t => { const [a, b, c] = [0, 1, 2].map(e => h.I[t * 3 + e] * 3), P = h.P; return V.n(V.x([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]])); }; let say = 0;
  for (let i = 0; i < n; i++) { const p = L[h.VP[i]]; if (p.sapka || p.silah || p.k === 'ek' || p.mt.s === 11 || p.mt.s === 9 || p.mt.s === 21) continue; const N = [h.N[i * 3], h.N[i * 3 + 1], h.N[i * 3 + 2]], P = [h.P[i * 3], h.P[i * 3 + 1], h.P[i * 3 + 2]], uy = t => kat[h.TP[t]] > p.kat && Math.abs(V.d(un(t), N)) > 0.30 && V.d([h.N[h.I[t * 3] * 3], h.N[h.I[t * 3] * 3 + 1], h.N[h.I[t * 3] * 3 + 2]], N) > 0.25;
    let c = is_.at(V.t(P, V.s(N, 0.0004)), V.s(N, -1), p.k === 'pant' || p.k === 'ayakkabi' ? 0.028 : 0.045, uy); if (c) { it[i] = c[1] + PAY; say++; continue; } c = is_.at(V.c(P, V.s(N, 0.0004)), N, PAY, uy); if (c) it[i] = PAY - c[1]; }
  // itme komşulara yumuşak yayılır (aynı yerdeki köşeler birlikte)
  const kay = new Map(), g = new Int32Array(n); let m = 0; for (let i = 0; i < n; i++) { const a = h.VP[i] + ',' + Math.round(h.P[i * 3] * 2e4) + ',' + Math.round(h.P[i * 3 + 1] * 2e4) + ',' + Math.round(h.P[i * 3 + 2] * 2e4); let q = kay.get(a); if (q === undefined) { q = m++; kay.set(a, q); } g[i] = q; } let D = new Float64Array(m); for (let i = 0; i < n; i++) D[g[i]] = Math.max(D[g[i]], it[i]); const T0 = D.slice();
  for (let t = 0; t < 3; t++) { const S = new Float64Array(m), K2 = new Float64Array(m); for (let q = 0; q < h.I.length; q += 3) for (let e = 0; e < 3; e++) { const a = g[h.I[q + e]], b = g[h.I[q + (e + 1) % 3]]; S[a] += D[b]; K2[a]++; S[b] += D[a]; K2[b]++; } for (let q = 0; q < m; q++) if (K2[q]) D[q] = Math.max(T0[q], 0.62 * S[q] / K2[q] + 0.30 * D[q]); }
  const deri = t => L[h.TP[t]].deri && L[h.TP[t]].mt.s === 10; for (let i = 0; i < n; i++) { const q = g[i], d = D[q]; if (d < 0.0006 || L[h.VP[i]].deri) continue; const N = [h.N[i * 3], h.N[i * 3 + 1], h.N[i * 3 + 2]], c = is_.at(V.t([h.P[i * 3], h.P[i * 3 + 1], h.P[i * 3 + 2]], V.s(N, 0.0004)), V.s(N, -1), d + 0.004, deri); if (c) D[q] = Math.min(D[q], Math.max(0, c[1] - 0.0028)); }      // derinin altına inmez
  const oy = new Uint8Array(m); for (let i = 0; i < n; i++) { const d = D[g[i]]; if (d < 0.0006) continue; oy[g[i]] = 1; for (let e = 0; e < 3; e++) h.P[i * 3 + e] -= h.N[i * 3 + e] * d; } const NN = new Float64Array(m * 3); for (let q = 0; q < h.I.length; q += 3) { const [a, b, c] = [0, 1, 2].map(e => h.I[q + e] * 3), P = h.P, v = V.x([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]); for (const j of [a, b, c]) for (let e = 0; e < 3; e++) NN[g[j / 3] * 3 + e] += v[e]; }
  for (let i = 0; i < n; i++) { if (!oy[g[i]]) continue; let v = V.n([NN[g[i] * 3], NN[g[i] * 3 + 1], NN[g[i] * 3 + 2]]), N = [h.N[i * 3], h.N[i * 3 + 1], h.N[i * 3 + 2]]; if (V.d(v, N) < 0) v = V.s(v, -1); v = V.n(V.t(V.s(v, 0.6), V.s(N, 0.4))); if (V.d(v, N) > 0.2) for (let e = 0; e < 3; e++) h.N[i * 3 + e] = v[e]; } return say;
}
function gizliAt(h, L, uzunEtek) {
  // kol kalkınca delik kalmasın: koldaki kumaşı yalnız aynı koldaki kumaş örter, gövdedekini yalnız gövdedeki
  const palto = L.some(p => p.k === 'cubbe'), kolda = Uint8Array.from({ length: h.P.length / 3 }, (_, i) => (h.W[i].reduce((t, [k, w]) => t + (/^(kol|on|el|is\d|dg\d|bp)/.test(k) ? w : 0), 0) > 0.5 ? (h.P[i * 3] > 0 ? 1 : 2) : 0));   // üstteki kıyafetin tamamen örttüğü iç yüzler çizilmesin
  const is_ = new Isin(h.P, h.I), n = h.P.length / 3, giz = new Uint8Array(n), kat = L.map(p => (p.sapka || p.silah || p.mt.s === 13 || p.mt.s === 15 ? -1 : p.kat)); let say = 0;
  for (let i = 0; i < n; i++) { const q = h.VP[i], p = L[q]; if (p.sapka || p.silah || (p.ad === 'corap' && h.P[i * 3 + 1] < (uzunEtek ? 0.50 : 0.74)) || p.ad === 'corap_kisa') continue; const N = [h.N[i * 3], h.N[i * 3 + 1], h.N[i * 3 + 2]], P = [h.P[i * 3], h.P[i * 3 + 1], h.P[i * 3 + 2]], [a, b] = teget(N); let ok = true; const gv = palto && /^(gomlek|entari|yelek)/.test(p.ad) && !(Math.abs(P[0]) > 0.24 && kolT(P[0], P[1], P[2]) > 0.38), uz = gv ? 0.13 : P[1] < 0.98 ? 0.16 : 0.085, eg = gv ? 0.35 : 0.75, py = gv ? 0.014 : 0.024; for (const [s, t] of [[0, 0], [eg, 0], [-eg, 0], [0, eg], [0, -eg]]) { const d = V.n(V.t(N, V.t(V.s(a, s), V.s(b, t)))), c = is_.at(V.c(P, V.s(N, 0.001)), d, uz * (s || t ? 1.35 : 1), (t2, w, u, v) => kat[h.TP[t2]] > p.kat && kolda[h.I[t2 * 3]] === kolda[i] && h.D[h.I[t2 * 3]] * (1 - u - v) + h.D[h.I[t2 * 3 + 1]] * u + h.D[h.I[t2 * 3 + 2]] * v > py); if (!c) { ok = false; break; } } if (ok) giz[i] = 1; }
  const I = [], TP = []; for (let t = 0; t < h.TP.length; t++) { if (giz[h.I[t * 3]] && giz[h.I[t * 3 + 1]] && giz[h.I[t * 3 + 2]]) { say++; continue; } I.push(h.I[t * 3], h.I[t * 3 + 1], h.I[t * 3 + 2]); TP.push(h.TP[t]); } h.I = I; h.TP = TP; return say;
}
function tip(no) {
  const T = TIP[no], { L, E } = parcalari(T, no), h = topBirlestir(L), ham = (kenarlar(h), h.TP.length), itilen = altla(h, L), atilan = gizliAt(h, L, L.some(p => p.ad === 'etek_uzun')), C = carpit(T), n = h.P.length / 3;
  // palto ve cübbenin her zaman örttüğü yerler: gömlek kolunun üstü, entarinin yanı ve arkası
  if (L.some(p => p.k === 'cubbe')) {
    const at = (q, i) => { const x = Math.abs(h.P[i * 3]), y = h.P[i * 3 + 1], z = h.P[i * 3 + 2], ad = L[q].ad; return ad === 'entari' ? z < -0.03 || (x > 0.15 && y > 0.92) : /^gomlek/.test(ad) && x > 0.2 && kolT(x, y, z) < 0.40; }, I = [], TP = [];
    for (let t = 0; t < h.TP.length; t++) { const q = h.TP[t], v = [h.I[t * 3], h.I[t * 3 + 1], h.I[t * 3 + 2]]; if (at(q, v[0]) && at(q, v[1]) && at(q, v[2])) continue; I.push(...v); TP.push(q); } h.I = I; h.TP = TP;
  }
  // pantolonun içine sokulan gömlek: belin altında kalan ucu atılır, kalanı içeri çekilir
  if (L.some(p => p.k === 'pant') && !L.some(p => /^(entari|etek_|korse)/.test(p.ad))) {
    const gm = q => /^gomlek/.test(L[q].ad), I = [], TP = [], ust = q => (/^(spor|mokasen)/.test(L[q].ad) ? 0.112 : L[q].ad === 'corap_kisa' ? 0.165 : 9);      // paçanın içinde kalan ayakkabı boynu ve çorap: ayak kıvrılınca paçadan dışarı fırlamasın
    { const O = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { const y = h.P[i * 3 + 1], s = h.P[i * 3] < 0 ? 3 : 0; if (ust(h.VP[i]) < 0.12 && y > 0.080 && y < 0.112) { O[s] += h.P[i * 3]; O[s + 1] += h.P[i * 3 + 2]; O[s + 2]++; } }
      for (let i = 0; i < n; i++) { const s = h.P[i * 3] < 0 ? 3 : 0; if (ust(h.VP[i]) > 1 || !O[s + 2]) continue; const x = O[s] / O[s + 2], z = O[s + 1] / O[s + 2], f = Math.max(0.13 * yumusak(0.064, 0.098, h.P[i * 3 + 1]), 0.11 * yumusak(0.010, -0.040, h.P[i * 3 + 2]));      // topuk da paçanın içinde kalır
        h.P[i * 3] += (x - h.P[i * 3]) * f; h.P[i * 3 + 2] += (z - h.P[i * 3 + 2]) * f; } }
    for (let t = 0; t < h.TP.length; t++) { if ([0, 1, 2].every(e => h.P[h.I[t * 3 + e] * 3 + 1] > ust(h.TP[t]))) continue; if (gm(h.TP[t]) && [0, 1, 2].every(e => h.P[h.I[t * 3 + e] * 3 + 1] < 0.990 && Math.abs(h.P[h.I[t * 3 + e] * 3]) < 0.27)) continue; I.push(h.I[t * 3], h.I[t * 3 + 1], h.I[t * 3 + 2]); TP.push(h.TP[t]); } h.I = I; h.TP = TP;
    for (let i = 0; i < n; i++) { if (!gm(h.VP[i])) continue; const x = h.P[i * 3], y = h.P[i * 3 + 1], z = h.P[i * 3 + 2] + 0.004, r = Math.hypot(x, z), f = yumusak(1.022, 1.004, y) * 0.011 / (r || 1); if (Math.abs(x) > 0.24) continue; h.P[i * 3] -= x * f; h.P[i * 3 + 2] -= z * f; }
  }
  // süveterin ve hırkanın örttüğü gömlek: yaka açıklığı, kol ağzı ve kol evi dışında çizilmez
  { const hk = L.some(p => p.ad === 'hirka'), sv = L.some(p => p.ad === 'suveter'); if (hk || sv) {
    const at = i => { const x = Math.abs(h.P[i * 3]), y = h.P[i * 3 + 1], z = h.P[i * 3 + 2]; if (hk && (x > 0.24 || (x > 0.205 && y < 1.40))) return true; if (y > (z < -0.01 && x < 0.10 ? 1.36 : 1.455)) return hk ? x > 0.118 : x > 0.112 && x < 0.138; if (hk) return y < 1.19 || !(z > 0 && x < 0.0405 + Math.max(0, y - 1.235) * 0.325); return y < 1.13 ? x < 0.21 : y < 1.19 ? x < 0.130 : x < 0.130 && !(z > 0 && y > 1.25 && x < 0.038 + Math.max(0, y - 1.292) * 0.385); }, I = [], TP = [];
    for (let t = 0; t < h.TP.length; t++) { const v = [h.I[t * 3], h.I[t * 3 + 1], h.I[t * 3 + 2]]; const ad = L[h.TP[t]].ad; if (/^gomlek/.test(ad) && v.every(at)) continue; if (/^(pant_|etek_|corap$)/.test(ad) && v.every(i => h.P[i * 3 + 1] > (ad === 'corap' ? 0.84 : (hk ? 0.930 : 0.965) + 0.042))) continue; if (sv && /^kravat/.test(ad) && v.every(i => h.P[i * 3 + 1] < 1.270)) continue; I.push(...v); TP.push(h.TP[t]); } h.I = I; h.TP = TP;
    for (let i = 0; i < n; i++) { const x = Math.abs(h.P[i * 3]), y = h.P[i * 3 + 1], z = h.P[i * 3 + 2]; if (/^gomlek/.test(L[h.VP[i]].ad) && z < -0.01 && x < 0.112 && y > 1.35 && y < 1.50) for (let e = 0; e < 3; e++) h.P[i * 3 + e] -= h.N[i * 3 + e] * 0.0035; } } }
  // örgünün ucuna yakın pantolon ve etek biraz içeride durur
  { const uc = L.some(p => p.ad === 'hirka') ? 0.930 : L.some(p => p.ad === 'suveter') ? 0.965 : 0; if (uc) for (let i = 0; i < n; i++) { if (!/^(pant_|etek_)/.test(L[h.VP[i]].ad)) continue; const x = h.P[i * 3], y = h.P[i * 3 + 1], z = h.P[i * 3 + 2] + 0.006, f = 0.0045 * yumusak(uc - 0.035, uc + 0.012, y) / (Math.hypot(x, z) || 1); h.P[i * 3] -= x * f; h.P[i * 3 + 2] -= z * f; } }
  h.TM = new Array(n); for (let i = 0; i < n; i++) { const p = L[h.VP[i]]; if (p.deri) h.TM[i] = tenMaske(h.P[i * 3], h.P[i * 3 + 1], h.P[i * 3 + 2], p.bas); }
  // etek halkası: kumaşın belde, ortada ve uçtaki yarıçapı
  const hal = { r: [E[0], E[1], E[2]].map(() => Array.from({ length: 8 }, () => [0, 0])) }, var_ = L.some(p => p.asi); if (var_) for (let i = 0; i < n; i++) { if (!L[h.VP[i]].asi) continue; const x = h.P[i * 3], y = h.P[i * 3 + 1], z = h.P[i * 3 + 2], q = Math.round((Math.atan2(x, z) / (2 * PI) * 8 + 8)) % 8; E.forEach((yy, j) => { if (Math.abs(y - yy) < (j === 2 ? 0.07 : 0.05)) { const s = hal.r[j][q]; s[0] += Math.hypot(x, z); s[1]++; } }); }
  const rr = hal.r.map((s, j) => { const v = s.map(([t, k]) => (k ? t / k : 0)), o = v.filter(Boolean), ort = o.length ? o.reduce((a, b) => a + b, 0) / o.length : [0.17, 0.22, 0.24][j]; return v.map(q => q || ort); }), kos8 = (j, k) => [Math.sin(k * PI / 4) * rr[j][k], E[j], Math.cos(k * PI / 4) * rr[j][k]];
  const kk = C.M.kalca, HL = []; for (let k = 0; k < 8; k++) { const a = kos8(0, k), b = kos8(1, k), c = kos8(2, k), y = [a, b, c].map(p => C.uyg(kk, p)); for (const [ad, j, q] of [['e' + k, a, y[0]], ['f' + k, b, y[1]]]) { C.M[ad].j = j; C.M[ad].y = q; C.JY[ad] = q; } HL.push(y[2]); }
  const agiz = new Map(); for (let i = 0; i < n; i++) { const x = h.P[i * 3], y = h.P[i * 3 + 1]; if (L[h.VP[i]].deri && Math.abs(x) < 0.034 && y > 1.617 && y < 1.647 && h.P[i * 3 + 2] > 0.068) agiz.set(i, [x, y]); }
  // çarpıtma
  const tr = Object.fromEntries(Object.entries(C.M).map(([k, m]) => [k, ters3(m.S)])); for (let i = 0; i < n; i++) { const p = [h.P[i * 3], h.P[i * 3 + 1], h.P[i * 3 + 2]], N = [h.N[i * 3], h.N[i * 3 + 1], h.N[i * 3 + 2]], sil = L[h.VP[i]].silah; let q = [0, 0, 0], m = [0, 0, 0]; for (const [k, w] of h.W[i]) { const M = sil ? C.M.silah : C.M[k], u = C.uyg(M, p), t = sil ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : tr[k]; for (let e = 0; e < 3; e++) { q[e] += w * u[e]; m[e] += w * (t[e] * N[0] + t[3 + e] * N[1] + t[6 + e] * N[2]); } } q[2] += C.gb(p, h.W[i], L[h.VP[i]].asi); m = V.n(m); for (let e = 0; e < 3; e++) { h.P[i * 3 + e] = q[e]; h.N[i * 3 + e] = m[e]; } }
  // taban yere değsin, gerçek boy
  let dip = 9; for (let i = 0; i < n; i++) if (L[h.VP[i]].k === 'ayakkabi' && h.P[i * 3 + 1] < dip) dip = h.P[i * 3 + 1]; const s = 1.78 / 1.83 * T.boy; for (let i = 0; i < n; i++) { const e = L[h.VP[i]].k === 'ek'; h.P[i * 3] *= s; h.P[i * 3 + 1] = e ? h.P[i * 3 + 1] * s : (h.P[i * 3 + 1] - dip) * s; h.P[i * 3 + 2] *= s; }
  const J1 = KEM.map(k => (k === 'ek' ? [0, 0, 0] : [C.JY[k][0] * s, (C.JY[k][1] - dip) * s, C.JY[k][2] * s])), HL1 = HL.map(p => [p[0] * s, (p[1] - dip) * s, p[2] * s]);
  // çevre gölgesi: yaka altı, şapka siperi, yelek kenarı
  { const is_ = new Isin(h.P, h.I), YN = []; for (let i = 0; i < 20; i++) { const u = (i + 0.5) / 20, r = Math.sqrt(u), a = i * 2.39996; YN.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]); } const kul = new Uint8Array(n); h.I.forEach(i => { kul[i] = 1; }); for (let i = 0; i < n; i++) { if (/^bant_/.test(L[h.VP[i]].ad)) { h.A[i] = 1; continue; } if (!kul[i] || L[h.VP[i]].k === 'ek') continue; const N = [h.N[i * 3], h.N[i * 3 + 1], h.N[i * 3 + 2]], P = [h.P[i * 3] + N[0] * 0.003, h.P[i * 3 + 1] + N[1] * 0.003, h.P[i * 3 + 2] + N[2] * 0.003], [a, b] = teget(N); let t = 0; for (const d of YN) { const c = is_.at(P, V.t(V.s(N, d[2]), V.t(V.s(a, d[0]), V.s(b, d[1]))), 0.14, (t2, w) => w > 0.0015 && !(w < 0.022 && L[h.TP[t2]].kat > L[h.VP[i]].kat) && !(L[h.TP[t2]].k === 'ek' || L[h.TP[t2]].silah)); if (c) t += 1 - (c[1] / 0.14) ** 0.7 * 0.8; } h.A[i] *= 1 - 0.80 * t / YN.length;
    const az = agiz.get(i); if (az && h.A[i] < 0.80) { const q = Math.min(1, (0.80 - h.A[i]) / 0.25), M = V.n([az[0] * 9, (az[1] - 1.632) * 5, 1]); h.A[i] = 0.80; const N2 = V.n(V.t(V.s(N, 1 - 0.85 * q), V.s(M, 0.85 * q))); for (let e = 0; e < 3; e++) h.N[i * 3 + e] = N2[e]; } } }
  // listeler: [ten yakın][giysi yakın][orta][uzak] — her biri bir öncekinden seyreltilir: köşeler ortak, geçişte sıçrama olmaz
  const sec = f => { const o = []; for (let t = 0; t < h.TP.length; t++) if (f(L[h.TP[t]])) o.push(h.I[t * 3], h.I[t * 3 + 1], h.I[t * 3 + 2]); return o; }, ten0 = sec(p => p.deri), giy0 = sec(p => !p.deri), oran = {}; h.TP.forEach(q => { const a = L[q].ad; oran[a] = (oran[a] || 0) + 1; });
  const YUZB = J1[KN.bas], yuz = (x, y, z) => y > YUZB[1] && z > YUZB[2] + 0.02 && Math.abs(x) < 0.09, azsiz = (l, f) => { const o = []; for (let t = 0; t < l.length; t += 3) if (f(L[h.VP[l[t]]])) o.push(l[t], l[t + 1], l[t + 2]); return o; };
  const ham3 = new Map(), W5 = (x, y, z) => (yuz(x, y, z) ? 5 : Math.abs(x) > 0.36 && y > 0.80 && y < 1.12 ? 5 : 1); for (const l of [ten0, giy0]) for (let t = 0; t < l.length; t += 3) { const q = h.VP[l[t]]; ham3.set(q, (ham3.get(q) || 0) + 1); }
  const ten = parcaSeyrek(h, L, ham3, ten0, 1, W5, 1), giy = parcaSeyrek(h, L, ham3, giy0, 1, W5, 1), ort = parcaSeyrek(h, L, ham3, azsiz([...ten, ...giy], p => p.az !== 1), 2, W5, 1), uzk = parcaSeyrek(h, L, ham3, azsiz(ort, p => !p.az), 3, W5, 2),
    cikti = paketle('tip' + no, h, L, [ten, giy, ort, uzk], { ad: T.ad, boy: T.boy, s: +s.toFixed(5), dip: +(-dip * s).toFixed(5), J: J1.map(p => p.map(v => +v.toFixed(4))), hal: var_ ? HL1.map(p => p.map(v => +v.toFixed(4))) : 0, bas: C.o.bas, ...(T.kuyruk ? { kuyruk: T.kuyruk } : {}), ...(T.kadin ? { kadin: 1 } : {}), sil: C.M.silah.y.map((v, e) => +((e === 1 ? v - dip : v) * s).toFixed(4)) });
  console.log(T.ad, 'ham', ham, 'itilen', itilen, 'atılan', atilan, 'yakın ham', ten0.length / 3, giy0.length / 3, 'ten', ten.length / 3, 'giysi', giy.length / 3, 'orta', ort.length / 3, 'uzak', uzk.length / 3, 'köşe', cikti.n, cikti.kb + ' KB |', Object.entries(oran).map(([a, v]) => a + ':' + v).join(' '));
}
// ================= Paketleme =================
const zig = v => (v << 1) ^ (v >> 31);
function paketle(ad, h, L, listeler, ek) {
  const sira = [], y = new Int32Array(h.P.length / 3).fill(-1); listeler.forEach(l => l.forEach(i => { if (y[i] < 0) { y[i] = sira.length; sira.push(i); } })); const n = sira.length, duz = [], duzlem = d => { const a = Buffer.alloc(d.length), c = Buffer.alloc(d.length); for (let i = 0; i < d.length; i++) { a[i] = d[i] & 255; c[i] = (d[i] >> 8) & 255; } duz.push(a, c); }, fark = f => { let o = 0; const r = new Array(n); for (let i = 0; i < n; i++) { const v = f(sira[i]); r[i] = zig(v - o); o = v; } duzlem(r); }, bayt = f => duz.push(Buffer.from(Uint8Array.from({ length: n }, (_, i) => f(sira[i]))));
  const lo = [9, 9, 9]; sira.forEach(i => { for (let e = 0; e < 3; e++) lo[e] = Math.min(lo[e], h.P[i * 3 + e]); }); const q = ek.q || 0.00016; for (let e = 0; e < 3; e++) fark(i => Math.round((h.P[i * 3 + e] - lo[e]) / q));
  const okt = i => { let x = h.N[i * 3], yy = h.N[i * 3 + 1], z = h.N[i * 3 + 2]; const s = Math.abs(x) + Math.abs(yy) + Math.abs(z) || 1; x /= s; yy /= s; if (z < 0) { const a = (1 - Math.abs(yy)) * (x < 0 ? -1 : 1), c = (1 - Math.abs(x)) * (yy < 0 ? -1 : 1); x = a; yy = c; } return [Math.round(x * 255), Math.round(yy * 255)]; }; fark(i => okt(i)[0]); fark(i => okt(i)[1]);
  if (h.W[0]) { const kw = new Map(); sira.forEach(i => { const w = h.W[i].map(([k, v]) => [KN[k], Math.round(v * 50)]).filter(e => e[1] > 0).sort((a, b) => a[0] - b[0]); let t = w.reduce((s, e) => s + e[1], 0), b = 0; w.forEach((e, j) => { if (e[1] > w[b][1]) b = j; }); w[b][1] += 50 - t; kw.set(i, w); }); for (let e = 0; e < 4; e++) bayt(i => kw.get(i)[e]?.[0] ?? 0); for (let e = 1; e < 4; e++) bayt(i => kw.get(i)[e]?.[1] ?? 0); }
  const mask = new Map(); sira.forEach(i => { const p = L[h.VP[i]]; mask.set(i, p.deri ? (p.mt.s === 11 ? [0, 0, 0] : (h.TM ? h.TM[i] : [0, 0, 0])) : [kis(h.D[i] / 0.04, 0, 1), kis(h.D2[i] / 0.1275, 0, 1), 0]); }); bayt(i => Math.round(kis(h.A[i], 0, 1) * 63)); for (let e = 0; e < 3; e++) bayt(i => (e === 1 && !L[h.VP[i]].deri ? Math.round(mask.get(i)[e] * 255) : Math.round(Math.round(mask.get(i)[e] * 60) * 4.25))); bayt(i => (L[h.VP[i]].deri ? 0 : Math.round(kis(h.D[i] / 0.1275, 0, 1) * 255)));
  fark(i => Math.round(h.U[i * 2] * 1500)); fark(i => Math.round(h.U[i * 2 + 1] * 1500));
  let ust = 0; const kod = []; listeler.forEach(l => l.forEach(i => { const v = y[i], c = ust - v; if (c === 0) ust++; else if (c < 0) throw new Error('sıra bozuk'); kod.push(c); })); duzlem(kod);
  // malzeme aralıkları (köşeler parça sırasıyla geldiği için kısa)
  const b = []; for (let i = 0; i < n; i++) { const p = h.VP[sira[i]]; if (!b.length || b[b.length - 1][2] !== p) b.push([i, 0, p]); b[b.length - 1][1]++; } const mt = [], mi = new Map(), B2 = b.map(([, k, p]) => { const m = L[p].mt, a = [parseInt(m.r.slice(1), 16), m.d, m.s, Math.round(m.p * 100), L[p].kat], s = a.join(); if (!mi.has(s)) { mi.set(s, mt.length); mt.push(a); } return [k, mi.get(s)]; });
  const ham = Buffer.concat(duz), veri = zlib.deflateRawSync(ham, { level: 9, memLevel: 9 }), kayit = { ...ek, n, l: listeler.map(l => l.length / 3), lo: lo.map(v => +v.toFixed(5)), q, mt, b: B2, ham: ham.length }; fs.writeFileSync(path.join(DEPO, ad + '.json'), JSON.stringify(kayit)); fs.writeFileSync(path.join(DEPO, ad + '.def'), veri); return { n, kb: (veri.length / 1024).toFixed(0) };
}
// ================= Eşyalar =================
function esya() {
  const sakla = (ad, L, ek = {}) => { const h = topBirlestir(L); h.W = []; const I = h.I, r = paketle('esya_' + ad, h, L, [I], { q: 0.0001, ...ek }); console.log(ad, I.length / 3, r.kb + ' KB'); }, al = ad => ESYA[ad].flatMap(([p, mal]) => K.al(p).map(q => ({ m: { ...q.m, D: q.m.D || new Float64Array(q.m.P.length / 3).fill(9) }, w: [], mt: mal[q.mal], kat: 0, deri: mal[q.mal].s === 10, k: q.k })));
  ['cekic', 'sise', 'bicak', 'supurge'].forEach(a => sakla(a, al(a))); const s = al('bs_silah'); sakla('bs_silah', s.filter(p => p.k === 'elR')); sakla('bs_topuz', s.filter(p => p.k === 'topuz')); sakla('bs_horoz', s.filter(p => p.k === 'horoz'));
  // kollar tabanca uzayına çevrilir (kabza 0,0,0; namlu +z; yukarı +y)
  const cev = (L, sag) => L.map(p => { let m = p.m; if (sag) m = { ...aynala(m), D: m.D }; const G = sag ? SILAH : { Z: B.elA, Y: B.elT, p: B.elD(0.060, 0.004, 0.0275), X: V.x(B.elT, B.elA) }, r = { ...m, P: new Float64Array(m.P.length), N: new Float64Array(m.N.length) }; for (let i = 0; i < m.P.length; i += 3) { const d = [m.P[i] - G.p[0], m.P[i + 1] - G.p[1], m.P[i + 2] - G.p[2]], N = [m.N[i], m.N[i + 1], m.N[i + 2]]; [G.X, G.Y, G.Z].forEach((a, e) => { r.P[i + e] = V.d(d, a); r.N[i + e] = V.d(N, a); }); } return { ...p, m: r }; }); sakla('bs_sag', cev(al('bs_sag'), true)); sakla('bs_sol', cev(al('bs_sol'), false));
}
function topla() {
  const v = [], T = [], E = {}; let top = 0; const ek = f => { const k = JSON.parse(fs.readFileSync(path.join(DEPO, f + '.json'))), b = fs.readFileSync(path.join(DEPO, f + '.def')); k.v = v.length; v.push(b.toString('base64')); top += b.length; return k; }; TIP.forEach((_, i) => T.push(ek('tip' + i))); fs.readdirSync(DEPO).filter(f => /^esya_.*\.json$/.test(f)).forEach(f => { E[f.slice(5, -5)] = ek(f.slice(0, -5)); });
  const js = '// Bu dosya elle yazılmaz: araclar/insan/pisir.js üretir (öğrencilerin modelleri). Açan: model.js\nconst InsanVeri = ' + JSON.stringify({ kemik: KEM, tip: T, esya: E }) + ';\nInsanVeri.v = ' + JSON.stringify(v) + ';\n'; fs.writeFileSync(path.join(__dirname, '..', '..', 'insan-veri.js'), js); console.log('insan-veri.js', (js.length / 1048576).toFixed(2) + ' MB');
}
module.exports = { tip, esya, topla, KEM, KN, tenMaske, SILAH };
