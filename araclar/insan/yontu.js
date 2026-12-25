// =============================================================
// YONTU - yoğunluk alanlarından (SDF) model üreten atölye (Node)
// 1) Uzaklık fonksiyonu → üçgen ağ (surface nets)  2) sadeleştirme (QEM)  3) kemik ağırlıkları
// 4) paketleme (16 bit konum). Oyunla gelmez; sadece insan-veri.js dosyasını üretir.
// =============================================================

// ---------- Temel işlemler ----------
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const kis = (x, a, b) => (x < a ? a : x > b ? b : x);
const yumusak = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = {
  t: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], c: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], s: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  n: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, d: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l: a => Math.hypot(a[0], a[1], a[2]), k: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

// Yuvarlak uçlu koni: a (r1) → b (r2)
function rkoni(a, b, r1, r2) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, ax = a[0], ay = a[1], az = a[2];
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az, yy = px * bx + py * by + pz * bz, zz = yy - l2;
    const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy, x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
}
const kapsul = (a, b, r) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], il = 1 / (bx * bx + by * by + bz * bz || 1); return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], h = kis((px * bx + py * by + pz * bz) * il, 0, 1); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - r; }; };
const kure = (c, r) => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
// Elipsoit; dön: [yEkseni, zEkseni] yerel eksenler (isteğe bağlı)
function elips(c, r, don) {
  const [a, b, d] = r; let X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  if (don) { Y = V.n(don[0]); X = V.n(V.x(Y, don[1] || [0, 0, 1])); Z = V.x(X, Y); }
  return (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2]; let u = px, v = py, w = pz; if (don) { u = px * X[0] + py * X[1] + pz * X[2]; v = px * Y[0] + py * Y[1] + pz * Y[2]; w = px * Z[0] + py * Z[1] + pz * Z[2]; }
    const k0 = Math.hypot(u / a, v / b, w / d), k1 = Math.hypot(u / (a * a), v / (b * b), w / (d * d)); return k1 < 1e-9 ? -Math.min(a, b, d) : k0 * (k0 - 1) / k1;
  };
}
// Köşesi yuvarlak kutu (yerel eksenli)
function kutu(c, h, r, don) {
  let X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1]; if (don) { Y = V.n(don[0]); X = V.n(V.x(Y, don[1] || [0, 0, 1])); Z = V.x(X, Y); }
  return (x, y, z) => { const px = x - c[0], py = y - c[1], pz = z - c[2]; const u = Math.abs(px * X[0] + py * X[1] + pz * X[2]) - h[0] + r, v = Math.abs(px * Y[0] + py * Y[1] + pz * Y[2]) - h[1] + r, w = Math.abs(px * Z[0] + py * Z[1] + pz * Z[2]) - h[2] + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r; };
}

// ---------- Gürültü ----------
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function gur(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const k = (a, b, t) => a + (b - a) * t; return k(k(k(h3(X, Y, Z), h3(X + 1, Y, Z), u), k(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), k(k(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), k(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w); }
function fbm(x, y, z, o = 3) { let s = 0, a = 0.5, w = 0; for (let i = 0; i < o; i++) { s += a * gur(x, y, z); w += a; a *= 0.5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 8.9; } return s / w; }

// ---------- Alan → üçgen ağ (naive surface nets, seyrek) ----------
// f(x,y,z) → uzaklık.  kutu: [[x0,y0,z0],[x1,y1,z1]], h: hücre boyu
function orgu(f, sinir, h, o = {}) {
  const [a, b] = sinir, nx = Math.ceil((b[0] - a[0]) / h) + 2, ny = Math.ceil((b[1] - a[1]) / h) + 2, nz = Math.ceil((b[2] - a[2]) / h) + 2, B = 8, pay = o.pay ?? 1.35;
  const D = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), X = i => a[0] + (i - 0.5) * h, Y = j => a[1] + (j - 0.5) * h, Z = k => a[2] + (k - 0.5) * h, R = h * B * 0.5 * Math.sqrt(3) * pay + h * 2;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const c = f(X(i0 + B / 2), Y(j0 + B / 2), Z(k0 + B / 2)), k1 = Math.min(nz, k0 + B), j1 = Math.min(ny, j0 + B), i1 = Math.min(nx, i0 + B);
    if (Math.abs(c) > R) { if (c < 0) for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) D[id(i, j, k)] = -1; continue; }
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) D[id(i, j, k)] = f(X(i), Y(j), Z(k));
  }
  const P = [], I = [], no = new Int32Array(nx * ny * nz).fill(-1), kose = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ken = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { const c = kose[q], d = D[id(i + c[0], j + c[1], k + c[2])]; v[q] = d; if (d < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [p, q] of ken) { if (((m >> p) & 1) === ((m >> q) & 1)) continue; const t = v[p] / (v[p] - v[q]), A = kose[p], C = kose[q]; x += A[0] + (C[0] - A[0]) * t; y += A[1] + (C[1] - A[1]) * t; z += A[2] + (C[2] - A[2]) * t; n++; }
    no[id(i, j, k)] = P.length / 3; P.push(X(i) + x / n * h, Y(j) + y / n * h, Z(k) + z / n * h);
  }
  const dort = (p, q, r, s, ters) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; if (ters) I.push(p, r, q, q, r, s); else I.push(p, q, r, q, s, r); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const d0 = D[id(i, j, k)] < 0;
    if (d0 !== D[id(i + 1, j, k)] < 0) dort(no[id(i, j - 1, k - 1)], no[id(i, j, k - 1)], no[id(i, j - 1, k)], no[id(i, j, k)], !d0);
    if (d0 !== D[id(i, j + 1, k)] < 0) dort(no[id(i - 1, j, k - 1)], no[id(i, j, k - 1)], no[id(i - 1, j, k)], no[id(i, j, k)], d0);
    if (d0 !== D[id(i, j, k + 1)] < 0) dort(no[id(i - 1, j - 1, k)], no[id(i, j - 1, k)], no[id(i - 1, j, k)], no[id(i, j, k)], !d0);
  }
  return { P: new Float64Array(P), I: new Uint32Array(I) };
}
function egim(f, x, y, z, e = 0.0012) { const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e); return [(a - b - c + d) / (4 * e), (-a - b + c + d) / (4 * e), (-a + b - c + d) / (4 * e)]; }
// Köşeleri yüzeye tam oturt
function oturt(m, f, tur = 2, enCok = 0.01) { const P = m.P; for (let t = 0; t < tur; t++) for (let i = 0; i < P.length; i += 3) { const g = egim(f, P[i], P[i + 1], P[i + 2]), l2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1; let k = f(P[i], P[i + 1], P[i + 2]) / l2; const u = Math.abs(k) * Math.sqrt(l2); if (u > enCok) k *= enCok / u; P[i] -= g[0] * k; P[i + 1] -= g[1] * k; P[i + 2] -= g[2] * k; } return m; }
function normaller(m, f, e = 0.002) { const n = m.P.length, N = new Float64Array(n); for (let i = 0; i < n; i += 3) { const g = V.n(egim(f, m.P[i], m.P[i + 1], m.P[i + 2], e)); N[i] = g[0]; N[i + 1] = g[1]; N[i + 2] = g[2]; } m.N = N; return m; }
function agNormal(m) { const N = new Float64Array(m.P.length), P = m.P, I = m.I; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } m.N = N; return m; }

// ---------- Sadeleştirme (kuadrik hata, kenar birleştirme) ----------
// agirlik(x,y,z): bu bölgede ayrıntı ne kadar korunsun (1 = normal, 4 = çok)
function sadelestir(m, hedef, agirlik, enBuyuk, alt) {
  const tem = alt ? Int32Array.from({ length: m.P.length / 3 }, (_, i) => i) : null;       // alt: yeni köşe üretme, var olan köşelerden seç (uzak model)
  const P = Float64Array.from(m.P), n = P.length / 3, T = m.I.length / 3, tri = Int32Array.from(m.I), olu = new Uint8Array(T), Q = new Float64Array(n * 10), kom = Array.from({ length: n }, () => []), W = new Float64Array(n).fill(1);
  if (agirlik) for (let i = 0; i < n; i++) W[i] = agirlik(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const nrm = (a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  const ekle = (i, A, B, C, D, w) => { const q = i * 10; Q[q] += A * A * w; Q[q + 1] += A * B * w; Q[q + 2] += A * C * w; Q[q + 3] += A * D * w; Q[q + 4] += B * B * w; Q[q + 5] += B * C * w; Q[q + 6] += B * D * w; Q[q + 7] += C * C * w; Q[q + 8] += C * D * w; Q[q + 9] += D * D * w; };
  const kenarSay = new Map(), anahtar = (a, b) => (a < b ? a * n + b : b * n + a);
  for (let t = 0; t < T; t++) { const [a, b, c] = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]]; kom[a].push(t); kom[b].push(t); kom[c].push(t); const N = nrm(a, b, c), l = Math.hypot(...N) || 1e-12, A = N[0] / l, B = N[1] / l, C = N[2] / l, D = -(A * P[a * 3] + B * P[a * 3 + 1] + C * P[a * 3 + 2]); for (const i of [a, b, c]) ekle(i, A, B, C, D, l * 0.5 * W[i]); for (const [i, j] of [[a, b], [b, c], [c, a]]) { const k = anahtar(i, j); kenarSay.set(k, (kenarSay.get(k) || 0) + 1); } }
  // açık kenarlar (kol ağzı, etek ucu) korunur
  for (let t = 0; t < T; t++) { const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], N = V.n(nrm(...v)); for (let e = 0; e < 3; e++) { const i = v[e], j = v[(e + 1) % 3]; if (kenarSay.get(anahtar(i, j)) !== 1) continue; const d = [P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2]], u = V.n(V.x(d, N)), D = -(u[0] * P[i * 3] + u[1] * P[i * 3 + 1] + u[2] * P[i * 3 + 2]), w = V.d(d, d) * 6; ekle(i, u[0], u[1], u[2], D, w); ekle(j, u[0], u[1], u[2], D, w); } }
  const sur = new Int32Array(n), yok = new Uint8Array(n);
  const hata = (q, x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const q = new Float64Array(10);
  function en(a, b) {
    for (let i = 0; i < 10; i++) q[i] = Q[a * 10 + i] + Q[b * 10 + i];
    const [A, B, C, D, E, F, G, H, I2] = q, det = A * (E * H - F * F) - B * (B * H - F * C) + C * (B * F - E * C), ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2], L2 = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
    let x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2, e = hata(q, x, y, z);
    if (alt) e = 1e30;
    const tr = A + E + H; if (!alt && Math.abs(det) > 1e-4 * tr * tr * tr / 27) { const i = 1 / det, X = -(D * (E * H - F * F) - B * (G * H - F * I2) + C * (G * F - E * I2)) * i, Y = -(A * (G * H - I2 * F) - D * (B * H - C * F) + C * (B * I2 - C * G)) * i, Z = -(A * (E * I2 - F * G) - B * (B * I2 - G * C) + D * (B * F - E * C)) * i; const dx = X - x, dy = Y - y, dz = Z - z; if (dx * dx + dy * dy + dz * dz < L2 * 1.2) { const e2 = hata(q, X, Y, Z); if (e2 < e) { x = X; y = Y; z = Z; e = e2; } } }
    for (const [X, Y, Z] of [[ax, ay, az], [bx, by, bz]]) { const e2 = hata(q, X, Y, Z); if (e2 < e) { x = X; y = Y; z = Z; e = e2; } }
    return [Math.max(0, e) + L2 * L2 * 1e-3 * Math.max(W[a], W[b]) + 1e-14 * L2, x, y, z];
  }
  // yığın (heap)
  const HE = [], sirala = { it(o) { let i = HE.length; HE.push(o); while (i > 0) { const p = (i - 1) >> 1; if (HE[p][0] <= o[0]) break; HE[i] = HE[p]; i = p; } HE[i] = o; }, al() { const r = HE[0], o = HE.pop(); if (HE.length) { let i = 0; const N2 = HE.length; for (;;) { let c = 2 * i + 1; if (c >= N2) break; if (c + 1 < N2 && HE[c + 1][0] < HE[c][0]) c++; if (HE[c][0] >= o[0]) break; HE[i] = HE[c]; i = c; } HE[i] = o; } return r; } };
  const it = (a, b) => { const r = en(a, b); sirala.it([r[0], a, b, sur[a], sur[b], r[1], r[2], r[3]]); };
  kenarSay.forEach((v, k) => it(Math.floor(k / n), k % n));
  let kalan = T;
  while (kalan > hedef && HE.length) {
    const [er, a, b, s1, s2, x, y, z] = sirala.al(); if (yok[a] || yok[b] || sur[a] !== s1 || sur[b] !== s2) continue; if (enBuyuk && er > enBuyuk) break;
    // ters dönme ve bağlantı denetimi
    const ko = new Set(); for (const t of kom[a]) if (!olu[t]) for (let e = 0; e < 3; e++) ko.add(tri[t * 3 + e]); let ortak = 0; const kb = new Set(); for (const t of kom[b]) if (!olu[t]) for (let e = 0; e < 3; e++) kb.add(tri[t * 3 + e]); kb.forEach(v => { if (v !== a && v !== b && ko.has(v)) ortak++; }); if (ortak > 2) continue;
    let ters = false; for (const [u, w] of [[a, b], [b, a]]) { for (const t of kom[u]) { if (olu[t]) continue; const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]]; if (v.includes(w)) continue; const o = nrm(...v), sx = P[u * 3], sy = P[u * 3 + 1], sz = P[u * 3 + 2]; P[u * 3] = x; P[u * 3 + 1] = y; P[u * 3 + 2] = z; const nn = nrm(...v); P[u * 3] = sx; P[u * 3 + 1] = sy; P[u * 3 + 2] = sz; const lo = Math.hypot(...o), ln = Math.hypot(...nn); if (V.d(o, nn) < 0.25 * lo * ln || ln < 1e-12) { ters = true; break; } } if (ters) break; }
    if (ters) continue;
    if (alt && x === P[b * 3] && y === P[b * 3 + 1] && z === P[b * 3 + 2]) tem[a] = tem[b];
    P[a * 3] = x; P[a * 3 + 1] = y; P[a * 3 + 2] = z; for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i]; W[a] = Math.max(W[a], W[b]); yok[b] = 1; sur[a]++;
    for (const t of kom[b]) { if (olu[t]) continue; const o = t * 3; if (tri[o] === a || tri[o + 1] === a || tri[o + 2] === a) { olu[t] = 1; kalan--; continue; } for (let e = 0; e < 3; e++) if (tri[o + e] === b) tri[o + e] = a; kom[a].push(t); }
    kom[b] = null; kom[a] = kom[a].filter(t => !olu[t]); const kk = new Set(); for (const t of kom[a]) for (let e = 0; e < 3; e++) if (tri[t * 3 + e] !== a) kk.add(tri[t * 3 + e]); kk.forEach(v => it(a, v));
  }
  if (alt) { const I3 = [], kay = []; for (let t = 0; t < T; t++) if (!olu[t]) { for (let e = 0; e < 3; e++) I3.push(tem[tri[t * 3 + e]]); kay.push(t); } return { I: I3, kaynak: kay }; }
  const yeni = new Int32Array(n).fill(-1), P2 = [], I2 = []; for (let t = 0; t < T; t++) { if (olu[t]) continue; for (let e = 0; e < 3; e++) { const v = tri[t * 3 + e]; if (yeni[v] < 0) { yeni[v] = P2.length / 3; P2.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } I2.push(yeni[v]); } }
  return { P: new Float64Array(P2), I: new Uint32Array(I2) };
}
// Belirli üçgenleri at (fonksiyon true dönerse kalır) ve boşta kalan köşeleri temizle
function ayikla(m, f) { const I = []; for (let i = 0; i < m.I.length; i += 3) { const v = [m.I[i], m.I[i + 1], m.I[i + 2]], c = [0, 1, 2].map(k => (m.P[v[0] * 3 + k] + m.P[v[1] * 3 + k] + m.P[v[2] * 3 + k]) / 3); if (f(c, v)) I.push(...v); } return sikistir({ ...m, I: new Uint32Array(I) }); }
function sikistir(m) { const n = m.P.length / 3, y = new Int32Array(n).fill(-1), I = new Uint32Array(m.I.length); let k = 0; for (let i = 0; i < m.I.length; i++) { const v = m.I[i]; if (y[v] < 0) y[v] = k++; I[i] = y[v]; } const r = { ...m, I, P: new Float64Array(k * 3) }; if (m.N) r.N = new Float64Array(k * 3); for (let v = 0; v < n; v++) if (y[v] >= 0) for (let e = 0; e < 3; e++) { r.P[y[v] * 3 + e] = m.P[v * 3 + e]; if (m.N) r.N[y[v] * 3 + e] = m.N[v * 3 + e]; } return r; }
// Köşe karartması: çevredeki yüzeylere yakınlık
function karartma(m, f, o = [0.012, 0.03, 0.06, 0.11]) { const n = m.P.length / 3, A = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0, w = 0; o.forEach((d, k) => { const q = 1 / (k + 1); s += q * kis(f(m.P[i * 3] + m.N[i * 3] * d, m.P[i * 3 + 1] + m.N[i * 3 + 1] * d, m.P[i * 3 + 2] + m.N[i * 3 + 2] * d) / d, 0, 1); w += q; }); A[i] = s / w; } m.A = A; return m; }

// Uzaktan görünen seyrek model: köşeler aynı kalır, yalnız üçgen listesi değişir (dikişte uv'si en yakın köşe seçilir)
function uzakListe(m, oran) {
  const n = m.P.length / 3, T = m.I.length / 3; if (T * oran < 60) return Array.from(m.I);
  const kim = new Map(), g = new Int32Array(n), uy = []; for (let i = 0; i < n; i++) { const k = Math.round(m.P[i * 3] * 1e5) + ',' + Math.round(m.P[i * 3 + 1] * 1e5) + ',' + Math.round(m.P[i * 3 + 2] * 1e5); let q = kim.get(k); if (q === undefined) { q = uy.length; kim.set(k, q); uy.push([]); } g[i] = q; uy[q].push(i); }
  const P = new Float64Array(uy.length * 3); uy.forEach((l, q) => { for (let e = 0; e < 3; e++) P[q * 3 + e] = m.P[l[0] * 3 + e]; });
  const asil = [], I = []; for (let t = 0; t < T; t++) { const a = g[m.I[t * 3]], b = g[m.I[t * 3 + 1]], c = g[m.I[t * 3 + 2]]; if (a === b || b === c || a === c) continue; I.push(a, b, c); asil.push(t); }
  const r = sadelestir({ P, I }, Math.round(T * oran), null, null, true), J = [];
  r.kaynak.forEach((t0, j) => { const t = asil[t0]; for (let e = 0; e < 3; e++) { const l = uy[r.I[j * 3 + e]], o = m.I[t * 3 + e]; let en = l[0], ed = 1e30; if (l.length > 1) for (const v of l) { const du = m.U ? (m.U[v * 2] - m.U[o * 2]) ** 2 + (m.U[v * 2 + 1] - m.U[o * 2 + 1]) ** 2 : 0, dn = m.N ? (1 - (m.N[v * 3] * m.N[o * 3] + m.N[v * 3 + 1] * m.N[o * 3 + 1] + m.N[v * 3 + 2] * m.N[o * 3 + 2])) * 0.01 : 0; if (du + dn < ed) { ed = du + dn; en = v; } } J.push(en); } });
  return J;
}
module.exports = { uzakListe, smin, smax, kis, yumusak, V, rkoni, kapsul, kure, elips, kutu, gur, fbm, orgu, oturt, normaller, agNormal, egim, sadelestir, ayikla, sikistir, karartma };
