// Yazıdan üç boyutlu oyma harf (kapak stüdyosu için; Zarena Savaşları'ndan). Oyunun parçası değil.
const Yazi = (() => {
  const T = THREE, S = Sekil;
  // ================= Yazıdan üç boyutlu harf =================
  // Harf büyük bir tuvale çizilir, kenar çizgisi (yarı saydamlık eşiği) izlenir, sonra kalınlık verilir.
  const izDepo = new Map();
  function harfIz(h, font, B = 420) {
    const k = h + font + B; if (izDepo.has(k)) return izDepo.get(k);
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), f = `${font.split('|')[0]} ${B}px ${font.split('|')[1]}`; g.font = f; const m = g.measureText(h), W = Math.ceil(m.width + B * 0.8), H = Math.ceil(B * 1.9), ox = Math.round(B * 0.4), oy = Math.round(B * 1.25);
    c.width = W; c.height = H; g.font = f; g.fillStyle = '#fff'; g.fillText(h, ox, oy); const d = g.getImageData(0, 0, W, H).data, a = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3] / 255);
    // yürüyen kareler: her kare kenarda geçiş noktası
    const kom = new Map(), nk = new Map(), id = (x, y, dik) => (y * (W + 2) + x) * 2 + dik, nokta = (x, y, dik) => { const q = id(x, y, dik); if (!nk.has(q)) { const p = a(x, y), r = dik ? a(x, y + 1) : a(x + 1, y), t = (0.5 - p) / (r - p); nk.set(q, dik ? [x, y + t] : [x + t, y]); } return q; }, bag = (p, q) => { kom.set(p, q); };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const s = (a(x, y) > 0.5 ? 1 : 0) | (a(x + 1, y) > 0.5 ? 2 : 0) | (a(x + 1, y + 1) > 0.5 ? 4 : 0) | (a(x, y + 1) > 0.5 ? 8 : 0); if (!s || s === 15) continue;
      const U = () => nokta(x, y, 0), A = () => nokta(x, y + 1, 0), L = () => nokta(x, y, 1), R = () => nokta(x + 1, y, 1);
      // dolu taraf hep sağda kalsın
      ({ 1: () => bag(L(), U()), 2: () => bag(U(), R()), 3: () => bag(L(), R()), 4: () => bag(R(), A()), 5: () => { bag(L(), U()); bag(R(), A()); }, 6: () => bag(U(), A()), 7: () => bag(L(), A()), 8: () => bag(A(), L()), 9: () => bag(A(), U()), 10: () => { bag(U(), R()); bag(A(), L()); }, 11: () => bag(A(), R()), 12: () => bag(R(), L()), 13: () => bag(R(), U()), 14: () => bag(U(), L()) })[s]();
    }
    const L = []; while (kom.size) { const b = kom.keys().next().value; let q = b; const l = []; while (kom.has(q)) { l.push(nk.get(q)); const n = kom.get(q); kom.delete(q); q = n; } if (l.length > 12) L.push(l); }
    // sadeleştir (Douglas-Peucker)
    const sade = (P, e) => { const n = P.length, tut = new Uint8Array(n); let u = 0, enU = -1; for (let i = 1; i < n; i++) { const q = Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]); if (q > enU) { enU = q; u = i; } } tut[0] = tut[u] = 1; const is = [[0, u], [u, n]]; while (is.length) { const [i, j] = is.pop(), A = P[i], C = P[j % n], dx = C[0] - A[0], dy = C[1] - A[1], l = Math.hypot(dx, dy) || 1e-9; let m = 0, k = -1; for (let t = i + 1; t < j; t++) { const q = Math.abs((P[t][0] - A[0]) * dy - (P[t][1] - A[1]) * dx) / l; if (q > m) { m = q; k = t; } } if (m > e) { tut[k] = 1; is.push([i, k], [k, j]); } } return P.filter((_, i) => tut[i]); };
    const yol = L.map(l => sade(l, 0.30).map(([x, y]) => [(x - ox) / B, (oy - y) / B])), alan = P => P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, icinde = (p, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
    const dis = yol.filter(p => yol.filter(q => q !== p && icinde(p[0], q)).length % 2 === 0), ic = yol.filter(p => !dis.includes(p)), sekil = dis.map(p => { const s = new T.Shape((alan(p) < 0 ? p.slice().reverse() : p).map(q => new T.Vector2(...q))); ic.filter(q => icinde(q[0], p)).forEach(q => s.holes.push(new T.Path((alan(q) > 0 ? q.slice().reverse() : q).map(r => new T.Vector2(...r))))); return s; });
    const o = { sekil, en: m.width / B, a, W, H, ox, oy, B, ham: L, ince: L.map(l => sade(l, 0.42)) }; izDepo.set(k, o); return o;
  }
  // Keskiyle oyulmuş altın harf: yüzeyi iki yandan ortadaki sırta yükselir. Her noktanın yüksekliği ve eğimi kenara uzaklığından hesaplanır.
  const oymaDepo = new Map();
  function harfOyma(h, font, { egim = 0.62, kalin = 0.30, yuv = 0.010, B: BB = 420 } = {}) {
    const an = [h, font, egim, kalin, yuv, BB].join(); if (oymaDepo.has(an)) return oymaDepo.get(an);
    const { a, W, H, ox, oy, B, ham, ince } = harfIz(h, font, BB), P = [], N = [], U = [], I = [];
    // kenar parçaları ve köşelerde yumuşatılmış yönleri (içeri bakan)
    const K = []; ince.forEach(l => { const n = l.length, y = l.map((p, i) => { const q = l[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1e-9; return [-dy / L, dx / L, L]; }), or = (i, j) => { const p = y[i], q = y[j]; if (p[0] * q[0] + p[1] * q[1] < 0.90) return null; const x = p[0] * q[2] + q[0] * p[2], z = p[1] * q[2] + q[1] * p[2], L = Math.hypot(x, z) || 1; return [x / L, z / L]; }; l.forEach((p, i) => { const q = l[(i + 1) % n], o = (i + n - 1) % n, s = (i + 1) % n; K.push([p[0], p[1], q[0] - p[0], q[1] - p[1], y[i][2], or(o, i) || y[i], or(i, s) || y[i]]); }); });
    const yakin = (x, y) => { let en = 1e9, k = null, t = 0; for (const s of K) { const px = x - s[0], py = y - s[1], u = Math.max(0, Math.min(1, (px * s[2] + py * s[3]) / (s[4] * s[4]))), ex = px - s[2] * u, ey = py - s[3] * u, q = ex * ex + ey * ey; if (q < en - 1e-6) { en = q; k = s; t = u; } } en = Math.sqrt(en); let nx, ny; if (t > 0.0005 && t < 0.9995 || en < 0.7) { nx = k[5][0] * (1 - t) + k[6][0] * t; ny = k[5][1] * (1 - t) + k[6][1] * t; } else { nx = (x - k[0] - k[2] * t) / en; ny = (y - k[1] - k[3] * t) / en; } const L = Math.hypot(nx, ny) || 1; return [en, nx / L, ny / L]; };
    const id = new Map(), kos = (x, y) => { const q = Math.round(x * 64) + ',' + Math.round(y * 64); let i = id.get(q); if (i !== undefined) return i; i = P.length / 3; id.set(q, i); let [e, nx, ny] = yakin(x, y); e /= B; const yy = Math.min(1, e / yuv), g = e < yuv ? egim + 2.2 * (1 - yy) : egim, z = e < yuv ? yuv * (egim * yy + 2.2 * (yy - yy * yy / 2)) : yuv * (egim + 1.1) + (e - yuv) * egim, L = Math.hypot(g, 1); P.push((x - ox) / B, (oy - y) / B, z + kalin); N.push(-nx * g / L, ny * g / L, 1 / L); U.push((x - ox) / B, (oy - y) / B); return i; };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const k = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], v = k.map(p => a(...p)); if (v.every(q => q <= 0.5)) continue; const L = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (v[i] > 0.5) L.push(kos(...k[i])); if ((v[i] > 0.5) !== (v[j] > 0.5)) { const t = (0.5 - v[i]) / (v[j] - v[i]); L.push(kos(k[i][0] + (k[j][0] - k[i][0]) * t, k[i][1] + (k[j][1] - k[i][1]) * t)); } } for (let i = 1; i < L.length - 1; i++) I.push(L[0], L[i + 1], L[i]); }
    // yan duvarlar
    ham.forEach(l => { const n = l.length, t = P.length / 3; for (let i = 0; i <= n; i++) { const p = l[i % n], [, nx, ny] = yakin(p[0], p[1]); for (const z of [kalin, 0]) { P.push((p[0] - ox) / B, (oy - p[1]) / B, z); N.push(-nx, ny, 0); U.push(i / B, z); } } for (let i = 0; i < n; i++) { const q = t + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); oymaDepo.set(an, g); return g;
  }
  // Dönüş: { g: Group, W: toplam genişlik }; taban y=0, ortası x=0. boy: büyük harfin yüksekliği (m)
  function yazi(metin, { font = '900|Cinzel', boy = 0.4, kalin = 0.12, pah = 0.01, ara = 0, mat, pahSeg = 4, oyma = null } = {}) {
    const c = document.createElement('canvas').getContext('2d'), B = 420; c.font = `${font.split('|')[0]} ${B}px ${font.split('|')[1]}`; const cap = c.measureText('E').actualBoundingBoxAscent / B, k = boy / cap, L = [...metin], xs = L.map((_, i) => c.measureText(metin.slice(0, i)).width / B * k + i * ara), W = c.measureText(metin).width / B * k + (L.length - 1) * ara, g = new T.Group(), kutular = [];
    L.forEach((h, i) => { const iz = harfIz(h, font); if (oyma) { const ge = harfOyma(h, font, { ...oyma, kalin: kalin / k }).clone(); ge.scale(k, k, k); const m = new T.Mesh(ge, mat); m.position.set(xs[i] - W / 2, 0, -kalin / 2); g.add(m); } else iz.sekil.forEach(s => { const q = new T.Shape(s.getPoints().map(p => p.clone().multiplyScalar(k))); s.holes.forEach(d => q.holes.push(new T.Path(d.getPoints().map(p => p.clone().multiplyScalar(k))))); const geo = S.uzat(q, kalin, pah, { pahSeg, keskin: 34, seg: 1 }), m = new T.Mesh(geo, mat); m.position.set(xs[i] - W / 2, 0, 0); g.add(m); }); kutular.push([xs[i] - W / 2, xs[i] - W / 2 + iz.en * k]); });
    return { g, W, kutular };
  }

  return { yazi, harfIz, harfOyma };
})();
