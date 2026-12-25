// =============================================================
// OKUL KIYAFETLERİ, SAÇLAR, YÜZLER, AYAKKABILAR (Node'da yontulur; oyunla gelmez)
// Her parça [{ m, mal }] döndürür. mal: malzeme anahtarı (tipler.js renk verir)
// =============================================================
const K = require('./giysi-ortak.js'), { Y, B, Ku, tup, kolT, kolu, ayna, bacX, bacZ, paca, kirp, tasi, uvKutu, aynala, bedenIzgara, S, E, W, kis, yumusak, V, smin, smax, rkoni, elips, kapsul, kure, kutu, fbm, PI, GOV, bol, oyma, kolKes, etekKes, kolluGovde, kalca, kumas, sert, kapla, izgara, cevre, aciOku, asili, kusak, yuzey, oturt, egri, serit, boru, doner, yerlestir, birles, onYuz, yonDuzelt, dKoy, kenarAlan } = K;
const U = 0.70, KAF = B.yalinBas, BEDEN = B.beden(B.YUZLER[0]);
const HAM = ad => K.al(ad), INCE = (...L) => L.map(ad => HAM(ad).map(p => p.m.ince || p.m)).flat();      // başka parçaların ayrıntılı ağları
const tek = (m, mal = 'ana') => [{ m, mal }], ikiz = L => L.flatMap(p => [p, { ...p, m: { ...aynala(p.m), D: p.m.D, sag: true } }]);
const onZ = (L, y, a = 0) => { const c = cevre(L, y, 0.02); return aciOku(c, a) * Math.cos(a); };
// ---------- Yaka: ense etrafında ayak + devrik yaprak (yaprak omza ve göğse yatar) ----------
const YAKA_AGZI = oyma(1.540, 1.506, 1.480);      // gömleğin boyun kesiği (kenarı benzetimde sarkmaz)
function yakaYap(o = {}) {
  const uc = o.uc ?? 0.95, zc = -0.026, yO = o.yO ?? 1.508, ucX = o.ucX ?? 0.024, ucY = o.ucY ?? 1.452, uc3 = (q, a, b, c) => (q < 0.5 ? a + (b - a) * yumusak(0.08, 0.5, q) : b + (c - b) * yumusak(0.5, 0.98, q));
  const f = (u, v) => {
    const a = (u - 0.5) * 2 * PI * uc, q = Math.abs(a) / PI, s = Math.sin(a), c = Math.cos(a), on = yumusak(0.55, 0.95, q), yT = uc3(q, 1.541, 1.546, yO), rT = uc3(q, 0.0705, 0.0725, 0.0745), dz = 0.008 * on;
    if (v < 0.36) { const t = v / 0.36, yA = uc3(q, 1.498, 1.520, yO - 0.032), r = rT + 0.0025 * (1 - t); return [s * r, yA + (yT - yA) * t, zc - c * r * 1.02 + dz]; }
    const t = (v - 0.36) / 0.64, rb = uc3(q, 0.0880, 0.1010, 0.0900), yb = uc3(q, 1.501, 1.531, ucY), k = Math.sin(Math.min(1, t * 1.04) * PI / 2) ** 1.25, r = rT + 0.0022 + (rb - rT - 0.0022) * k, y = yT + 0.0028 * Math.sin(Math.min(1, t * 4) * PI) * (1 - t) - (yT - yb) * t ** 1.15;
    let p = [s * r + Math.sign(s) * ucX * on * t, y, zc - c * r * 1.02 + dz]; const m = (0.0170 + 0.0055 * on) * (0.45 + 0.55 * t);
    for (let i = 0; i < 3; i++) { const e = BEDEN(p[0], p[1], p[2]), n = V.n(Y.egim(BEDEN, p[0], p[1], p[2], 0.003)); p = V.t(p, V.s(n, e < m ? m - e : -(e - m) * yumusak(0.35, 1, t) * 0.85)); } return p;
  };
  return izgara(f, o.nu || 36, 8, { e: 0.3, kal: 0.003, kivir: [0, 1, 1, 1], uv: (u, v) => [u * 0.42, v * 0.10], dis: p => [p[0], 0.2, p[2] - zc], ao: (u, v) => (v < 0.3 ? 0.6 + v : 1) });
}
// ---------- Saç yardımcıları ----------
const YZ = B.YUZLER.map(q => B.basP(q)), YUZ = (x0, y, z) => { const x = Math.abs(x0); return Math.min(YZ[0](x, y, z), YZ[1](x, y, z), YZ[2](x, y, z)); };
const CIZ = [[-0.12, 1.612], [-0.085, 1.616], [-0.055, 1.640], [-0.036, 1.700], [-0.018, 1.722], [0.002, 1.722], [0.010, 1.700], [0.020, 1.696], [0.027, 1.736], [0.045, 1.752], [0.065, 1.757], [0.12, 1.760]];
const cizgi = z => { if (z <= CIZ[0][0]) return CIZ[0][1]; for (let i = 0; i + 1 < CIZ.length; i++) if (z <= CIZ[i + 1][0]) { const t = (z - CIZ[i][0]) / (CIZ[i + 1][0] - CIZ[i][0]); return CIZ[i][1] + (CIZ[i + 1][1] - CIZ[i][1]) * t * t * (3 - 2 * t); } return CIZ[CIZ.length - 1][1]; };
const KU = [[-0.14, 1.56, -0.18], [0.14, 1.90, 0.14]];
const tel = (x, y, z, s = 1, tx = 0.0, tz = -0.03) => { const a = Math.atan2(x - tx, z - tz), e = Math.hypot(x - tx, z - tz) * 14 + (1.82 - y) * 9; return fbm(Math.sin(a) * 9 * s + 20, Math.cos(a) * 9 * s + 20, e * 0.55, 3) * 0.65 + fbm(Math.sin(a) * 26 * s + 7, Math.cos(a) * 26 * s + 7, e * 0.8, 2) * 0.35 - 0.5; };
// D kanalı saçta doluluk demektir (0: tek tük tel … 0.04: dolu)
// ana kütleden kopmuş küçük kırıntılar atılır
function kopukAt(m) {
  const n = m.P.length / 3, a = Int32Array.from({ length: n }, (_, i) => i), bul = i => { while (a[i] !== i) i = a[i] = a[a[i]]; return i; }, M = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(m.P[i * 3] * 2e5) + ',' + Math.round(m.P[i * 3 + 1] * 2e5) + ',' + Math.round(m.P[i * 3 + 2] * 2e5), q = M.get(k); if (q === undefined) M.set(k, i); else a[bul(i)] = bul(q); }
  for (let t = 0; t < m.I.length; t += 3) { a[bul(m.I[t])] = bul(m.I[t + 1]); a[bul(m.I[t + 1])] = bul(m.I[t + 2]); } const S = new Map(); for (let t = 0; t < m.I.length; t += 3) { const q = bul(m.I[t]); S.set(q, (S.get(q) || 0) + 1); } const en = Math.max(...S.values()), I = []; for (let t = 0; t < m.I.length; t += 3) if (S.get(bul(m.I[t])) > en * 0.03) I.push(m.I[t], m.I[t + 1], m.I[t + 2]); return { ...m, I: Uint32Array.from(I) };
}
function kabukSac(f, o = {}) { let m = Y.agNormal(Y.orgu(f, o.kutu || KU, o.h || 0.0038, { pay: 1.9 })); (o.kes || []).forEach(g => { m = kirp(m, g); }); m = kopukAt(m); const ince = Y.agNormal(m); let s = Y.sadelestir({ P: m.P, I: m.I }, o.hedef || 1500); tasi(s, ince, 0.006, o.golge ?? 1.2); s = uvKutu(s); const kn = o.kenar || ((x, y, z) => y - cizgi(z)); return dKoy(s, (x, y, z) => 0.04 * yumusak(-0.001, 0.0125, kn(x, y, z))); }
const sinir = (x, y, z, k = 0.0) => y - cizgi(z) - 0.008 * (fbm(x * 90 + 5, z * 90, 3, 2) - 0.5) - k;
const sakalAlan = (x, y, z) => { const ax = Math.abs(x), ust = 1.6540 - 0.10 * Math.min(ax, 0.036) + 0.030 * yumusak(0.036, 0.068, ax) + 0.030 * yumusak(0.066, 0.078, ax), agiz = Math.hypot(x / 0.0300, (y - 1.6315) / 0.0125) - 1; return Math.max(y - ust, -agiz * 0.012); };
const sakalB = (x, y, z, g) => sakalAlan(x, y, z) - g * (fbm(x * 170, y * 170, z * 170, 2) - 0.5);
// ---------- Ayakkabı kalıpları (Zarena'dan) ----------
const iz1 = rkoni([0.127, 0, -0.052], [0.146, 0, 0.082], 0.036, 0.046), iz2 = rkoni([0.146, 0, 0.082], [0.150, 0, 0.136], 0.046, 0.036), izSivri = rkoni([0.146, 0, 0.070], [0.149, 0, 0.176], 0.043, 0.016);
const iz = (x, z) => smin(iz1(x, 0, z), iz2(x, 0, z), 0.01), izS = (x, z) => smin(iz1(x, 0, z), izSivri(x, 0, z), 0.012);
const taban = (y0, y1, e = 0.004, f = iz) => (x, y, z) => smax(f(x, z) - e, Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2, 0.005);
const u1 = rkoni([0.127, 0.050, -0.050], [0.128, 0.050, -0.010], 0.0405, 0.0405), u2 = rkoni([0.128, 0.062, -0.018], [0.144, 0.036, 0.085], 0.0445, 0.0405), u3 = elips([0.147, 0.031, 0.117], [0.0465, 0.0300, 0.0610], [[0, 1, 0], [0.16, 0, 1]]), u3S = elips([0.148, 0.028, 0.130], [0.0370, 0.0260, 0.0780], [[0, 1, 0], [0.10, 0, 1]]);
const kalip = (e = 0, sivri) => (x, y, z) => smax(smin(smin(u1(x, y, z), u2(x, y, z), 0.03), (sivri ? u3S : u3)(x, y, z), 0.03) - e, -y - 0.002, 0.006);
const konc = (ye, r0, r1) => rkoni([0.125, 0.085, -0.030], [0.119, ye, -0.018], r0, r1), sn = (y0, y1, z1 = 0.24, z0 = -0.16) => [[0.036, y0, z0], [0.232, y1, z1]];
function sac1(f, sinirK, h, hedef, kes, e = 0.0022) { let m = Y.agNormal(Y.orgu(f, sinirK, h, { pay: 1.6 })); kes.forEach(q => { m = kirp(m, (x, y, z) => -q(x, y, z)); }); const kd = kenarAlan(m); m = Y.sadelestir(m, hedef); const ken = new Set(); K.kenarlar(m).forEach(([a, b]) => { ken.add(a); ken.add(b); }); const P0 = Float64Array.from(m.P); Y.oturt(m, f, 2, h * 0.5); ken.forEach(i => { for (let q = 0; q < 3; q++) m.P[i * 3 + q] = P0[i * 3 + q]; }); Y.normaller(m, f, e); Y.karartma(m, (x, y, z) => Math.min(f(x, y, z) + 0.002, 9), [0.006, 0.014, 0.03]); m = K.kivir(uvKutu(m), 0.004, 0.012); return dKoy(m, kd); }
const topuk = (y0, z1) => (x, y, z) => smax(smax(iz1(x, 0, z) - 0.003, z - z1 + y * 0.3, 0.004), Math.max(y0 - y, y - 0.002), 0.003);
// çizme derisindeki bilek kırışıkları
const kirisik = (y, z, g = 0.0022) => g * Math.sin(y * 210 + z * 60) * yumusak(0.075, 0.10, y) * yumusak(0.17, 0.13, y) + g * 0.8 * Math.sin(z * 190 + y * 40) * yumusak(0.05, 0.075, z) * yumusak(0.115, 0.095, z) * yumusak(0.02, 0.04, y);
// ---------- Eller ----------
const PAR = [[0.0300, 0.0880, 0.96, 0.004], [0.0105, 0.0910, 1.06, 0.001], [-0.0090, 0.0885, 1.0, -0.002], [-0.0275, 0.0820, 0.80, -0.006]], zinP = ([v, u, k, s]) => [[u, v, -0.002], [u + 0.040 * k, v + s, 0.010], [u + 0.062 * k, v + s * 1.6, 0.021], [u + 0.080 * k, v + s * 2, 0.034]], BPZ = [[0.016, 0.028, 0.008], [0.044, 0.050, 0.018], [0.070, 0.060, 0.026], [0.090, 0.060, 0.034]];
const elK = (x, y, z) => { const d = V.c([x, y, z], B.J.elBilek); return [V.d(d, B.elA), V.d(d, B.elT), V.d(d, B.elN)]; }, zinUz = (Z, p) => { let en = 9, t = 0; for (let i = 0; i + 1 < Z.length; i++) { const a = Z[i], b = V.c(Z[i + 1], a), q = V.c(p, a), h = kis(V.d(q, b) / V.d(b, b), 0, 1), d = V.l(V.c(q, V.s(b, h))); if (d < en) { en = d; t = i + h; } } return [en, t]; };
function elAgirlik(x, y, z) {
  const p = elK(x, y, z), F = PAR.map(q => zinUz(zinP(q), p)), T = zinUz(BPZ, p); let e = 0; for (let i = 1; i < 4; i++) if (F[i][0] < F[e][0]) e = i; const tw = p[0] + 0.252, bilek = yumusak(0.236, 0.268, tw);
  if (bilek < 0.999) { const bur = yumusak(0.06, 0.225, tw); return [['elL', bilek], ['onTL', (1 - bilek) * bur], ['onL', (1 - bilek) * (1 - bur)]]; }
  if (T[0] < F[e][0] - 0.001 && p[1] > 0.02) { const w = yumusak(0.75, 1.35, T[1]); return [['bpL', w], ['elL', 1 - w]]; }
  const [v, u, k] = PAR[e], w = yumusak(u - 0.013, u + 0.010, p[0]), d = yumusak(u + 0.034 * k, u + 0.047 * k, p[0]), ad = e === 0 ? 'is' : 'dg'; return [['elL', 1 - w], [ad + '1L', w * (1 - d)], [ad + '2L', w * d]];
}
function elYap(o = {}) {
  const e = o.P ? elOzel(o.P, o.bas) : B.elP('acik'), k = B.kolP, bs = o.bas0 ?? 0.226, yag = o.guc || 0, f = (x, y, z) => { let d = smin(e(x, y, z), k(x, y, z), 0.012); const p = elK(x, y, z); if (p[0] > -0.02 && p[2] < 0.004) { for (const q of PAR) { const t = kapsul([0.012, q[0] * 0.55, -0.0155], [q[1] - 0.006, q[0], -0.0135], 0.0012), a = t(p[0], p[1], p[2]); d -= 0.0009 * Math.exp(-((a / 0.0022) ** 2)); } } return d - yag * 0.002; };
  const c = o.uzunKol ? B.elD(-0.10, 0, 0) : B.elD(0.06, 0, 0.015), r = o.uzunKol ? 0.30 : 0.135; let m = Y.ayikla(Y.orgu(f, [[c[0] - r, c[1] - r, c[2] - r], [c[0] + r, c[1] + r, c[2] + r]], o.h || 0.0022), c2 => elK(...c2)[0] + 0.252 > bs && c2[0] > 0.2);
  m = Y.sadelestir(m, o.hedef || 1150, (x, y, z) => (elK(x, y, z)[0] > 0.02 ? 2.2 : 1)); Y.oturt(m, f, 2, 0.0015); Y.normaller(m, f, 0.0011); Y.karartma(m, f, [0.004, 0.010, 0.02, 0.04]); m = dKoy(uvKutu(m), () => 9); if (o.agir !== false) { const n = m.P.length / 3; m.K = Array.from({ length: n }, (_, i) => { const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], t = elK(x, y, z)[0] + 0.252; return t < 0.20 ? null : elAgirlik(x, y, z); }); } return m;
}
// parmakları elle verilen el (silah tutuşu gibi): P: 4 parmağın [u,v,w] zinciri + kalınlıklar
function elOzel(P, bas) {
  const kp2 = (Q, r) => { const l = []; for (let i = 0; i < Q.length - 1; i++) l.push(rkoni(B.elD(...Q[i]), B.elD(...Q[i + 1]), r[i], r[i + 1])); return (x, y, z) => { let d = l[0](x, y, z); for (let i = 1; i < l.length; i++) d = smin(d, l[i](x, y, z), 0.004); return d; }; };
  const av = kutu(B.elD(0.046, -0.001, 0.001), [0.0130, 0.0420, 0.0385], 0.0125, [B.elA, B.elT]), kok = elips(B.elD(0.026, 0.026, 0.012), [0.0165, 0.0290, 0.0175], [V.n(V.t(B.elA, V.s(B.elT, 0.35))), B.elT]), kok2 = elips(B.elD(0.034, -0.026, 0.010), [0.0145, 0.0320, 0.0145], [B.elA, B.elT]), bg = kutu(B.elD(0.004, 0, 0), [0.0190, 0.0300, 0.0262], 0.0170, [B.elA, B.elT]), F = P.map(([Q, k]) => kp2(Q, [0.0104 * k, 0.0098 * k, 0.0090 * k, 0.0080 * k])), bp = kp2(bas, [0.0135, 0.0118, 0.0106, 0.0088]);
  return (x, y, z) => { let d = smin(av(x, y, z), bg(x, y, z), 0.022); d = smin(d, kok(x, y, z), 0.012); d = smin(d, kok2(x, y, z), 0.012); let p = F[0](x, y, z); for (let i = 1; i < 4; i++) p = Math.min(p, F[i](x, y, z)); d = smin(d, p, 0.0075); return smin(d, bp(x, y, z), 0.0080); };
}
// ---------- Yüzler ----------
const bas_mi = (x, y) => y - 1.488 - Math.max(0, Math.abs(x) - 0.058) * 1.3;
function yuzAlan(o) {
  const f = B.beden(o), y1 = o.yas, nl = (() => { const a = kapsul([0.0175, 1.6640, 0.0905], [0.0285, 1.6480, 0.0815], 0.0004), b = kapsul([0.0285, 1.6480, 0.0815], [0.0345, 1.6300, 0.0680], 0.0004); return (x, y, z) => Math.min(a(x, y, z), b(x, y, z)); })(), tor = (() => { const a = kapsul([0.0190, 1.6845, 0.0840], [0.0330, 1.6800, 0.0800], 0.0004), b = kapsul([0.0330, 1.6800, 0.0800], [0.0460, 1.6850, 0.0670], 0.0004); return (x, y, z) => Math.min(a(x, y, z), b(x, y, z)); })(), cukur = elips([0.0480, 1.6470, 0.0420], [0.017, 0.024, 0.020]), gz = B.GOZ;
  // göz kapağı kıvrımı
  const kat = kapsul([gz[0] - 0.0110, gz[1] + 0.0078, 0.0835], [gz[0] + 0.0125, gz[1] + 0.0082, 0.0760], 0.0003);
  return (x0, y, z) => { const x = Math.abs(x0); let d = f(x0, y, z); if (z < 0.02 || y < 1.59 || y > 1.80) return d; d += (0.0011 + 0.0016 * y1) * Math.exp(-((nl(x, y, z) / 0.0030) ** 2)); d += (0.0004 + 0.0010 * y1) * Math.exp(-((tor(x, y, z) / 0.0024) ** 2)); d += 0.0012 * Math.exp(-((kat(x, y, z) / 0.0016) ** 2)); d += 0.0030 * y1 * yumusak(0.010, -0.010, cukur(x, y, z)); d += 0.0006 * y1 * Math.max(0, Math.sin(y * 780 + 0.6 * Math.cos(x * 60))) * yumusak(1.728, 1.738, y) * yumusak(1.775, 1.762, y) * yumusak(0.05, 0.03, x); return d; };
}
function basYap(o) {
  const f = yuzAlan(o); let m = Y.ayikla(Y.orgu(f, [[-0.115, 1.462, -0.13], [0.115, 1.84, 0.13]], 0.0021), c => bas_mi(c[0], c[1]) > -0.003);
  m = Y.sadelestir(m, 4200, (x, y, z) => (z > 0.045 && y > 1.60 && y < 1.725 ? 10 : Math.abs(x) > 0.066 && y > 1.64 && y < 1.73 ? 3 : z < 0 && y > 1.72 ? 0.5 : 1)); Y.oturt(m, f, 2, 0.0015); Y.normaller(m, f, 0.0011); Y.karartma(m, f, [0.004, 0.010, 0.022, 0.045]); return dKoy(uvKutu(m), () => 9);
}
function gozYap() { const [x, y, z] = B.GOZ, r = B.GOZ_R, P = [], N = [], U2 = [], I = [], a = 12, b = 7; for (const s of [1, -1]) { const t = P.length / 3; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const f = i / a * PI * 2, g = j / b * PI * 0.60, n = [Math.sin(g) * Math.cos(f), Math.sin(g) * Math.sin(f), Math.cos(g)]; P.push(x * s + n[0] * r, y + n[1] * r, z + n[2] * r); N.push(...n); U2.push(f * 0.01, g * 0.01); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = t + j * (a + 1) + i, q = p + a + 1; I.push(p, q, p + 1, p + 1, q, q + 1); } } const n = P.length / 3; return dKoy(yonDuzelt({ P: new Float64Array(P), N: new Float64Array(N), A: new Float64Array(n).fill(1), U: new Float64Array(U2), I: new Uint32Array(I) }), () => 9); }
// yaşları 14-17: ince burun, dar çene, çizgisiz yüzler
const YUZ_TIP = [
  { cene: 0.96, burun: 0.92, elmacik: 1.00, kas: 0.62, dolgun: 0.002, dudak: 0.84, yas: 0 }, { cene: 0.84, burun: 0.80, elmacik: 1.06, kas: 0.38, dolgun: 0.002, dudak: 0.98, yas: 0 }, { cene: 0.92, burun: 0.98, elmacik: 1.04, kas: 0.56, dolgun: 0.004, dudak: 0.92, yas: 0 },
  { cene: 0.86, burun: 0.82, elmacik: 1.00, kas: 0.38, dolgun: 0.004, dudak: 0.94, yas: 0 }, { cene: 0.90, burun: 0.90, elmacik: 1.08, kas: 0.52, dolgun: 0.000, dudak: 0.82, yas: 0 }, { cene: 0.82, burun: 0.78, elmacik: 1.10, kas: 0.36, dolgun: 0.001, dudak: 1.00, yas: 0 },
  { cene: 0.94, burun: 0.95, elmacik: 1.02, kas: 0.55, dolgun: 0.003, dudak: 0.90, yas: 0 }, { cene: 0.85, burun: 0.80, elmacik: 1.04, kas: 0.38, dolgun: 0.004, dudak: 0.95, yas: 0 },
];

// ================= Saçlar ve başörtüsü: uzaklık alanları =================
// Alın bandı BY yüksekliğinden geçer: saç orada basıktır, bant üstüne oturur
const BY = 1.7625, basik = (y, k = 0.62) => 1 - k * Math.exp(-(((y - BY) / 0.013) ** 2)), kok = (y, z, a = 0.030) => yumusak(-0.002, a, y - cizgi(z));
const rast = (i, j, k, s) => { const q = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 53.3) * 43758.5453; return q - Math.floor(q); };
// yuvarlak bukleler
const bukle = (x, y, z, h) => { const X = x / h, Y2 = y / h, Z = z / h, a = Math.floor(X), b = Math.floor(Y2), c = Math.floor(Z); let en = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const d = (a + i + rast(a + i, b + j, c + k, 1) - X) ** 2 + (b + j + rast(a + i, b + j, c + k, 2) - Y2) ** 2 + (c + k + rast(a + i, b + j, c + k, 3) - Z) ** 2; if (d < en) en = d; } return 1 - Math.sqrt(en) * 1.1; };
const ara1 = T => y => { if (y <= T[0][0]) return T[0][1]; for (let i = 0; i + 1 < T.length; i++) if (y <= T[i + 1][0]) { const t = (y - T[i][0]) / (T[i + 1][0] - T[i][0]); return T[i][1] + (T[i + 1][1] - T[i][1]) * t * t * (3 - 2 * t); } return T[T.length - 1][1]; };
const zincir = (P, r, k = 0.008) => { const L = P.slice(1).map((p, i) => rkoni(P[i], p, r[i], r[i + 1])); return (x, y, z) => { let d = L[0](x, y, z); for (let i = 1; i < L.length; i++) d = smin(d, L[i](x, y, z), k); return d; }; };
// üstteki saçın hacmi: sayı kartının üstünden de görünsün
const UST_M = elips([0.003, 1.822, 0.012], [0.066, 0.054, 0.084], [[0, 1, -0.2], [0, 0.2, 1]]), UST_K = elips([0, 1.820, 0.004], [0.077, 0.058, 0.090], [[0, 1, -0.06], [0, 0.06, 1]]), UST_Y = elips([-0.006, 1.815, 0.008], [0.071, 0.056, 0.086], [[-0.10, 1, -0.10], [0, 0.10, 1]]);
const KUY = [0, 1.804, -0.083], KUYB = elips([0, 1.799, -0.077], [0.022, 0.018, 0.016]);      // at kuyruğunun kökü (tipler.js → kuyruk ile aynı)
// uzun saç: arkadaki tül, yüzü çevreleyen ön kenar, omuzdan öne düşen iki tutam
const UZT = tup([[1.335, 0.084, 0.017, -0.181], [1.42, 0.104, 0.026, -0.164], [1.48, 0.108, 0.034, -0.142], [1.54, 0.104, 0.052, -0.098], [1.60, 0.098, 0.076, -0.050], [1.66, 0.0945, 0.092, -0.024], [1.72, 0.0885, 0.098, -0.016]]), uzOn = ara1([[1.42, -0.010], [1.50, 0.004], [1.56, 0.016], [1.61, 0.026], [1.66, 0.033], [1.71, 0.041], [1.75, 0.050]]);
const LOK = (() => { const L = [
  zincir([[0.072, 1.700, 0.022], [0.082, 1.640, 0.028], [0.086, 1.575, 0.036], [0.082, 1.520, 0.062], [0.073, 1.460, 0.092], [0.066, 1.400, 0.108], [0.063, 1.350, 0.110]], [0.0110, 0.0140, 0.0145, 0.0135, 0.0115, 0.0085, 0.0015]),
  zincir([[0.077, 1.700, 0.006], [0.092, 1.640, 0.012], [0.099, 1.575, 0.018], [0.099, 1.520, 0.044], [0.091, 1.460, 0.080], [0.084, 1.395, 0.102], [0.080, 1.322, 0.106]], [0.0110, 0.0155, 0.0160, 0.0150, 0.0130, 0.0100, 0.0015]),
  zincir([[0.078, 1.690, -0.010], [0.097, 1.630, -0.006], [0.110, 1.570, -0.002], [0.116, 1.522, 0.024], [0.111, 1.466, 0.062], [0.104, 1.412, 0.090], [0.099, 1.366, 0.096]], [0.0100, 0.0150, 0.0160, 0.0145, 0.0120, 0.0085, 0.0015])]; return (x, y, z) => smin(smin(L[0](x, y, z), L[1](x, y, z), 0.007), L[2](x, y, z), 0.007); })();
// küt saç ve kâkül
const KUT = tup([[1.592, 0.070, 0.074, -0.034], [1.612, 0.0865, 0.087, -0.028], [1.650, 0.0945, 0.0945, -0.022], [1.695, 0.0940, 0.0975, -0.018], [1.740, 0.0885, 0.0985, -0.016]]), kutOn = ara1([[1.60, 0.030], [1.65, 0.040], [1.70, 0.046], [1.75, 0.052]]);
// perde saç: ortadan ayrık, kulağın üstünü örter
const perAlt = ara1([[-0.12, 1.622], [-0.07, 1.628], [-0.045, 1.668], [0, 1.676], [0.030, 1.690], [0.050, 1.716], [0.070, 1.735], [0.12, 1.740]]), PER = elips([0.0800, 1.702, -0.010], [0.0165, 0.036, 0.034]);
const ORT_T = elips([0, 1.708, -0.106], [0.050, 0.046, 0.036]), ORT_B = rkoni([0, 1.43, -0.032], [0, 1.595, -0.010], 0.0900, 0.0690), ORT_G = tup(bol(GOV, 0.0280, 0.0320));
const SF = {
  // yanlar kısa, üst uzun: öne ve yukarı taranmış
  modern: (x, y, z) => { const g = kok(y, z, 0.022), a = fbm(x * 66 + 4 + z * 10, (z - y * 0.6) * 9, 2, 3) - 0.5, b = fbm(x * 25 + 9, (z - y * 0.7) * 8, 7, 2) - 0.5, c = fbm(x * 40 + 2, z * 30, y * 30, 2) - 0.5; return smin(KAF(x, y, z) - 0.0016 - g * basik(y, 0.45) * (0.0035 + 0.0055 * yumusak(1.665, 1.745, y) + a * 0.003), UST_M(x, y, z) - a * 0.013 - b * 0.017 - c * 0.012 * yumusak(1.845, 1.875, y), 0.012); },
  // yanlar kısa, tepe iri bukleli
  kivircik: (x, y, z) => { const d = KAF(x, y, z), t = UST_K(x, y, z), en = Math.min(d, t); if (en > 0.05 || d < -0.03) return en - 0.012; const g = kok(y, z, 0.024), bk = Math.max(0, bukle(x + 0.3, y, z + 0.3, 0.0165)), bi = Math.max(0, bukle(x + 0.7, y + 0.2, z + 0.1, 0.0085)); return smin(d - 0.0016 - g * basik(y, 0.55) * (0.0040 + 0.0050 * yumusak(1.67, 1.75, y) + bi * 0.0035), t - bk * 0.0150 - bi * 0.0030, 0.010); },
  // yandan ayrık
  yan: (x, y, z) => { const g = kok(y, z, 0.024), ust = yumusak(1.775, 1.805, y), px = 0.036, yar = Math.exp(-(((x - px) / 0.0045) ** 2)) * yumusak(-0.060, -0.030, z) * ust, a = fbm(z * 62 + x * 12, (x - y * 0.7) * 9, 3, 3) - 0.5, b = fbm(z * 23, (x - y) * 8, 5, 2) - 0.5; return smin(KAF(x, y, z) - 0.0016 - g * basik(y, 0.5) * (0.0060 + 0.0050 * yumusak(1.67, 1.74, y) + a * 0.005), UST_Y(x, y, z) + 0.013 * yumusak(px - 0.010, px + 0.012, x) - a * 0.012 - b * 0.015, 0.012) + yar * 0.009; },
  // arkaya sıkı toplanmış: teller tokaya doğru akar
  topla: (x, y, z) => { const g = kok(y, z, 0.022), p = y - KUY[1], r3 = z - KUY[2], q = Math.atan2(x, p * 0.78 + r3 * 0.62), r = Math.hypot(x, p, r3), a = fbm(Math.sin(q) * 10 + 20, Math.cos(q) * 10 + 20, r * 5, 3) - 0.5, b = fbm(Math.sin(q) * 34 + 7, Math.cos(q) * 34 + 7, r * 9, 2) - 0.5; return smin(KAF(x, y, z) - 0.0016 - g * basik(y) * (0.0085 + 0.0045 * yumusak(1.775, 1.81, y) + a * 0.0100 + b * 0.0045), KUYB(x, y, z), 0.016); },
  // omuzdan aşağı inen açık saç
  uzun: (x0, y, z) => { const x = Math.abs(x0), d = KAF(x0, y, z), g = kok(y, z, 0.022), ac = Math.atan2(x0, -z - 0.02), a = fbm(ac * 9 + 20, y * 3.2 + z * 3, 4, 3) - 0.5, b = fbm(ac * 26 + 5, y * 5, 2, 2) - 0.5, u = smax(UZT(x0, y, z), z - uzOn(y) + 0.010 * a, 0.014) - (a * 0.015 + b * 0.006); let r = smin(d - 0.0016 - g * basik(y) * (0.0115 + 0.0135 * yumusak(1.755, 1.81, y) + a * 0.012 + b * 0.005 - 0.0080 * Math.exp(-(((x0 - 0.010) / 0.004) ** 2)) * yumusak(1.785, 1.81, y)), u, 0.014); if (y < 1.76) r = smin(r, LOK(x, y, z) - (fbm(x0 * 75 + 3, z * 75, y * 4 + 2, 3) - 0.5) * (0.0025 + 0.0060 * yumusak(1.36, 1.47, y)), 0.012); if (y < 1.57) r = smax(r, 0.026 - BEDEN(x0, y, z), 0.008); return r; },
  kut: (x, y, z) => { const d = KAF(x, y, z), g = kok(y, z, 0.022), ac = Math.atan2(x, -z - 0.015), a = fbm(ac * 9 + 12, y * 3.2 + z * 3, 4, 3) - 0.5, b = fbm(ac * 27 + 5, y * 5, 2, 2) - 0.5, u = smax(KUT(x, y, z), z - kutOn(y) + 0.008 * a, 0.012) - (a * 0.012 + b * 0.005), kk = smax(d - 0.0080 - a * 0.004 - (fbm(x * 95 + 3, y * 6, 1, 2) - 0.5) * 0.004, Math.max(1.7200 - y, 0.030 - z), 0.004); return smin(smin(d - 0.0016 - g * basik(y) * (0.0110 + 0.0125 * yumusak(1.755, 1.81, y) + a * 0.011 + b * 0.005), u, 0.013), kk, 0.006); },
  perde: (x0, y, z) => { const x = Math.abs(x0), d = KAF(x0, y, z), g = yumusak(-0.002, 0.018, y - perAlt(z)), a = fbm(z * 60 + x * 8, (y - x * 0.6) * 8, x0 > 0.004 ? 3 : 6, 3) - 0.5, b = fbm(z * 22 + 4, (y - x) * 7, x0 > 0.004 ? 5 : 8, 2) - 0.5, yar = Math.exp(-(((x0 - 0.004) / 0.0050) ** 2)) * yumusak(1.775, 1.80, y) * yumusak(-0.07, -0.03, z); return smin(d - 0.0016 - g * basik(y, 0.5) * (0.0120 + 0.0230 * yumusak(1.765, 1.81, y) + a * 0.011 + b * 0.010 - 0.013 * yar), smax(PER(x, y, z), perAlt(z) - 0.004 - y, 0.006) - a * 0.006, 0.014); },
  // başörtüsü: başı, kulakları, boynu ve yaka açıklığını örter
  ortu: (x0, y, z) => { const x = Math.abs(x0); let d = smin(KAF(x, y, z) - 0.0100 - 0.0060 * yumusak(1.785, 1.82, y), ORT_T(x, y, z), 0.034); d = smin(d, ORT_B(x, y, z), 0.026); if (y < 1.60) d = smin(d, smax(ORT_G(x, y, z), y - 1.540, 0.03), 0.036); const n = fbm(x0 * 15 + 3, y * 11, z * 12, 2), yn = yumusak(0.03, -0.02, z), al = yumusak(1.605, 1.575, y); return d - 0.0028 * Math.sin((z * 0.9 + (1.72 - y) * 0.42) * 150 + 7 * n) * yn * (1 - al) * yumusak(1.79, 1.73, y) - 0.0046 * Math.sin(y * 118 + 10 * n + x0 * 26) * al * yumusak(1.40, 1.46, y) - 0.0045 * (n - 0.5) * al; },
};
// yüzün yanından inen ince teller (şakaktan çeneye)
function percem() {
  const X = (y, z, m) => { let x = 0.13; for (let i = 0; i < 80; i++) { const d = KAF(x, y, z) - m; if (d < 0.0003) break; x -= d * 0.8; } return x; }, T = [
    [[[1.744, 0.026, 0.003], [1.715, 0.034, 0.008], [1.680, 0.039, 0.012], [1.640, 0.039, 0.012], [1.600, 0.032, 0.008]], [0.0042, 0.0030, 0.0026, 0.0020, 0.0004]], [[[1.744, 0.019, 0.003], [1.712, 0.026, 0.008], [1.675, 0.029, 0.010], [1.632, 0.026, 0.008]], [0.0042, 0.0030, 0.0024, 0.0004]], [[[1.746, 0.033, 0.003], [1.722, 0.042, 0.008], [1.692, 0.047, 0.011], [1.662, 0.048, 0.011]], [0.0038, 0.0026, 0.0020, 0.0004]]].map(([L, r]) => zincir(L.map(([y, z, m]) => [X(y, z, m), y, z]), r, 0.003));
  const m = kabukSac((x, y, z) => Math.min(T[0](x, y, z), T[1](x, y, z), T[2](x, y, z)) - (fbm(x * 150, z * 150, y * 12, 2) - 0.5) * 0.0016, { kutu: [[0.035, 1.590, 0.004], [0.105, 1.758, 0.062]], h: 0.0019, hedef: 300, kenar: (x, y) => 0.005 + (y - 1.62) * 0.09 }); return ikiz([{ m, mal: 'ana', k: 'bas' }]);
}
const sacParca = (ad, o = {}) => () => [{ m: kabukSac(SF[ad], { kes: [sinir], hedef: 1500, ...o }), mal: 'ana', k: 'bas' }];
// alın bandı: saçın (ya da örtünün) üstünden geçen lastik; sayı kartı buna takılıdır
function bantYap(f, kal = 0.0024, en = 0.0215) {
  const n = 72, zc = -0.012, H = Float64Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, s = Math.sin(a), c = Math.cos(a); let e = 0; for (const dy of [-0.009, 0, 0.009]) { let r = 0.165; for (let q = 0; q < 60; q++) { const d = f(s * r, BY + dy, zc + c * r); if (d < 0.0003) break; r -= d * 0.7; } e = Math.max(e, r); } return e; }); let R = H;
  for (let t = 0; t < 6; t++) R = R.map((v, i) => Math.max(H[i], (R[(i + n - 1) % n] + R[(i + 1) % n]) / 2, v * 0.999)); for (let t = 0; t < 2; t++) R = R.map((v, i) => (R[(i + n - 1) % n] + 2 * v + R[(i + 1) % n]) / 4);
  const oku = a => { const q = ((a / (2 * PI) * n) % n + n) % n, i = Math.floor(q), t = q - i; return R[i % n] * (1 - t) + R[(i + 1) % n] * t; }, pr = [[-1, -0.6], [-0.93, 0.85], [0, 1], [0.93, 0.85], [1, -0.6]];
  const m = izgara((u, v) => { const a = u * 2 * PI, q = v * 4, i = Math.min(3, Math.floor(q)), t = q - i, r = oku(a) + kal * (pr[i][1] + (pr[i + 1][1] - pr[i][1]) * t); return [Math.sin(a) * r, BY + (pr[i][0] + (pr[i + 1][0] - pr[i][0]) * t) * en / 2, zc + Math.cos(a) * r]; }, 44, 4, { kapali: true, e: 0.2, dis: p => [p[0], 0, p[2] - zc], uv: (u, v) => [u * 0.55, v * en] }); for (let i = 0; i < m.P.length; i += 3) { const x = m.P[i], z = m.P[i + 2] - zc, l = Math.hypot(x, z), t = (m.P[i + 1] - BY) / (en / 2), N = V.n([x / l, 0.7 * t * t * t, z / l]); for (let e = 0; e < 3; e++) m.N[i + e] = N[e]; }
  return [{ m, mal: 'ana', k: 'bas' }];
}

// ================= PARÇALAR =================
const YANAK = V.n(B.kolY);
const parca = {
  // ---- Gömlek: kollar ince (kol kalkınca kanat gibi sarkmaz) ----
  gomlek() {
    const g = tup(bol(GOV, 0.011, 0.012, y => (y < 0.985 ? 0.35 : y < 1.06 ? 0.9 : 1 - 0.55 * yumusak(1.42, 1.48, y)))), k = kolu(0.0615, 0.0530, 0.0480, 0.0388);
    return tek(kumas({ alan: kolluGovde(g, k, 0.036), sinir: [[-U, 0.84, -0.24], [U, 1.60, 0.24]], h: 0.0098, hedef: 2700, kes: [YAKA_AGZI, kolKes(0.538), etekKes(0.925)], sim: { boslukF: kalca(0.005, 0.004), bukulme: 0.09, sure: 1.0, igne: (x, y, z) => (y < 0.955 || YAKA_AGZI(x, y, z) < 0.32 ? 1 : 0), cekme: (x, y, z, dx, dy, dz) => { const t = kolT(x, y, z), d = Math.abs(dy) / (Math.hypot(dx, dy, dz) + 1e-6); if (Math.abs(x) > 0.24) return t > 0.500 ? 0.88 : t > 0.2 && t < 0.42 ? 1.06 : 1.03; return y < 1.12 ? 1 + 0.05 * d : 1 + 0.02 * d; } } }));
  },
  gomlek_kivrik() {    // kolları dirseğe kadar kıvrılmış
    const g = tup(bol(GOV, 0.011, 0.012, y => (y < 0.985 ? 0.35 : y < 1.06 ? 0.9 : 1 - 0.55 * yumusak(1.42, 1.48, y)))), k = kolu(0.0640, 0.0565, 0.0550);
    const m = kumas({ alan: kolluGovde(g, k, 0.038), sinir: [[-U, 0.84, -0.24], [U, 1.60, 0.24]], h: 0.0098, hedef: 2100, kes: [YAKA_AGZI, kolKes(0.258), etekKes(0.925)], sim: { boslukF: kalca(0.005, 0.004), bukulme: 0.10, sure: 1.0, igne: (x, y, z) => (y < 0.955 || YAKA_AGZI(x, y, z) < 0.32 ? 1 : 0), cekme: (x, y, z) => (Math.abs(x) > 0.24 ? (kolT(x, y, z) > 0.225 ? 0.92 : 1.04) : 1.02) } });
    const e = YANAK, kv = izgara((u, v) => { const a = u * 2 * PI, x1 = V.n(V.c([0, 0, 1], V.s(e, e[2]))), y1 = V.x(e, x1), q = [[0.212, 0.0485], [0.216, 0.0532], [0.238, 0.0545], [0.260, 0.0530], [0.264, 0.0484], [0.254, 0.0450]], i = Math.min(4, Math.floor(v * 5)), f = v * 5 - i, t = q[i][0] + (q[i + 1][0] - q[i][0]) * f, r = q[i][1] + (q[i + 1][1] - q[i][1]) * f + 0.0018 * Math.sin(a * 5 + v * 9) + 0.0012 * Math.sin(a * 11), c = V.t(S, V.s(e, t)); return V.t(c, V.t(V.s(x1, Math.cos(a) * r), V.s(y1, Math.sin(a) * r))); }, 26, 7, { kapali: true, e: 0.3, uv: (u, v) => [u * 0.35, v * 0.09], dis: p => { const q = V.c(p, S), t = V.d(q, e); return V.c(q, V.s(e, t)); } });
    return [{ m, mal: 'ana' }, ...ikiz([{ m: kv, mal: 'ana', k: [['kolTL', 0.7], ['kolL', 0.3]] }])];
  },
  yaka() { return [{ m: yakaYap({}), mal: 'ana', k: [['gogus', 0.55], ['boyun', 0.45]] }]; },
  yaka_acik() { return [{ m: yakaYap({ uc: 0.87, yO: 1.500, ucX: 0.030, ucY: 1.446 }), mal: 'ana', k: [['gogus', 0.75], ['boyun', 0.25]] }]; },
  // ---- Örgü süveter: V yaka, kolsuz ----
  suveter() {
    const g = tup(bol(GOV, 0.0155, 0.0175, y => 1 - 0.5 * yumusak(1.43, 1.50, y))), pay = kalca(0.0120, 0.013), yk = oyma(1.531, 1.507, 1.500), kolEvi = (x, y) => Math.abs(x) > 0.118 && y > 1.10;
    return tek(kumas({ alan: ayna(g), sinir: [[-0.27, 0.80, -0.22], [0.27, 1.60, 0.22]], hedef: 2200, kes: [yk, (x, y) => (y < 1.15 ? 1 : Math.hypot((Math.abs(x) - 0.230) / 0.078, (y - 1.382) / 0.150) - 1), (x, y) => y - 0.965, (x, y, z) => (z < -0.015 || y < 1.292 ? 1 : (Math.abs(x) - (y - 1.292) * 0.385 * yumusak(-0.015, 0.03, z)) * 12)], pay: 0.006, ken1: (x, y) => !kolEvi(x, y), ken2: kolEvi, sim: { boslukF: (x, y, z) => pay(x, y, z) - 0.0025 * yumusak(1.45, 1.50, y), bukulme: 0.45, sure: 0.7, igne: (x, y, z) => (z < 0.045 && yk(x, y, z) < 0.30 ? 1 : 0), cekme: (x, y) => (y < 1.000 ? 0.955 : 1) } }));
  },
  // ---- Örgü hırka: önü düğmeli, V yaka, uzun kollu ----
  hirka() {
    const g = tup([[0.80, 0.206, 0.158, -0.006], [0.88, 0.203, 0.154, -0.007], ...bol(GOV.slice(2), 0.019, 0.022, y => 1 - 0.45 * yumusak(1.40, 1.49, y))]), k = kolu(0.0705, 0.0610, 0.0550, 0.0445), yV = 1.235, ic = y => 0.0025 + Math.max(0, y - yV) * 0.325, icZ = (y, z) => ic(y) * yumusak(-0.015, 0.03, z), yk = oyma(1.531, 1.505, 1.500);
    const m = kumas({ alan: kolluGovde(g, k, 0.036), sinir: [[-U, 0.82, -0.25], [U, 1.60, 0.25]], h: 0.0104, hedef: 3000, kes: [yk, (x, y, z) => (z < -0.015 ? 1 : (Math.abs(x) - icZ(y, z)) * 12), kolKes(0.534), etekKes(0.930)], pay: 0.0055, sim: { boslukF: kalca(0.0150, 0.011), bukulme: 0.34, sure: 0.9, igne: (x, y, z) => (z < 0.045 && yk(x, y, z) < 0.30 ? 1 : z > 0 && Math.abs(x) < ic(y) + 0.022 ? 0.9 : 0), cekme: (x, y, z) => (Math.abs(x) > 0.24 && y > 0.90 ? (kolT(x, y, z) > 0.49 ? 0.90 : 1.03) : y < 0.968 ? 0.965 : 1.0) } });
    // düğme bandı: ortadan yukarı, V boyunca enseye
    const yz = yuzey([m.ince]), yol = a => [[0.002, a, 0.17], [0.0025, (a + yV) / 2, 0.16], [0.003, yV - 0.012, 0.16], [0.031, 1.322, 0.15], [0.0600, 1.408, 0.125], [0.0820, 1.468, 0.072], [0.1000, 1.512, 0.014], [0.0980, 1.518, -0.040], [0.0600, 1.499, -0.092], [0.0, 1.488, -0.112]], L = serit({ yz, yol: yol(0.934), en: 0.025, off: 0.0042, kal: 0.0030, n: 44 }), R = serit({ yz, yol: yol(1.16).map(p => [-p[0], p[1], p[2]]), en: 0.025, off: 0.0036, kal: 0.0030, n: 36 });
    const z = onYuz([m.ince, L]), dg = [0.956, 1.018, 1.081, 1.144, 1.206].map(y => yerlestir(doner([[0.0001, 0.0040], [0.0060, 0.0036], [0.0078, 0.0016], [0.0080, -0.0015]], 10), [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [0.002, y, z(0.002, y) + 0.0035]));
    return [{ m, mal: 'ana' }, { m: birles([L, R]), mal: 'bant', k: 'yuz' }, { m: birles(dg), mal: 'dugme', k: 'yuz' }];
  },
  // ---- Kravat (süveterin altına girer) ----
  kravat() { return kravatYap({ yk: 1.4885, zk: 0.0635, en: 0.0165, y0: 1.478, alt: 1.215, x: 0, don: 0 }); },
  kravat_gevsek() { return kravatYap({ yk: 1.4440, zk: null, en: 0.0165, y0: 1.434, alt: 1.215, x: 0.006, don: 0.16, ip: true, ic: 'gomlek_kivrik' }); },
  // ---- Altlar ----
  pant_okul() { return pantolon({ kal: [0.008, 0.010], L: [[0.02, 0.0690, 0.0790, 0.014], [0.12, 0.0655, 0.0715, 0.004], [0.30, 0.0705, 0.0785, -0.010], [0.50, 0.0725, 0.0765], [0.65, 0.0845, 0.0885], [0.78, 0.0960, 0.1030], [0.88, 0.1040, 0.1130]], alt: 0.060, sim: { cekme: (x, y) => (y > 0.975 ? 0.95 : y < 0.30 ? 1.06 : 1.022), bukulme: 0.10, igne: (x, y) => (y > 0.985 ? 1 : 0) }, hedef: 2500, bolmu: true }); },
  // külotlu çorap: bacağın kendisi
  corap() { const f = (x, y, z) => BEDEN(x, y, z) - 0.0032, m = kumas({ alan: f, sinir: [[-0.26, 0.03, -0.20], [0.26, 0.96, 0.22]], h: 0.0098, hedef: 1900, kes: [(x, y) => 0.93 - y, (x, y) => y - 0.052], sim: null, pay: 0, golge: 0.8, uv: { kasik: 0.86 } }); return tek(m); },
  corap_kisa() { return tek(kumas({ alan: (x, y, z) => BEDEN(x, y, z) - 0.0030, sinir: [[-0.24, 0.03, -0.14], [0.24, 0.30, 0.16]], h: 0.0098, hedef: 420, kes: [(x, y) => 0.24 - y, (x, y) => y - 0.052], sim: null, pay: 0, golge: 0.8 })); },
  // pileli okul eteği (dizin hemen altı): bıçak pili
  etek_pile() {
    const R = tupY([[0.40, 0.262, 0.236, -0.012], [0.55, 0.243, 0.214, -0.012], [0.72, 0.222, 0.190, -0.012], [0.86, 0.203, 0.168, -0.011], [0.95, 0.186, 0.147, -0.009], [1.04, 0.169, 0.123, -0.004]]), np = 26, KS = [0, 0.05, 0.52, 0.93], KR = [-1, 0.75, 0.95, 1.0], y0 = 1.035, y1 = 0.448;
    const f = (u, v) => { const q = u * np, p = Math.floor(q + 1e-9), t = (q - p) * 4, i = Math.min(3, Math.floor(t + 1e-9)), w = t - i, s = KS[i] + ((i < 3 ? KS[i + 1] : 1) - KS[i]) * w, d = KR[i] + ((i < 3 ? KR[i + 1] : KR[0]) - KR[i]) * w, a = (p + s) / np * 2 * PI, y = y0 + (y1 - y0) * v, [rx, rz, zc] = R(y), sa = Math.sin(a), ca = Math.cos(a), g = 0.0012 + 0.0068 * yumusak(0.10, 0.95, v), r = 1 / Math.hypot(sa / rx, ca / rz) + d * g + 0.004 * Math.sin(a * 5 + 1) * v * v; return [sa * r, y + 0.003 * Math.sin(a * 3) * v, zc + ca * r]; };
    const m = izgara(f, np * 4, 11, { kapali: true, e: 0.30, kal: 0.004, kivir: [0, 1, 0, 0], uv: (u, v, p) => [u * 1.62, p[1]], dis: p => [p[0], 0, p[2]], ao: (u, v) => { const t = (u * np) % 1; return 1 - 0.55 * Math.exp(-((Math.min(t, 1 - t) / 0.07) ** 2)) * (0.4 + 0.6 * v); } }); dKoy(m, (x, y) => Math.max(0, y - y1)); return [{ m, mal: 'ana', k: 'etek' }];
  },
  // uzun etek (bileğe kadar)
  etek_uzun() {
    const R = tupY([[0.10, 0.262, 0.250, -0.014], [0.25, 0.256, 0.240, -0.014], [0.50, 0.243, 0.222, -0.014], [0.75, 0.219, 0.190, -0.013], [0.92, 0.193, 0.156, -0.010], [1.00, 0.177, 0.134, -0.007], [1.05, 0.168, 0.122, -0.004]]), kv = (a, t) => (0.0085 * Math.sin(a * 11 + 1.7 * Math.sin(a * 2)) + 0.0045 * Math.sin(a * 19 + 1)) * yumusak(0.05, 0.9, t);
    const m = izgara((u, v) => { const a = u * 2 * PI, y = 1.045 - 0.955 * v, [rx, rz, zc] = R(y), s = Math.sin(a), c = Math.cos(a), r = 1 / Math.hypot(s / rx, c / rz) + kv(a, v); return [s * r, y, zc + c * r]; }, 64, 18, { kapali: true, e: 0.34, kal: 0.005, kivir: [0, 1, 0, 0], uv: (u, v, p) => [u * 1.5, p[1]], dis: p => [p[0], 0, p[2]], ao: (u, v) => 0.88 + 0.18 * Math.sin(u * 2 * PI * 11 + 1.7 * Math.sin(u * 4 * PI)) * v }); dKoy(m, (x, y) => Math.max(0, y - 0.09)); return [{ m, mal: 'ana', k: 'etek' }];
  },
  // ---- Ayakkabılar ----
  mokasen() {
    const f = (x, y, z) => smin(kalip(0.004)(x, y, z), konc(0.24, 0.0445, 0.047)(x, y, z), 0.028) - 0.0014 * yumusak(0.112, 0.117, z) - kirisik(y, z, 0.0009), agiz = (x, y, z) => y - (0.070 + 0.020 * yumusak(0.0, -0.075, z) + 0.11 * yumusak(0.030, 0.060, z));
    const u = sac1(f, sn(-0.02, 0.20, 0.24), 0.0056, 720, [agiz, (x, y) => 0.003 - y]), t = sert((x, y, z) => smin(taban(-0.008, 0.007, 0.0055)(x, y, z), topuk(-0.026, -0.012)(x, y, z), 0.004), sn(-0.034, 0.02, 0.24), 0.0052, 300), yz = yuzey([u]);
    const s = serit({ yz, yol: [[0.180, 0.016, 0.050], [0.170, 0.050, 0.050], [0.139, 0.082, 0.050], [0.106, 0.050, 0.050], [0.096, 0.016, 0.050]], en: 0.019, off: 0.0012, kal: 0.0018, n: 14 }); return ikiz([{ m: birles([u, s]), mal: 'ana', k: 'ayakkabi' }, { m: t, mal: 'taban', k: 'ayakkabi' }]);
  },
  spor() {
    const f = (x, y, z) => smin(kalip(0.0065)(x, y, z), konc(0.22, 0.0460, 0.0475)(x, y, z), 0.030), agiz = (x, y, z) => y - (0.088 + 0.024 * yumusak(0.0, -0.075, z) + 0.12 * yumusak(0.036, 0.066, z)), u = sac1(f, sn(-0.02, 0.21, 0.24), 0.0056, 760, [agiz, (x, y) => 0.000 - y]);
    const ts = (x, y, z) => { const e = 0.0085 + 0.0012 * Math.sin(y * 520) * yumusak(-0.004, -0.010, y); return smax(iz(x, z) - e, Math.abs(y + 0.0110) - 0.0170, 0.006); }, t = sert(smin2(ts, (x, y, z) => smax(kalip(0.0085)(x, y, z), Math.max(y - 0.024 + (0.150 - z) * 0.35, 0.132 - z), 0.003), 0.003), sn(-0.040, 0.05, 0.24), 0.0052, 520), yer = (x, z) => { let y = 0.16; for (let i = 0; i < 80; i++) { const d = f(x, y, z); if (d < 0.0003) break; y -= d * 0.7; } return y; };
    const bg = [0, 1, 2, 3, 4].map(i => { const z = 0.050 + i * 0.0125, x0 = 0.1385 + i * 0.0015, w = 0.0175 - i * 0.0010; return boru([-1, -0.5, 0, 0.5, 1].map(q => [x0 + q * w, yer(x0 + q * w, z + (i % 2 ? 0.004 : -0.004) * q) + 0.0016, z + (i % 2 ? 0.004 : -0.004) * q]), 0.0022, 3, 4); }), yz = yuzey([u]), sr = serit({ yz, yol: [[0.176, 0.062, 0.052], [0.178, 0.045, 0.030], [0.172, 0.030, 0.000], [0.160, 0.022, -0.035]], en: v => 0.013 * (1 - 0.55 * v), off: 0.0010, kal: 0.0012, n: 12 });
    return ikiz([{ m: u, mal: 'ana', k: 'ayakkabi' }, { m: t, mal: 'taban', k: 'ayakkabi' }, { m: birles(bg), mal: 'bag', k: 'ayakkabi' }, { m: sr, mal: 'serit', k: 'ayakkabi' }]);
  },
  // ---- Sırt çantası ----
  canta_sirt() {
    const gd = kutu([0, 1.250, -0.206], [0.139, 0.184, 0.062], 0.056), sis = elips([0, 1.215, -0.232], [0.118, 0.150, 0.046]), cp = kutu([0, 1.160, -0.268], [0.106, 0.084, 0.024], 0.022), dar = (x, y) => x / (1 - 0.17 * yumusak(1.22, 1.44, y)), f = (x0, y, z) => { const x = dar(x0, y), n = 0.0050 * (fbm(x * 13, y * 13, z * 13, 2) - 0.5) * 2; return smin(smin(gd(x, y, z), sis(x, y, z), 0.03), cp(x, y, z), 0.010) - n + 0.0022 * Math.exp(-(((gd(x, y, -0.206) + 0.024) / 0.0016) ** 2)) * yumusak(-0.242, -0.255, z); };
    const m = sert(f, [[-0.17, 1.03, -0.325], [0.17, 1.48, -0.115]], 0.0085, 1100, { e: 0.003 }), yz = yuzey(INCE('suveter', 'gomlek_kivrik')), yol = [[0.066, 1.436, -0.142], [0.094, 1.486, -0.096], [0.124, 1.508, -0.028], [0.127, 1.470, 0.048], [0.124, 1.390, 0.100], [0.129, 1.280, 0.112], [0.152, 1.175, 0.096], [0.184, 1.110, 0.030], [0.180, 1.090, -0.060], [0.130, 1.090, -0.140]], s = serit({ yz, yol, en: v => (v < 0.62 ? 0.046 : 0.046 - 0.020 * yumusak(0.62, 0.72, v)), off: 0.0050, kal: 0.0060, n: 34 });
    const sap = boru([[0.030, 1.428, -0.178], [0.026, 1.460, -0.180], [0, 1.468, -0.181], [-0.026, 1.460, -0.180], [-0.030, 1.428, -0.178]], 0.0055, 5, 10); return [{ m: birles([m, sap]), mal: 'ana', k: 'gogus' }, ...ikiz([{ m: s, mal: 'kayis' }])];
  },
  // ---- Saçlar ----
  sac_modern: sacParca('modern', { hedef: 1900 }), sac_kivircik: sacParca('kivircik', { hedef: 2900, golge: 1.6 }), sac_yan: sacParca('yan', { hedef: 1800 }),
  sac_perde: sacParca('perde', { hedef: 2000, kes: [(x, y, z) => y - perAlt(z) - 0.010 * (fbm(x * 80 + 5, z * 80, 3, 2) - 0.5)], kenar: (x, y, z) => y - perAlt(z) }),
  // küt saç: kâkül kaşın üstünde, uçlar çene hizasında
  sac_kut: sacParca('kut', { hedef: 2300, kutu: [[-0.13, 1.555, -0.16], [0.13, 1.90, 0.14]], kes: [(x, y, z) => Math.max(sinir(x, y, z), y < 1.750 ? kutOn(y) + 0.003 - z : -1, z > 0.03 ? y - 1.7235 - 0.010 * (fbm(x * 85 + 3, 2, z * 30, 2) - 0.5) : -1)], kenar: (x, y, z) => Math.min(Math.max(y - cizgi(z), (kutOn(y) + 0.006 - z) * 1.3, z > 0.03 ? (y - 1.7205) * 1.1 : -1), (y - 1.578) * 0.8) }),
  // at kuyruğu: toka ile kuyruk ayrı kemiktedir (sallanır); yeri tipler.js → kuyruk
  sac_kuyruk() {
    const f0 = zincir([[0, 0, 0.004], [0, 0.024, -0.018], [0, 0.043, -0.042], [0, 0.032, -0.074], [0, -0.020, -0.100], [0, -0.095, -0.112], [0, -0.170, -0.108], [0, -0.235, -0.094]], [0.0100, 0.0140, 0.0205, 0.0255, 0.0275, 0.0255, 0.0180, 0.0050]), f = (x, y, z) => f0(x, y, z) - 0.013 * (fbm(x * 70 + 3, y * 7, z * 70, 3) - 0.5) * yumusak(0.03, -0.04, z + y * 0.3);
    return [...sacParca('topla', { hedef: 1500 })(), ...percem(), { m: kabukSac(f, { kutu: [[-0.055, -0.27, -0.165], [0.055, 0.085, 0.024]], h: 0.0036, hedef: 820, kenar: (x, y) => 0.0035 + (y + 0.232) * 0.12 }), mal: 'ana', k: 'ek' }, { m: boru(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * PI, c = Math.cos(a) * 0.0135, q = Math.sin(a) * 0.0130; return [c, q * 0.72 + 0.004, q * 0.69 - 0.004]; }), 0.0044, 5, null, true), mal: 'toka', k: 'ek' }];
  },
  sac_uzun() {
    const lk = (x, y, z) => LOK(Math.abs(x), y, z), kes = (x, y, z) => Math.max(sinir(x, y, z), y < 1.745 ? Math.max(uzOn(y) + 0.003 - z, 0.010 - lk(x, y, z)) : -1), m = kabukSac(SF.uzun, { kutu: [[-0.135, 1.30, -0.22], [0.135, 1.90, 0.145]], h: 0.0042, hedef: 3300, kes: [kes], kenar: (x, y, z) => Math.min(Math.max(y - cizgi(z), (uzOn(y) + 0.006 - z) * 1.3, (0.014 - lk(x, y, z)) * 1.2), (y - (z > -0.02 ? 1.338 : 1.318) - 0.020 * fbm(x * 60 + 3, 2, 5, 2)) * (z > -0.02 ? 0.30 : 0.42)) }), n = m.P.length / 3;
    m.K = Array.from({ length: n }, (_, i) => { const y = m.P[i * 3 + 1], b = yumusak(1.50, 1.635, y), g = yumusak(1.53, 1.43, y); return [['bas', b], ['gogus', g * (1 - b)], ['boyun', (1 - b) * (1 - g)]].filter(e => e[1] > 0.004); }); return [{ m, mal: 'ana', k: 'bas' }];
  },
  // ---- Başörtüsü ----
  ortu() {
    const f = SF.ortu, yz = (x, y, z) => (z < 0.0 ? 1 : (Math.hypot(x / 0.0585, (y - 1.6715) / 0.0845) - 1) * 0.06), alt = (x, y, z) => y - (1.436 - 0.046 * yumusak(-0.05, 0.03, z) + 0.75 * Math.max(0, Math.abs(x) - 0.03)); let m = Y.agNormal(Y.orgu(f, [[-0.17, 1.36, -0.20], [0.17, 1.89, 0.17]], 0.0046, { pay: 1.7 })); m = Y.agNormal(kirp(kirp(m, yz), alt)); const kd = kenarAlan(m), ince = { P: m.P, N: m.N, I: m.I };
    let s = Y.sadelestir({ P: m.P, I: m.I }, 2400, (x, y, z) => (z > 0 && y > 1.56 ? 1.7 : 1)); tasi(s, ince, 0.007, 1.15); s = K.kivir(uvKutu(s), 0.0032, 0.010); return [{ m: dKoy(s, kd), mal: 'ana', k: 'yuz' }];
  },
  bant_modern: () => bantYap(SF.modern), bant_kivircik: () => bantYap(SF.kivircik), bant_yan: () => bantYap(SF.yan), bant_topla: () => bantYap(SF.topla), bant_uzun: () => bantYap(SF.uzun), bant_perde: () => bantYap(SF.perde), bant_kut: () => bantYap(SF.kut), bant_ortu: () => bantYap(SF.ortu, 0.0026),
  gozluk() { const [gx, gy] = B.GOZ, z = 0.0935, hal = s => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 2 * PI; return [s * (gx + 0.0015) + Math.cos(a) * 0.0185, gy - 0.002 + Math.sin(a) * 0.0165, z - Math.max(0, Math.cos(a) * s * s) * 0.0045 * (s * Math.cos(a) > 0 ? 1 : 0) - 0.004 * Math.max(0, s * Math.cos(a) * s)]; }), L = [boru(hal(1), 0.0015, 5, null, true), boru(hal(-1), 0.0015, 5, null, true), boru([[-0.0148, gy + 0.002, z + 0.001], [0, gy + 0.0065, z + 0.0055], [0.0148, gy + 0.002, z + 0.001]], 0.0015, 5, 6)]; [1, -1].forEach(s => L.push(boru([[s * 0.0520, gy + 0.001, z - 0.006], [s * 0.0735, gy + 0.002, 0.060], [s * 0.0790, gy + 0.001, 0.015], [s * 0.0785, gy - 0.003, -0.018], [s * 0.0765, gy - 0.022, -0.030]], 0.0014, 4, 10))); return [{ m: birles(L), mal: 'metal', k: 'bas' }]; },
  gozler() { return [{ m: gozYap(), mal: 'goz', k: 'bas' }]; },
  el() { return ikiz([{ m: elYap({ hedef: 1050 }), mal: 'ten' }]); },
  el_kol() { return ikiz([{ m: elYap({ hedef: 1900, uzunKol: true, bas0: -0.012, h: 0.0032, guc: 1 }), mal: 'ten' }]); },
  el_kadin() { return ikiz([{ m: elYap({ hedef: 1000 }), mal: 'ten' }]); },
};
YUZ_TIP.forEach((o, i) => { parca['bas' + i] = () => [{ m: basYap(o), mal: 'ten', k: 'yuz' }]; });
function smin2(a, b, k) { return (x, y, z) => smin(a(x, y, z), b(x, y, z), k); }
// kravat: düğüm + gövde; gevşekse boyna giden iki ucu da görünür
function kravatYap(o) {
  const z = onYuz(INCE(o.ic || 'gomlek'), 1, 0.012, 1), zk = o.zk ?? z(o.x, o.yk) + 0.010, n = 40, Z = Array.from({ length: n + 1 }, (_, i) => { const y = o.y0 + (o.alt - o.y0) * i / n; return i ? z(o.x, y) + 0.0030 : Math.max(zk + 0.0015, z(o.x, y)); }), H = Z.slice(); for (let a = 0; a < n; a++) for (let b = a + 2; b <= n; b++) for (let i = a + 1; i < b; i++) H[i] = Math.max(H[i], Z[a] + (Z[b] - Z[a]) * (i - a) / (b - a)); for (let t = 0; t < 2; t++) for (let i = 1; i < n; i++) H[i] = Math.max(Z[i], (H[i - 1] + 2 * H[i] + H[i + 1]) / 4);
  const hz = v => { const q = kis(v, 0, 1) * n, i = Math.min(n - 1, Math.floor(q)); return H[i] + (H[i + 1] - H[i]) * (q - i); }, bl = izgara((u, v) => { const y = o.y0 + (o.alt - o.y0) * v, w = 0.0080 + 0.0045 * Math.min(1, v * 12) + 0.0190 * v ** 0.85, x = o.x + (u - 0.5) * 2 * w + o.don * (o.y0 - y) * 0.5; return [x, y, hz(v) + kis(z(x, y) - z(o.x, y), -0.0035, 0.004) + 0.0040 * Math.cos((u - 0.5) * PI) + 0.0008 * Math.sin(v * 16 + u * 3)]; }, 8, 14, { e: 0.3, kal: 0.0028, kivir: [0, 0, 1, 1], uv: (u, v, p) => [p[0], p[1]], dis: () => [0, 0, 1] });
  const cs = Math.cos(o.don), sn2 = Math.sin(o.don), d = sert((x0, y0, z0) => { const X = x0 - o.x, Y2 = y0 - o.yk, x = X * cs + Y2 * sn2, y = Y2 * cs - X * sn2, t = kis((0.017 - y) / 0.034, 0, 1), w = o.en - 0.0062 * t; return smax(Math.abs(x) - w, kutu([0, 0, zk + 0.002], [1, 0.0165, 0.0092 - 0.0014 * t], 0.0050)(0, y, z0) + 0.0012 * Math.exp(-((x / 0.0022) ** 2)) * yumusak(0.3, 0.9, t), 0.006); }, [[o.x - 0.034, o.yk - 0.034, zk - 0.022], [o.x + 0.034, o.yk + 0.034, zk + 0.024]], 0.0032, 260);
  const L = [bl], k = [['gogus', 0.8], ['boyun', 0.2]]; if (o.ip) { const yz = yuzey(INCE(o.ic)); [1, -1].forEach(s => L.push(serit({ yz, yol: [[o.x + s * 0.010, o.yk + 0.004, 0.10], [s * 0.030, 1.470, 0.075], [s * 0.052, 1.492, 0.040], [s * 0.066, 1.503, 0.005]], en: 0.017, off: 0.0040, kal: 0.0022, n: 10 }))); }
  return [{ m: birles(L), mal: 'ana', k: 'yuz' }, { m: d, mal: 'dugum', k }];
}
function tupY(L) { const g = L.slice().sort((a, b) => a[0] - b[0]); return y => { const n = g.length; if (y <= g[0][0]) return g[0].slice(1); if (y >= g[n - 1][0]) return g[n - 1].slice(1); let i = 0; while (y > g[i + 1][0]) i++; const t = (y - g[i][0]) / (g[i + 1][0] - g[i][0]), p0 = g[Math.max(0, i - 1)], p1 = g[i], p2 = g[i + 1], p3 = g[Math.min(n - 1, i + 2)]; return [1, 2, 3].map(e => { const m1 = (p2[e] - p0[e]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[e] - p1[e]) / (p3[0] - p1[0]) * (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1[e] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2[e] + (t3 - t2) * m2; }); }; }
function pantolon(o) {
  const h = tup(bol([[0.80, 0.176, 0.128, -0.006], [0.88, 0.183, 0.134, -0.010], [0.94, 0.182, 0.132, -0.008], [1.00, 0.171, 0.118, -0.003], [1.06, 0.166, 0.114, -0.002]], ...o.kal)), p = paca(o.L), kas = 0.845;
  const m = kumas({ alan: ayna((x, y, z) => smin(Math.max(h(x, y, z), kas - 0.045 - y), p(x, y, z), 0.035)), sinir: [[-0.30, o.alt - 0.04, -0.22], [0.30, 1.05, 0.24]], hedef: o.hedef, kes: [(x, y) => 1.010 - y, (x, y) => y - o.alt], sim: { bosluk: 0.006, ...o.sim }, pay: 0.005, uv: { kasik: kas - 0.02 } }); return [{ m, mal: 'ana', k: 'pant', bolmu: o.bolmu }];
}
module.exports = { parca, sakalAlan, cizgi, YUZ_TIP, elK };
