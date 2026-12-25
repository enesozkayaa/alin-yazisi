// =============================================================
// KUMAŞ - kıyafetleri gerçek kumaş gibi beden üstüne düşürür (konum tabanlı fizik, Node)
// Kıyafet önce bedenden biraz bol bir yüzey olarak kesilir, sonra yerçekimiyle bedene oturur;
// kırışıklar ve kıvrımlar bu benzetimden kendiliğinden çıkar.
// =============================================================
const { kis, V } = require('./yontu.js');

// SDF'yi ızgaraya örnekle: benzetimde hızlı bakış
function izgara(f, [a, b], h) {
  const n = [0, 1, 2].map(e => Math.ceil((b[e] - a[e]) / h) + 1), D = new Float32Array(n[0] * n[1] * n[2]); let i = 0;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let q = 0; q < n[0]; q++) D[i++] = f(a[0] + q * h, a[1] + j * h, a[2] + k * h);
  const sx = n[0], sxy = n[0] * n[1];
  return (x, y, z) => { const u = kis((x - a[0]) / h, 0, n[0] - 1.001), v = kis((y - a[1]) / h, 0, n[1] - 1.001), w = kis((z - a[2]) / h, 0, n[2] - 1.001), X = u | 0, Y = v | 0, Z = w | 0, p = X + sx * Y + sxy * Z, s = u - X, t = v - Y, r = w - Z; const c0 = (D[p] * (1 - s) + D[p + 1] * s) * (1 - t) + (D[p + sx] * (1 - s) + D[p + sx + 1] * s) * t, c1 = (D[p + sxy] * (1 - s) + D[p + sxy + 1] * s) * (1 - t) + (D[p + sxy + sx] * (1 - s) + D[p + sxy + sx + 1] * s) * t; return c0 * (1 - r) + c1 * r; };
}

// m: {P, I}; alan: hızlı SDF; o: { bosluk, sure (sn), yercekimi, bukulme, cekme(x,y,z,dx,dy,dz)→boy çarpanı, igne(x,y,z)→0..1, surtunme, ruzgar }
// Küçük adımlı konum tabanlı çözüm: çok kısa adımlar (1/800 sn), adım başına tek tur → kumaş sünmez, sürtünme gerçek (Coulomb).
function dusur(m, alan, o = {}) {
  const P = Float64Array.from(m.P), n = P.length / 3, O = Float64Array.from(P), E = new Map(), T = m.I.length / 3, bos = o.bosluk ?? 0.005, mu = o.surtunme ?? 0.35;
  const ek = (a, b, c) => { const k = a < b ? a * n + b : b * n + a, e = E.get(k); if (e) e.push(c); else E.set(k, [c]); };
  for (let t = 0; t < T; t++) { const [a, b, c] = [m.I[t * 3], m.I[t * 3 + 1], m.I[t * 3 + 2]]; ek(a, b, c); ek(b, c, a); ek(c, a, b); }
  const K = [], L0 = [], S = [], bl = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]), cek = o.cekme || (() => 1);
  E.forEach((l, k) => { const a = Math.floor(k / n), b = k % n, x = (P[a * 3] + P[b * 3]) / 2, y = (P[a * 3 + 1] + P[b * 3 + 1]) / 2, z = (P[a * 3 + 2] + P[b * 3 + 2]) / 2, cc = cek(x, y, z, P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]); K.push(a, b); L0.push(bl(a, b) * cc); S.push(o.esneklik ?? 0.95); if (l.length === 2 && o.bukulme !== 0) { K.push(l[0], l[1]); L0.push(bl(l[0], l[1]) * cc); S.push(Math.min(0.9, 0.12 * (typeof o.bukulme === 'function' ? o.bukulme(x, y, z) : o.bukulme ?? 0.08))); } });
  const nk = L0.length, W = new Float64Array(n).fill(1), IG = new Float64Array(n), P0 = Float64Array.from(P); if (o.igne) for (let i = 0; i < n; i++) { const q = o.igne(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); IG[i] = q; if (q >= 0.995) W[i] = 0; }
  const sira = new Uint32Array(nk).map((_, i) => i); { let r = 12345; for (let i = nk - 1; i > 0; i--) { r = (Math.imul(r, 1103515245) + 12345) >>> 0; const j = r % (i + 1), t = sira[i]; sira[i] = sira[j]; sira[j] = t; } }
  const KA = new Uint32Array(nk), KB = new Uint32Array(nk), KL = new Float64Array(nk), KS = new Float64Array(nk); for (let z = 0; z < nk; z++) { const c = sira[z]; KA[z] = K[c * 2] * 3; KB[z] = K[c * 2 + 1] * 3; KL[z] = L0[c]; const w = W[K[c * 2]] + W[K[c * 2 + 1]]; KS[z] = w ? S[c] / w : 0; }
  const HZ = 800, dt = 1 / HZ, g = (o.yercekimi ?? 9.8) * dt * dt, adim = Math.round((o.sure ?? 1.1) * HZ), e = 0.005, enV = 1.2 * dt;
  for (let s = 0; s < adim; s++) {
    const son = s > adim * 0.75, kal = 1 - (son ? 14 : 2.2) * dt;
    for (let i = 0; i < n; i++) { const q = i * 3; if (W[i] === 0) continue; let vx = (P[q] - O[q]) * kal, vy = (P[q + 1] - O[q + 1]) * kal, vz = (P[q + 2] - O[q + 2]) * kal; O[q] = P[q]; O[q + 1] = P[q + 1]; O[q + 2] = P[q + 2]; const hl = Math.hypot(vx, vy, vz); if (hl > enV) { const kk = enV / hl; vx *= kk; vy *= kk; vz *= kk; } P[q] += vx; P[q + 1] += vy - g; P[q + 2] += vz; if (IG[i] > 0) { const t = IG[i] * 0.05; P[q] += (P0[q] - P[q]) * t; P[q + 1] += (P0[q + 1] - P[q + 1]) * t; P[q + 2] += (P0[q + 2] - P[q + 2]) * t; } if (o.ruzgar) { const w = o.ruzgar(P[q], P[q + 1], P[q + 2], s * dt); P[q] += w[0] * dt * dt; P[q + 1] += w[1] * dt * dt; P[q + 2] += w[2] * dt * dt; } }
    for (let z = 0; z < nk; z++) { const A = KA[z], B = KB[z], dx = P[B] - P[A], dy = P[B + 1] - P[A + 1], dz = P[B + 2] - P[A + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, f = (l - KL[z]) / l * KS[z], fa = f * W[A / 3], fb = f * W[B / 3]; P[A] += dx * fa; P[A + 1] += dy * fa; P[A + 2] += dz * fa; P[B] -= dx * fb; P[B + 1] -= dy * fb; P[B + 2] -= dz * fb; }
    for (let i = 0; i < n; i++) { if (W[i] === 0) continue; const q = i * 3, x = P[q], y = P[q + 1], z = P[q + 2], d = alan(x, y, z) - (o.boslukF ? o.boslukF(x, y, z) : bos); if (d >= 0) continue; const gx = alan(x + e, y, z) - alan(x - e, y, z), gy = alan(x, y + e, z) - alan(x, y - e, z), gz = alan(x, y, z + e) - alan(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1e-9, nx = gx / l, ny = gy / l, nz = gz / l, itm = Math.min(-d, 0.004); P[q] += nx * itm; P[q + 1] += ny * itm; P[q + 2] += nz * itm; const vx = P[q] - O[q], vy = P[q + 1] - O[q + 1], vz = P[q + 2] - O[q + 2], vn = vx * nx + vy * ny + vz * nz, tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz, tl = Math.hypot(tx, ty, tz), k = tl > 1e-12 ? Math.min(1, mu * itm / tl) : 0; P[q] -= tx * k; P[q + 1] -= ty * k; P[q + 2] -= tz * k; if (vn > 0) { O[q] += nx * vn * 0.9; O[q + 1] += ny * vn * 0.9; O[q + 2] += nz * vn * 0.9; } }
  }
  return { ...m, P };
}
// Yumuşatma (Laplace): iğne gibi köşeleri giderir
function yumusat(m, tur = 1, k = 0.5) { const n = m.P.length / 3, kom = Array.from({ length: n }, () => new Set()); for (let i = 0; i < m.I.length; i += 3) for (let e = 0; e < 3; e++) { const a = m.I[i + e], b = m.I[i + (e + 1) % 3]; kom[a].add(b); kom[b].add(a); } let P = Float64Array.from(m.P); for (let t = 0; t < tur; t++) { const Q = Float64Array.from(P); for (let i = 0; i < n; i++) { const l = kom[i]; if (l.size < 3) continue; let x = 0, y = 0, z = 0; l.forEach(j => { x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; }); Q[i * 3] += (x / l.size - P[i * 3]) * k; Q[i * 3 + 1] += (y / l.size - P[i * 3 + 1]) * k; Q[i * 3 + 2] += (z / l.size - P[i * 3 + 2]) * k; } P = Q; } return { ...m, P }; }

module.exports = { izgara, dusur, yumusat };
