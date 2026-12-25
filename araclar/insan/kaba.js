// =============================================================
// KABA SADELEŞTİRME: köşe komşusunun üstüne taşınır, yeni köşe üretilmez (uzak modeller aynı köşeleri kullanır).
// Kumaş yırtılmasın diye:
//  - açık kenar (etek ucu, yaka, önlük, siper) yalnız kendi boyunca kısalır, içeri çekilmez
//  - bağ koşulu: birleştirme yüzeyi delmez, iki kenarı birbirine yapıştırmaz
//  - üçgen ters dönmez, köşe normalinden kopmaz, kıymık olmaz (gerekirse en ucuzlarında gevşetilir)
// =============================================================
const cik = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nok = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], car = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
// kademe: [önceki yüzle uyum, köşe normaliyle uyum, en kötü üçgen biçimi]
const KADEME = [[0.60, 0.35, 0.12], [0.30, 0.10, 0.04], [0.02, -0.40, 0.004]];
// o: { W(x,y,z): önem, nor(köşe, n): köşe normaliyle uyum, asil(köşe): giysinin gerçek kenarı mı }
function kaba(P, I, hedef, o = {}) {
  const W = o.W || (() => 1), nor = o.nor || (() => 1), asil = o.asil || (() => true), n = P.length / 3, T = I.length / 3, tri = Int32Array.from(I), olu = new Uint8Array(T), kom = Array.from({ length: n }, () => new Set()), Q = Array.from({ length: n }, () => new Float64Array(10)), sur = new Int32Array(n), yok = new Uint8Array(n), uc = new Uint8Array(n);
  const al = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], nr = (a, b, c) => { const A = al(a); return car(cik(al(b), A), cik(al(c), A)); }, var_ = (t, v) => tri[t * 3] === v || tri[t * 3 + 1] === v || tri[t * 3 + 2] === v;
  const ekle = (i, [A, B, C], D, w) => { const q = Q[i]; q[0] += A * A * w; q[1] += A * B * w; q[2] += A * C * w; q[3] += A * D * w; q[4] += B * B * w; q[5] += B * C * w; q[6] += B * D * w; q[7] += C * C * w; q[8] += C * D * w; q[9] += D * D * w; };
  const hata = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  for (let t = 0; t < T; t++) { const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], N = nr(...v), l = Math.hypot(...N) || 1e-12, u = N.map(x => x / l), p = al(v[0]), D = -nok(u, p); for (const i of v) { ekle(i, u, D, l * 0.5 * W(...al(i))); kom[i].add(t); } }
  // açık kenarlar: kenara dik düzlem → uç çizgisi yerinde kalır (örtülen yüzlerin kesiğinde gevşek)
  const an = (a, b) => Math.min(a, b) * n + Math.max(a, b), say = new Map(); for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) { const k = an(tri[t * 3 + e], tri[t * 3 + (e + 1) % 3]); say.set(k, (say.get(k) || 0) + 1); }
  for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) { const a = tri[t * 3 + e], b = tri[t * 3 + (e + 1) % 3]; if (say.get(an(a, b)) !== 1) continue; const as_ = asil(a) && asil(b); uc[a] = as_ || uc[a] === 1 ? 1 : 2; uc[b] = as_ || uc[b] === 1 ? 1 : 2; const A = al(a), d = cik(al(b), A), c = car(d, nr(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2])), l = Math.hypot(...c) || 1e-12, u = c.map(x => x / l), w = nok(d, d) * (as_ ? 6 : 0.5) * W(...A), D = -nok(u, A); ekle(a, u, D, w); ekle(b, u, D, w); }
  if (o.uc2) for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) { const a = tri[t * 3 + e], b = tri[t * 3 + (e + 1) % 3]; if (!o.uc2(a) || !o.uc2(b) || say.get(an(a, b)) === 1) continue; const A = al(a), d = cik(al(b), A), c = car(d, nr(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2])), l = Math.hypot(...c) || 1e-12, u = c.map(x => x / l), w = nok(d, d) * 5 * W(...A), D = -nok(u, A); ekle(a, u, D, w); ekle(b, u, D, w); }      // kıvrılmış uç çizgisi
  const yn = new Int8Array(T); for (let t = 0; t < T; t++) { const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], N = nr(...v), l = Math.hypot(...N) || 1e-12, u = N.map(x => x / l); yn[t] = nor(v[0], u) + nor(v[1], u) + nor(v[2], u) < 0 ? -1 : 1; }      // sarımı ters parçalar
  const H = [], it = k => { let i = H.length; H.push(k); while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= k[0]) break; H[i] = H[p]; i = p; } H[i] = k; }, cek = () => { const r = H[0], k = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= k[0]) break; H[i] = H[c]; i = c; } H[i] = k; } return r; };
  const q = new Float64Array(10), ortak = (a, b) => { let k = 0; for (const t of kom[a]) if (var_(t, b)) k++; return k; };
  // esnek: 0 bütün uçlar korunur · 1 örtülü kesikler serbest · 2 yalnız bedel ve ters dönme sayılır (çok uzak model)
  let esnek = 0; const ucta = v => (esnek === 0 ? uc[v] > 0 : esnek === 1 ? uc[v] === 1 : false);
  // iki yönden izinli ve ucuz olanı sıraya koyar: [bedel, kalan, giden, sürüm, sürüm, kademe]
  const ad = (a, b) => { const k = ortak(a, b); const ua = ucta(a), ub = ucta(b); if (!k || (esnek < 2 && k > 2) || (ua && ub && k !== 1)) return; for (let i = 0; i < 10; i++) q[i] = Q[a][i] + Q[b][i]; const A = al(a), B = al(b), d = cik(A, B), L = nok(d, d), c = 1e-3 * L * L + 1e-12, ea = ub && !ua ? Infinity : Math.max(0, hata(q, A)) + c, eb = ua && !ub ? Infinity : Math.max(0, hata(q, B)) + c; it(ea < eb ? [ea, a, b, sur[a], sur[b], 0] : [eb, b, a, sur[b], sur[a], 0]); };
  const bicim = (p, r, s, l) => { const a = cik(r, p), b = cik(s, p), c = cik(s, r); return 3.4641 * l / (nok(a, a) + nok(b, b) + nok(c, c) + 1e-18); };
  let kalan = T, once = T * 2; const EN = o.esnek ?? 1; while (kalan > hedef) {      // geri çevrilenler komşuları değişince yeniden denenir
  if (kalan > once * 0.995 && ++esnek > EN) break; once = kalan; H.length = 0; { const gor = new Set(); for (let t = 0; t < T; t++) if (!olu[t]) for (let e = 0; e < 3; e++) { const a = tri[t * 3 + e], b = tri[t * 3 + (e + 1) % 3], k = an(a, b); if (!gor.has(k)) { gor.add(k); ad(a, b); } } }
  while (kalan > hedef && H.length) {
    const [bedel, a, b, s1, s2, kd] = cek(); if (yok[a] || yok[b] || sur[a] !== s1 || sur[b] !== s2) continue;      // b, a'nın üstüne taşınır
    // bağ koşulu: ortak komşu sayısı = ortak üçgen sayısı
    const ka = new Set(); for (const t of kom[a]) for (let e = 0; e < 3; e++) ka.add(tri[t * 3 + e]); let or = 0, ou = 0; const gb = new Set(); for (const t of kom[b]) { if (var_(t, a)) ou++; for (let e = 0; e < 3; e++) gb.add(tri[t * 3 + e]); } for (const v of gb) if (v !== a && v !== b && ka.has(v)) or++; if (esnek < 2 && or !== ou) continue;
    const [e1, e2, e3] = KADEME[kd]; let kotu = false; for (const t of kom[b]) { if (var_(t, a)) continue; const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], y3 = v.map(x => (x === b ? a : x)), O = nr(...v), Y = nr(...y3), lo = Math.hypot(...O), ly = Math.hypot(...Y); if (ly < 1e-12 || nok(O, Y) < e1 * lo * ly) { kotu = true; break; } const u = [Y[0] / ly * yn[t], Y[1] / ly * yn[t], Y[2] / ly * yn[t]], by = bicim(...y3.map(al), ly); if (by < e3 && by < bicim(...v.map(al), lo)) { kotu = true; break; } if (Math.min(nor(y3[0], u), nor(y3[1], u), nor(y3[2], u)) < e2) { kotu = true; break; } }
    if (kotu) { if (kd < 2) it([bedel * 14 + 1e-11, a, b, s1, s2, kd + 1]); continue; }
    for (const t of kom[b]) { const s = t * 3; if (var_(t, a)) { olu[t] = 1; kalan--; for (let e = 0; e < 3; e++) if (tri[s + e] !== b) kom[tri[s + e]].delete(t); } else { for (let e = 0; e < 3; e++) if (tri[s + e] === b) tri[s + e] = a; kom[a].add(t); } }
    for (let i = 0; i < 10; i++) Q[a][i] += Q[b][i]; yok[b] = 1; sur[a]++; const k = new Set(); for (const t of kom[a]) for (let e = 0; e < 3; e++) if (tri[t * 3 + e] !== a) k.add(tri[t * 3 + e]); k.forEach(v => ad(a, v));
  } }
  const C = []; for (let t = 0; t < T; t++) if (!olu[t]) C.push(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]); return C;
}
module.exports = { kaba };
