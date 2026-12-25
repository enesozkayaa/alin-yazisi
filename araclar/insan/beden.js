// =============================================================
// BEDEN - insan vücudunun uzaklık alanı (SDF), iskelet ölçüleri ve kemik ağırlıkları.
// Ölçüler metre; karakter +z yönüne bakar, sol tarafı +x. Boy ~1.83 m.
// Bağlama duruşu: A duruşu (kollar 42° açık).
// =============================================================
const { smin, smax, kis, yumusak, V, rkoni, kapsul, kure, elips, kutu, gur, fbm } = require('./yontu.js');

// ---------- Eklem yerleri (sol taraf; sağ taraf x'in tersi) ----------
const K = (d => Math.sin(d * Math.PI / 180))(42), C = Math.cos(42 * Math.PI / 180);
const kolY = [K, -C, 0], onY = V.n([K * 0.96, -C, 0.20]);
const J = {
  kalca: [0, 0.955, 0], bel: [0, 1.07, -0.012], gogus: [0, 1.225, -0.022], boyun: [0, 1.492, -0.030], bas: [0, 1.590, -0.004],
  kopru: [0.030, 1.452, -0.004], omuz: [0.190, 1.450, -0.022], uyluk: [0.093, 0.930, 0.000], diz: [0.112, 0.512, 0.014], bilek: [0.124, 0.084, -0.026], parmak: [0.146, 0.022, 0.108],
};
J.dirsek = V.t(J.omuz, V.s(kolY, 0.285)); J.elBilek = V.t(J.dirsek, V.s(onY, 0.252));

// ---------- El yerel eksenleri: a parmak yönü, t başparmak yönü (ileri), n avuç içi ----------
const elA = onY, elT = V.n(V.c([0, 0, 1], V.s(elA, elA[2]))), elN = V.x(elA, elT);
const elD = (u, v, w) => V.t(J.elBilek, V.t(V.s(elA, u), V.t(V.s(elT, v), V.s(elN, w))));

// ---------- Gövde (x ≥ 0 yarısı; ayna simetrik) ----------
const govdeP = (() => {
  const kf = elips([0, 1.305, -0.020], [0.149, 0.200, 0.104]), bel = elips([0, 1.105, -0.006], [0.134, 0.150, 0.094]), leg = elips([0, 0.960, -0.006], [0.158, 0.112, 0.104]);
  const pec = elips([0.077, 1.350, 0.053], [0.084, 0.064, 0.036], [[-0.12, 1, -0.10], [0.25, 0.1, 1]]), pecD = rkoni([0.058, 1.375, 0.052], [0.158, 1.412, 0.014], 0.032, 0.029);
  const ust = rkoni([0.030, 1.426, 0.014], [0.166, 1.452, -0.016], 0.047, 0.037), trap = rkoni([0.022, 1.514, -0.044], [0.148, 1.464, -0.032], 0.029, 0.029);
  const lat = elips([0.114, 1.275, -0.044], [0.056, 0.142, 0.054], [[0.16, 1, 0], [0.4, 0, 1]]), kurek = elips([0.082, 1.365, -0.083], [0.076, 0.095, 0.040]);
  const yan = elips([0.108, 1.075, 0.010], [0.042, 0.085, 0.066]), kalcaY = elips([0.120, 0.965, 0.000], [0.055, 0.075, 0.075]);
  const kaba = elips([0.080, 0.900, -0.070], [0.082, 0.088, 0.070]), serr = [1.215, 1.155, 1.098].map((y, i) => elips([0.031, y, 0.079 - i * 0.002], [0.031, 0.029, 0.020])), alt = elips([0, 1.020, 0.066], [0.075, 0.072, 0.030]);
  const omurga = kapsul([0, 1.00, -0.112], [0, 1.42, -0.137], 0.010), gobek = kure([0, 1.068, 0.097], 0.0075), cizgi = kapsul([0, 1.090, 0.104], [0, 1.330, 0.108], 0.004);
  const kopr = rkoni([0.018, 1.452, 0.036], [0.150, 1.478, 0.004], 0.0115, 0.0105), meme = kure([0.097, 1.333, 0.0985], 0.0058);
  const oncik = elips([0, 0.905, 0.040], [0.070, 0.050, 0.046]);
  return (x, y, z) => {
    let d = smin(kf(x, y, z), bel(x, y, z), 0.075); d = smin(d, leg(x, y, z), 0.075); d = smin(d, ust(x, y, z), 0.045); d = smin(d, trap(x, y, z), 0.036); d = smin(d, lat(x, y, z), 0.035); d = smin(d, kurek(x, y, z), 0.035);
    d = smin(d, yan(x, y, z), 0.04); d = smin(d, kalcaY(x, y, z), 0.06); d = smin(d, smin(pec(x, y, z), pecD(x, y, z), 0.03), 0.020); for (const s of serr) d = smin(d, s(x, y, z), 0.012); d = smin(d, alt(x, y, z), 0.03);
    d = smin(d, kaba(x, y, z), 0.032); d = smin(d, oncik(x, y, z), 0.060); d = smin(d, kopr(x, y, z), 0.016); d = smin(d, meme(x, y, z), 0.005);
    d = smax(d, -omurga(x, y, z), 0.032); d = smax(d, -gobek(x, y, z), 0.010); d = smax(d, -cizgi(x, y, z), 0.012);
    return d;
  };
})();

// ---------- Kol ----------
const S = J.omuz, E = J.dirsek, W = J.elBilek, kp = (t, dx = 0, dy = 0, dz = 0) => [S[0] + kolY[0] * t + dx, S[1] + kolY[1] * t + dy, S[2] + kolY[2] * t + dz], op = (t, dx = 0, dy = 0, dz = 0) => [E[0] + onY[0] * t + dx, E[1] + onY[1] * t + dy, E[2] + onY[2] * t + dz];
const kolP = (() => {
  const del = elips(kp(0.045, 0.014, 0.008, 0.0), [0.051, 0.092, 0.056], [kolY]), delO = elips(kp(0.055, 0.004, 0.002, 0.024), [0.032, 0.076, 0.034], [kolY]);
  const ust = rkoni(S, E, 0.0455, 0.0365), bi = elips(kp(0.165, 0, 0, 0.0195), [0.0360, 0.086, 0.0345], [kolY]), tri = elips(kp(0.140, 0.003, 0.002, -0.0215), [0.0375, 0.100, 0.0345], [kolY]), tri2 = elips(kp(0.150, 0.026, 0.020, -0.008), [0.021, 0.070, 0.028], [kolY]);
  const dir = kure(op(-0.004, 0.0, 0.0, -0.013), 0.0295), on = rkoni(E, V.t(E, V.s(onY, 0.225)), 0.0405, 0.0265), br = elips(op(0.062, 0.007, 0.009, 0.015), [0.0365, 0.094, 0.0340], [onY]), fl = elips(op(0.078, -0.011, -0.013, -0.004), [0.0350, 0.092, 0.0360], [onY]);
  const bil = kutu(op(0.243), [0.0190, 0.045, 0.0268], 0.0175, [onY, elT]), kem = kure(op(0.236, 0.013, 0.010, -0.020), 0.0085);
  return (x, y, z) => { let d = smin(ust(x, y, z), smin(del(x, y, z), delO(x, y, z), 0.02), 0.022); d = smin(d, bi(x, y, z), 0.016); d = smin(d, smin(tri(x, y, z), tri2(x, y, z), 0.014), 0.016); let o = smin(on(x, y, z), br(x, y, z), 0.022); o = smin(o, fl(x, y, z), 0.022); o = smin(o, bil(x, y, z), 0.035); o = smin(o, kem(x, y, z), 0.012); d = smin(d, o, 0.026); return smin(d, dir(x, y, z), 0.018); };
})();

// ---------- Bacak ----------
const bacakP = (() => {
  const H = J.uyluk, D = J.diz, A = J.bilek;
  const uy = rkoni([0.096, 0.885, 0.002], [D[0], D[1] + 0.02, D[2]], 0.081, 0.050), qu = elips([0.112, 0.725, 0.032], [0.062, 0.168, 0.056], [[-0.02, 1, 0.02]]), dis = elips([0.146, 0.735, 0.006], [0.034, 0.165, 0.050]), ham = elips([0.098, 0.715, -0.036], [0.053, 0.155, 0.046]), ic = elips([0.056, 0.835, -0.004], [0.046, 0.095, 0.056]);
  const dam = elips([0.080, 0.580, 0.038], [0.025, 0.044, 0.025]), dam2 = elips([0.138, 0.605, 0.036], [0.023, 0.050, 0.024]);
  const diz = kure([D[0], D[1], D[2] + 0.002], 0.0465), pat = elips([D[0], D[1] + 0.012, 0.0565], [0.024, 0.029, 0.013]), diz2 = elips([D[0], D[1] - 0.044, 0.046], [0.018, 0.022, 0.014]);
  const al = rkoni([D[0], D[1] - 0.03, 0.006], [A[0], A[1] + 0.02, A[2]], 0.0435, 0.0285), ga = elips([0.094, 0.385, -0.037], [0.039, 0.092, 0.043], [[0.02, 1, 0.06]]), ga2 = elips([0.138, 0.398, -0.031], [0.035, 0.084, 0.040]), sol = elips([0.117, 0.290, -0.030], [0.037, 0.095, 0.033]), tib = rkoni([0.118, 0.445, 0.034], [0.124, 0.150, 0.004], 0.019, 0.014);
  const as = kapsul([0.122, 0.215, -0.050], [0.125, 0.060, -0.066], 0.0105), k1 = kure([A[0] + 0.032, 0.086, -0.026], 0.0125), k2 = kure([A[0] - 0.029, 0.096, -0.020], 0.0130);
  const top = elips([0.127, 0.036, -0.056], [0.0315, 0.036, 0.036]), sirt = rkoni([0.126, 0.074, -0.010], [0.143, 0.030, 0.100], 0.034, 0.022), dolgu = elips([0.139, 0.026, 0.050], [0.036, 0.026, 0.080], [[0, 1, 0], [0.16, 0, 1]]), kemer = elips([0.098, 0.006, 0.020], [0.020, 0.022, 0.045]), tab = elips([0.146, 0.022, 0.106], [0.046, 0.021, 0.036]);
  const pr = [[0.116, 0.124, 0.180, 0.0145], [0.1385, 0.126, 0.180, 0.0112], [0.1545, 0.122, 0.172, 0.0105], [0.1690, 0.114, 0.161, 0.0098], [0.1820, 0.104, 0.147, 0.0092]].map(([px, z0, z1, r]) => { const a = kapsul([px, 0.020, z0], [px + (px - 0.14) * 0.10, 0.021, (z0 + z1) / 2], r), b = kapsul([px + (px - 0.14) * 0.10, 0.021, (z0 + z1) / 2], [px + (px - 0.14) * 0.12, 0.0115, z1 - r], r * 0.98); return (x, y, z) => smin(a(x, y, z), b(x, y, z), 0.006); });
  return (x, y, z) => {
    let d = smin(uy(x, y, z), qu(x, y, z), 0.025); d = smin(d, dis(x, y, z), 0.022); d = smin(d, ham(x, y, z), 0.022); d = smin(d, ic(x, y, z), 0.035); d = smin(d, dam(x, y, z), 0.016); d = smin(d, dam2(x, y, z), 0.016);
    if (y < 0.66) {
      let a = smin(al(x, y, z), smin(ga(x, y, z), ga2(x, y, z), 0.012), 0.022); a = smin(a, sol(x, y, z), 0.022); a = smin(a, tib(x, y, z), 0.022); a = smin(a, as(x, y, z), 0.022); d = smin(d, a, 0.030); d = smin(d, diz(x, y, z), 0.030); d = smin(d, pat(x, y, z), 0.014); d = smin(d, diz2(x, y, z), 0.014);
      if (y < 0.24) { let f = smin(sirt(x, y, z), top(x, y, z), 0.032); f = smin(f, dolgu(x, y, z), 0.028); f = smin(f, tab(x, y, z), 0.022); for (const p of pr) f = smin(f, p(x, y, z), 0.0065); f = smax(f, -kemer(x, y, z), 0.020); d = smin(d, f, 0.034); d = smin(d, smin(k1(x, y, z), k2(x, y, z), 0.005), 0.014); d = smax(d, 0.0015 - y, 0.006); }
    }
    return d;
  };
})();

// ---------- Boyun ve baş ----------
const YUZLER = [
  { ad: 'a', cene: 1.0, burun: 1.0, elmacik: 1.0, kas: 1.0, dolgun: 0, dudak: 1.0 },
  { ad: 'b', cene: 1.12, burun: 1.14, elmacik: 0.95, kas: 1.25, dolgun: 0.004, dudak: 0.9 },
  { ad: 'c', cene: 0.92, burun: 0.92, elmacik: 1.12, kas: 0.85, dolgun: -0.002, dudak: 1.15 },
];
const GOZ = [0.0318, 1.6955, 0.0705], GOZ_R = 0.0126;
const boyunP = (() => { const b = rkoni([0, 1.445, -0.030], [0, 1.625, -0.006], 0.0600, 0.0540), scm = rkoni([0.052, 1.628, -0.014], [0.014, 1.470, 0.030], 0.0150, 0.0110), adem = elips([0, 1.553, 0.0395], [0.009, 0.015, 0.009]), ense = rkoni([0.024, 1.62, -0.052], [0.030, 1.48, -0.062], 0.026, 0.030); return (x, y, z) => { let d = smin(b(x, y, z), ense(x, y, z), 0.03); d = smin(d, scm(x, y, z), 0.016); return smin(d, adem(x, y, z), 0.014); }; })();
function basP(o = YUZLER[0]) {
  const c = o.cene, b = o.burun, e = o.elmacik, f = o.dolgun;
  const kafa = elips([0, 1.7250, -0.0130], [0.0760, 0.0880, 0.0965]), art = elips([0, 1.705, -0.045], [0.0690, 0.0720, 0.0660]), alin = elips([0, 1.7360, 0.0240], [0.0620, 0.0540, 0.0600]), yuz = elips([0, 1.6640, 0.0230], [0.0580 + f, 0.0780, 0.0600]);
  const cen = rkoni([0.0140 * c, 1.6005, 0.0650], [0.0520 * c, 1.6360, 0.0020], 0.0200, 0.0190), cenO = elips([0, 1.6005, 0.0715], [0.0235 * c, 0.0165, 0.0175]), alt = elips([0, 1.6170, 0.0220], [0.0440, 0.0220, 0.0420]);
  const elm = elips([0.0475, 1.6740, 0.0545], [0.0180 * e, 0.0140, 0.0180], [[-0.35, 1, -0.2]]), kas = rkoni([0.0120, 1.7110, 0.0835], [0.0440, 1.7135, 0.0640], 0.0098 * (0.75 + 0.25 * o.kas), 0.0085), sak = elips([0.0600, 1.7140, 0.0200], [0.0140, 0.0300, 0.0300]);
  const cuk = elips([GOZ[0], GOZ[1] - 0.001, 0.0900], [0.0205, 0.0140, 0.0158]), kap = kure(GOZ, GOZ_R + 0.0021), acU = kapsul([GOZ[0] - 0.0105, GOZ[1] - 0.0022, 0.0860], [GOZ[0] + 0.0112, GOZ[1] - 0.0002, 0.0795], 0.0047);
  const bk = rkoni([0, 1.7040, 0.0805], [0, 1.6730, 0.0950 + 0.004 * b], 0.0080, 0.0083 * b), bu = elips([0, 1.6655, 0.0965 + 0.0045 * b], [0.0112 * b, 0.0100, 0.0112]), kn = elips([0.0128 * b, 1.6615, 0.0890], [0.0072, 0.0074, 0.0108]);
  const agz = elips([0, 1.6345, 0.0610], [0.0400, 0.0270, 0.0275]), dd = o.dudak, ud = (() => { const a = rkoni([0.0040, 1.6378, 0.0905], [0.0165, 1.6362, 0.0862], 0.0052 * dd, 0.0046 * dd), b = rkoni([0.0165, 1.6362, 0.0862], [0.0275, 1.6326, 0.0765], 0.0046 * dd, 0.0018); return (x, y, z) => Math.min(a(x, y, z), b(x, y, z)); })(), ad = (() => { const a = rkoni([0, 1.6262, 0.0893], [0.0130, 1.6272, 0.0862], 0.0066 * dd, 0.0058 * dd), b = rkoni([0.0130, 1.6272, 0.0862], [0.0262, 1.6316, 0.0765], 0.0058 * dd, 0.0018); return (x, y, z) => Math.min(a(x, y, z), b(x, y, z)); })(), ay = (() => { const z0 = 0.0919 + 0.0066 * dd, z1 = 0.0889 + 0.0058 * dd, a = kapsul([0, 1.6322, z0], [0.0150, 1.6322, z1], 0.0007), b = kapsul([0.0150, 1.6322, z1], [0.0258, 1.6320, 0.0812], 0.0004); return (x, y, z) => Math.min(a(x, y, z), b(x, y, z)); })(), oluk = kapsul([0, 1.6525, 0.1035], [0, 1.6440, 0.1020], 0.0006), cc = kapsul([-0.010, 1.6150, 0.0912], [0.010, 1.6150, 0.0912], 0.0018);
  const kY = [0.06, 1, -0.20], kZ = [-0.42, 0, 1], kN = V.n(V.x(V.n(kY), kZ)), kM = [0.0815, 1.6880, -0.0145];
  const kulB = elips(kM, [0.0062, 0.0325, 0.0200], [kY, kZ]), kulD = elips(V.t(kM, V.s(kN, 0.0058)), [0.0058, 0.0245, 0.0130], [kY, kZ]), kulM = elips([0.0765, 1.6610, -0.0040], [0.0048, 0.0085, 0.0075]), trg = elips([0.0745, 1.6840, 0.0050], [0.0050, 0.0075, 0.0045]), yanak = elips([0.0400, 1.6500, 0.0430], [0.0230, 0.0280, 0.0230]);
  const AG = 0.89;      // ağız genişliği
  return (x, y, z) => {
    let d = smin(kafa(x, y, z), art(x, y, z), 0.05); d = smin(d, alin(x, y, z), 0.05); d = smin(d, yuz(x, y, z), 0.045); d = smin(d, alt(x, y, z), 0.03); d = smin(d, cen(x, y, z), 0.028); d = smin(d, cenO(x, y, z), 0.016); d = smin(d, elm(x, y, z), 0.030); d = smin(d, yanak(x, y, z), 0.028);
    d = smin(d, agz(x, y, z), 0.026); d = smin(d, kas(x, y, z), 0.016); d = smax(d, -cuk(x, y, z), 0.014); d = smin(d, smin(bk(x, y, z), smin(bu(x, y, z), kn(x, y, z), 0.006), 0.010), 0.010); d = smax(d, -oluk(x, y, z), 0.012); d = smax(d, -cc(x, y, z), 0.016);
    d = smin(d, smin(ud(x / AG, y, z), ad(x / AG, y, z), 0.0025), 0.0075); d = smax(d, -ay(x / AG, y, z), 0.0034);
    d = smin(d, smax(kap(x, y, z), -acU(x, y, z), 0.0022), 0.0050);
    let k = smax(kulB(x, y, z), -kulD(x, y, z), 0.0030); k = smin(k, kulM(x, y, z), 0.008); d = smin(d, k, 0.0060); return smin(d, trg(x, y, z), 0.004);
  };
}

// Saç, sakal ve başlıklar için: yalın kafa (kulak, burun, dudak yok)
const yalinBas = (() => {
  const kafa = elips([0, 1.7250, -0.0130], [0.0760, 0.0880, 0.0965]), art = elips([0, 1.705, -0.045], [0.0690, 0.0720, 0.0660]), alin = elips([0, 1.7360, 0.0240], [0.0620, 0.0540, 0.0600]), yuz = elips([0, 1.6640, 0.0230], [0.0590, 0.0780, 0.0600]);
  const cen = rkoni([0.0140, 1.6005, 0.0650], [0.0520, 1.6360, 0.0020], 0.0200, 0.0190), cenO = elips([0, 1.6000, 0.0720], [0.0230, 0.0170, 0.0170]), alt = elips([0, 1.6170, 0.0220], [0.0440, 0.0220, 0.0420]), elm = elips([0.0475, 1.6740, 0.0545], [0.0180, 0.0140, 0.0180], [[-0.35, 1, -0.2]]), agz = elips([0, 1.6360, 0.0650], [0.0370, 0.0270, 0.0235]);
  return (x0, y, z) => { const x = Math.abs(x0); let d = smin(kafa(x, y, z), art(x, y, z), 0.05); d = smin(d, alin(x, y, z), 0.05); d = smin(d, yuz(x, y, z), 0.045); d = smin(d, alt(x, y, z), 0.03); d = smin(d, cen(x, y, z), 0.028); d = smin(d, cenO(x, y, z), 0.016); d = smin(d, elm(x, y, z), 0.022); d = smin(d, agz(x, y, z), 0.026); return smin(d, boyunP(x, y, z), 0.022); };
})();

// ---------- Eller ----------
function elP(tur) {
  const kp2 = (P, r) => { const l = []; for (let i = 0; i < P.length - 1; i++) l.push(rkoni(elD(...P[i]), elD(...P[i + 1]), r[i], r[i + 1])); return (x, y, z) => { let d = l[0](x, y, z); for (let i = 1; i < l.length; i++) d = smin(d, l[i](x, y, z), 0.004); return d; }; };
  const av = kutu(elD(0.046, -0.001, 0.001), [0.0130, 0.0420, 0.0385], 0.0125, [elA, elT]), kok = elips(elD(0.026, 0.026, 0.012), [0.0165, 0.0290, 0.0175], [V.n(V.t(elA, V.s(elT, 0.35))), elT]), kok2 = elips(elD(0.034, -0.026, 0.010), [0.0145, 0.0320, 0.0145], [elA, elT]);
  const bg = kutu(elD(0.004, 0, 0), [0.0190, 0.0300, 0.0262], 0.0170, [elA, elT]); let P, bas;
  if (tur === 'yumruk') { P = [[0.0300, 0.0885, 1.0], [0.0105, 0.0910, 1.05], [-0.0090, 0.0885, 1.0], [-0.0275, 0.0830, 0.88]].map(([v, u, k]) => kp2([[u, v, -0.004], [u + 0.012 * k, v, 0.030 * k], [u - 0.018, v, 0.0465 * k], [u - 0.040, v, 0.034 * k]], [0.0104 * k, 0.0098 * k, 0.0092 * k, 0.0082 * k])); bas = kp2([[0.018, 0.030, 0.010], [0.047, 0.046, 0.027], [0.070, 0.036, 0.046], [0.074, 0.014, 0.054]], [0.0135, 0.0118, 0.0106, 0.0088]); }
  else { P = [[0.0300, 0.0880, 0.96, 0.004], [0.0105, 0.0910, 1.06, 0.001], [-0.0090, 0.0885, 1.0, -0.002], [-0.0275, 0.0820, 0.80, -0.006]].map(([v, u, k, s]) => kp2([[u, v, -0.002], [u + 0.040 * k, v + s, 0.010], [u + 0.062 * k, v + s * 1.6, 0.021], [u + 0.080 * k, v + s * 2, 0.034]], [0.0100 * k, 0.0088, 0.0080, 0.0070])); bas = kp2([[0.016, 0.028, 0.008], [0.044, 0.050, 0.018], [0.070, 0.060, 0.026], [0.090, 0.060, 0.034]], [0.0135, 0.0112, 0.0100, 0.0082]); }
  return (x, y, z) => { let d = smin(av(x, y, z), bg(x, y, z), 0.022); d = smin(d, kok(x, y, z), 0.012); d = smin(d, kok2(x, y, z), 0.012); let p = P[0](x, y, z); for (let i = 1; i < 4; i++) p = Math.min(p, P[i](x, y, z)); d = smin(d, p, 0.0075); return smin(d, bas(x, y, z), 0.0080); };
}
// tutulan sapın el içindeki yeri ve yönü
const TUTAC = { yer: elD(0.0660, 0, 0.0245), yon: elT, a: elA, n: elN };

// ---------- Birleşik alan ----------
const ayna = f => (x, y, z) => f(Math.abs(x), y, z);
function beden(yuz) {
  const bs = basP(yuz);
  return (x0, y, z) => {
    const x = Math.abs(x0); let d = 9;
    if (y > 0.74 && y < 1.62) d = govdeP(x, y, z);
    if (y > 1.38) { const b = boyunP(x, y, z); d = d > 8 ? b : smin(d, b, 0.045); if (y > 1.54) d = smin(d, bs(x, y, z), 0.022); }
    if (y < 1.10) { const l = bacakP(x, y, z); d = d > 8 ? l : smin(d, l, 0.030 + 0.020 * yumusak(0.88, 0.98, y)); }
    if (x > 0.07 && y > 0.95) { const k = kolP(x, y, z); d = d > 8 ? k : smin(d, k, 0.034); }
    return d;
  };
}

// ================= İskelet =================
const KEMIK = ['kalca', 'bel', 'gogus', 'boyun', 'bas', 'kopruL', 'kolL', 'onL', 'elL', 'kopruR', 'kolR', 'onR', 'elR', 'uylukL', 'baldirL', 'ayakL', 'parmakL', 'uylukR', 'baldirR', 'ayakR', 'parmakR', 'onTL', 'onTR'];
const ATA = { kalca: null, bel: 'kalca', gogus: 'bel', boyun: 'gogus', bas: 'boyun', kopruL: 'gogus', kolL: 'kopruL', onL: 'kolL', onTL: 'onL', elL: 'onTL', kopruR: 'gogus', kolR: 'kopruR', onR: 'kolR', onTR: 'onR', elR: 'onTR', uylukL: 'kalca', baldirL: 'uylukL', ayakL: 'baldirL', parmakL: 'ayakL', uylukR: 'kalca', baldirR: 'uylukR', ayakR: 'baldirR', parmakR: 'ayakR' };
const KNO = Object.fromEntries(KEMIK.map((k, i) => [k, i]));

// Kemik ağırlıkları (bağlama duruşunda bir nokta için) → [[kemik, ağırlık], ...]
function agirlik(x0, y, z, o = {}) {
  const s = x0 >= 0 ? 'L' : 'R', x = Math.abs(x0), w = {}; const ek = (k, v) => { if (v > 0.002) w[k] = (w[k] || 0) + v; };
  // kola ne kadar ait?
  const pS = [x - S[0], y - S[1], z - S[2]], t = pS[0] * kolY[0] + pS[1] * kolY[1] + pS[2] * kolY[2];
  const kd = kolP(x, y, z), gd = Math.min(govdeP(x, y, z), 0.2), sinirD = V.n([0.80, -0.10, 0]);
  let kol = o.kol ?? yumusak(-0.075, 0.060, pS[0] * sinirD[0] + pS[1] * sinirD[1] + (o.genis ? 0.01 : 0)) * yumusak(-0.030, 0.034, gd - kd + 0.020); if (y > 1.56 || x < 0.10 || (y < 0.90 && !o.uzunKol)) kol = 0; if (x > 0.27) kol = 1;
  if (o.kolYok) kol = 0;
  const govde = 1 - kol;
  if (kol > 0) {
    const pe = [x - E[0], y - E[1], z - E[2]], ort = V.n(V.t(kolY, onY)), de = V.d(pe, ort), on = yumusak(-0.045, 0.045, de), tw = V.d([x - E[0], y - E[1], z - E[2]], onY), el = o.elYok ? 0 : yumusak(0.236, 0.272, tw), bur = yumusak(0.06, 0.225, tw);
    ek('kol' + s, kol * (1 - on)); ek('on' + s, kol * on * (1 - el) * (1 - bur)); ek('onT' + s, kol * on * (1 - el) * bur); ek('el' + s, kol * on * el);
  }
  if (govde > 0) {
    // bacak ne kadar?
    const bd = bacakP(x, y, z), yb = yumusak(1.015, 0.855, y + 0.10 * Math.max(0, 0.05 - x) / 0.05 + (z < -0.03 ? 0.045 : -0.010)); let bac = yb; if (o.etek) bac *= o.etek + ((o.etekOn || o.etek) - o.etek) * yumusak(0.05, 0.13, Math.abs(z)) * yumusak(0.88, 0.66, y);      // etekOn: kumaşın önü ve arkası bacağa daha sıkı uyar
    const orta = yumusak(0.0, o.orta || 0.030, x);    // iki bacağın birleştiği yerde yarı yarıya
    const gv = govde * (1 - bac);
    if (bac > 0) {
      const diz = yumusak(0.565, 0.455, y - z * 0.18), ay = yumusak(0.128, 0.066, y + (z - 0.0) * -0.10), par = yumusak(0.090, 0.128, z) * ay; const v = govde * bac;
      const pay = [[s, 0.5 + 0.5 * orta], [s === 'L' ? 'R' : 'L', 0.5 - 0.5 * orta]];
      pay.forEach(([q, k]) => { ek('uyluk' + q, v * k * (1 - diz)); ek('baldir' + q, v * k * diz * (1 - ay)); ek('ayak' + q, v * k * diz * ay * (1 - par)); ek('parmak' + q, v * k * diz * ay * par); });
    }
    if (gv > 0) {
      const a1 = yumusak(0.985, 1.115, y), a2 = yumusak(1.120, 1.300, y), a3 = yumusak(1.445, 1.535, y + (z > 0 ? -0.012 : 0.0)), a4 = yumusak(1.555, 1.625, y + z * 0.25);
      const kop = yumusak(0.055, 0.165, x) * yumusak(1.33, 1.44, y) * (1 - a3) * 0.85;
      ek('kalca', gv * (1 - a1)); ek('bel', gv * a1 * (1 - a2)); ek('gogus', gv * a2 * (1 - a3) * (1 - kop)); ek('kopru' + s, gv * a2 * (1 - a3) * kop); ek('boyun', gv * a3 * (1 - a4)); ek('bas', gv * a4);
    }
  }
  const l = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), top = l.reduce((q, e) => q + e[1], 0) || 1;
  return l.map(([k, v]) => [KNO[k], v / top]);
}

module.exports = { J, kolY, onY, elA, elT, elN, elD, govdeP, kolP, bacakP, boyunP, basP, yalinBas, elP, beden, YUZLER, GOZ, GOZ_R, TUTAC, KEMIK, ATA, KNO, agirlik, ayna, S, E, W };
