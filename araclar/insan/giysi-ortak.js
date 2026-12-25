// =============================================================
// VAHŞİ BATI KIYAFETLERİ - ortak yardımcılar (Node): kumaş düşürme, asılı kumaş, kuşak, şerit, panel, sert parça
// Her parça { m:{P,N,A,U,I,D}, mal, k } listesi döndürür.  D: açık kenara uzaklık (m) → dikiş ve sırma çizgileri
// =============================================================
const fs = require('fs'), path = require('path'), v8 = require('v8');
const O = require('./kiyafet-ortak.js'), { Y, B, Ku, tup, kolT, kolu, ayna, kirp, kenarlar, kivir, yakin, tasi, uvSil, uvKutu, aynala, bedenIzgara, S, E, W, kis, yumusak, V, smin, smax, rkoni, elips, kapsul, kure, kutu, fbm } = O;
const DEPO = path.join(__dirname, 'pisen'), PI = Math.PI;

// ================= Gövde şablonu (y: [en, derinlik, z]) =================
const GOV = [[0.78, 0.190, 0.140, 0.000], [0.86, 0.189, 0.140, -0.004], [0.94, 0.186, 0.134, -0.006], [1.02, 0.175, 0.122, -0.002], [1.10, 0.167, 0.116, -0.003], [1.20, 0.170, 0.119, -0.008], [1.30, 0.186, 0.124, -0.012], [1.38, 0.190, 0.119, -0.015], [1.44, 0.186, 0.099, -0.018], [1.480, 0.156, 0.080, -0.022], [1.505, 0.116, 0.070, -0.026], [1.530, 0.079, 0.067, -0.026], [1.560, 0.070, 0.067, -0.020]];
const bol = (L, de, dd, f) => L.map(([y, a, b, c]) => { const k = f ? f(y) : 1; return [y, a + de * k, b + dd * k, c]; });
// ust: boyun çevresinde kesiğin üstünde halka kalmasın (gömlek)
const boyunKes = (en, on, arka, ust) => (x, y, z) => { if (y < 1.30) return 1; const t = yumusak(-0.06, 0.06, z), alt = arka + (on - arka) * t, g = Math.max(Math.hypot(x / en, (z + 0.022) / (en * 1.02)) - 1, (alt - y) / 0.05); return ust && Math.hypot(x, z + 0.022) < 0.125 ? Math.min(g, (alt + ust - y) / 0.05) : g; };
// yalnız kolu keser: gövdenin/eteğin yanlarına dokunmaz (kol eksenine dik uzaklık)
const kolKes = t => (x, y, z) => { const a = Math.abs(x); if (a < 0.20) return 1; const k = kolT(x, y, z), px = a - B.J.omuz[0] - B.kolY[0] * k, py = y - B.J.omuz[1] - B.kolY[1] * k; return Math.hypot(px, py) > 0.17 ? 1 : t - k; };
const etekKes = y0 => (x, y, z) => y - y0;
// yaka oyuntusu: yanda omuz dikişine kadar yüksek, arkada biraz alçak, önde daha alçak; üstünde halka kalmaz
const oyma = (yan, arka, on, us = 1.6) => (x, y, z) => { if (y < 1.30) return 1; const a = Math.hypot(x, z + 0.024); if (a > 0.15) return 1; const c = (z + 0.024) / (a || 1e-6), alt = c > 0 ? yan + (on - yan) * c ** us : yan + (arka - yan) * c * c; return (alt - y) / 0.05; };
const kolluGovde = (gv, kl, k = 0.05) => ayna((x, y, z) => smin(gv(x, y, z), kl(x, y, z), k));
const kalca = (b, ek = 0.017) => (x, y, z) => b + ek * yumusak(1.03, 0.97, y);

// ---------- Açık kenara uzaklık ----------
function kenarAlan(m, sec) {      // sec(x, y, z): yalnız bu kenarlar sayılsın
  const l = kenarlar(m).map(([a, b]) => [m.P[a * 3], m.P[a * 3 + 1], m.P[a * 3 + 2], m.P[b * 3], m.P[b * 3 + 1], m.P[b * 3 + 2]]).filter(s => !sec || sec((s[0] + s[3]) / 2, (s[1] + s[4]) / 2, (s[2] + s[5]) / 2)); if (!l.length) return () => 9;
  return (x, y, z) => { let en = 1e9; for (const s of l) { const dx = s[3] - s[0], dy = s[4] - s[1], dz = s[5] - s[2], px = x - s[0], py = y - s[1], pz = z - s[2], h = kis((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1), d = (px - dx * h) ** 2 + (py - dy * h) ** 2 + (pz - dz * h) ** 2; if (d < en) en = d; } return Math.sqrt(en); };
}
function dKoy(m, f) { const n = m.P.length / 3; m.D = new Float64Array(n); for (let i = 0; i < n; i++) m.D[i] = f(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]); return m; }

// açık uçları (etek ucu, kol evi, yaka) kendi boyunca düzler: testere gibi durmaz; komşu köşeler de uyar
function kenarDuzelt(m, tur = 14) {
  const n = m.P.length / 3, K2 = new Map(), P = Float64Array.from(m.P), P0 = m.P, ek = (a, b) => { const l = K2.get(a); if (l) l.push(b); else K2.set(a, [b]); }; kenarlar(m).forEach(([a, b]) => { ek(a, b); ek(b, a); }); const L = [...K2].filter(([, v]) => v.length === 2);
  for (let t = 0; t < tur * 2; t++) { const f = t % 2 ? -0.515 : 0.5, Y2 = L.map(([i, [a, b]]) => [0, 1, 2].map(e => P[i * 3 + e] + f * ((P[a * 3 + e] + P[b * 3 + e]) / 2 - P[i * 3 + e]))); L.forEach(([i], q) => { for (let e = 0; e < 3; e++) P[i * 3 + e] = Y2[q][e]; }); }
  const kom = Array.from({ length: n }, () => new Set()), uc = new Uint8Array(n); K2.forEach((_, i) => { uc[i] = 1; }); for (let i = 0; i < m.I.length; i += 3) for (let e = 0; e < 3; e++) { const a = m.I[i + e], b = m.I[i + (e + 1) % 3]; kom[a].add(b); kom[b].add(a); }
  let F = new Float64Array(n * 3); for (let i = 0; i < n * 3; i++) F[i] = P[i] - P0[i]; for (let t = 0; t < 4; t++) { const G = F.slice(); for (let i = 0; i < n; i++) { if (uc[i] || !kom[i].size) continue; for (let e = 0; e < 3; e++) { let s = 0; for (const j of kom[i]) s += F[j * 3 + e]; G[i * 3 + e] = s / kom[i].size * 0.9; } } F = G; }
  for (let i = 0; i < n * 3; i++) P[i] = P0[i] + F[i]; return { ...m, P };
}
// ---------- Bedene düşürülen kumaş ----------
function kumas(o) {
  let m = Y.agNormal(Y.orgu(o.alan, o.sinir, o.h || 0.0105, { pay: 1.6 })); (o.kes || []).forEach(g => { m = kirp(m, g); });
  if (o.sim !== null) { m = Ku.dusur(m, o.engel || bedenIzgara(), { bosluk: 0.007, ...(o.sim || {}) }); m = Ku.yumusat(m, o.yumusat ?? 1, 0.45); }
  if (o.duz !== 0) m = kenarDuzelt(m, o.duz); if (o.son) m = o.son(m);
  const ince = Y.agNormal({ P: m.P, I: m.I }), kd = kenarAlan(ince, o.ken1), kd2 = o.ken2 && kenarAlan(ince, o.ken2); let s = Y.sadelestir({ P: m.P, I: m.I }, o.hedef || 2400, o.agr); tasi(s, ince, o.r || 0.014, o.golge ?? 1);
  s = uvSil(s, o.uv || {}); if (o.pay !== 0) s = kivir(s, o.pay || 0.004, o.ic || 0.012); dKoy(s, kd); if (kd2) { s.D2 = new Float64Array(s.P.length / 3); for (let i = 0; i < s.D2.length; i++) s.D2[i] = kd2(s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]); } s.ince = { P: ince.P, N: ince.N, I: ince.I }; return s;
}
// ---------- Sert parça: alan → sade ağ ----------
function sert(f, sinir, h, hedef, o = {}) { let m = Y.orgu(f, sinir, h, { pay: o.pay || 1.5 }); (o.kes || []).forEach(g => { Y.agNormal(m); m = kirp(m, g); }); const kd = o.kenar ? kenarAlan(m) : () => 9; if (hedef < m.I.length / 3) m = Y.sadelestir(m, hedef, o.agr); if (o.oturt !== false) Y.oturt(m, f, 2, h * 0.5); Y.normaller(m, f, o.e || h * 0.35); Y.karartma(m, o.golge || f, o.kar || [0.004, 0.010, 0.022, 0.045]); return dKoy(uvKutu(m), kd); }
const kapla = (p, r) => [[p[0] - r, p[1] - r, p[2] - r], [p[0] + r, p[1] + r, p[2] + r]];

// ---------- Izgara yüzey: f(u,v) → nokta ----------
// o: { kapali (u çevrimi), uz:[uBoy, vBoy] m, ao(u,v), kal (kenar kıvrımı), cift: arka yüz yok (malzeme çift taraflı) }
function izgara(f, nu, nv, o = {}) {
  const P = [], N = [], A = [], U = [], I = [], w = nu + 1, eu = (o.e ?? 0.35) / nu, ev = (o.e ?? 0.35) / nv, nok = (u, v) => f(o.kapali ? u : kis(u, 0, 1), kis(v, 0, 1));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = nok(u, v), a = V.c(nok(u + eu, v), nok(u - eu, v)), b = V.c(nok(u, v + ev), nok(u, v - ev)); let n = V.x(a, b); if (V.l(n) < 1e-12) n = [0, 1, 0]; n = V.n(n); if (o.ters) n = V.s(n, -1); P.push(...p); N.push(...n); A.push(o.ao ? o.ao(u, v) : 1); const q = o.uv ? o.uv(u, v, p) : [u * (o.uz?.[0] ?? 0.3), v * (o.uz?.[1] ?? 0.3)]; U.push(q[0], q[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; if (o.ters) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
  let m = { P: new Float64Array(P), N: new Float64Array(N), A: new Float64Array(A), U: new Float64Array(U), I: new Uint32Array(I) };
  if (o.dis) { let t = 0; for (let i = 0; i < m.P.length; i += 3) { const d = o.dis([m.P[i], m.P[i + 1], m.P[i + 2]]); t += d[0] * m.N[i] + d[1] * m.N[i + 1] + d[2] * m.N[i + 2]; } if (t < 0) for (let i = 0; i < m.N.length; i++) m.N[i] *= -1; } yonDuzelt(m);
  const kd = o.D || (() => 9); if (o.kal) m = kivirIz(m, nu, nv, o.kal, o.kapali, o.kivir || [1, 1, 1, 1]); return dKoy(m, typeof kd === 'function' ? kd : () => 9);
}
// Izgaranın kenarlarını içe kıvır (kumaş kalınlığı).  kv: [üst, alt, sol, sağ]
function kivirIz(m, nu, nv, t, kapali, kv) {
  const P = Array.from(m.P), N = Array.from(m.N), A = Array.from(m.A), U = Array.from(m.U), I = Array.from(m.I), w = nu + 1, al = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], nr = i => [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];
  const sira = (L, ic) => { const y = L.map((i, q) => { const n = nr(i), d = V.n(V.c(al(ic[q]), al(i))), p = al(i), k = P.length / 3; P.push(...V.c(V.t(p, V.s(d, -t * 0.3)), V.s(n, t * 0.5)), ...V.c(V.t(p, V.s(d, t * 2.2)), V.s(n, t))); N.push(...V.n(V.c(V.s(d, -1), V.s(n, 0.3))), ...V.s(n, -1)); A.push(A[i] * 0.9, A[i] * 0.45); U.push(U[i * 2], U[i * 2 + 1], U[i * 2], U[i * 2 + 1] + 0.01); return k; }); for (let q = 0; q + 1 < L.length; q++) { const a = L[q], b = L[q + 1], a1 = y[q], b1 = y[q + 1]; I.push(a, a1, b, b, a1, b1, a1, a1 + 1, b1, b1, a1 + 1, b1 + 1); } };
  const sat = j => Array.from({ length: nu + 1 }, (_, i) => j * w + i), sut = i => Array.from({ length: nv + 1 }, (_, j) => j * w + i);
  if (kv[0]) sira(sat(0), sat(1)); if (kv[1]) sira(sat(nv).reverse(), sat(nv - 1).reverse()); if (!kapali && kv[2]) sira(sut(0).reverse(), sut(1).reverse()); if (!kapali && kv[3]) sira(sut(nu), sut(nu - 1));
  return { P: new Float64Array(P), N: new Float64Array(N), A: new Float64Array(A), U: new Float64Array(U), I: new Uint32Array(I) };
}

// ---------- Alttaki kıyafetlerin çevresi: açıya göre yarıçap (dışbükey: kumaş çukura girmez) ----------
const NB = 96;
function cevre(L, y, dy = 0.012, zc = 0, ham = false) {
  const r = new Float64Array(NB); L.forEach(m => { const P = m.P; for (let i = 0; i < P.length; i += 3) { if (Math.abs(P[i + 1] - y) > dy) continue; const x = P[i], z = P[i + 2] - zc, d = Math.hypot(x, z); if (d > 0.36 || (y > 0.85 && Math.abs(x) > 0.238)) continue;      /* kol gövde sayılmaz */ const q = Math.round(Math.atan2(x, z) / (2 * PI) * NB + NB) % NB; if (d > r[q]) r[q] = d; } });
  const pts = []; for (let i = 0; i < NB; i++) if (r[i] > 0) { const a = i / NB * 2 * PI; pts.push([Math.sin(a) * r[i], Math.cos(a) * r[i]]); } if (pts.length < 3) return null; if (ham) { return r; }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), yari = L2 => { const h = []; for (const p of L2) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, H = [...yari(pts), ...yari(pts.slice().reverse())];
  const out = new Float64Array(NB); for (let i = 0; i < NB; i++) { const a = i / NB * 2 * PI, dx = Math.sin(a), dz = Math.cos(a); let en = 0; for (let q = 0; q < H.length; q++) { const p = H[q], s = H[(q + 1) % H.length], ex = s[0] - p[0], ez = s[1] - p[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-12) continue; const t = (p[0] * ez - p[1] * ex) / den, k = (p[0] * dz - p[1] * dx) / den; if (t > 0 && k >= -1e-6 && k <= 1 + 1e-6 && t > en) en = t; } out[i] = en; }
  const s = new Float64Array(NB); for (let i = 0; i < NB; i++) s[i] = (out[(i + NB - 1) % NB] + 2 * out[i] + out[(i + 1) % NB]) / 4; return s;
}
const aciOku = (r, a) => { const q = ((a / (2 * PI) * NB) % NB + NB) % NB, i = Math.floor(q), f = q - i; return r[i % NB] * (1 - f) + r[(i + 1) % NB] * f; };
// Asılı kumaş (önlük, etek, cübbe altı): üstteki en geniş yerden aşağı düz iner
// o: { ic:[ince ağlar], y0 üst, y1 alt, aci:(t)=>[a0,a1] (yoksa tam çember), nA, nY, off, egim, kivrim:(a,t,y)=>dr, cikis:(t,a)=>dr, zc, dusY:(a,t)=>dy, kal, ao }
function asiliAlan(o) {
  const NY = 72, zc = o.zc ?? 0, T = []; let onc = null; const dy = Math.abs(o.y1 - o.y0) / NY;
  for (let j = 0; j <= NY; j++) { const y = o.y0 + (o.y1 - o.y0) * j / NY; let c = cevre(o.ic, y, Math.max(0.010, dy * 0.8), zc); if (!c) c = onc ? onc.map(v => v - (o.off || 0)) : new Float64Array(NB).fill(0.15); let r = Float64Array.from(c, v => v + (o.off || 0)); if (onc) r = r.map((v, i) => Math.max(v, onc[i] - (o.egim ?? 0.12) * dy)); T.push(r); onc = r; }
  for (let k = 0; k < 3; k++) for (let j = 1; j < NY; j++) for (let i = 0; i < NB; i++) T[j][i] = (T[j - 1][i] + 2 * T[j][i] + T[j + 1][i]) / 4;
  return (a, t) => { const q = kis(t, 0, 1) * NY, j = Math.min(NY - 1, Math.floor(q)), f = q - j; return aciOku(T[j], a) * (1 - f) + aciOku(T[j + 1], a) * f; };
}
function asili(o) {
  const R = asiliAlan(o), zc = o.zc ?? 0, ar = o.aci || (() => [-PI, PI]), kapali = !o.aci, f = (u, v) => { const [a0, a1] = ar(v), a = a0 + (a1 - a0) * u, y = o.y0 + (o.y1 - o.y0) * v, r = R(a, v) + (o.cikis ? o.cikis(v, a) : 0) + (o.kivrim ? o.kivrim(a, v, y) : 0); return [Math.sin(a) * r, y + (o.dusY ? o.dusY(a, v) : 0), zc + Math.cos(a) * r]; };
  const m = izgara(f, o.nA || 40, o.nY || 12, { kapali, e: o.e, dis: p => [p[0], 0, p[2] - zc], ao: o.ao ? (u, v) => { const [a0, a1] = ar(v); return o.ao(a0 + (a1 - a0) * u, v); } : null, uv: (u, v, p) => { const [a0, a1] = ar(v); return [(a0 + (a1 - a0) * u) * (o.rUv || 0.18), p[1]]; }, kal: o.kal ?? 0.004, kivir: o.kivirK || [0, 1, 1, 1] }); m.f = f;
  const uKen = []; if (!kapali) for (let j = 0; j <= 40; j++) { uKen.push(f(0, j / 40), f(1, j / 40)); } for (let i = 0; i <= 80; i++) uKen.push(f(i / 80, 1)); if (o.ustKenar) for (let i = 0; i <= 40; i++) uKen.push(f(i / 40, 0));
  dKoy(m, (x, y, z) => { let en = 9; for (const p of uKen) { const d = Math.hypot(p[0] - x, p[1] - y, p[2] - z); if (d < en) en = d; } return en; }); return m;
}
// Kuşak/kemer: verilen yükseklikte alttaki kıyafetleri saran bant
// o: { ic, y:(a)=>y, en, off, kal, nA, aci:[a0,a1] }
function kusak(o) {
  const zc = o.zc ?? 0, y0 = typeof o.y === 'function' ? o.y : () => o.y, ort = y0(0), Ru = cevre(o.ic, y0(PI / 2) + o.en / 2, 0.014, zc), Ra = cevre(o.ic, y0(PI / 2) - o.en / 2, 0.014, zc), R = Float64Array.from(Ru || Ra, (v, i) => Math.max(v, (Ra || Ru)[i])), k = o.kal ?? 0.004, [a0, a1] = o.aci || [-PI, PI];
  const pr = [[-1, 0], [-0.94, 1], [0, 1.12], [0.94, 1], [1, 0]];      // kesit: alt kenar → üst kenar (hafif bombeli)
  return izgara((u, v) => { const a = a0 + (a1 - a0) * u, q = v * (pr.length - 1), i = Math.min(pr.length - 2, Math.floor(q)), f = q - i, s = pr[i][0] + (pr[i + 1][0] - pr[i][0]) * f, d = pr[i][1] + (pr[i + 1][1] - pr[i][1]) * f, r = aciOku(R, a) + (o.off ?? 0.002) + k * d; return [Math.sin(a) * r, y0(a) + s * o.en / 2, zc + Math.cos(a) * r]; }, o.nA || 40, 4, { kapali: !o.aci, e: 0.2, dis: p => [p[0], 0, p[2] - zc], uv: (u, v) => [(a0 + (a1 - a0) * u) * 0.17, v * o.en] });
}

// ---------- Bir ağın yüzeyine yakın uzaklık (kaba): şerit, düğme, rozet oturtmak için ----------
function yuzey(L) {
  const P = [], N = []; L.forEach(m => { for (let i = 0; i < m.P.length; i++) { P.push(m.P[i]); N.push(m.N[i]); } }); const ara = yakin(P, 0.02);
  return (x, y, z) => { let en = 1e9; for (let R = 0.03; en > 1e8 && R < 0.4; R *= 2) ara(x, y, z, R, (v, d) => { if (d < en) en = d; }); if (en > 1e8) return [9, [0, 0, 1]]; const R = Math.max(0.018, Math.sqrt(en) * 1.35); let nx = 0, ny = 0, nz = 0, w = 0, dd = 0; ara(x, y, z, R, (v, d) => { const q = Math.exp(-d / (R * R) * 4), a = N[v * 3], b = N[v * 3 + 1], c = N[v * 3 + 2]; nx += a * q; ny += b * q; nz += c * q; dd += ((x - P[v * 3]) * a + (y - P[v * 3 + 1]) * b + (z - P[v * 3 + 2]) * c) * q; w += q; }); return [dd / w, V.n([nx, ny, nz])]; };
}
const oturt = (yz, p, off, tur = 3) => { let q = p, n = [0, 0, 1]; for (let i = 0; i < tur; i++) { const [d, nn] = yz(...q); n = nn; q = V.t(q, V.s(nn, off - d)); } return [q, n]; };
const egri = (P, n = 14) => Array.from({ length: n + 1 }, (_, j) => { const q = j / n * (P.length - 1), k = Math.min(P.length - 2, Math.floor(q)), f = q - k, p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)]; return [0, 1, 2].map(e => 0.5 * (2 * p1[e] + (p2[e] - p0[e]) * f + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * f * f + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * f * f * f)); });
// Şerit: yol boyunca yüzeye oturan kayış  { yz, yol, en, off, kal, n }
function serit(o) {
  const n = o.n || 24, Q = egri(o.yol, n).map(p => oturt(o.yz, p, (o.off ?? 0.003))); for (let t = 0; t < 2; t++) for (let i = 1; i < n; i++) { Q[i][0] = V.t(V.s(Q[i][0], 0.5), V.s(V.t(Q[i - 1][0], Q[i + 1][0]), 0.25)); }
  const uz = [0]; for (let i = 1; i <= n; i++) uz.push(uz[i - 1] + V.l(V.c(Q[i][0], Q[i - 1][0]))); const en = typeof o.en === 'function' ? o.en : () => o.en, k = o.kal ?? 0.003, pr = [[-1, 0], [-0.92, 1], [0.92, 1], [1, 0]];
  const G = Q.map(([p, nn], i) => { const t = V.n(V.c(Q[Math.min(n, i + 1)][0], Q[Math.max(0, i - 1)][0])), nr = V.n(V.c(nn, V.s(t, V.d(nn, t)))), s = V.n(V.x(nr, t)), w = en(i / n) / 2; return pr.map(([a, b]) => { let q = V.t(p, V.s(s, a * w)); const [d, m2] = o.yz(...q); q = V.t(q, V.s(m2, kis((o.off ?? 0.003) - d, -0.012, 0.012))); return V.t(q, V.s(nr, k * b)); }); });
  const f = (u, v) => { const a = kis(v, 0, 1) * n, i = Math.min(n - 1, Math.floor(a)), fa = a - i, b = kis(u, 0, 1) * 3, j = Math.min(2, Math.floor(b)), fb = b - j, L = (p, q, t) => V.k(p, q, t); return L(L(G[i][j], G[i][j + 1], fb), L(G[i + 1][j], G[i + 1][j + 1], fb), fa); };
  const m = izgara(f, 3, n, { e: 0.12, uv: (u, v) => [(u - 0.5) * en(v), uz[n] * v] }); let ter = 0; for (let i = 0; i < m.P.length; i += 3) { const [, q] = o.yz(m.P[i], m.P[i + 1], m.P[i + 2]); ter += q[0] * m.N[i] + q[1] * m.N[i + 1] + q[2] * m.N[i + 2]; } if (ter < 0) { for (let i = 0; i < m.N.length; i++) m.N[i] *= -1; for (let i = 0; i < m.I.length; i += 3) { const t = m.I[i + 1]; m.I[i + 1] = m.I[i + 2]; m.I[i + 2] = t; } } return m;
}
// Boru: yol boyunca yuvarlak kesit (gözlük çerçevesi, zincir, ip)
function boru(yol, r, kes = 5, n = null, kapali = false) {
  const Q = n ? egri(yol, n) : yol, L = Q.length, P = [], N = [], A = [], U = [], I = []; let us = V.n([0.31, 0.92, 0.23]), top = 0;
  for (let i = 0; i < L; i++) { const t = V.n(V.c(Q[kapali ? (i + 1) % L : Math.min(L - 1, i + 1)], Q[kapali ? (i + L - 1) % L : Math.max(0, i - 1)])); us = V.n(V.c(us, V.s(t, V.d(us, t)))); const s = V.x(t, us), R = typeof r === 'function' ? r(i / (L - 1)) : r; if (i) top += V.l(V.c(Q[i], Q[i - 1])); for (let k = 0; k <= kes; k++) { const a = k / kes * 2 * PI, d = V.t(V.s(us, Math.cos(a)), V.s(s, Math.sin(a))); P.push(...V.t(Q[i], V.s(d, R))); N.push(...d); A.push(1); U.push(k / kes * R * 6.3, top); } }
  const w = kes + 1, son = kapali ? L : L - 1; for (let i = 0; i < son; i++) for (let k = 0; k < kes; k++) { const a = i * w + k, b = a + 1, c = ((i + 1) % L) * w + k, d = c + 1; I.push(a, b, c, b, d, c); }
  const m = { P: new Float64Array(P), N: new Float64Array(N), A: new Float64Array(A), U: new Float64Array(U), I: new Uint32Array(I) }; yonDuzelt(m); return dKoy(m, () => 9);
}
// Üçgen yönünü normallere uydur
function yonDuzelt(m) { for (let t = 0; t < m.I.length; t += 3) { const [a, b, c] = [m.I[t] * 3, m.I[t + 1] * 3, m.I[t + 2] * 3], p = i => [m.P[i], m.P[i + 1], m.P[i + 2]], n = V.x(V.c(p(b), p(a)), V.c(p(c), p(a))); if (n[0] * (m.N[a] + m.N[b] + m.N[c]) + n[1] * (m.N[a + 1] + m.N[b + 1] + m.N[c + 1]) + n[2] * (m.N[a + 2] + m.N[b + 2] + m.N[c + 2]) < 0) { const q = m.I[t + 1]; m.I[t + 1] = m.I[t + 2]; m.I[t + 2] = q; } } return m; }
// Döner cisim: profil [[r, y], ...] y ekseni çevresinde
function doner(pr, kes = 12, o = {}) { const n = pr.length - 1, f = (u, v) => { const a = u * 2 * PI, q = kis(v, 0, 1) * n, i = Math.min(n - 1, Math.floor(q)), t = q - i, r = pr[i][0] + (pr[i + 1][0] - pr[i][0]) * t, y = pr[i][1] + (pr[i + 1][1] - pr[i][1]) * t; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; const m = izgara(f, kes, n, { kapali: true, e: 0.3, uv: (u, v, p) => [u * 2 * PI * (o.r || 0.03), v * (o.boy || 0.1)] }); m.N.forEach((_, i) => { if (i % 3 === 0) { const x = m.P[i], z = m.P[i + 2]; if (m.N[i] * x + m.N[i + 2] * z < 0) { m.N[i] *= -1; m.N[i + 1] *= -1; m.N[i + 2] *= -1; } } }); return yonDuzelt(m); }
// Taşı/çevir: yerel eksenler [X,Y,Z] ve yer
function yerlestir(m, [X, Yy, Z], p, s = 1) { const r = { ...m, P: Float64Array.from(m.P), N: Float64Array.from(m.N) }; for (let i = 0; i < m.P.length; i += 3) for (let e = 0; e < 3; e++) { r.P[i + e] = p[e] + s * (m.P[i] * X[e] + m.P[i + 1] * Yy[e] + m.P[i + 2] * Z[e]); r.N[i + e] = m.N[i] * X[e] + m.N[i + 1] * Yy[e] + m.N[i + 2] * Z[e]; } if (V.d(V.x(X, Yy), Z) < 0) { r.I = Uint32Array.from(m.I); for (let i = 0; i < r.I.length; i += 3) { const t = r.I[i + 1]; r.I[i + 1] = r.I[i + 2]; r.I[i + 2] = t; } } return r; }
function birles(L) { const n = L.reduce((t, m) => t + m.P.length / 3, 0), r = { P: new Float64Array(n * 3), N: new Float64Array(n * 3), A: new Float64Array(n), U: new Float64Array(n * 2), D: new Float64Array(n), I: [] }; let o = 0; L.forEach(m => { r.P.set(m.P, o * 3); r.N.set(m.N, o * 3); r.A.set(m.A, o); if (m.U) r.U.set(m.U, o * 2); if (m.D) r.D.set(m.D, o); else r.D.fill(9, o, o + m.P.length / 3); for (const v of m.I) r.I.push(v + o); o += m.P.length / 3; }); r.I = Uint32Array.from(r.I); return r; }
// Ön (ya da arka) yüz haritası: (x,y) → z ; panel ve klapa oturtmak için
function onYuz(L, yon = 1, kaba = 0.012, bul = 2) {
  const x0 = -0.32, y0 = 0, nx = Math.ceil(0.64 / kaba) + 1, ny = Math.ceil(1.95 / kaba) + 1; let G = new Float64Array(nx * ny).fill(-9); L.forEach(m => { for (let i = 0; i < m.P.length; i += 3) { const a = Math.round((m.P[i] - x0) / kaba), b = Math.round((m.P[i + 1] - y0) / kaba); if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const k = b * nx + a; if (m.P[i + 2] * yon > G[k]) G[k] = m.P[i + 2] * yon; } });
  for (let t = 0; t < 10; t++) { const H = Float64Array.from(G); for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) { if (G[b * nx + a] > -8) continue; let s = 0, w = 0; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + p, C = b + q; if (A < 0 || C < 0 || A >= nx || C >= ny) continue; const v = G[C * nx + A]; if (v > -8) { s += v; w++; } } if (w) H[b * nx + a] = s / w; } G = H; }
  for (let t = 0; t < bul; t++) { const H = Float64Array.from(G); for (let b = 1; b < ny - 1; b++) for (let a = 1; a < nx - 1; a++) { let s = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) s += G[(b + q) * nx + a + p]; H[b * nx + a] = s / 9; } G = H; }
  return (x, y) => { const u = kis((x - x0) / kaba, 0, nx - 1.001), v = kis((y - y0) / kaba, 0, ny - 1.001), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b, k = b * nx + a; return ((G[k] * (1 - s) + G[k + 1] * s) * (1 - t) + (G[k + nx] * (1 - s) + G[k + nx + 1] * s) * t) * yon; };
}

// ---------- Depo ----------
const dosya = ad => path.join(DEPO, ad + '.v8');
function yaz(ad, L) { L.forEach(p => { delete p.m.f; }); fs.writeFileSync(dosya(ad), v8.serialize(L)); }
function oku(ad) { return fs.existsSync(dosya(ad)) ? v8.deserialize(fs.readFileSync(dosya(ad))) : null; }
const HF = new Map(), al = ad => { if (!HF.has(ad)) { const v = oku(ad); if (!v) throw new Error('önce pişirilmeli: ' + ad); HF.set(ad, v); } return HF.get(ad); };
module.exports = { ...O, al, DEPO, PI, GOV, bol, boyunKes, oyma, kolKes, etekKes, kolluGovde, kalca, kenarAlan, dKoy, kumas, sert, kapla, izgara, cevre, aciOku, asili, asiliAlan, kusak, yuzey, oturt, egri, serit, boru, yonDuzelt, doner, yerlestir, birles, onYuz, yaz, oku };
