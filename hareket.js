// =============================================================
// Alın Yazısı - HAREKET
// Yere gerçekten basan adımlar (ileri, geri, yan), iki kemikli kol/bacak çözümü, eğilme, zıplama, yana eğilme, dürbün,
// sallanan etek ve at kuyruğu. BAŞIN YÖNÜ hep oyuncunun baktığı yöndür; alın bandının yerden yüksekliği sabittir
// (ayakta 1.715 m, eğilince 1.388 m): çarpışma ve görüş hesabı buna dayanır, gövde ve bacaklar ona uyar.
// Kemik duruşu: her kemik için R (3x3, bağlama duruşuna göre dönme) ve P (eklemin yeri); karakterin kendi uzayında.
// =============================================================
const Hareket = (() => {
  const { sin, cos, sqrt, abs, min, max, PI, atan2, hypot, exp, floor, random } = Math, D2 = PI / 180, KN = Model.KN, NK = 55;
  const KALCA = 0, BEL = 1, GOGUS = 2, BOYUN = 3, BAS = 4, KOPRU = [5, 9], KOL = [6, 10], ON = [7, 11], EL = [8, 12], UYL = [13, 17], BAL = [14, 18], AYA = [15, 19], PAR = [16, 20], ONT = [21, 22], P1 = [23, 28], EK = 34, HE = 37, HF = 45, KOLT = [53, 54];
  const kis = (x, a, b) => (x < a ? a : x > b ? b : x), yum = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); }, kar = (a, b, t) => a + (b - a) * t, kesir = x => x - floor(x), acf = a => { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; }, yak = (v, h, sure, dt) => v + (h - v) * (1 - exp(-dt / sure));

  // ================= 3x3 matris işleri (satır sıralı, dizi + başlangıç) =================
  function euler(o, i, yaw, pit, rol) {
    const cy = cos(yaw), sy = sin(yaw), cx = cos(pit), sx = sin(pit), cz = cos(rol), sz = sin(rol), b0 = sy * sx, b2 = cy * sx;
    o[i] = cy * cz + b0 * sz; o[i + 1] = b0 * cz - cy * sz; o[i + 2] = sy * cx;
    o[i + 3] = cx * sz; o[i + 4] = cx * cz; o[i + 5] = -sx;
    o[i + 6] = b2 * sz - sy * cz; o[i + 7] = sy * sz + b2 * cz; o[i + 8] = cy * cx;
  }
  // o = A·B  (o, B ile aynı dizi olabilir ama aynı yer olmamalı)
  function carp(o, i, A, a, B, b) {
    for (let r = 0; r < 3; r++) {
      const x = A[a + r * 3], y = A[a + r * 3 + 1], z = A[a + r * 3 + 2], p = x * B[b] + y * B[b + 3] + z * B[b + 6], q = x * B[b + 1] + y * B[b + 4] + z * B[b + 7], s = x * B[b + 2] + y * B[b + 5] + z * B[b + 8];
      o[i + r * 3] = p; o[i + r * 3 + 1] = q; o[i + r * 3 + 2] = s;
    }
  }
  function eksen(o, i, x, y, z, a) { const c = cos(a), s = sin(a), t = 1 - c; o[i] = t * x * x + c; o[i + 1] = t * x * y - s * z; o[i + 2] = t * x * z + s * y; o[i + 3] = t * x * y + s * z; o[i + 4] = t * y * y + c; o[i + 5] = t * y * z - s * x; o[i + 6] = t * x * z - s * y; o[i + 7] = t * y * z + s * x; o[i + 8] = t * z * z + c; }
  // bağlama çerçevesi: [yön, menteşe, dik]  (menteşe yöne dik hale getirilir)
  function cerceve(dx, dy, dz, hx, hy, hz) {
    let l = hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const k = dx * hx + dy * hy + dz * hz; hx -= dx * k; hy -= dy * k; hz -= dz * k; l = hypot(hx, hy, hz) || 1; hx /= l; hy /= l; hz /= l;
    return Float64Array.of(dx, dy, dz, hx, hy, hz, dy * hz - dz * hy, dz * hx - dx * hz, dx * hy - dy * hx);
  }
  // R = yeni çerçeve · eski çerçeveᵀ
  function yonla(o, i, C, dx, dy, dz, hx, hy, hz) {
    let l = 1 / (sqrt(dx * dx + dy * dy + dz * dz) || 1e-9); dx *= l; dy *= l; dz *= l; const k = dx * hx + dy * hy + dz * hz; hx -= dx * k; hy -= dy * k; hz -= dz * k; l = hx * hx + hy * hy + hz * hz;
    if (l < 1e-10) { hx = abs(dy) < 0.9 ? 0 : 1; hy = abs(dy) < 0.9 ? 1 : 0; hz = 0; const q = dx * hx + dy * hy; hx -= dx * q; hy -= dy * q; hz -= dz * q; l = hx * hx + hy * hy + hz * hz; }
    l = 1 / sqrt(l); hx *= l; hy *= l; hz *= l; const nx = dy * hz - dz * hy, ny = dz * hx - dx * hz, nz = dx * hy - dy * hx;
    for (let e = 0; e < 3; e++) { const a = C[e], b = C[3 + e], c = C[6 + e]; o[i + e] = dx * a + hx * b + nx * c; o[i + 3 + e] = dy * a + hy * b + ny * c; o[i + 6 + e] = dz * a + hz * b + nz * c; }
  }

  // ================= Duruş değişkenleri =================
  // kalça: yer(0-2) dönüş(3-5) · bel(6-8) · göğüs(9-11) · baş(12-14) · sol kol(15..28) · sağ kol(29..42) · 43: eller yerin(1)/göğsün(0) çerçevesinde
  // ayak sol(44..48) sağ(49..53): x z yön kalkma eğim · 54,55: ayak serbest · 56,57: diz açıklığı · 58: etrafa bakınma · 59: nefes
  const NX = 60, KX = 0, KY = 1, KZ = 2, KW = 3, KP = 4, KR = 5, BW = 6, BP = 7, BR = 8, GW = 9, GP = 10, GR = 11, HW = 12, HP = 13, HR = 14, KO = [15, 29], CER = 43, AY = [44, 49], SER = 54, DZ = 56, BK = 58, NF = 59;
  // kol: 0-2 bilek yeri (x dışa doğru +), 3-5 parmak yönü, 6-8 başparmak yönü, 9 dirsek dönüşü, 10 yumruk, 11 işaret parmağı, 12 başparmak, 13 omuz kaldırma
  function kol(X, y, x, yy, z, ax, ay, az, tx, ty, tz, dir = 0, yk = 0.3, is = yk, bp = 0.3, om = 0) {
    const o = KO[y], s = y ? -1 : 1; X[o] = x * s; X[o + 1] = yy; X[o + 2] = z; let l = 1 / hypot(ax, ay, az); X[o + 3] = ax * s * l; X[o + 4] = ay * l; X[o + 5] = az * l;
    l = 1 / hypot(tx, ty, tz); X[o + 6] = tx * s * l; X[o + 7] = ty * l; X[o + 8] = tz * l; X[o + 9] = dir; X[o + 10] = yk; X[o + 11] = is; X[o + 12] = bp; X[o + 13] = om;
  }
  // avucuyla bir sapı tutan el: p sapın tutulan yeri (x dışa doğru +), t sapın yönü (başparmak ucu), a parmakların gittiği yön
  function tut(X, y, px, py, pz, ax, ay, az, tx, ty, tz, dir = 0, yk = 0.86, is = yk * 0.94, bp = 0.7, om = 0) {
    let l = 1 / hypot(tx, ty, tz); tx *= l; ty *= l; tz *= l; const k = ax * tx + ay * ty + az * tz; ax -= tx * k; ay -= ty * k; az -= tz * k; l = 1 / hypot(ax, ay, az); ax *= l; ay *= l; az *= l;
    const nx = ay * tz - az * ty, ny = az * tx - ax * tz, nz = ax * ty - ay * tx; kol(X, y, px - ax * 0.064 - nx * 0.024, py - ay * 0.064 - ny * 0.024, pz - az * 0.064 - nz * 0.024, ax, ay, az, tx, ty, tz, dir, yk, is, bp, om);
  }
  // omuzdan salınan kol: te öne açı, e dirsek kırığı, ab yana açı
  function salla(X, k, y, te, e, ab, yk, ic = 0.12) {
    const t = k.t, ca = cos(ab), s1 = sin(te), c1 = cos(te), s2 = sin(te + e), c2 = cos(te + e), fx = sin(ab) * 0.4 - ic * (0.3 + e * 0.35), l = 1 / hypot(fx, 1);
    kol(X, y, t.omx + t.L1 * sin(ab) + t.L2 * fx * l, t.omy - t.L1 * c1 * ca - t.L2 * c2 * l, t.omz + t.L1 * s1 * ca + t.L2 * s2 * l, fx, -c2, s2, -0.28, s2, c2, 0, yk, yk * 0.85, 0.35);
  }
  function ayak(X, y, x, z, yon, kal = 0, eg = 0, serbest = 0) { const o = AY[y], s = y ? -1 : 1; X[o] = x * s; X[o + 1] = z; X[o + 2] = yon * s; X[o + 3] = kal; X[o + 4] = eg; X[SER + y] = serbest; }
  function sifir(X) { X.fill(0); X[NF] = 1; ayak(X, 0, 0.105, 0.015, 0.15); ayak(X, 1, 0.105, -0.015, 0.15); }
  function govde(X, kp, bp, gp, hp) { X[KP] = kp; X[BP] = bp; X[GP] = gp; X[HP] = hp; }
  function sarkik(X, k, y, t, yk = 0.32) { const w = 0.012 * sin(t * 0.9 + y * 2); kol(X, y, k.t.omx + 0.080, 0.832, 0.035 + w, 0.05, -1, 0.16, -0.22, 0.12, 1, 0, yk, yk * 0.8, 0.3); }
  const _K = new Float32Array(NX);

  // ================= Duruşlar (baş hariç) =================
  // ---------- Ayakta: ağırlık bir bacaktan ötekine geçer; eğilince bir diz önde çömelir ----------
  function dur(X, t, k) {
    sifir(X); const e = k.eg, q = kis(sin(t * 0.55) * 2.2, -1, 1) * (1 - e), no = k.t.no;
    X[KX] = q * 0.026; X[KR] = q * 0.034; X[KW] = -q * 0.04 - 0.10 * e; X[BR] = -q * 0.026; X[GR] = -q * 0.014; X[GW] = 0.08 * e; govde(X, 0.012 + 0.20 * e, 0.08 * e, 0.01 + 0.07 * e, 0); X[KZ] = -0.05 * e;
    ayak(X, 0, 0.100 + 0.008 * e, 0.015 + 0.19 * e, 0.13 + 0.02 * e); ayak(X, 1, 0.100 + 0.012 * e, -0.015 - 0.17 * e, 0.15 + 0.04 * e, 0, 0.55 * e); sarkik(X, k, 0, t); sarkik(X, k, 1, t);
    if (no === 1) kol(X, 1, 0.112, 1.250, 0.168, -0.55, 0.60, 0.40, 0.35, 0.75, -0.3, -0.2, 0.72, 0.6, 0.0);                          // çantasının askısını tutar
    else if (no === 3 || no === 5) { kol(X, 0, 0.055, 0.985, 0.205, -0.93, -0.12, 0.34, -0.05, 0.95, 0.3, -0.25, 0.42, 0.36, 0.3); kol(X, 1, 0.035, 0.990, 0.225, -0.92, -0.18, 0.36, -0.02, 0.93, 0.35, -0.25, 0.34, 0.28, 0.3); }      // eller önde kavuşuk
    if (e > 0.01) for (let y = 0; y < 2; y++) { salla(_K, k, y, 0.42 - 0.16 * y, 0.95, 0.10, 0.45); const o = KO[y]; for (let i = o; i < o + 14; i++) X[i] = kar(X[i], _K[i], e); }
  }
  // ---------- Yürüyüş ve koşu: leğen bacakla, omuz ve kollar bacağın tersine döner; yana giderken kalça gidilen yöne döner ----------
  function yuru(X, _, k) {
    sifir(X); const t = k.t, f = k.faz * 2 * PI, c = cos(f - 0.13), s = sin(f - 0.3), r = k.kos, g = k.guc, e = k.eg, q = k.kYon, lg = kar(0.133, 0.150, r) * g, om = kar(0.205, 0.345, r) * g, on = (k.ters ? -0.35 : 1) * r * (1 + k.kosK), d = 0.010 * g * cos(2 * f - 0.5);
    X[KW] = q - c * lg; X[BW] = -q * 0.36; X[GW] = c * om - q * 0.36; X[KR] = s * 0.050 * g * (1 - 0.3 * r); X[BR] = -s * 0.034 * g; X[GR] = -s * 0.024 * g;
    govde(X, 0.028 + 0.045 * on + 0.20 * e, 0.016 + 0.025 * on + 0.08 * e + d, 0.018 + 0.030 * on + 0.07 * e, 0); X[KZ] = -0.03 * e;
    const A = (0.37 + 0.41 * r) * g * (k.ters ? 0.7 : 1) * (1 - 0.35 * e), of = -0.13 * r + 0.25 * e, e0 = 0.28 + 1.24 * r + 0.45 * e;
    for (let y = 0; y < 2; y++) { const w = y ? c : -c; salla(X, k, y, of + A * w, e0 + (0.17 + 0.10 * r) * w * g + 0.04 * (1 - g), 0.09 + 0.05 * r + (t.uzun ? 0.065 : 0), 0.34 + 0.4 * r, 0.12 + 0.30 * r * (0.5 + 0.5 * w)); }
  }
  // ---------- Havada: dizler toplanır, kollar dengede ----------
  function hava(X, t, k) {
    sifir(X); const e = k.eg, w = yum(0.16, 0.50, k.havaT), h = 1 - 0.4 * e; govde(X, 0.05 + 0.18 * e, 0.05 + 0.08 * e, 0.03 + 0.07 * e, 0); ayak(X, 0, 0.095, kar(0.15, 0.21, w), 0.08, kar(0.23, 0.07, w) * h, kar(0.30, -0.06, w), 1); ayak(X, 1, 0.105, kar(-0.17, -0.09, w), 0.12, kar(0.13, 0.05, w) * h, kar(0.80, 0.42, w), 1); X[KW] = -0.08; X[GW] = 0.10; salla(X, k, 0, kar(-0.34, -0.12, w), kar(1.00, 0.72, w), kar(0.42, 0.34, w), 0.45); salla(X, k, 1, kar(0.52, 0.28, w), kar(1.10, 0.80, w), kar(0.42, 0.34, w), 0.45);
  }
  // ---------- Elenince: olduğu yere oturur (etekli diz üstü), başı öne düşer ----------
  function otur(X, t, k) {
    sifir(X); if (k.t.HU) { X[KY] = 0.235 - k.t.uyY / k.t.kb; X[KZ] = -0.07; govde(X, 0.03, 0.14, 0.15, 0); ayak(X, 0, 0.088, -0.095, 0.06, 0, 2.90, 1); ayak(X, 1, 0.082, -0.110, 0.06, 0, 2.90, 1); kol(X, 0, 0.120, 1.045, 0.225, -0.30, -0.45, 0.80, -0.85, 0.2, 0.2, 0, 0.30); kol(X, 1, 0.110, 1.035, 0.215, -0.30, -0.50, 0.78, -0.85, 0.2, 0.2, 0, 0.32); return; }
    X[KY] = 0.13 - k.t.uyY / k.t.kb; X[KZ] = -0.16; govde(X, -0.12, 0.30, 0.26, 0); ayak(X, 0, 0.125, 0.40, 0.18); ayak(X, 1, 0.120, 0.33, 0.12); kol(X, 0, 0.150, 1.02, 0.42, -0.25, -0.55, 0.80, -0.85, 0.2, 0.2, 0, 0.35); kol(X, 1, 0.145, 1.00, 0.40, -0.25, -0.60, 0.75, -0.85, 0.2, 0.2, 0, 0.35);
  }

  // ================= Adım tablosu =================
  // Gerçek insan eklem ölçülerine oturtulmuş, basan ayağı kaydırmayan adımlar; her satır bir hız (m/sn), boylar 1 birimlik kişi için metre.
  // Üreten: araclar/insan/adim-uret.js. L adım çifti boyu · be ayağın yerde kaldığı pay · xb ayağın kalçanın ne kadar önüne bastığı ·
  // h kalçanın yüksekliği (ortalama + iki dalga) · tp parmak ucunda kalkış · kd leğen dönüşü · st basan ayağın eğimi (0,1°) ·
  // sp, g, y: havadaki ayağın eğimi (0,1°), yolun ne kadarını aldığı (1/10000), bilek yüksekliği (0,1 mm)
  const ADIM = [
    { v: 0.5, L: 0.84, be: 0.64, xb: 0.3097, tp: 22, tg: 1, kd: 0.006, h: [0.9293, -0.0014, 0.0009, 0.0005, -0.0005],
      st: [110,85,55,33,17,5,0,0,0,0,0,0,0,0,0,0,0,-1,-6,-16,-29,-42,-56,-71,-89,-110,-134,-158,-181,-214,-260,-315,-373],
      sp: [-373,-405,-433,-452,-459,-454,-438,-415,-386,-354,-320,-286,-252,-217,-182,-146,-110,-76,-44,-16,4,19,29,36,44,52,62,75,88,100,109,113,110],
      g: [0,128,247,356,455,557,688,873,1116,1406,1730,2078,2450,2848,3275,3738,4249,4817,5437,6102,6801,7502,8156,8717,9164,9501,9734,9875,9949,9978,9986,9988,10000],
      y: [1855,1875,1892,1917,1960,2018,2078,2123,2142,2137,2106,2051,1978,1890,1793,1691,1589,1492,1405,1333,1280,1252,1247,1258,1274,1289,1297,1295,1285,1269,1251,1232,1216] },
    { v: 1, L: 1.18, be: 0.605, xb: 0.3862, tp: 27, tg: 1, kd: 0.01, h: [0.9214, -0.0053, -0.0005, 0.0008, -0.0003],
      st: [169,123,75,42,20,7,1,0,0,0,0,0,0,0,0,0,0,-1,-7,-17,-31,-47,-65,-85,-110,-139,-172,-204,-241,-295,-366,-440,-507],
      sp: [-507,-544,-571,-585,-583,-567,-542,-510,-474,-435,-395,-354,-312,-269,-226,-184,-142,-103,-67,-35,-7,16,37,56,76,98,122,148,172,190,195,188,169],
      g: [0,114,211,295,376,485,657,906,1212,1547,1896,2258,2639,3042,3470,3927,4414,4938,5504,6103,6715,7317,7882,8384,8798,9124,9377,9573,9720,9825,9896,9949,10000],
      y: [1935,1984,2062,2175,2326,2486,2614,2678,2682,2643,2573,2477,2359,2224,2077,1924,1770,1623,1491,1383,1308,1267,1259,1274,1297,1319,1332,1337,1332,1316,1292,1265,1240] },
    { v: 1.6, L: 1.5, be: 0.578, xb: 0.4583, tp: 30, tg: 1, kd: 0.013, h: [0.911, -0.0124, -0.0036, -0.0001, -0.0011],
      st: [206,136,71,33,15,5,1,0,0,0,0,0,0,0,0,0,0,-2,-9,-23,-39,-56,-74,-96,-122,-152,-184,-220,-270,-338,-413,-489,-565],
      sp: [-565,-615,-649,-658,-645,-619,-586,-550,-511,-471,-429,-385,-340,-293,-246,-200,-156,-115,-76,-40,-7,23,49,74,99,126,157,194,232,259,263,244,206],
      g: [0,136,254,351,466,648,915,1234,1573,1913,2256,2606,2969,3356,3773,4221,4692,5181,5685,6200,6716,7222,7704,8151,8550,8893,9179,9409,9587,9723,9829,9917,10000],
      y: [1961,2022,2143,2348,2600,2811,2914,2926,2885,2814,2719,2607,2479,2331,2165,1991,1819,1658,1519,1408,1330,1289,1280,1298,1331,1368,1395,1406,1397,1370,1332,1289,1252] },
    { v: 2.2, L: 1.76, be: 0.552, xb: 0.5113, tp: 32, tg: 1, kd: 0.015, h: [0.9022, -0.0204, -0.0063, -0.0023, -0.0028],
      st: [218,128,50,14,5,2,0,0,0,0,0,0,0,0,-1,0,1,-2,-9,-24,-45,-67,-89,-113,-139,-167,-199,-237,-285,-345,-418,-506,-603],
      sp: [-603,-668,-700,-699,-677,-646,-610,-573,-535,-495,-452,-406,-358,-308,-258,-210,-164,-120,-79,-41,-6,27,56,81,106,134,168,212,263,302,308,276,218],
      g: [0,139,239,341,511,770,1084,1420,1761,2099,2432,2767,3121,3502,3911,4346,4803,5275,5756,6243,6733,7214,7673,8097,8476,8805,9082,9310,9493,9643,9772,9889,10000],
      y: [1935,1987,2182,2499,2811,2996,3061,3045,2981,2893,2799,2692,2559,2399,2221,2036,1855,1693,1557,1455,1390,1365,1373,1404,1446,1484,1506,1503,1474,1425,1367,1307,1256] },
    { v: 2.8, L: 1.98, be: 0.39, xb: 0.3679, tp: 30, tg: 0.8, kd: 0.012, h: [0.895, 0.0131, -0.0107, -0.0056, 0.0056],
      st: [-24,-14,2,14,17,13,7,4,1,-1,-4,-6,-7,-7,-7,-11,-19,-32,-50,-71,-97,-126,-159,-194,-232,-270,-306,-339,-369,-399,-433,-471,-513],
      sp: [-513,-587,-656,-704,-742,-777,-808,-831,-842,-838,-818,-784,-735,-676,-611,-542,-469,-390,-307,-222,-143,-78,-33,-3,20,42,65,81,81,57,19,-13,-24],
      g: [0,142,355,666,965,1159,1304,1467,1684,1963,2288,2645,3021,3411,3810,4217,4630,5055,5499,5976,6495,7031,7549,8016,8418,8774,9086,9341,9550,9740,9893,9978,10000],
      y: [1948,1958,1912,1805,1759,1870,2094,2365,2625,2832,2975,3048,3042,2959,2806,2601,2368,2145,1961,1811,1689,1584,1500,1461,1459,1481,1503,1498,1466,1423,1365,1279,1192] },
    { v: 3.7, L: 2.5, be: 0.335, xb: 0.3942, tp: 32, tg: 0.8, kd: 0.013, h: [0.8876, 0.0119, -0.0169, -0.0021, 0.004],
      st: [77,51,26,6,-3,-4,0,3,3,0,-4,-7,-9,-12,-15,-20,-27,-39,-55,-75,-100,-129,-161,-195,-230,-263,-298,-333,-370,-411,-457,-511,-572],
      sp: [-572,-683,-748,-788,-831,-876,-918,-945,-955,-950,-928,-889,-834,-767,-693,-613,-529,-441,-354,-271,-192,-122,-62,-15,22,49,65,74,84,106,129,119,77],
      g: [0,199,425,627,782,944,1142,1380,1663,1988,2347,2728,3118,3512,3906,4301,4702,5127,5584,6065,6559,7054,7534,7984,8404,8787,9124,9407,9630,9787,9885,9949,10000],
      y: [1954,1955,1969,2053,2241,2480,2738,3008,3268,3485,3641,3719,3709,3614,3446,3216,2934,2611,2285,2006,1796,1660,1594,1585,1623,1687,1746,1770,1735,1628,1471,1316,1202] },
    { v: 4.6, L: 2.95, be: 0.29, xb: 0.4012, tp: 34, tg: 0.8, kd: 0.014, h: [0.8845, 0.0082, -0.0219, -0.0016, 0.0016],
      st: [92,68,44,23,8,1,-1,0,0,-1,-4,-8,-10,-13,-15,-20,-28,-41,-58,-80,-105,-133,-162,-193,-223,-253,-284,-316,-352,-392,-438,-491,-553],
      sp: [-553,-718,-822,-861,-896,-940,-986,-1016,-1028,-1021,-998,-957,-896,-824,-745,-660,-569,-474,-381,-293,-210,-135,-70,-17,25,57,75,82,90,112,142,138,92],
      g: [0,199,375,523,688,890,1132,1405,1715,2064,2441,2832,3224,3615,4002,4384,4771,5182,5622,6087,6566,7048,7521,7969,8385,8767,9104,9392,9626,9793,9888,9950,10000],
      y: [1975,1993,2141,2427,2744,3034,3296,3567,3827,4033,4171,4232,4205,4096,3916,3676,3366,2995,2611,2266,1999,1826,1749,1753,1812,1899,1981,2017,1975,1821,1577,1351,1213] },
    { v: 5.6, L: 3.36, be: 0.262, xb: 0.4044, tp: 36, tg: 0.8, kd: 0.015, h: [0.8842, 0.0045, -0.025, -0.0042, 0.0022],
      st: [64,44,26,12,2,-4,-4,-3,-1,-1,-3,-8,-14,-21,-29,-38,-49,-62,-78,-97,-120,-144,-170,-197,-225,-256,-288,-323,-362,-406,-456,-514,-579],
      sp: [-579,-749,-837,-882,-928,-980,-1028,-1058,-1068,-1061,-1039,-996,-932,-857,-775,-687,-592,-493,-396,-304,-218,-140,-72,-18,24,56,76,83,91,111,137,121,64],
      g: [0,189,343,494,679,908,1169,1459,1781,2137,2520,2910,3299,3682,4060,4433,4807,5204,5632,6081,6545,7015,7476,7914,8321,8697,9032,9322,9570,9758,9873,9947,10000],
      y: [1985,2068,2361,2756,3120,3408,3669,3944,4192,4378,4490,4534,4505,4397,4217,3965,3639,3234,2802,2419,2122,1937,1866,1890,1974,2082,2172,2201,2144,1963,1660,1372,1195] },
  ];
  const AN = 32, GA = { L: 1, be: 0.6, xb: 0.4, tp: 0, tg: 1, kd: 0 }, GAD = Object.keys(GA); let gI = 0, gF = 0;
  function adimSec(v) { let i = 0; while (i < ADIM.length - 2 && v > ADIM[i + 1].v) i++; const a = ADIM[i], b = ADIM[i + 1]; gI = i; gF = kis((v - a.v) / (b.v - a.v), 0, 1); for (const e of GAD) GA[e] = a[e] + (b[e] - a[e]) * gF; }
  const oku = (ad, u) => { const q = kis(u, 0, 1) * AN, j = min(AN - 1, floor(q)), r = q - j, a = ADIM[gI][ad], b = ADIM[gI + 1][ad], x = a[j] + (a[j + 1] - a[j]) * r; return x + (b[j] + (b[j + 1] - b[j]) * r - x) * gF; };

  // ================= Tip ölçüleri =================
  const tipler = [];
  function tipi(no) {
    if (tipler[no]) return tipler[no]; const v = Model.veri.tip[no], J = new Float64Array(NK * 3); v.J.forEach((p, i) => { J[i * 3] = p[0]; J[i * 3 + 1] = p[1]; J[i * 3 + 2] = p[2]; });
    const kb = v.boy, d = (a, b) => [J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2]], uz = a => hypot(...a), t = { no, J, v, kb, s: v.s, C: { kol: [], on: [], ont: [], el: [], uy: [], ba: [] }, AX: [] };
    for (let y = 0; y < 2; y++) {
      const u = d(KOL[y], ON[y]), f = d(ON[y], EL[y]), h = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
      t.C.kol.push(cerceve(...u, ...h)); t.C.on.push(cerceve(...f, ...h)); t.C.ont.push(cerceve(...f, 0, 0, 1)); t.C.el.push(cerceve(...f, 0, 0, 1)); const c = t.C.el[y]; t.AX.push(Float64Array.of(-c[3], -c[4], -c[5]));
      const a = d(UYL[y], BAL[y]), b = d(BAL[y], AYA[y]); t.C.uy.push(cerceve(...a, 1, 0, 0)); t.C.ba.push(cerceve(...b, 1, 0, 0)); if (!y) { t.Lk1 = uz(u); t.Lk2 = uz(f); t.Lb1 = uz(a); t.Lb2 = uz(b); }
    }
    t.L1 = t.Lk1 / kb; t.L2 = t.Lk2 / kb; t.omx = J[18] / kb; t.omy = J[19] / kb; t.omz = J[20] / kb; t.uyY = J[UYL[0] * 3 + 1]; t.uyX = J[UYL[0] * 3]; t.ha = J[AYA[0] * 3 + 1]; t.zb = J[PAR[0] * 3 + 2] - J[AYA[0] * 3 + 2]; t.zh = -0.052 * v.s;
    // avuç: sap tutulan yer
    t.es = uz(d(EL[0], P1[0])) / 0.0930; t.AV = [0, 1].map(y => { const c = t.C.el[y], sg = y ? -1 : 1; return Float64Array.of(...[0, 1, 2].map(e => J[EL[y] * 3 + e] + (c[e] * 0.066 + c[6 + e] * 0.0245 * sg) * t.es)); });
    t.SIL = Float64Array.of(...v.sil);
    if (v.hal) {
      t.HU = v.hal; t.uzun = v.hal[0][1] < 0.30; t.HL1 = []; t.HL2 = []; t.HC1 = []; t.HC2 = []; t.HA = [];
      for (let k = 0; k < 8; k++) { const a = d(HE + k, HF + k), f = v.J[HF + k], u = v.hal[k], b = [u[0] - f[0], u[1] - f[1], u[2] - f[2]], an = k * PI / 4, tx = cos(an), tz = -sin(an); t.HL1.push(uz(a)); t.HL2.push(uz(b)); t.HC1.push(cerceve(...a, tx, 0, tz)); t.HC2.push(uz(b) > 0.03 ? cerceve(...b, tx, 0, tz) : cerceve(0, -1, 0, tx, 0, tz)); t.HA.push([sin(an), cos(an)]); }
    }
    // at kuyruğu: yer, sarkma yönü, boy · gözlerin yeri · alın bandının başa göre yeri (karakter.js ölçer)
    if (v.kuyruk) { const q = v.kuyruk, bs = v.bas * v.s; t.KUY = [q[0] * bs, J[13] + (q[1] - 1.590) * bs, J[14] + (q[2] + 0.004) * bs]; const l = hypot(0.21, 0.075); t.KUD = [0, -0.21 / l, -0.075 / l]; t.KUL = 0.20; t.KUC = cerceve(...t.KUD, 1, 0, 0); }
    { const bs = v.bas * v.s; t.GOZ = [0.0318 * bs, J[13] + 0.1055 * bs, J[14] + 0.0745 * bs]; } t.by = 0.2; t.bz = 0.12;
    return (tipler[no] = t);
  }

  // ================= Kişi =================
  function kur(no) {
    const t = tipi(no), k = { t, R: new Float64Array(NK * 9), P: Float64Array.from(t.J), X: new Float32Array(NX), XS: new Float32Array(NX), XY: new Float32Array(NX), is: dur, t0: random() * 60, gec: 1, gecSure: 0.3, zaman: random() * 9, faz: random(), kos: 0, guc: 0, v: 0, vx: 0, vz: 0, yaw: 0, wx: 0, wy: 0, wz: 0, ilk: true, yurur: false, donme: 0, pelY: t.uyY, kYon: 0,
      // oyundan gelen durum (…H: hedef) ve yumuşatılmış hâli
      yerde: true, havaT: 0, don: false, egH: 0, eg: 0, kosH: 0, kosK: 0, yanH: 0, yan: 0, pitch: 0, durH: 0, dur: 0, dusH: 0, dus: 0,
      F: [0, 1].map(() => ({ bx: 0, bz: 0, yon: 0, kip: 0, u: 0, ox: 0, oy: 0, oz: 0, eg: 0, eg0: 0, y0: 0, ax: 0, ay: 0, az: 0, lx: 0, lz: 0, sure: 0.3, tEg: 0, gy: 0, gy0: 0, gy1: null, son: 0, f0: 0, u0: 0, t0: 0, yon0: 0, ters: 0, bs: 0, iner: 0, kay: 0, px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0 })), ters: 0, yg: 0, vg: 0, vh: 0, en: 0, egim: 0, cik: 1, H: new Float64Array(6), bakH: 0, bakX: 0, bakT: 0, kirp: 0, kirpT: random() * 4, gozX: 0, gozY: 0, HP: t.HU ? new Float64Array(16 * 3) : null, HV: t.HU ? new Float64Array(16 * 3) : null, halIlk: true, EP: t.KUY ? new Float64Array(3) : null, EV: t.KUY ? new Float64Array(3) : null, ekIlk: true };
    for (let i = 0; i < NK; i++) k.R[i * 9] = k.R[i * 9 + 4] = k.R[i * 9 + 8] = 1; dur(k.X, 0, k); return k;
  }
  // Ayak bileğinin yeri: taban yerde, eg eğimiyle (artı: topuk kalkık, eksi: burun kalkık) → abF ileri, abY yukarı (parmak köküne göre)
  let abF = 0, abY = 0;
  function bilekAt(t, eg) { const c = cos(eg), s = sin(eg); if (eg >= 0) { abF = t.ha * s - t.zb * c; abY = t.ha * c + t.zb * s; } else { abF = t.zh - t.zb + t.ha * s - t.zh * c; abY = t.ha * c + t.zh * s; } }

  // ================= Adımlar =================
  // Adım evresi alınan YOLLA ilerler (zamanla değil): gövde yavaşlarsa bacak da yavaşlar, ayak geride kalmaz, topallama olmaz.
  // Basan ayak yerinden kımıldamaz; havadaki ayak, gövdenin o an nerede olacağına göre yerini bulur.
  // Yana giderken leğen ve bacaklar gidilen yöne döner (kYon), geri giderken adım tersine oynar (ters).
  // mx, mz: bu karede alınan yol. Yükseklikler dünyaya göre tutulur (merdiven), en sonda kişinin ayağına göre yazılır.
  const HAVA = 0.05;      // yerden kesildikten bu kadar sonra (sn) havada sayılır
  let bx_ = 0, by_ = 0, bz_ = 0, bt_ = 0, be_ = 0;
  // basan ayak: topuktan parmak ucuna yuvarlanır; pg gövdenin ayağın üstünden ne kadar geçtiği
  function basan(t, F, pg, yan) {
    const be = GA.be, T = GA.tp * D2 * yum(be - 0.13 * GA.tg, be + 0.01, pg) * (1 - 0.5 * yan); let eg = -oku('st', pg / be) * 0.1 * D2 * (1 - 0.4 * yan); if (eg < 0) eg *= 1 - 0.8 * F.bs; if (F.iner) eg += F.iner * 0.34 * (1 - yum(0, 0.17, pg)); bilekAt(t, eg);
    const ile = abF + 0.062 * t.kb * (1 - cos(T)); bx_ = F.bx + sin(F.yon) * ile; bz_ = F.bz + cos(F.yon) * ile; by_ = F.gy + abY + 0.062 * t.kb * sin(T); be_ = eg; bt_ = eg > 0 ? T : eg;
  }
  // merdivende topukla parmak ucu aynı basamağa sığsın diye basılacak yer z boyunca ne kadar kaymalı (önce: az önceki kayma, karar değişmesin)
  function basamakKay(x, z, y, yuk, kb, once) {      // yuk: 1 yüzü yukarı, 0 yüzü aşağı
    const u = Okul.basamakNo(x, z, y); if (u < 0.02 || u > 11.98) return 0; const D = Okul.BASAMAK[1], f = u - floor(u), lo = kar(0.03, 0.14, yuk) * kb / D, hi = 1 - kar(0.20, 0.09, yuk) * kb / D; if (f >= lo && f <= hi) return 0;
    const geri = f > hi ? f - hi : f + 1 - hi, ileri = f > hi ? 1 + lo - f : lo - f; return (once < 0 ? ileri : once > 0 ? -geri : geri < ileri ? -geri : ileri) * -D;      // yukarısı -z yönünde
  }
  // merdivende havadaki ayağın yolu: kalktığı yerden basacağı yere, aradaki bütün basamak kenarlarının üstünden geçen en alçak çizgi (gs: yolun ne kadarı alındı)
  const YN = 16, YL = new Float64Array(YN + 1);
  function kenarUstu(F, x1, z1, gs, dx, dz, y) {
    YL[0] = F.gy0; YL[YN] = F.gy; for (let i = 1; i < YN; i++) { const q = i / YN, x = F.ox + (x1 - F.ox) * q, z = F.oz + (z1 - F.oz) * q; YL[i] = max(Okul.basamakY(x - dx * 0.08, z - dz * 0.08, y), Okul.basamakY(x + dx * 0.15, z + dz * 0.15, y)); }
    const s = gs * YN; let en = -9; for (let i = 0; i <= s && i <= YN; i++) for (let j = max(i + 1, Math.ceil(s)); j <= YN; j++) en = max(en, YL[i] + (YL[j] - YL[i]) * (s - i) / (j - i)); return en < -8 ? F.gy : en;
  }
  function adimlar(k, dt, mx, mz, basti) {
    const t = k.t, kb = t.kb, X = k.X, s0 = sin(k.yaw), c0 = cos(k.yaw), v = k.v, r = k.kos = yum(2.3, 3.4, v) * (1 - 0.8 * k.eg), hizli = k.havaT < HAVA && !k.don && !k.dusH && min(v, 1.5 * k.vh) > (k.yurur ? 0.22 : 0.36); k.guc = yum(0.15, 1.35, v);
    const vx = v > 0.05 ? k.vx / v : s0, vz = v > 0.05 ? k.vz / v : c0, ile = vx * s0 + vz * c0, yn0 = vx * c0 - vz * s0, ters = k.ters = ile < (k.ters ? -0.12 : -0.34) ? 1 : 0, ge = ters ? -1 : 1; k.kYon = yak(k.kYon, hizli ? kis(atan2(yn0 * ge, ile * ge) * 0.62, -0.80, 0.80) : 0, 0.11, dt);
    const ky = k.yaw + k.kYon, cy = cos(ky), sy = sin(ky), yan = yum(0.5, 0.95, abs(vx * cy - vz * sy)), dx = ters ? -vx : vx, dz = ters ? -vz : vz, mer = yum(0.08, 0.24, k.egim), D = Okul.BASAMAK[0] / max(0.15, k.egim);
    { const f = abs(v - k.vg); k.vg += (v - k.vg) * (1 - exp(-dt / (f > 0.35 * v + 0.2 ? 0.07 : 0.28))); } adimSec(k.vg / sqrt(kb)); if (!k.cik) GA.be *= 1 - 0.40 * mer; /* basamak inerken ayak yerde daha az kalır */ { const a = ADIM[gI].h, b = ADIM[gI + 1].h, H = k.H, q = k.yurur ? 1 - exp(-dt / 0.05) : 1; for (let i = 0; i < 5; i++) H[i] += (a[i] + (b[i] - a[i]) * gF - H[i]) * q; }
    const ol = kb * (1 - 0.38 * yan) * (ters ? 0.82 : 1) * (1 - 0.20 * k.eg), L0 = GA.L * ol, L = kar(L0, 2 * D * max(1, Math.round(0.35 * L0 / D)), mer), be = GA.be, xb = kar(GA.xb * ol, L * be * (k.cik ? 0.5 : 0.42), max(yan, (k.cik ? 0.6 : 1) * mer)), F0 = k.F[0], F1 = k.F[1]; let ilk = -1;
    if (hizli && !k.yurur) {      // ilk adım: öndeki ayak basar, ötekisi kalkar
      const o0 = (F0.bx - k.wx) * dx + (F0.bz - k.wz) * dz, o1 = (F1.bx - k.wx) * dx + (F1.bz - k.wz) * dz, i = F0.kip === 2 && F1.kip !== 2 ? 1 : F1.kip === 2 && F0.kip !== 2 ? 0 : (o0 >= o1) !== !!ters ? 0 : 1;
      k.faz = kesir(kis((xb - (i ? o1 : o0)) / L, max(0.02, be - 0.47), min(be - 0.03, 0.46)) - i * 0.5); ilk = 1 - i;
    }
    if (!hizli && k.yurur) for (const F of k.F) if (F.kip === 1) { F.kip = 2; F.u = 0; F.sure = 0.22; F.eg0 = F.eg; }
    k.yurur = hizli; k.yg += ((hizli ? 1 : 0) - k.yg) * (1 - exp(-dt / 0.10)); if (hizli) k.faz = kesir(k.faz + kis((mx * dx + mz * dz) / L, -0.24, 0.24));
    for (let i = 0; i < 2; i++) {
      const F = k.F[i], O2 = k.F[1 - i], sg = i ? -1 : 1, o = AY[i]; let ax, ay, az;
      if (hizli) {
        const ph = kesir(k.faz + i * 0.5), kalk = pg => {
          // tam kalkış anındaki duruş (kare o anı kaçırsa da): bacak bir an bile gerilmez
          const tam = pg !== undefined && (ters ? ph > 0.8 : ph >= be && ph < be + 0.2); F.kip = 1; F.f0 = tam ? (ters ? 1 : be) : ph; F.ox = F.px; F.oy = F.py; F.oz = F.pz; F.eg0 = F.eg; F.t0 = F.tEg;
          if (tam) { basan(t, F, kis(ters ? pg + 1 - ph : pg - ph + be, -0.1, be + 0.05), yan); F.ox = bx_; F.oy = by_; F.oz = bz_; F.eg0 = be_; F.t0 = bt_; } F.u0 = kis((F.f0 - be) / (1 - be), 0, 1); F.yon0 = F.yon; F.gy0 = F.gy; F.gy1 = null; F.ters = ters; F.kay = 0; F.son = ph;
        };
        if (F.kip === 2) { if (ph >= be || i === ilk) kalk(); else F.kip = 0; } else if (i === ilk) kalk();
        if (F.kip === 0) { const pg = (xb - (F.bx - k.wx) * dx - (F.bz - k.wz) * dz) / L; if ((ters ? ph > be + 0.07 : ph >= be && ph < 0.93) || (!ters && pg > be + 0.07 && ph > 0.3 && ph < 0.93 && O2.kip === 0) || (ters && pg < -0.10 && O2.kip === 0) || pg > 1 || pg < -0.6) kalk(pg); } else if (F.ters !== ters) kalk();
        if (F.kip === 1) {
          // havadaki ayak: kalktığı yerden, gövdenin ineceği andaki yerine göre bulunan noktaya
          const bitti = ters ? ph < be || ph > F.f0 + 0.3 : F.son > 0.5 && ph < 0.5, kal = bitti ? 0 : ters ? ph - be : 1 - ph, dn = kis(k.donme * kal * L / max(v, 0.4), -0.8, 0.8), s1 = sin(dn * 0.5), c1 = cos(dn * 0.5), s2 = sin(dn), c2 = cos(dn), git = ters ? -kal * L : kal * L, bas = xb - (bitti ? L * ph : ters ? L * be : 0), yn = (0.060 - 0.026 * r + 0.030 * k.eg) * kb * sg, fy = ky + dn;
          let bx = k.wx + (dx * c1 + dz * s1) * git + (dx * c2 + dz * s2) * bas + cos(fy) * yn, bz = k.wz + (dz * c1 - dx * s1) * git + (dz * c2 - dx * s2) * bas - sin(fy) * yn; { const q = basamakKay(bx, bz, k.wy, 0.5 - 0.5 * cos(fy), kb, F.kay); if (abs(q) > 0.02) F.kay = q; bz += q; }
          const ly = fy + sg * 0.10 * (1 - 0.6 * r), hg = Okul.basamakY(bx, bz, k.wy);
          F.gy = F.gy1 === null ? hg : F.gy + (hg - F.gy) * (1 - exp(-dt / 0.045)); F.gy1 = hg; F.bx = bx; F.bz = bz;
          if (bitti) { F.kip = 0; F.yon = ly; F.gy = hg; F.bs = yum(0.04, 0.13, abs(F.gy - F.gy0)); F.iner = yum(0.04, 0.13, F.gy0 - F.gy); if (basti) basti(bx, bz, 1); }
          else {
            const p = kis(ters ? (F.f0 - ph) / max(0.02, F.f0 - be) : (ph - F.f0) / max(0.02, 1 - F.f0), 0, 1), uc = ters ? F.u0 * (1 - p) : F.u0 + (1 - F.u0) * p, ue = ters ? 0 : 1, g0 = oku('g', F.u0), gs = kis((oku('g', uc) - g0) / (ue * 1e4 - g0 || 1), 0, 1), dy = F.gy - F.gy0, bsn = yum(0.04, 0.13, abs(dy)), inn = yum(0.04, 0.13, -dy), up = dy > 0, dus = (1 - 0.72 * mer) * (1 - 0.30 * k.eg), yl = u => t.ha + (oku('y', u) * 1e-4 * kb - t.ha) * dus; let e1 = -oku(ters ? 'sp' : 'st', 0) * 0.1 * D2; if (e1 < 0) e1 *= 1 - 0.8 * bsn; e1 += inn * 0.34;
            bilekAt(t, e1); const ex = bx + sin(ly) * abF, ez = bz + cos(ly) * abF, dis = (0.018 + 0.016 * r + 0.02 * k.eg) * kb * sin(PI * p) * sg; ax = F.ox + (ex - F.ox) * gs + cy * dis; az = F.oz + (ez - F.oz) * gs - sy * dis;
            F.eg = -oku('sp', uc) * 0.1 * D2 + (F.eg0 + oku('sp', F.u0) * 0.1 * D2) * (1 - yum(0, 0.5, p)); if (F.eg < 0) F.eg *= 1 - bsn * yum(0.4, 0.9, p) * 0.8; F.eg += inn * 0.34 * yum(0.4, 0.95, p);
            if (!up && mer > 0) F.eg *= 1 - 0.45 * mer * yum(0, 0.25, p); const yd = F.gy0 + dy * (up ? yum(0, 0.66, p) : yum(0.28, 1, p)), yr = (abs(dy) > 0.1 && mer > 0.02 ? kar(yd, kenarUstu(F, bx, bz, gs, ters ? -dx : dx, ters ? -dz : dz, k.wy), yum(0.02, 0.5, mer)) : yd) + abs(dy) * (up ? 0.03 : 0.08) * sin(PI * p), c0_ = F.oy - F.gy0 - yl(F.u0), c9 = abY - yl(ue), alt = t.ha * cos(F.eg) + (F.eg > 0 ? t.zb : t.zh) * sin(F.eg);
            ay = yr + max(alt + 0.010 * sin(PI * p), yl(uc) + c0_ * (1 - yum(0, 0.55, p)) + c9 * yum(0.4, 1, p)); F.tEg = kar(F.t0, F.eg > 0 ? F.eg * 0.5 : F.eg, yum(0, 0.35, p)); F.yon = F.yon0 + acf(ly - F.yon0) * yum(0.05, 0.95, p); F.u = p;
          }
        }
        if (F.kip === 0) {
          const pg = (xb - (F.bx - k.wx) * dx - (F.bz - k.wz) * dz) / L, da = acf(ky - F.yon); if (abs(da) > 0.65) F.yon += da - (da > 0 ? 0.65 : -0.65);
          basan(t, F, pg, yan); ax = bx_; ay = by_; az = bz_; F.eg = be_; F.tEg = bt_;
        }
        F.son = ph;
      } else {
        // ayakta: ayak yerinde durur; yeri değişince küçük adım atar · havada: gövdeyle birlikte gider
        const ex = X[o] * kb, ez = X[o + 1] * kb, hd = k.yaw + X[o + 2], bx = k.wx + c0 * ex + s0 * ez + sin(hd) * t.zb, bz = k.wz - s0 * ex + c0 * ez + cos(hd) * t.zb, eg = X[o + 4], srb = X[SER + i] > 0.5; F.bs = 0;
        if (srb) { F.kip = 0; F.bx = bx; F.bz = bz; F.yon = hd; F.gy = k.wy; F.eg += (eg - F.eg) * min(1, dt * 14); ax = bx - sin(hd) * t.zb; az = bz - cos(hd) * t.zb; ay = k.wy + max(t.ha, t.ha * cos(F.eg) + t.zb * sin(F.eg)) + X[o + 3] * kb; F.tEg = F.eg * (F.eg > 1.5 ? 1 : 0.6); }
        else {
          const hg = F.kip === 0 && hypot(bx - F.bx, bz - F.bz) < 0.075 ? F.gy : Okul.basamakY(bx, bz, k.wy);
          if (F.kip === 0) { const hata = hypot(bx - F.bx, bz - F.bz), da = abs(acf(hd - F.yon)); if (hata > 1.6) { F.bx = bx; F.bz = bz; F.yon = hd; F.gy = hg; } else if ((hata > 0.075 || da > 0.36) && !(O2.kip === 2 && O2.u < (hata > 0.42 ? 0.2 : 0.55))) { F.kip = 2; F.u = 0; F.sure = 0.21 + min(0.12, hata * 0.25); F.eg0 = F.eg; } }
          if (F.kip === 2) {
            if (F.u === 0) { F.ox = F.px; F.oz = F.pz; F.oy = F.py; F.yon0 = F.yon; F.t0 = F.tEg; } F.u = min(1, F.u + dt / F.sure); const u = F.u, s = yum(0, 1, u); bilekAt(t, eg); const hx = bx + sin(hd) * abF, hz = bz + cos(hd) * abF, uz = hypot(hx - F.ox, hz - F.oz);
            ax = kar(F.ox, hx, s); az = kar(F.oz, hz, s); F.eg = kar(F.eg0, eg, s) + sin(PI * u) * 0.30 * (1 - u * 0.8); ay = kar(F.oy, hg + abY, s) + sin(PI * u) * (0.035 + min(0.07, uz * 0.22)) * kb; F.yon = F.yon0 + acf(hd - F.yon0) * s; F.tEg = kar(F.t0, F.eg * 0.5, s);
            if (u >= 1) { F.kip = 0; F.bx = bx; F.bz = bz; F.yon = hd; F.gy = hg; if (basti && uz > 0.10) basti(bx, bz, 0.3); }
          } else { F.eg += (eg - F.eg) * min(1, dt * 9); bilekAt(t, F.eg); ax = F.bx + sin(F.yon) * abF; az = F.bz + cos(F.yon) * abF; ay = F.gy + abY; F.tEg += -F.tEg * min(1, dt * 10); }
        }
      }
      // beklenmedik sıçrama olursa ayak ışınlanmaz, kısa sürede yerine akar
      const ex = ax - F.px, ey = ay - F.py, ez = az - F.pz, e = exp(-dt / 0.06); F.rx *= e; F.ry *= e; F.rz *= e; if (hypot(ex, ey, ez) > (3.4 + 3.3 * v) * dt + 0.015) { F.rx -= ex; F.ry -= ey; F.rz -= ez; const q = hypot(F.rx, F.ry, F.rz); if (q > 0.9) { F.rx *= 0.9 / q; F.ry *= 0.9 / q; F.rz *= 0.9 / q; } }
      F.px = ax; F.py = ay; F.pz = az; F.ax = ax + F.rx; F.ay = max(ay + F.ry - k.wy, F.kip || k.havaT >= HAVA ? -9 : ay - k.wy - 0.02); F.az = az + F.rz;
    }
  }

  // ================= Kemik zinciri =================
  const TA = new Float64Array(9);
  function cocuk(k, c, a) { const J = k.t.J, R = k.R, P = k.P, i = a * 9, x = J[c * 3] - J[a * 3], y = J[c * 3 + 1] - J[a * 3 + 1], z = J[c * 3 + 2] - J[a * 3 + 2]; P[c * 3] = P[a * 3] + R[i] * x + R[i + 1] * y + R[i + 2] * z; P[c * 3 + 1] = P[a * 3 + 1] + R[i + 3] * x + R[i + 4] * y + R[i + 5] * z; P[c * 3 + 2] = P[a * 3 + 2] + R[i + 6] * x + R[i + 7] * y + R[i + 8] * z; }
  function kop(k, c, a) { const R = k.R; for (let e = 0; e < 9; e++) R[c * 9 + e] = R[a * 9 + e]; }
  // a kemiğinin (bağlama uzayındaki) bir noktası şimdi nerede?
  function nokta(k, a, x, y, z, o, i = 0) { const J = k.t.J, R = k.R, P = k.P, q = a * 9; x -= J[a * 3]; y -= J[a * 3 + 1]; z -= J[a * 3 + 2]; o[i] = P[a * 3] + R[q] * x + R[q + 1] * y + R[q + 2] * z; o[i + 1] = P[a * 3 + 1] + R[q + 3] * x + R[q + 4] * y + R[q + 5] * z; o[i + 2] = P[a * 3 + 2] + R[q + 6] * x + R[q + 7] * y + R[q + 8] * z; }

  // ---------- Bacak ----------
  function bacak(k, i, ax, ay, az, yon, eg, teg, splay) {
    const t = k.t, P = k.P, R = k.R, u = UYL[i], sg = i ? -1 : 1; cocuk(k, u, KALCA); const hx = P[u * 3], hy = P[u * 3 + 1], hz = P[u * 3 + 2], a = t.Lb1, b = t.Lb2; let nx = ax - hx, ny = ay - hy, nz = az - hz, d = sqrt(nx * nx + ny * ny + nz * nz) || 1e-6; nx /= d; ny /= d; nz /= d; d = kis(d, abs(a - b) + 0.05, (a + b) * 0.9992);
    // diz ileri bakar: ayak yönü ile kalça yönünün ortası
    const py = atan2(R[2], R[8]), ya = py + acf(yon - py) * 0.6 + sg * splay; let mx = sin(ya), mz = cos(ya), q = mx * nx + mz * nz, my = yum(-0.62, -0.30, ny) * (q > 0 ? 0.6 : 1.1) * kis(q * 4, -1, 1); q += my * ny; mx -= nx * q; my -= ny * q; mz -= nz * q; q = 1 / (sqrt(mx * mx + my * my + mz * mz) || 1e-6); mx *= q; my *= q; mz *= q;
    const x = (a * a + d * d - b * b) / (2 * d), h = sqrt(max(0, a * a - x * x)), kx = hx + nx * x + mx * h, ky = hy + ny * x + my * h, kz = hz + nz * x + mz * h, ex = hx + nx * d, ey = hy + ny * d, ez = hz + nz * d, bx = my * nz - mz * ny, by = mz * nx - mx * nz, bz = mx * ny - my * nx, g = BAL[i], f = AYA[i], p = PAR[i];
    yonla(R, u * 9, t.C.uy[i], kx - hx, ky - hy, kz - hz, bx, by, bz); P[g * 3] = kx; P[g * 3 + 1] = ky; P[g * 3 + 2] = kz; yonla(R, g * 9, t.C.ba[i], ex - kx, ey - ky, ez - kz, bx, by, bz);
    P[f * 3] = ex; P[f * 3 + 1] = ey; P[f * 3 + 2] = ez; euler(R, f * 9, yon, eg, 0); cocuk(k, p, f); euler(R, p * 9, yon, teg, 0);
  }
  // ---------- Kol ----------
  function kolCoz(k, y, wx, wy, wz, X) {
    const t = k.t, P = k.P, R = k.R, o = KO[y], sg = y ? -1 : 1, kp = KOPRU[y], kl = KOL[y], on = ON[y], e = EL[y], G = GOGUS * 9; cocuk(k, kp, GOGUS); kop(k, kp, GOGUS); cocuk(k, kl, kp);
    // köprücük: kol kalkınca omuz da kalkar, öne uzanınca öne gelir
    let sx = P[kl * 3], sy = P[kl * 3 + 1], sz = P[kl * 3 + 2], nx = wx - sx, ny = wy - sy, nz = wz - sz, d = sqrt(nx * nx + ny * ny + nz * nz) || 1e-6; const yu = (R[G + 1] * nx + R[G + 4] * ny + R[G + 7] * nz) / d, il = (R[G + 2] * nx + R[G + 5] * ny + R[G + 8] * nz) / d, uz = yum(0.75, 1.0, d / (t.Lk1 + t.Lk2)), kal = yum(-0.35, 1, yu) * 0.38 - yum(0.35, 0.95, -yu) * 0.17 + X[o + 13], one = il * (0.06 + 0.22 * uz);
    euler(TA, 0, -sg * one, 0, sg * kal); carp(R, kp * 9, R, G, TA, 0); cocuk(k, kl, kp); sx = P[kl * 3]; sy = P[kl * 3 + 1]; sz = P[kl * 3 + 2];
    nx = wx - sx; ny = wy - sy; nz = wz - sz; d = sqrt(nx * nx + ny * ny + nz * nz) || 1e-6; nx /= d; ny /= d; nz /= d; const a = t.Lk1, b = t.Lk2; d = kis(d, abs(a - b) + 0.10, (a + b) * 0.9985);
    // dirsek nereye: arkaya, aşağı, biraz dışa (göğse göre); dirsek dönüşü eklenir
    let lx = sg * 0.42, ly = -0.72, lz = -0.55; if (yu > 0.2) { lx += sg * 0.55 * yu; ly += 0.35 * yu; lz -= 0.2 * yu; } const db = yum(0, 1, k.dur); if (db > 0) { lx = kar(lx, sg * 0.50, db); ly = kar(ly, -0.75, db); lz = kar(lz, 0.62, db); } let mx = R[G] * lx + R[G + 1] * ly + R[G + 2] * lz, my = R[G + 3] * lx + R[G + 4] * ly + R[G + 5] * lz, mz = R[G + 6] * lx + R[G + 7] * ly + R[G + 8] * lz, q = mx * nx + my * ny + mz * nz; mx -= nx * q; my -= ny * q; mz -= nz * q; q = 1 / (sqrt(mx * mx + my * my + mz * mz) || 1e-6); mx *= q; my *= q; mz *= q;
    let bx = my * nz - mz * ny, by = mz * nx - mx * nz, bz = mx * ny - my * nx; const dn = X[o + 9] * 1.6 * sg; if (dn) { const c = cos(dn), s = sin(dn); mx = mx * c - bx * s; my = my * c - by * s; mz = mz * c - bz * s; bx = my * nz - mz * ny; by = mz * nx - mx * nz; bz = mx * ny - my * nx; }
    const x = (a * a + d * d - b * b) / (2 * d), h = sqrt(max(0, a * a - x * x)), ux = (nx * x + mx * h) / a, uy = (ny * x + my * h) / a, uz2 = (nz * x + mz * h) / a, ex = sx + ux * a, ey = sy + uy * a, ez = sz + uz2 * a; wx = sx + nx * d; wy = sy + ny * d; wz = sz + nz * d; const fx = (wx - ex) / b, fy = (wy - ey) / b, fz = (wz - ez) / b;
    // omuz başı az burulur, dirsek tam burulur (kol "sarılmış şeker" gibi olmasın)
    const C = t.C.kol[y], u0 = R[G] * C[0] + R[G + 1] * C[1] + R[G + 2] * C[2], u1 = R[G + 3] * C[0] + R[G + 4] * C[1] + R[G + 5] * C[2], u2 = R[G + 6] * C[0] + R[G + 7] * C[1] + R[G + 8] * C[2], h0 = R[G] * C[3] + R[G + 1] * C[4] + R[G + 2] * C[5], h1 = R[G + 3] * C[3] + R[G + 4] * C[4] + R[G + 5] * C[5], h2 = R[G + 6] * C[3] + R[G + 7] * C[4] + R[G + 8] * C[5], c = max(-0.96, u0 * ux + u1 * uy + u2 * uz2), k0 = u1 * uz2 - u2 * uy, k1 = u2 * ux - u0 * uz2, k2 = u0 * uy - u1 * ux, v0 = k1 * h2 - k2 * h1, v1 = k2 * h0 - k0 * h2, v2 = k0 * h1 - k1 * h0, g = 1 / (1 + c), s0 = h0 + v0 + (k1 * v2 - k2 * v1) * g, s1 = h1 + v1 + (k2 * v0 - k0 * v2) * g, s2 = h2 + v2 + (k0 * v1 - k1 * v0) * g;
    yonla(R, kl * 9, C, ux, uy, uz2, s0 * 0.62 + bx * 0.38, s1 * 0.62 + by * 0.38, s2 * 0.62 + bz * 0.38); const q2 = KOLT[y]; yonla(R, q2 * 9, C, ux, uy, uz2, s0 * 0.35 + bx * 0.65, s1 * 0.35 + by * 0.65, s2 * 0.35 + bz * 0.65); P[q2 * 3] = sx; P[q2 * 3 + 1] = sy; P[q2 * 3 + 2] = sz;
    P[on * 3] = ex; P[on * 3 + 1] = ey; P[on * 3 + 2] = ez; yonla(R, on * 9, t.C.on[y], fx, fy, fz, bx, by, bz);
    // el: istenen yön (göğüs çerçevesinden yere geçerken karışır); bilek 70 dereceden çok kırılmaz
    let ax = X[o + 3], ay = X[o + 4], az = X[o + 5], tx = X[o + 6], ty = X[o + 7], tz = X[o + 8]; const ce = X[CER]; if (ce < 1) { const g0 = R[G] * ax + R[G + 1] * ay + R[G + 2] * az, g1 = R[G + 3] * ax + R[G + 4] * ay + R[G + 5] * az, g2 = R[G + 6] * ax + R[G + 7] * ay + R[G + 8] * az, q0 = R[G] * tx + R[G + 1] * ty + R[G + 2] * tz, q1 = R[G + 3] * tx + R[G + 4] * ty + R[G + 5] * tz, q3 = R[G + 6] * tx + R[G + 7] * ty + R[G + 8] * tz; ax = kar(g0, ax, ce); ay = kar(g1, ay, ce); az = kar(g2, az, ce); tx = kar(q0, tx, ce); ty = kar(q1, ty, ce); tz = kar(q3, tz, ce); }
    q = 1 / (sqrt(ax * ax + ay * ay + az * az) || 1e-6); ax *= q; ay *= q; az *= q; const ic = ax * fx + ay * fy + az * fz; if (ic < 0.40) { const w = (0.40 - ic) * 1.05; ax += fx * w; ay += fy * w; az += fz * w; }
    P[e * 3] = wx; P[e * 3 + 1] = wy; P[e * 3 + 2] = wz; const E9 = e * 9, Cl = t.C.el[y], w = ONT[y]; yonla(R, E9, Cl, ax, ay, az, tx, ty, tz); P[w * 3] = ex; P[w * 3 + 1] = ey; P[w * 3 + 2] = ez;
    yonla(R, w * 9, t.C.ont[y], fx, fy, fz, R[E9] * Cl[3] + R[E9 + 1] * Cl[4] + R[E9 + 2] * Cl[5], R[E9 + 3] * Cl[3] + R[E9 + 4] * Cl[4] + R[E9 + 5] * Cl[5], R[E9 + 6] * Cl[3] + R[E9 + 7] * Cl[4] + R[E9 + 8] * Cl[5]);
  }
  function parmaklar(k, y, yk, is, bp) {
    const e = EL[y], p = P1[y], A = k.t.AX[y], R = k.R, C = k.t.C.el[y], sg = y ? -1 : 1;
    for (let q = 0; q < 2; q++) { const c = q ? yk : is, b1 = p + q * 2, b2 = b1 + 1; cocuk(k, b1, e); eksen(TA, 0, A[0], A[1], A[2], (c * 1.45 - 0.12) * sg); carp(R, b1 * 9, R, e * 9, TA, 0); cocuk(k, b2, b1); eksen(TA, 0, A[0], A[1], A[2], (c * 1.75 - 0.10) * sg); carp(R, b2 * 9, R, b1 * 9, TA, 0); }
    const b = p + 4; cocuk(k, b, e); eksen(TA, 0, C[0] * 0.80 - C[3] * 0.60, C[1] * 0.80 - C[4] * 0.60, C[2] * 0.80 - C[5] * 0.60, sg * (bp * 0.95 - 0.10)); carp(R, b * 9, R, e * 9, TA, 0);
  }

  // ================= Etek, palto, önlük: sekiz telli kumaş halkası =================
  const TP = new Float64Array(3), TW = new Float64Array(2), TT = new Float64Array(6), TD = new Float64Array(6), TK = new Float64Array(6);
  function halka(k, dt, vx, vz, dn) {
    const t = k.t, P = k.P, R = k.R, J = t.J, H = k.HP, V = k.HV, kb = t.kb, il = k.halIlk || dt > 0.25; k.halIlk = false; const lw = 1 / (hypot(R[8], R[2]) || 1), cw = R[8] * lw, sw = R[2] * lw, m = 0.72; for (let y = 0; y < 2; y++) { const g = BAL[y] * 3, u = UYL[y] * 3, a = P[g] - P[u], b = P[g + 1] - P[u + 1], c = P[g + 2] - P[u + 2], l = 1 / (hypot(a, b, c) || 1); TD[y * 3] = a * l; TD[y * 3 + 1] = b * l; TD[y * 3 + 2] = c * l; }
    for (let q = 0; q < 8; q++) {
      const eb = HE + q, fb = HF + q, e3 = eb * 3, f3 = fb * 3, ux = t.HA[q][0], uz = t.HA[q][1], L1 = t.HL1[q]; cocuk(k, eb, KALCA); if (t.uzun) { let en = 0; for (let y = 0; y < 2; y++) { const u = UYL[y] * 3, d0 = TD[y * 3], d1 = TD[y * 3 + 1], d2 = TD[y * 3 + 2], dh = hypot(d0, d2) || 1e-6, rx = P[e3] - P[u], rz = P[e3 + 2] - P[u + 2], s = (rx * d0 + rz * d2) / dh, yn = abs(rx * d2 - rz * d0) / dh, q = (P[u + 1] + d1 / dh * s + 0.085 * kb / max(0.5, dh) - P[e3 + 1] - 0.055 * kb) * yum(0.01, 0.06, s) * (1 - yum(0.07 * kb, 0.17 * kb, yn)); if (q > en) en = q; } P[e3 + 1] += min(en, 0.12 * kb); } const ex = P[e3], ey = P[e3 + 1], ez = P[e3 + 2], f0 = J[f3], f1 = J[f3 + 1], f2 = J[f3 + 2];
      // kendi hâlinde: kalçadan aşağı sarkar
      nokta(k, KALCA, f0, f1, f2, TP); const a0 = f0 - J[e3], b0 = f2 - J[e3 + 2]; let px = kar(TP[0], ex + cw * a0 + sw * b0, m), py = kar(TP[1], ey + f1 - J[e3 + 1], m), pz = kar(TP[2], ez - sw * a0 + cw * b0, m);
      const oX = R[0] * ux + R[2] * uz, oY = R[3] * ux + R[5] * uz, oZ = R[6] * ux + R[8] * uz; let en = 0, ix = 0, iy = 0, iz = 0, L = L1;
      // kalkan bacak: kumaş uyluğun üstünden dize uzanır, artanı dizden aşağı sarkar
      for (let y = 0; y < 2; y++) {
        const w = TW[y] = kis(0.92 + 0.9 * (y ? -1 : 1) * ux, 0, 1) * (abs(uz) > 0.5 ? 1 : 0.85), g = BAL[y] * 3, i3 = y * 3; if (w < 0.03) { TW[y] = 0; continue; }
        // kumaş uyluğa dik yönde dışarıda durur: yatay uylukta üstünden geçer
        const d0 = TD[i3], d1 = TD[i3 + 1], d2 = TD[i3 + 2], od = oX * d0 + oY * d1 + oZ * d2, yt = kis(1 + d1, 0, 1); let n0 = oX - d0 * od - d0 * d1 * yt, n1 = oY - d1 * od + (1 - d1 * d1) * yt, n2 = oZ - d2 * od - d2 * d1 * yt; const nl = 0.080 * kb / (hypot(n0, n1, n2) || 1); n0 *= nl; n1 *= nl; n2 *= nl; let a = P[g] + n0 - ex, b = P[g + 1] + n1 - ey, c = P[g + 2] + n2 - ez; TK[i3] = a; TK[i3 + 1] = b; TK[i3 + 2] = c; const d = sqrt(a * a + b * b + c * c) || 1e-6; if (d >= L1) { const s = L1 / d; a = ex + a * s; b = ey + b * s; c = ez + c * s; } else { const u = min(L1 - d, 0.085 * kb), v = L1 - d - u; a += ex + d0 * u; b += ey + d1 * u - v; c += ez + d2 * u; }      // artan kumaş dizin önünü sarar, kalanı sarkar
        TT[i3] = a; TT[i3 + 1] = b; TT[i3 + 2] = c; const it = (a - px) * oX + (b - py) * oY + (c - pz) * oZ, ww = w * yum(0, 0.03, it); if (it * ww > en) { en = it * ww; ix = (a - px) * ww; iy = (b - py) * ww; iz = (c - pz) * ww; L = kar(L1, min(L1, hypot(a - ex, b - ey, c - ez)), ww); }
      }
      const i1 = q * 3; yay(H, V, i1, px + ix, py + iy, pz + iz, dt, il, vx, vz, dn, 190, 15); boyla(H, i1, ex, ey, ez, L);
      // yay geç kalsa da bacak kumaşı delmez
      for (let y = 0; y < 2; y++) { const w = TW[y]; if (!w) continue; const i3 = y * 3, a = TT[i3] - H[i1], b = TT[i3 + 1] - H[i1 + 1], c = TT[i3 + 2] - H[i1 + 2]; if (a * oX + b * oY + c * oZ > 0) { H[i1] += a * w; H[i1 + 1] += b * w; H[i1 + 2] += c * w; const vn = V[i1] * oX + V[i1 + 1] * oY + V[i1 + 2] * oZ; if (vn < 0) { V[i1] -= oX * vn; V[i1 + 1] -= oY * vn; V[i1 + 2] -= oZ * vn; } } }
      if (t.uzun) for (let y = 0; y < 2; y++) {      // diz kalkınca uzun etek dizin üstünden aşar
        const w = TW[y]; if (w < 0.2) continue; const i3 = y * 3, a = TK[i3], c = TK[i3 + 2], lh = hypot(a, c) || 1e-6, el = atan2(TK[i3 + 1], lh), yn = (a * oX + c * oZ) / lh / (hypot(oX, oZ) || 1), g = yum(-0.62, -0.30, el) * min(1, w * 1.25) * yum(0.25, 0.72, yn); if (g < 0.01) continue;
        const x = H[i1] - ex, b = H[i1 + 1] - ey, z = H[i1 + 2] - ez, wh = hypot(x, z) || 1e-6, ew = atan2(b, wh), he = min(1.15, el + 0.10); if (ew >= he) continue; const e2 = ew + (he - ew) * g, Lk = L1 + (min(L1, hypot(a, TK[i3 + 1], c) + 0.055 * kb) - L1) * g, s = Lk * cos(e2) / wh; H[i1] = ex + x * s; H[i1 + 1] = ey + Lk * sin(e2); H[i1 + 2] = ez + z * s; if (V[i1 + 1] < 0) V[i1 + 1] *= 1 - g;
      }
      if (H[i1 + 1] < 0.03) H[i1 + 1] = 0.03; const fx = H[i1], fy = H[i1 + 1], fz = H[i1 + 2], tx = R[0] * uz - R[2] * ux, ty = R[3] * uz - R[5] * ux, tz = R[6] * uz - R[8] * ux; yonla(R, eb * 9, t.HC1[q], fx - ex, fy - ey, fz - ez, tx, ty, tz); P[f3] = fx; P[f3 + 1] = fy; P[f3 + 2] = fz;
      // uç: aşağı sarkar; baldır iterse açılır
      const u = t.HU[q], L2 = t.HL2[q]; if (L2 < 0.03) { for (let e = 0; e < 9; e++) R[fb * 9 + e] = R[eb * 9 + e]; continue; }
      const r0 = hypot(u[0] - f0, u[2] - f2) * (hypot(u[0], u[2]) > hypot(f0, f2) ? 1 : -1), i2 = 24 + q * 3; TP[0] = fx + oX * r0; TP[1] = fy + u[1] - f1; TP[2] = fz + oZ * r0; baldirIt(k, TP, 0, ux, oX, oZ, kb);
      yay(H, V, i2, TP[0], TP[1], TP[2], dt, il, vx, vz, dn, 120, 11); boyla(H, i2, fx, fy, fz, L2); baldirIt(k, H, i2, ux, oX, oZ, kb); if (H[i2 + 1] < 0.02) H[i2 + 1] = 0.02; yonla(R, fb * 9, t.HC2[q], H[i2] - fx, H[i2 + 1] - fy, H[i2 + 2] - fz, tx, ty, tz);
    }
    if (t.uzun && k.yg > 0.01 && k.dus < 0.2) { SO.set(H); sar(k, k.yg); }
  }
  // o yöndeki kumaş ucu baldırın içinde kalmasın
  function baldirIt(k, H, i, ux, oX, oZ, kb) { const P = k.P; for (let y = 0; y < 2; y++) { const w = kis(0.85 + 0.9 * (y ? -1 : 1) * ux, 0, 1); if (w <= 0) continue; const a = AYA[y] * 3, g = BAL[y] * 3, hh = kis((H[i + 1] - P[a + 1]) / (P[g + 1] - P[a + 1] || 1), 0, 1), it = (kar(P[a], P[g], hh) - H[i]) * oX + (kar(P[a + 2], P[g + 2], hh) - H[i + 2]) * oZ + 0.085 * kb; if (it > 0) { H[i] += oX * it * w; H[i + 2] += oZ * it * w; } } }
  const SO = new Float64Array(48);
  // Uzun etek ve cübbe: kumaş bacağın içinden geçmez. Bacağın beş noktası (uyluk, diz, baldır, bilek, topuk) sekiz telin
  // çevrelediği kumaşın içinde kalana kadar en yakın teller dışa itilir; bacak geri dönünce kumaş kendi ağırlığıyla iner.
  const SN = new Float64Array(40);
  function sar(k, g) {
    const t = k.t, P = k.P, R = k.R, H = k.HP, V = k.HV, kb = t.kb, cx = P[0], cz = P[2], yb = P[HE * 3 + 1]; let n = 0;
    for (let y = 0; y < 2; y++) {
      const u = UYL[y] * 3, b = BAL[y] * 3, a = AYA[y] * 3, p = PAR[y] * 3; const koy = (x, h, z, r) => { SN[n++] = x; SN[n++] = h; SN[n++] = z; SN[n++] = r * kb; };
      koy(P[u] + (P[b] - P[u]) * 0.62, P[u + 1] + (P[b + 1] - P[u + 1]) * 0.62, P[u + 2] + (P[b + 2] - P[u + 2]) * 0.62, 0.105); koy(P[b], P[b + 1], P[b + 2], 0.090); koy((P[b] + P[a]) / 2, (P[b + 1] + P[a + 1]) / 2, (P[b + 2] + P[a + 2]) / 2, 0.085); koy(P[a], P[a + 1], P[a + 2], 0.080);
      koy(P[a] - (P[p] - P[a]) * 0.45, P[a + 1] - (P[p + 1] - P[a + 1]) * 0.45 - 0.02, P[a + 2] - (P[p + 2] - P[a + 2]) * 0.45, 0.060);
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < n; i += 4) for (let q = 0; q < 8; q++) {
        const A = q * 3, B = (q + 1) % 8 * 3, C = A + 24, D = B + 24, h = SN[i + 1], ym = (H[A + 1] + H[B + 1]) / 2, yh = (H[C + 1] + H[D + 1]) / 2; let u = 0, px = SN[i], pz = SN[i + 2];
        if (h >= ym) { if (yb - ym < 0.06) continue; const f = min(1.45, (yb - ym) / max(0.05, yb - h)); px = cx + (px - cx) * f; pz = cz + (pz - cz) * f; } else u = min(1, (ym - h) / max(0.05, ym - yh));
        const ax = H[A] + (H[C] - H[A]) * u, az = H[A + 2] + (H[C + 2] - H[A + 2]) * u, ex = H[B] + (H[D] - H[B]) * u - ax, ez = H[B + 2] + (H[D + 2] - H[B + 2]) * u - az, l2 = ex * ex + ez * ez; if (l2 < 1e-6) continue; const l = sqrt(l2), nx = -ez / l, nz = ex / l, s0 = ((px - ax) * ex + (pz - az) * ez) / l2;
        const d = (nx * (px - ax) + nz * (pz - az) + SN[i + 3]) * (1 - yum(0.12, 0.5, max(-s0, s0 - 1))) * g; if (d <= 0.0005) continue;
        const s = kis(s0, 0, 1), a = t.HA[q], b = t.HA[(q + 1) % 8], oa = max(0.35, a[0] * nx + a[1] * nz), ob = max(0.35, b[0] * nx + b[1] * nz), w1 = (1 - s) * (1 - u), w2 = s * (1 - u), w3 = (1 - s) * u, w4 = s * u, m = min(0.5, d / ((w1 * w1 + w3 * w3) * oa + (w2 * w2 + w4 * w4) * ob));
        H[A] += a[0] * m * w1; H[A + 2] += a[1] * m * w1; H[B] += b[0] * m * w2; H[B + 2] += b[1] * m * w2; H[C] += a[0] * m * w3; H[C + 2] += a[1] * m * w3; H[D] += b[0] * m * w4; H[D + 2] += b[1] * m * w4;
      }
      // teller uzamaz: dışa açılan uç yukarı kalkar
      for (let q = 0; q < 8; q++) {
        const e = (HE + q) * 3, f = q * 3, c = f + 24; let x = H[f] - P[e], z = H[f + 2] - P[e + 2], l = hypot(x, z), L = min(t.HL1[q], max(0.2 * kb, hypot(SO[f] - P[e], SO[f + 1] - P[e + 1], SO[f + 2] - P[e + 2]))); const M = max(L * 0.96, min(L * 0.9995, hypot(SO[f] - P[e], SO[f + 2] - P[e + 2]))); if (l > M) { x *= M / l; z *= M / l; l = M; } H[f] = P[e] + x; H[f + 2] = P[e + 2] + z; H[f + 1] = P[e + 1] + (SO[f + 1] > P[e + 1] ? 1 : -1) * sqrt(L * L - l * l);
        L = t.HL2[q]; x = H[c] - H[f]; z = H[c + 2] - H[f + 2]; l = hypot(x, z); if (l > L * 0.96) { x *= L * 0.96 / l; z *= L * 0.96 / l; l = L * 0.96; } H[c] = H[f] + x; H[c + 2] = H[f + 2] + z; H[c + 1] = max(0.02, H[f + 1] - sqrt(L * L - l * l));
      }
    }
    for (let q = 0; q < 8; q++) {
      const a = t.HA[q], ux = a[0], uz = a[1], eb = HE + q, fb = HF + q, e = eb * 3, f = q * 3, c = f + 24, tx = R[0] * uz - R[2] * ux, ty = R[3] * uz - R[5] * ux, tz = R[6] * uz - R[8] * ux;
      for (const i of [f, c]) { const v = V[i] * ux + V[i + 2] * uz, x = H[i] - SO[i], z = H[i + 2] - SO[i + 2]; if (v < 0 && x * ux + z * uz > 0.002) { V[i] -= v * ux; V[i + 2] -= v * uz; } }      // içeri dönüş hızı birikmesin
      yonla(R, eb * 9, t.HC1[q], H[f] - P[e], H[f + 1] - P[e + 1], H[f + 2] - P[e + 2], tx, ty, tz); P[fb * 3] = H[f]; P[fb * 3 + 1] = H[f + 1]; P[fb * 3 + 2] = H[f + 2]; yonla(R, fb * 9, t.HC2[q], H[c] - H[f], H[c + 1] - H[f + 1], H[c + 2] - H[f + 2], tx, ty, tz);
    }
  }
  function yay(H, V, i, x, y, z, dt, ilk, vx, vz, dn, K, C) {
    if (ilk) { H[i] = x; H[i + 1] = y; H[i + 2] = z; V[i] = V[i + 1] = V[i + 2] = 0; return; } const a = H[i], b = H[i + 2], w = dn * dt * 0.30; H[i] = a - vx * dt * 0.22 - w * b; H[i + 2] = b - vz * dt * 0.22 + w * a;
    const n = dt > 0.02 ? 2 : 1, h = dt / n, f = 1 / (1 + C * h + K * h * h); for (let q = 0; q < n; q++) { V[i] = (V[i] + (x - H[i]) * K * h) * f; V[i + 1] = (V[i + 1] + (y - H[i + 1]) * K * h) * f; V[i + 2] = (V[i + 2] + (z - H[i + 2]) * K * h) * f; H[i] += V[i] * h; H[i + 1] += V[i + 1] * h; H[i + 2] += V[i + 2] * h; }
  }
  function boyla(H, i, x, y, z, L) { const a = H[i] - x, b = H[i + 1] - y, c = H[i + 2] - z, l = L / (sqrt(a * a + b * b + c * c) || 1e-6); H[i] = x + a * l; H[i + 1] = y + b * l; H[i + 2] = z + c * l; }

  // o = A ile B'nin arası (w: B payı)
  function orta(o, i, A, a, B, b, w) {
    let yx = kar(A[a + 1], B[b + 1], w), yy = kar(A[a + 4], B[b + 4], w), yz = kar(A[a + 7], B[b + 7], w), zx = kar(A[a + 2], B[b + 2], w), zy = kar(A[a + 5], B[b + 5], w), zz = kar(A[a + 8], B[b + 8], w), l = 1 / (sqrt(yx * yx + yy * yy + yz * yz) || 1e-6); yx *= l; yy *= l; yz *= l; const n = zx * yx + zy * yy + zz * yz; zx -= yx * n; zy -= yy * n; zz -= yz * n; l = 1 / (sqrt(zx * zx + zy * zy + zz * zz) || 1e-6); zx *= l; zy *= l; zz *= l;
    o[i] = yy * zz - yz * zy; o[i + 3] = yz * zx - yx * zz; o[i + 6] = yx * zy - yy * zx; o[i + 1] = yx; o[i + 4] = yy; o[i + 7] = yz; o[i + 2] = zx; o[i + 5] = zy; o[i + 8] = zz;
  }
  // At kuyruğu: tokadan sarkan yaylı uç
  function kuyruk(k, dt, vx, vz) {
    const t = k.t, Q = t.KUY, R = k.R, P = k.P, b = BAS * 9; nokta(k, BAS, Q[0], Q[1], Q[2], P, EK * 3); const ex = P[EK * 3], ey = P[EK * 3 + 1], ez = P[EK * 3 + 2], d = t.KUD, L = t.KUL; let x = R[b] * d[0] + R[b + 1] * d[1] + R[b + 2] * d[2], y = R[b + 3] * d[0] + R[b + 4] * d[1] + R[b + 5] * d[2], z = R[b + 6] * d[0] + R[b + 7] * d[1] + R[b + 8] * d[2]; x *= 0.55; z *= 0.55; y = y * 0.55 - 0.45;
    yay(k.EP, k.EV, 0, ex + x * L, ey + y * L, ez + z * L, dt, k.ekIlk || dt > 0.25, vx * 1.5, vz * 1.5, k.donme * 1.4, 95, 7); k.ekIlk = false; boyla(k.EP, 0, ex, ey, ez, L); const e = k.EP; x = e[0] - ex; y = e[1] - ey; z = e[2] - ez;
    // başın ve sırtın içine girmez
    const ic = x * R[b + 2] + y * R[b + 5] + z * R[b + 8] + 0.055; if (ic > 0) { x -= R[b + 2] * ic; y -= R[b + 5] * ic; z -= R[b + 8] * ic; e[0] = ex + x; e[1] = ey + y; e[2] = ez + z; boyla(e, 0, ex, ey, ez, L); } yonla(R, EK * 9, t.KUC, x, y, z, R[b], R[b + 3], R[b + 6]);
  }

  // ================= Her kare (ucuz): konum, hız, adım evresi, göz =================
  function ilerle(k, wx, wy, wz, yaw, dt, basti) {
    if (k.ilk || hypot(wx - k.wx, wz - k.wz) > 2.5) {
      k.ilk = false; k.wx = wx; k.wz = wz; k.yaw = yaw; k.vx = k.vz = k.v = 0; k.halIlk = k.ekIlk = true; k.eg = k.egH; k.yan = k.yanH;
      for (let i = 0; i < 2; i++) { const F = k.F[i], o = AY[i], ex = k.X[o] * k.t.kb, ez = k.X[o + 1] * k.t.kb + k.t.zb; F.kip = 0; F.eg = 0; F.yon = yaw + k.X[o + 2]; F.bx = wx + cos(yaw) * ex + sin(yaw) * ez; F.bz = wz - sin(yaw) * ex + cos(yaw) * ez; bilekAt(k.t, 0); F.gy = wy; F.ax = F.px = F.bx + sin(F.yon) * abF; F.az = F.pz = F.bz + cos(F.yon) * abF; F.py = wy + abY; F.ay = abY; F.rx = F.ry = F.rz = 0; }
      k.yg = 0; k.vg = 0; k.vh = 0; k.en = 0; k.egim = 0; k.wy = wy; k.yurur = false; k.kYon = 0;
    }
    const h = max(dt, 1e-4), mx = wx - k.wx, mz = wz - k.wz, my = wy - k.wy, gx = mx / h, gz = mz / h, yol = hypot(mx, mz); if (yol / h < 11) k.vh += (yol / h - k.vh) * (1 - exp(-h / 0.02)); const a = 1 - exp(-h / (k.vh < 0.4 * k.v ? 0.045 : 0.09));
    if (!k.yerde) k.egim *= exp(-h / 0.08); else if (yol > 1e-4) k.egim += (min(1, abs(my) / yol) - k.egim) * (1 - exp(-yol / 0.22)); if (k.yerde && abs(my) > 1e-4) k.cik = my > 0 ? 1 : 0;
    if (hypot(gx, gz) < 11) { k.vx += (gx - k.vx) * a; k.vz += (gz - k.vz) * a; } k.v = hypot(k.vx, k.vz); k.donme = yak(k.donme, kis(acf(yaw - k.yaw) / h, -6, 6), 0.14, h);
    // havada ayaklar gövdeyle birlikte taşınır
    if (k.havaT >= HAVA) for (const F of k.F) { F.px += mx; F.py += my; F.pz += mz; F.bx += mx; F.bz += mz; }
    k.wx = wx; k.wy = wy; k.wz = wz; k.yaw = yaw; if (!k.don) { k.zaman += dt; k.t0 += dt; } k.gec = min(1, k.gec + dt / k.gecSure); k.havaT = k.yerde ? 0 : k.havaT + dt;
    k.eg = yak(k.eg, k.egH, 0.072, h); k.kosK = yak(k.kosK, k.kosH, 0.12, h); k.yan = yak(k.yan, k.yanH, 0.05, h); k.dur = yak(k.dur, k.durH, 0.07, h); k.dus = yak(k.dus, k.dusH, 0.20, h);
    adimlar(k, dt, mx, mz, basti); if (k.don) return;
    k.kirpT -= dt; if (k.kirpT < 0) k.kirpT = 1.6 + random() * 4.2; k.kirp = max(0.10 + (k.kirpT < 0.16 ? 0.90 * sin(k.kirpT / 0.16 * PI) : 0), k.dus); k.bakT -= dt; if (k.bakT < 0) { k.bakT = 1.8 + random() * 4.5; k.bakX = random() < 0.35 ? 0 : (random() - 0.5) * 2; }
    k.bakH = yak(k.bakH, k.bakX * 0.026 * (1 - 0.7 * k.kos), 0.35, h); k.gozX = yak(k.gozX, kis(k.bakX * 0.22, -0.26, 0.26), 0.05, h);      // baş en çok 1.5 derece oynar, gözler daha çok gezinir
  }
  function sec(k) { const f = k.dusH ? otur : k.havaT >= HAVA ? hava : k.yurur ? yuru : dur; if (f === k.is) return; k.XS.set(k.X); k.gec = 0; k.gecSure = f === otur ? 0.55 : f === hava ? 0.14 : k.is === hava ? 0.18 : 0.24; k.is = f; }

  // ================= Duruşu hesapla =================
  const TH = new Float64Array(9), TZ = new Float64Array(9), TQ = new Float64Array(3), GOV = [KALCA, BEL, GOGUS, BOYUN, BAS];
  const BANT_AYAK = 1.715, BANT_EGIK = 1.388, PIV_AYAK = 0.86, PIV_EGIK = 0.56;      // eski modeldeki alın bandı ve kalça yükseklikleri (m)
  function coz(k, dt, ay) {
    sec(k); const t = k.t, X = k.X, Y = k.XY, kb = t.kb, R = k.R, P = k.P, J = t.J, yr = k.yurur, e = k.eg; k.is(Y, k.t0, k);
    if (k.gec < 1) { const u = yum(0, 1, k.gec), S = k.XS; for (let i = 0; i < NX; i++) X[i] = S[i] + (Y[i] - S[i]) * u; for (let y = 0; y < 2; y++) { const o = AY[y]; X[o] = Y[o]; X[o + 1] = Y[o + 1]; X[o + 2] = Y[o + 2]; X[SER + y] = Y[SER + y]; } } else X.set(Y);
    // nefes, dönüşe yatma, yana eğilme, yukarı/aşağı bakış
    const nf = X[NF] * (1 + 1.4 * k.kos), ns = sin(k.zaman * (1.5 + 1.1 * k.kos)) * nf, dn = kis(k.donme, -3, 3) * (yr ? 1 : 0.5), yn = k.yan, eL = yn * 0.34, pt = kar(kis(k.pitch, -1, 1), -0.75, k.dus);
    X[GP] -= 0.010 * ns; X[KO[0] + 13] += 0.012 * ns; X[KO[1] + 13] += 0.012 * ns; X[GW] += dn * 0.035; X[KR] -= dn * k.v * 0.012; X[KR] += yn * 0.10; X[BR] += yn * 0.12; X[GR] += yn * 0.12; X[BP] -= pt * 0.05 * (1 - k.dus); X[GP] -= pt * 0.10 * (1 - k.dus);
    const f = k.faz, r = k.kos, g = k.yg, cy = cos(k.yaw), sy = sin(k.yaw); let kx = X[KX] * kb, kz = X[KZ] * kb, kal = 0; if (g > 0.002) { const H = k.H, q = 4 * PI * f; kx += 0.018 * kb * (1 - 0.5 * r) * g * sin(2 * PI * (f - 0.06)); kal = (H[0] + H[1] * cos(q) + H[2] * sin(q) + H[3] * cos(2 * q) + H[4] * sin(2 * q) - 0.9365 + 0.003 - (k.cik ? 0.045 : 0.105) * yum(0.08, 0.24, k.egim)) * kb; }
    euler(R, 0, X[KW], X[KP], X[KR]); P[0] = kx; P[1] = J[1] - 0.006 * kb + X[KY] * kb; P[2] = J[2] + kz;
    // ---- omurga; baş dünyaya göre döner, boyun arada kalır ----
    cocuk(k, BEL, KALCA); euler(TA, 0, X[BW], X[BP], X[BR]); carp(R, 9, R, 0, TA, 0); cocuk(k, GOGUS, BEL); euler(TA, 0, X[GW], X[GP], X[GR]); carp(R, 18, R, 9, TA, 0); cocuk(k, BOYUN, GOGUS);
    euler(TH, 0, k.bakH, -0.85 * pt + 0.005 * ns, 0); euler(TZ, 0, 0, 0, eL * (1 - k.dus)); carp(R, 36, TZ, 0, TH, 0); orta(R, 27, R, 18, R, 36, 0.5); cocuk(k, BAS, BOYUN);
    // ---- alın bandı hep aynı yükseklikte: kalça ona göre iner, çıkar, yana kayar ----
    if (k.dus < 0.99) {
      const sL = sin(eL), cL = cos(eL), pv = kar(PIV_AYAK, PIV_EGIK, e), rel = kar(BANT_AYAK + 0.010, BANT_EGIK, e) - pv, w = 1 - k.dus, yu = g * (1 - yum(0, 1, e));
      const ax = (-rel * sL + kx * 0.35 - (P[12] - sL * t.by)) * w, ay2 = kar(pv + rel * cL - (P[13] + cL * t.by) - 0.011 * g * e * cos(4 * PI * (f - 0.06)), J[1] - 0.006 * kb + kal - P[1], yu) * w, az = (kar(0.17, 0.33, e) - (P[14] + t.bz)) * w * e * 0.8; for (const b of GOV) { P[b * 3] += ax; P[b * 3 + 1] += ay2; P[b * 3 + 2] += az; }
    }
    // bacak yetişsin diye kalça biraz alçalır
    let en = 0; for (let i = 0; i < 2; i++) { const F = k.F[i], wx = F.ax - k.wx, wz = F.az - k.wz, u = UYL[i], lx = cy * wx - sy * wz, lz = sy * wx + cy * wz; F.lx = lx; F.lz = lz; if (F.kip) continue; cocuk(k, u, KALCA); const dx = P[u * 3] - lx, dz = P[u * 3 + 2] - lz, Lm = (t.Lb1 + t.Lb2) * 0.9985, q = Lm * Lm - dx * dx - dz * dz, m = F.ay + sqrt(max(0.04, q)) - P[u * 3 + 1]; if (m < en) en = m; }
    en = k.havaT >= HAVA ? 0 : max(en, -(k.is === yuru || k.is === dur ? 0.07 + 0.10 * yum(0.08, 0.24, k.egim) : 0.24) * kb); { const q = (en - k.en) * (1 - exp(-dt / (en < k.en ? 0.05 : 0.10))), m = (0.55 + 0.35 * r + (k.is === hava || k.gec < 1 ? 1 : 0)) * dt; en = k.en += kis(q, -m, m); } k.pelY = (P[UYL[0] * 3 + 1] + P[UYL[1] * 3 + 1]) / 2 + en; if (en) for (const b of GOV) P[b * 3 + 1] += en;
    for (let i = 0; i < 2; i++) { const F = k.F[i]; bacak(k, i, F.lx, F.ay, F.lz, acf(F.yon - k.yaw), F.eg, F.tEg, X[DZ + i] + (yr ? 0 : 0.06) + 0.02 * e); }
    // ---- kollar (dürbün varsa iki el gözde) ----
    const dw = yum(0, 1, k.dur);
    for (let y = 0; y < 2; y++) {
      const o = KO[y]; nokta(k, GOGUS, X[o] * kb, X[o + 1] * kb, X[o + 2] * kb, TP); let ax = TP[0], ay2 = TP[1], az = TP[2];
      if (dw > 0) {
        const G = t.GOZ; tut(_K, y, G[0] + 0.004, G[1] - 0.004, G[2] + 0.080, -0.30, 1, 0.12, 0, 0.1, -1, 0, 0.62, 0.55, 0.55); nokta(k, BAS, _K[o], _K[o + 1], _K[o + 2], TQ); ax = kar(ax, TQ[0], dw); ay2 = kar(ay2, TQ[1], dw); az = kar(az, TQ[2], dw);
        for (let q = 3; q < 9; q += 3) { const a = _K[o + q], b = _K[o + q + 1], c = _K[o + q + 2], u = R[36] * a + R[37] * b + R[38] * c, v = R[39] * a + R[40] * b + R[41] * c, w = R[42] * a + R[43] * b + R[44] * c; X[o + q] = kar(X[o + q], R[18] * u + R[21] * v + R[24] * w, dw); X[o + q + 1] = kar(X[o + q + 1], R[19] * u + R[22] * v + R[25] * w, dw); X[o + q + 2] = kar(X[o + q + 2], R[20] * u + R[23] * v + R[26] * w, dw); }
        for (let q = 9; q < 14; q++) X[o + q] = kar(X[o + q], _K[o + q], dw);
      }
      kolCoz(k, y, ax, ay2, az, X); if (ay < 2) parmaklar(k, y, X[o + 10], X[o + 11], X[o + 12]); else for (let q = 0; q < 5; q++) { cocuk(k, P1[y] + q, EL[y]); kop(k, P1[y] + q, EL[y]); }
    }
    const lvx = cy * k.vx - sy * k.vz, lvz = sy * k.vx + cy * k.vz; if (k.HP) halka(k, dt, lvx, lvz, k.donme); if (k.EP) kuyruk(k, dt, lvx, lvz);
  }

  return { NK, BAS, GOGUS, EK, tipi, kur, ilerle, coz, nokta, kis, BANT_AYAK };
})();
