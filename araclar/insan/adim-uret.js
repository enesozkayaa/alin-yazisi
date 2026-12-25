// Yürüyüş ve koşunun adım eğrilerini üretir (sekiz hız). Çıktısı hareket.js'teki ADIM satırlarıdır: node adim-uret.js > satirlar.txt
// Her satırın özeti (ayak kayması, insan ölçülerinden farkı, kalça yüksekliği) ekrana yazılır.
const { coz, NORM, D } = require('./adim-coz.js');
const warp = (L, be0, be) => L.map(([p, a]) => [100 * (p / 100 < be0 ? p / 100 * be / be0 : be + (p / 100 - be0) * (1 - be) / (1 - be0)), a]);
const olc = (N, be0, be, o) => ({ uyluk: warp(N.uyluk, be0, be).map(([p, a]) => [p, o.um + (a - 6) * o.us]), diz: warp(N.diz, be0, be).map(([p, a], i) => [p, p / 100 < be * 0.72 ? 5.5 + (a - 5.5) * o.d1 : 5.5 + (a - 5.5) * o.d2]), ayak: warp(N.ayak, be0, be).map(([p, a]) => [p, a > 0 ? a * o.ya : a * o.yk]) });
const Y = [
  { v: 0.5, L: 0.84, be: 0.64, h0: 0.926, h1: 0.005, um: 6, us: 0.52, d1: 0.35, d2: 0.74, ya: 0.45, yk: 0.74, tp: 22, kdon: 0.006 },
  { v: 1.0, L: 1.18, be: 0.605, h0: 0.919, h1: 0.011, um: 6, us: 0.78, d1: 0.65, d2: 0.92, ya: 0.78, yk: 0.92, tp: 27, kdon: 0.010 },
  { v: 1.6, L: 1.50, be: 0.578, h0: 0.909, h1: 0.017, um: 6, us: 1, d1: 1, d2: 1, ya: 1, yk: 1, tp: 30, kdon: 0.013 },
  { v: 2.2, L: 1.76, be: 0.552, h0: 0.898, h1: 0.023, um: 6, us: 1.16, d1: 1.2, d2: 1.05, ya: 1.1, yk: 1.05, tp: 32, kdon: 0.015 },
].map(q => ({ ...q, tur: 'yuru', c: coz({ norm: olc(NORM.yuru, 0.60, q.be, q), L: q.L, be: q.be, tp: q.tp, h0: q.h0, h1: q.h1, hf: 0.045, hg: 0.0015, xb: 0.312 * q.L, duz: [0.10 * q.be / 0.6, 0.33 * q.be / 0.6], acik: 0.016, kdon: q.kdon, r: 0, gg: Math.min(1, q.v / 1.35), kmin: 9 }) }));
const K = [
  { v: 2.8, L: 1.98, be: 0.39, h0: 0.892, h1: 0.022, um: 7, us: 0.70, d1: 0.90, d2: 0.78, ya: 0.8, yk: 0.82, tp: 30, kdon: 0.012 },
  { v: 3.7, L: 2.50, be: 0.335, h0: 0.884, h1: 0.026, um: 6.5, us: 0.87, d1: 0.97, d2: 0.91, ya: 0.9, yk: 0.93, tp: 32, kdon: 0.013 },
  { v: 4.6, L: 2.95, be: 0.29, h0: 0.874, h1: 0.029, um: 6, us: 1, d1: 1, d2: 1, ya: 1, yk: 1, tp: 34, kdon: 0.014 },
  { v: 5.6, L: 3.36, be: 0.262, h0: 0.866, h1: 0.030, um: 5.5, us: 1.08, d1: 1, d2: 1.05, ya: 1, yk: 1.04, tp: 36, kdon: 0.015 },
].map(q => ({ ...q, tur: 'kos', c: coz({ norm: olc(NORM.kos, 0.30, q.be, q), L: q.L, be: q.be, tp: q.tp, h0: q.h0, h1: q.h1, hf: q.be / 2 + 0.005, hg: 0.0015, xb: 0.145 * q.L, duz: [0.075 * q.be / 0.3, 0.11 * q.be / 0.3], acik: 0.03, kdon: q.kdon, tpG: 0.8, r: Math.max(0, Math.min(1, (q.v - 2.3) / 1.1)), kmin: 10 }) }));
const T = []; for (const q of [...Y, ...K]) {
  const { c, L, be } = q, X = u => { const f = c.fk(u % 1); return f.ax + L * u; }, x0 = X(be), N = 32, son = c.fk(0).ax + L, st = [], sp = [], g = [], ay = []; for (let i = 0; i <= N; i++) { st.push(c.fk(be * i / N).p / D); const u = be + (1 - be) * i / N, f = c.fk(u % 1); sp.push(f.p / D); g.push(((u >= 1 ? son : X(u)) - x0) / (son - x0)); ay.push(f.ay); }
  let gmin = 0, gmax = 1, enh = 0; for (let i = 1; i <= N; i++) { gmin = Math.min(gmin, g[i]); gmax = Math.max(gmax, g[i]); } let H = [9, 0]; for (let i = 0; i < 100; i++) { const y = c.Y(i / 100); H = [Math.min(H[0], y), Math.max(H[1], y)]; } let vd = 0; for (let i = 0; i < 400; i++) { const a = c.fk(i / 400).k, b = c.fk(((i + 1) % 400) / 400).k; vd = Math.max(vd, Math.abs(b - a) / D * 400 * q.v / L); }
  let par = 9; for (let i = 1; i < 60; i++) { const f = c.fk((be + (1 - be) * (0.12 + 0.8 * i / 60)) % 1); par = Math.min(par, f.ay + 0.1192 * Math.sin(f.p) - 0.1136 * Math.cos(f.p)); }
  console.error(q.tur, q.v, 'L', L, 'adım/dk', Math.round(120 * q.v / L), 'be', be, 'xb', c.xb.toFixed(3), 'kayma', (c.kay * 100).toFixed(2), 'fark', c.rms.join('/'), 'g', gmin.toFixed(3), gmax.toFixed(3), 'kalça', H.map(h => h.toFixed(3)).join('-'), 'diz hızı', Math.round(vd), 'ayak açıklığı cm', (par * 100).toFixed(1));
  T.push({ v: q.v, L, be, xb: +c.xb.toFixed(4), h: c.H.map(h => +h.toFixed(4)), tp: q.tp, tpG: q.tur === 'kos' ? 0.8 : 1, kd: q.kdon, st: st.map(a => Math.round(a * 10)), sp: sp.map(a => Math.round(a * 10)), g: g.map(a => Math.round(a * 1e4)), y: ay.map(a => Math.round(a * 1e4)) });
}
const satir = T.map(q => `    { v: ${q.v}, L: ${q.L}, be: ${q.be}, xb: ${q.xb}, tp: ${q.tp}, tg: ${q.tpG}, kd: ${q.kd}, h: [${q.h.join(', ')}],\n      st: [${q.st.join(',')}],\n      sp: [${q.sp.join(',')}],\n      g: [${q.g.join(',')}],\n      y: [${q.y.join(',')}] },`).join('\n');
console.log(satir);
