// Bol paçaların ağı: iki paça ayrılır, iç dikiş kapanır, ağırlıklar düzelir (Zarena'dan)
const KNO = require('./beden.js').KNO, K = KNO;
const yum = (p, q, x) => { const t = Math.min(1, Math.max(0, (x - p) / (q - p))); return t * t * (3 - 2 * t); };
function agirlikYaz(m, i, L) { L.sort((p, q) => q[1] - p[1]); L.length = Math.min(4, L.length); const t = L.reduce((p, q) => p + q[1], 0) || 1; let kal = 255; for (let k = 3; k >= 0; k--) { const v = k ? Math.round((L[k]?.[1] || 0) / t * 255) : kal; m.K[i * 4 + k] = L[k]?.[0] ?? 0; m.W[i * 4 + k] = v; kal -= v; } }
function pacaBagla(m, [a, b, d, ag]) {
  const P = m.P, n0 = m.n, I0 = m.I, yk = m.u * 3, Y = p => P[p * 3 + 1], iki = 65536, GR = { [K.kalca]: 0, [K.bel]: 0 }, B = ['uyluk', 'baldir', 'ayak', 'parmak'].map((k, g) => ['L', 'R'].map(y => { GR[K[k + y]] = g + 1; return K[k + y]; }));
  // adalar: sol paça (1), sağ paça (-1), bel (0): dikişlerden ayrı parçalar
  const u = Int32Array.from({ length: n0 }, (_, i) => i), bul = i => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; }; for (let i = 0; i < yk; i += 3) { const p = bul(I0[i]); u[bul(I0[i + 1])] = p; u[bul(I0[i + 2])] = p; }
  const tx = new Float64Array(n0), tn = new Int32Array(n0), lo = new Float64Array(n0).fill(9), yan = new Int8Array(n0); for (let i = 0; i < n0; i++) { const g = bul(i); tx[g] += P[i * 3]; tn[g]++; lo[g] = Math.min(lo[g], Y(i)); } for (let i = 0; i < n0; i++) { const g = bul(i), x = tx[g] / tn[g]; yan[i] = lo[g] < ag - 0.05 && Math.abs(x) > 0.03 ? Math.sign(x) : 0; }
  // iç dikiş: her paçanın öteki paçaya değen ön ve arka kenarı bulunur, orta çizgiye çekilir (yırtık gibi görünmesin)
  const boy = k => Y(k[k.length - 1]) - Y(k[0]), DK = [1, -1].map(t => {
    const son = new Map(), say = new Set(), ic = p => Y(p) < ag + 0.03 && Math.abs(P[p * 3]) < 0.055; for (let i = 0; i < yk; i += 3) if (yan[I0[i]] === t) for (let k = 0; k < 3; k++) { const p = I0[i + k], q = I0[i + (k + 1) % 3]; if (ic(p) || ic(q)) say.add(p * iki + q); }
    for (const e of say) { const q = e % iki, p = (e - q) / iki; if (!say.has(q * iki + p)) { const L = son.get(p); if (L) L.push(q); else son.set(p, [q]); } }
    const kol = []; let z = null;
    while (son.size) { let p = -1; for (const q of son.keys()) if (!ic(q)) { p = q; break; } if (p < 0) p = son.keys().next().value; z = null; while (son.has(p)) { const L = son.get(p), q = L.pop(); if (!L.length) son.delete(p); if (ic(p)) { if (!z) kol.push(z = []); z.push(p); } else z = null; p = q; } }
    const dal = kol.flatMap(k => { const e = k.reduce((t, p, n) => (Y(p) < Y(k[t]) ? n : t), 0); return [k.slice(0, e + 1).reverse(), k.slice(e)]; }).filter(k => k.length > 2 && boy(k) > 0.03).sort((p, q) => boy(q) - boy(p)), oz = k => k.reduce((x, p) => x + P[p * 3 + 2], 0) / k.length;
    return [t, dal.find(k => oz(k) > 0), dal.find(k => oz(k) < 0)];
  }).filter(([, A, C]) => A && C);
  const ara = (C, y) => { let j = 0; while (j < C.length - 2 && Y(C[j + 1]) < y) j++; const p = C[j], q = C[j + 1], f = Math.min(1, Math.max(0, (y - Y(p)) / (Y(q) - Y(p) || 1))); return [P[p * 3] + (P[q * 3] - P[p * 3]) * f, P[p * 3 + 2] + (P[q * 3 + 2] - P[p * 3 + 2]) * f]; }, asagi = y => yum(ag - 0.05, ag - 0.16, y);
  for (let i = 0; i < n0; i++) { const t = yan[i]; if (t && Y(i) < ag + 0.02 && P[i * 3] * t < 0.003) P[i * 3] = 0.003 * t; }
  for (const [t, A, C] of DK) {
    for (const p of [...A, ...C]) P[p * 3] = 0.032 * t * asagi(Y(p));
    for (const h of A[0] === C[0] ? [[...C.slice(1).reverse(), ...A]] : [A, C]) for (let n = 0; n < 14; n++) for (let i = 1; i < h.length - 1; i++) for (let e = 1; e < 3; e++) P[h[i] * 3 + e] = (P[h[i - 1] * 3 + e] + 2 * P[h[i] * 3 + e] + P[h[i + 1] * 3 + e]) / 4;
    const z = [A, C].map(k => k.map(v => { const f = 0.13 * asagi(Y(v)); return P[v * 3 + 2] * (1 - f) + ara(k === A ? C : A, Y(v))[1] * f; })); [A, C].forEach((k, n) => k.forEach((v, i) => { P[v * 3 + 2] = z[n][i]; }));
  }
  // dikişin çevresindeki kumaş da yumuşar
  const ko = new Map(), kn = new Map(), sabit = new Uint8Array(n0), icte = v => Math.abs(P[v * 3]) < 0.055 && Y(v) < ag;
  for (let i = 0; i < yk; i += 3) { const L = [icte(I0[i]), icte(I0[i + 1]), icte(I0[i + 2])]; if (L[0] || L[1] || L[2]) for (let k = 0; k < 3; k++) { const j = (k + 1) % 3, p = I0[i + k], q = I0[i + j]; if (L[k]) (ko.get(p) || ko.set(p, new Set()).get(p)).add(q); if (L[j]) (ko.get(q) || ko.set(q, new Set()).get(q)).add(p); const e = p < q ? p * iki + q : q * iki + p; kn.set(e, (kn.get(e) || 0) + 1); } }
  for (const [e, n] of kn) if (n === 1) { const q = e % iki; sabit[q] = sabit[(e - q) / iki] = 1; }
  for (let n = 0; n < 10; n++) for (const [v, L] of ko) { const t = yan[v]; if (!t || sabit[v]) continue; let x = 0, y = 0, z = 0; for (const w of L) { x += P[w * 3]; y += P[w * 3 + 1]; z += P[w * 3 + 2]; } const s = L.size; P[v * 3] += (x / s - P[v * 3]) * 0.6; P[v * 3 + 1] += (y / s - P[v * 3 + 1]) * 0.6; P[v * 3 + 2] += (z / s - P[v * 3 + 2]) * 0.6; P[v * 3] = t * Math.max(P[v * 3] * t, 0.003 + 0.030 * asagi(Y(v))); }
  // kemik payları: bel kalçayla, paçalar kendi bacağıyla gider
  for (let i = 0; i < n0; i++) {
    const x = P[i * 3], y = Y(i), w = [0, 0, 0, 0, 0]; for (let k = 0; k < 4; k++) { const g = GR[m.K[i * 4 + k]]; if (g !== undefined) w[g] += m.W[i * 4 + k]; } let bc = w[1] + w[2] + w[3] + w[4]; if (!bc) bc = w[1] = 1;
    const G = yum(a, b, y), t = yan[i] || Math.sign(x), o = yum(-d, d, x), s = o + ((t > 0 ? 1 : 0) - o) * yum(ag + 0.005, ag - 0.09, y), L = [[K.kalca, G]]; for (let g = 1; g < 5; g++) if (w[g]) L.push([B[g - 1][0], (1 - G) * w[g] / bc * s], [B[g - 1][1], (1 - G) * w[g] / bc * (1 - s)]);
    agirlikYaz(m, i, L);
  }
  // ön ve arka kenarın arası kendi yuvarlaklığı olan kumaşla kapanır (paçalar ayrılınca içi boş görünmesin)
  let pu = 0, pp = 0; for (let i = 0; i < Math.min(yk, 900); i += 3) { const p = I0[i], q = I0[i + 1]; pu += Math.hypot(m.U[p * 2] - m.U[q * 2], m.U[p * 2 + 1] - m.U[q * 2 + 1]); pp += Math.hypot(P[p * 3] - P[q * 3], Y(p) - Y(q), P[p * 3 + 2] - P[q * 3 + 2]); }
  const ek = [], yeni = [], olc = pu / pp, koy = (as, x, y, z, ic) => { yeni.push([as, x, y, z, ic]); return n0 + yeni.length - 1; }, Yy = v => yeni[v - n0][2];
  for (const [t, A, C] of DK) {
    const dip = Math.min(Y(A[0]), Y(C[0])), kop = v => koy(v, P[v * 3], Y(v), P[v * 3 + 2]), a1 = A.map(kop), c1 = C.map(kop), ucgen = (p, q, r) => { if (t > 0) ek.push(p, r, q); else ek.push(p, q, r); };
    const ST = [a1, ...[0.2, 0.5, 0.8].map(f => A.map(v => { const y = Y(v), [cx, cz] = ara(C, y), az = P[v * 3 + 2]; return koy(v, P[v * 3] * (1 - f) + cx * f - t * 0.9 * f * (1 - f) * Math.abs(az - cz) * yum(ag - 0.02, ag - 0.14, y) * yum(dip - 0.02, dip + 0.16, y), y, az + (cz - az) * f, 1); }))];
    for (let k = 0; k < 3; k++) for (let i = 0; i < A.length - 1; i++) { ucgen(ST[k][i], ST[k + 1][i], ST[k][i + 1]); ucgen(ST[k][i + 1], ST[k + 1][i], ST[k + 1][i + 1]); }
    const o1 = ST[3]; let i = 0, j = 0; while (i < o1.length - 1 || j < c1.length - 1) { if (j >= c1.length - 1 || (i < o1.length - 1 && Yy(o1[i + 1]) < Yy(c1[j + 1]))) { ucgen(o1[i], c1[j], o1[i + 1]); i++; } else { ucgen(o1[i], c1[j], c1[j + 1]); j++; } }
  }
  for (let i = 0; i < n0; i++) if (Math.abs(P[i * 3]) < 0.05 && Y(i) < ag) m.M[i * 4] = Math.max(m.M[i * 4], 160);
  const N = n0 + yeni.length, buyut = (T2, k2, k) => { const y = new T2(N * k); y.set(m[k2]); return y; }; m.P = buyut(Float32Array, 'P', 3); m.N = buyut(Int16Array, 'N', 4); for (const k of ['K', 'W', 'M']) m[k] = buyut(Uint8Array, k, 4); m.U = buyut(Float32Array, 'U', 2); m.n = N;
  yeni.forEach(([as, x, y, z], j) => { const i = n0 + j; m.P.set([x, y, z], i * 3); for (const k of ['K', 'W', 'M']) for (let e = 0; e < 4; e++) m[k][i * 4 + e] = m[k][as * 4 + e]; m.M[i * 4] = Math.max(m.M[i * 4], 190); m.U.set([z * olc, y * olc], i * 2); });
  const I = new (N > 65535 ? Uint32Array : Uint16Array)(I0.length + ek.length * 2); I.set(I0.subarray(0, yk)); I.set(ek, yk); I.set(I0.subarray(yk), yk + ek.length); I.set(ek, I0.length + ek.length); m.I = I; m.u += ek.length / 3; m.u1 += ek.length / 3;
  // ışık: paçanın kenarı ile iç kumaş tek parça gibi aydınlanır
  const es = i => (i < n0 || yeni[i - n0][4] ? i : yeni[i - n0][0]), T3 = new Float64Array(N * 3), V = m.P;
  for (let i = 0; i < m.u * 3; i += 3) { const p = I[i] * 3, q = I[i + 1] * 3, r = I[i + 2] * 3; if (Math.abs(V[p]) > 0.14) continue; const ax = V[q] - V[p], ay = V[q + 1] - V[p + 1], az = V[q + 2] - V[p + 2], bx = V[r] - V[p], by = V[r + 1] - V[p + 1], bz = V[r + 2] - V[p + 2]; for (let k = 0; k < 3; k++) { const v = es(I[i + k]) * 3; T3[v] += ay * bz - az * by; T3[v + 1] += az * bx - ax * bz; T3[v + 2] += ax * by - ay * bx; } }
  for (let i = 0; i < N; i++) { const w = i >= n0 ? 1 : yan[i] ? (1 - yum(0.05, 0.085, Math.abs(V[i * 3]))) * (1 - yum(ag - 0.02, ag + 0.05, V[i * 3 + 1])) : 0; if (!w) continue; const g = es(i) * 3, L = w / (Math.hypot(T3[g], T3[g + 1], T3[g + 2]) || 1), e = (1 - w) / 32767, x = T3[g] * L + m.N[i * 4] * e, y = T3[g + 1] * L + m.N[i * 4 + 1] * e, z = T3[g + 2] * L + m.N[i * 4 + 2] * e, B2 = 32767 / (Math.hypot(x, y, z) || 1); m.N[i * 4] = Math.round(x * B2); m.N[i * 4 + 1] = Math.round(y * B2); m.N[i * 4 + 2] = Math.round(z * B2); }
}
module.exports = { pacaBagla, agirlikYaz, yum };
