// =============================================================
// Alın Yazısı - OKUL BİNASI: ortak malzemeler, iç kabuk (duvar, zemin, tavan, kapı, merdiven, korkuluk, lamba),
// dış cephe ve çatı, pişmiş ışık haritası (gök + floresan), eşya dibi karartısı, kat görünürlüğü.
// Ölçüler okul.js'teki çarpışma kutularıyla aynıdır; burada sadece görüntü üretilir.
// =============================================================

const Bina = (() => {
  const T = THREE, { rastgele, yer, arasi, kutu: Kutu, uzat, boru, kure, silindir, Yapi } = Sekil, PI = Math.PI, KT = Okul.KAT;
  const M = {};
  const lin = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };

  // ---------- Çizim defteri: aynı malzemeli bütün parçalar tek ağda toplanır (kardeş oyundan) ----------
  class Torba {
    constructor() { this.m = new Map(); }
    al(ad) { let y = this.m.get(ad); if (!y) { y = new Yapi(); this.m.set(ad, y); } return y; }
    // torbadaki her malzeme tek ağ olur
    bitir(grup, mat, o = {}) {
      const L = PAKETLE ? [...this.m].filter(([ad, y]) => !y.bos && hepsiMat().userData.no[ad] !== undefined) : [];
      if (L.length > 1) { L.forEach(([ad]) => this.m.delete(ad)); grup.add(paketle(L, o.golgeYok || /^$/)); }
      for (const [ad, y] of this.m) { if (y.bos) continue; const m = y.mesh(mat[ad] || M[ad], { golge: o.golge ?? !/^(cam|isik)/.test(ad), al: true }); m.name = ad; m.matrixAutoUpdate = false; grup.add(m); }
      this.m.clear(); return grup;
    }
  }
  // Sade boyaların hepsi tek ağda, tek malzemeyle (Doku.paketMat). Önce gölge atanlar sıralanır.
  const PAKETLE = !/[?&]paket=0/.test(location.search); let hepsiM = null;
  function hepsiMat() {
    return hepsiM ??= Doku.paketMat([
      { ad: 'kasa', doku: 'boya', puruz: 0.8 }, { ad: 'sacb', doku: 'boya', puruz: 0.62, kir: 0.22, normal: 0.7 }, { ad: 'ahsap', doku: 'kaplama', ahsap: 0.26 }, { ad: 'tahta', doku: 'kaplama', puruz: 1.3, normal: 1.8, kir: 0.35, olcek: 1.5 },
      { ad: 'metal', doku: 'metal', metal: 0.92, puruz: 0.75 }, { ad: 'kumas', doku: 'kumas', olcek: 1.5, cift: true }, { ad: 'beton', doku: 'beton', kir: 0.4 }, { ad: 'tas', doku: 'mozaik', puruz: 1.5, kir: 0.2 }, { ad: 'siva', doku: 'dissiva', kir: 0.16, tur: 1 }, { ad: 'kiremit', doku: 'kiremit', kir: 0.30, tur: 2 },
      { ad: 'camD', puruz: 0.07, metal: 0.85, yansi: 1.25 }, { ad: 'arac', puruz: 0.24, yansi: 1.15 },
    ]);
  }
  function paketle(L, yok) {
    const h = hepsiMat(), Q = L.map(([ad, y]) => ({ ad, y, no: h.userData.no[ad], g: !yok.test(ad), kat: h.userData.cift[h.userData.no[ad]] ? 2 : 1 })).sort((a, b) => b.g - a.g); let nv = 0, ni = 0, ng = 0; Q.forEach(q => { nv += q.y.P.length / 3 * q.kat; ni += q.y.I.length * q.kat; if (q.g) ng = ni; });
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3), Z = new Float32Array(nv), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, i = 0;
    for (const { y, no, kat } of Q) for (let t = 0; t < kat; t++) {      // iki yüzlü kumaş: arka yüz ayrıca eklenir
      const n = y.P.length / 3, s = h.userData.uv[no], e = t ? -1 : 1; for (let j = 0; j < n * 3; j++) { P[v * 3 + j] = y.P[j]; N[v * 3 + j] = y.N[j] * e; C[v * 3 + j] = y.C[j]; } for (let j = 0; j < n * 2; j++) U[v * 2 + j] = y.U[j] * s; Z.fill(no, v, v + n);
      const K = y.I; for (let j = 0; j < K.length; j += 3) { I[i++] = K[j] + v; I[i++] = K[j + (t ? 2 : 1)] + v; I[i++] = K[j + (t ? 1 : 2)] + v; } v += n;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('zM', new T.BufferAttribute(Z, 1)); g.setIndex(new T.BufferAttribute(I, 1)); g.userData = { kademe: [ng, ni], golgeDar: true }; g.computeBoundingSphere();
    const m = new T.Mesh(g, h); m.name = 'hepsi'; m.castShadow = ng > 0; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
  const kutuDepo = new Map();
  function kutuAl(w, h, d, pah) { const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${pah}`; let g = kutuDepo.get(k); if (!g) { g = pah > 0 ? Kutu(w, h, d, pah) : duzKutu(w, h, d); kutuDepo.set(k, g); } return g; }
  function duzKutu(w, h, d) {      // pahsız kutu (uzak ve ince parçalar): 12 üçgen, uv metre, damar y boyunca
    const P = [], N = [], U = [], I = [], a = w / 2, b = h / 2, c = d / 2;
    [[[a, -b, c], [0, 0, -d], [0, h, 0], [1, 0, 0]], [[-a, -b, -c], [0, 0, d], [0, h, 0], [-1, 0, 0]], [[-a, b, c], [w, 0, 0], [0, 0, -d], [0, 1, 0]], [[-a, -b, -c], [w, 0, 0], [0, 0, d], [0, -1, 0]], [[-a, -b, c], [w, 0, 0], [0, h, 0], [0, 0, 1]], [[a, -b, -c], [-w, 0, 0], [0, h, 0], [0, 0, -1]]].forEach(([p, e, f, n]) => {
      const i = P.length / 3, eb = Math.hypot(...e), fb = Math.hypot(...f); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([s, t]) => { P.push(p[0] + e[0] * s + f[0] * t, p[1] + e[1] * s + f[1] * t, p[2] + e[2] * s + f[2] * t); N.push(...n); U.push(s * eb, t * fb); }); I.push(i, i + 1, i + 2, i, i + 2, i + 3); });
    return Sekil.geoYap(P, N, U, I);
  }
  const _t = new T.Matrix4(), RZ = new T.Matrix4().makeRotationZ(-PI / 2), RX = new T.Matrix4().makeRotationX(PI / 2);
  const zar = rastgele(4242), AZ = Gorsel.kalite === 'dusuk' || (() => { try { return localStorage.getItem('ay.grafik') === 'dusuk' || matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();      // telefon: küçük parçalar pahsız
  const ton = (renk, oyna = 0.08) => { if (Array.isArray(renk)) return oyna > 0.08 ? renk.map((v, i, a) => v) : renk; const c = renk.isColor ? renk : new T.Color(renk), k = 1 - oyna + zar() * oyna * 2; return [c.r * k, c.g * k, c.b * k]; };
  class Kalem {
    constructor(torba, m) { this.t = torba; this.M = m || new T.Matrix4(); }
    ic(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { return new Kalem(this.t, this.M.clone().multiply(yer(x, y, z, rx, ry, rz))); }
    g(mat, geo, m4, renk, o) { if (renk !== undefined && typeof renk !== 'function' && !Array.isArray(renk)) renk = ton(renk, o?.oyna ?? 0.05); this.t.al(mat).ekle(geo, m4 ? _t.multiplyMatrices(this.M, m4).clone() : this.M, renk, o); return this; }
    // kutu: (x, z) merkez, y0 taban. Tahta damarı en uzun kenar boyunca gider. o: { rx, ry, rz, oyna }
    k(mat, x, y0, z, w, h, d, renk = 0xffffff, pah = 0.008, o = {}) {
      if (AZ && h < 0.6 && w < 0.6 && d < 0.6) pah = 0;
      let g, m = yer(x, y0 + h / 2, z, o.rx || 0, o.ry || 0, o.rz || 0);
      if (h >= w && h >= d) g = kutuAl(w, h, d, pah); else if (w >= d) { g = kutuAl(h, w, d, pah); m.multiply(RZ); } else { g = kutuAl(w, d, h, pah); m.multiply(RX); }
      this.t.al(mat).ekle(g, m.premultiply(this.M), ton(renk, o.oyna ?? 0.07), { uvx: zar() * 3, uvy: zar() * 3, ...o }); return this;
    }
    // iki nokta arasında kiriş / çubuk (kesit w×d)
    cubuk(mat, a, b, w, d, renk, pah = 0.006, donus = 0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = arasi(a, b, donus).multiply(yer(0, L / 2, 0)); this.t.al(mat).ekle(kutuAl(w, +L.toFixed(3), d, pah), m.premultiply(this.M), ton(renk), { uvx: zar() * 3, uvy: zar() * 3 }); return this; }
    // dört köşeli yüzey: p köşe, a × b = normal. uv: a boyunca u, b boyunca v (o.cevir: damar a boyunca)
    q(mat, p, a, b, renk = 0xffffff, o = {}) {
      const Y = this.t.al(mat), i = Y.P.length / 3, la = Math.hypot(...a), lb = Math.hypot(...b), v = new T.Vector3(), n = new T.Vector3(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]).normalize().transformDirection(this.M);
      const c = Array.isArray(renk) ? renk : ton(renk, o.oyna ?? 0.05), ux = o.uvx ?? 0, uy = o.uvy ?? 0;
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([s, t]) => { v.set(p[0] + a[0] * s + b[0] * t, p[1] + a[1] * s + b[1] * t, p[2] + a[2] * s + b[2] * t).applyMatrix4(this.M); Y.P.push(v.x, v.y, v.z); Y.N.push(n.x, n.y, n.z); Y.C.push(...c); if (o.uv4) Y.U.push(o.uv4[0] + o.uv4[2] * s, o.uv4[1] + o.uv4[3] * t); else if (o.cevir) Y.U.push(t * lb + uy, s * la + ux); else Y.U.push(s * la + ux, t * lb + uy); });
      Y.I.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
    }
    // serbest dörtgen (yamuk): 4 köşe saat yönünün tersine
    q4(mat, P4, renk, o = {}) {
      const Y = this.t.al(mat), i = Y.P.length / 3, [A, B, , D] = P4, a = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], b = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; const n = new T.Vector3(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]).normalize(), nd = n.clone().transformDirection(this.M), v = new T.Vector3();
      const ea = new T.Vector3(...a).normalize(), eb = n.clone().cross(ea), c = Array.isArray(renk) ? renk : ton(renk, o.oyna ?? 0.05);
      P4.forEach(p => { const d = new T.Vector3(p[0] - A[0], p[1] - A[1], p[2] - A[2]); const U = d.dot(ea) + (o.uvx || 0), V = d.dot(eb) + (o.uvy || 0); v.set(...p).applyMatrix4(this.M); Y.P.push(v.x, v.y, v.z); Y.N.push(nd.x, nd.y, nd.z); Y.C.push(...c); if (o.cevir) Y.U.push(V, U); else Y.U.push(U, V); });
      Y.I.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
    }
    ucgen(mat, A, B, C, renk, o) { return this.q4(mat, [A, B, C, C], renk, o); }
  }

  // ================= Duvar parçalama =================
  // L×(y0..y1) duvarından boşlukları (kapı, pencere) çıkar; kalan dikdörtgenler
  function parcala(t0, t1, y0, y1, bos) {
    const B = bos.filter(b => b.t1 < t1 - 1e-4 && b.t2 > t0 + 1e-4 && b.y1 < y1 - 1e-4 && b.y2 > y0 + 1e-4); if (!B.length) return [[t0, t1, y0, y1]];
    const ts = new Set([t0, t1]), ys = new Set([y0, y1]); B.forEach(b => { [b.t1, b.t2].forEach(t => { if (t > t0 && t < t1) ts.add(t); }); [b.y1, b.y2].forEach(y => { if (y > y0 && y < y1) ys.add(y); }); });
    const X = [...ts].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b), S = [];
    for (let j = 0; j < Y.length - 1; j++) { let bas = null; for (let i = 0; i < X.length - 1; i++) { const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2, dolu = !B.some(b => cx > b.t1 && cx < b.t2 && cy > b.y1 && cy < b.y2); if (dolu) { if (bas === null) bas = X[i]; if (i === X.length - 2) S.push([bas, X[i + 1], Y[j], Y[j + 1]]); } else if (bas !== null) { S.push([bas, X[i], Y[j], Y[j + 1]]); bas = null; } } }
    return S;
  }

  // ================= Ortak malzemeler =================
  // Duvar: alt 1,26 m yağlıboya (rengi köşeden), üstü beyaz badana; dipte ayakkabı izi, yer yer dökülme
  const DUVAR_BOYA = `{ float dy = zdp.y - ( zdp.y > 3.595 ? 3.6 : 0.0 ), alt = smoothstep( 1.262, 1.256, dy ), cz = smoothstep( 1.302, 1.298, dy ) * ( 1.0 - alt );
    vec3 ham = diffuseColor.rgb / max( vColor, vec3( 0.02 ) ); vec4 zw = texture2D( zGurultu, abs( zdn.y ) > 0.5 ? zdp.xz * 0.23 : vec2( dot( zdp.xz, vec2( 1.0, 0.93 ) ) * 0.31, dy * 0.42 ) );
    float ay = smoothstep( 0.50, 0.02, dy ) * smoothstep( 0.44, 0.62, zw.g ), dok = smoothstep( 0.80, 0.815, zEk + smoothstep( 0.30, 0.0, dy ) * 0.075 ) * smoothstep( 0.54, 0.64, zw.b );
    vec3 yb = vColor * ( 0.92 + 0.16 * zw.r ) * ( 1.0 - 0.42 * ay ), bz = vec3( 0.74, 0.73, 0.695 ) * ( 1.0 - 0.05 * smoothstep( 0.50, 0.72, zw.b ) );
    diffuseColor.rgb = ham * mix( bz, yb, alt ); diffuseColor.rgb = mix( diffuseColor.rgb, vColor * 0.42, cz ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.60, 0.57, 0.50 ), dok * alt * 0.85 );
    roughnessFactor = mix( 0.94, 0.36 + 0.30 * zw.g + 0.3 * dok, alt ); }`;
  const solgun = (d, k) => `diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.34, 0.56, 0.10 ) ) ) * vec3( 1.06, 1.0, 0.92 ), diffuseColor.rgb, ${d.toFixed(2)} ) * ${k.toFixed(2)};`;
  // Ahşap: renk köşeden gelir, dokudan sadece damarın açıklık koyuluğu alınır (kaplama / kayın görünümü)
  const AHSAP_BOYA = `{ vec3 zv = max( vColor, vec3( 0.01 ) ), zh = diffuseColor.rgb / zv; float zl = clamp( dot( zh, vec3( 0.34, 0.56, 0.10 ) ) / 0.214, 0.74, 1.4 ); diffuseColor.rgb = zv * mix( vec3( 1.0 ), mix( vec3( zl ), clamp( zh / vec3( 0.330, 0.168, 0.067 ), 0.72, 1.4 ), 0.25 ), 0.46 ); }`;
  const DUZ_BOYA = ( m, k ) => `{ vec3 zv = max( vColor, vec3( 0.01 ) ); float zl = dot( diffuseColor.rgb / zv, vec3( 0.34, 0.56, 0.10 ) ) / ${m.toFixed(3)}; diffuseColor.rgb = zv * mix( 1.0, zl, ${k.toFixed(2)} ); }`;
  const DOKULAR = ['badana', 'tavankaro', 'mozaik', 'marley', 'parke', 'seramik', 'linolyum', 'dissiva', 'kiremit', 'boya', 'kaplama', 'ahsap', 'metal', 'kumas', 'asfalt', 'kilit', 'beton', 'cimen', 'toprak', 'cinar', 'kabuk'];
  function isikDoku() {      // 0: kare gömme armatür (petek), 1: iki tüplü uzun armatür, 2: düz
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#9a9a96'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { const g = x.createLinearGradient(16 + i * 32 - 14, 0, 16 + i * 32 + 14, 0); g.addColorStop(0, '#a5a5a0'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#a5a5a0'); x.fillStyle = g; x.fillRect(2 + i * 32, 3, 28, 122); } x.fillStyle = 'rgba(120,120,116,.75)'; for (let i = 1; i < 8; i++) x.fillRect(0, i * 16 - 1, 128, 2.5); for (let i = 1; i < 4; i++) x.fillRect(i * 32 - 2, 0, 4, 128);
    x.fillStyle = '#8f8f8b'; x.fillRect(128, 0, 128, 64); [16, 48].forEach(y => { const g = x.createLinearGradient(0, y - 13, 0, y + 13); g.addColorStop(0, '#8f8f8b'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(0.65, '#ffffff'); g.addColorStop(1, '#8f8f8b'); x.fillStyle = g; x.fillRect(134, y - 13, 116, 26); }); x.fillStyle = '#ffffff'; x.fillRect(128, 64, 128, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const IUV = { kare: [0.005, 0.01, 0.49, 0.98], uzun: [0.505, 0.51, 0.49, 0.48], duz: [0.6, 0.1, 0.1, 0.1] };
  function malzemeler() {
    if (M.duvar) return M; const D = Doku.mat, dt = isikDoku();
    Object.assign(M, {
      duvar: D('badana', { kose: true, kir: 0.04, boya: DUVAR_BOYA }), tavan: D('tavankaro', { kose: true, kir: 0.10 }),
      mozaik: D('mozaik', { kose: true, parlak: 1, kir: 0.14 }), marley: D('marley', { kose: true, parlak: 0.7, kir: 0.18 }), parke: D('parke', { kose: true, parlak: 0.7, kir: 0.12 }), seramik: D('seramik', { kose: true, parlak: 0.8, kir: 0.14 }), linolyum: D('linolyum', { kose: true, parlak: 0.6, kir: 0.16 }),
      tas: D('mozaik', { kose: true, puruz: 1.5, kir: 0.2 }), kasa: D('boya', { kose: true, puruz: 0.8 }), sacb: D('boya', { kose: true, puruz: 0.62, kir: 0.22, normal: 0.7 }), siva: D('dissiva', { kose: true, kir: 0.16, boya: DUZ_BOYA(0.86, 0.62) }), kiremit: D('kiremit', { kose: true, kir: 0.30, boya: solgun(0.62, 0.92) }),
      ahsap: D('kaplama', { kose: true, puruz: 1, boya: '{ float zl = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ); diffuseColor.rgb = mix( zl * vec3( 1.07, 1.0, 0.90 ), diffuseColor.rgb, 0.74 ); }' }), tahta: D('kaplama', { kose: true, puruz: 1.3, normal: 1.8, kir: 0.35, olcek: 1.5 }), metal: D('metal', { kose: true, metal: 0.92, puruz: 0.75 }), kumas: D('kumas', { kose: true, cift: true, olcek: 1.5 }), kumasG: D('kumas', { kose: true, cift: true, gecir: 0.5, olcek: 1.5 }),
      golgelik: Object.assign(new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }), { shadowSide: T.DoubleSide }),
      cam: new T.MeshStandardMaterial({ color: 0x9db2b2, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.15, depthWrite: false, side: T.DoubleSide, envMapIntensity: 3 }),
      camV: new T.MeshStandardMaterial({ color: 0xaebcbc, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.09, depthWrite: false, side: T.DoubleSide, envMapIntensity: 2.2 }),
      camE: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide, envMapIntensity: 2.5 }),
      isik: new T.MeshBasicMaterial({ map: dt, vertexColors: true, color: new T.Color(5.4, 5.5, 5.3) }), camD: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.07, metalness: 0.85, envMapIntensity: 1.25 }), arac: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0, envMapIntensity: 1.15 }), isikKara: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0, envMapIntensity: 0.6 }), isikT: new T.MeshBasicMaterial({ map: dt, vertexColors: true, color: new T.Color(5.4, 5.5, 5.3) }),
    });
    [M.cam, M.camV].forEach(m => { m.defines = { ...m.defines, ZCAM: 1 }; }); M.camE.defines = { ...M.camE.defines };
    return M;
  }

  // ================= Yerleşim bilgisi (okul.js ile aynı) =================
  const KUZ = [-15.5, -12.5, -9.5, -6.5, -3.5, 2.5, 5.5, 8.5, 11.5, 14.5], GUN = [-22.5, -19.5, -16.5, -13.5, -10.5, -7.5, -4.5, 4.5, 7.5, 10.5, 13.5, 16.5, 19.5, 22.5];
  // kapılar: [başı, sonu, açık kanadın yaslandığı yan]
  const KAPI = { k: [[-16, -14.8, 1], [-10.2, -9, -1], [-2.2, -1, -1], [1, 2.2, 1], [6, 7.2, -1], [9, 10.2, 1], [15, 16.2, -1]], g: [[-22.5, -21.3, 1], [-16, -14.8, -1], [-13, -11.8, 1], [-6.2, -5, -1], [5, 6.2, 1], [12, 13.2, -1], [14.8, 16, 1], [21.5, 22.7, -1]], g1: [[-3, -1.8, 1], [1.8, 3, -1]] };
  const kapilar = (kuzey, kat) => (kuzey ? KAPI.k : kat ? [...KAPI.g, ...KAPI.g1] : KAPI.g);
  const STIL = {
    koridor: { z: 'mozaik', zr: '#dcd8ce', y: '#999c99', t: 'tavan' }, merdiven: { z: 'mozaik', zr: '#dcd8ce', y: '#999c99', t: 'duvar' }, hol: { z: 'mozaik', zr: '#e2d8c6', y: '#aba08a', t: 'tavan' },
    sinif: { z: 'marley', zr: '#a3a695', y: '#8aa596', t: 'duvar' }, mudur: { z: 'parke', zr: '#ffffff', y: '#a89c88', t: 'tavan' }, ogretmen: { z: 'parke', zr: '#efe4d4', y: '#a1a38c', t: 'duvar' }, kutuphane: { z: 'parke', zr: '#ffffff', y: '#a0947a', t: 'duvar' }, muzik: { z: 'parke', zr: '#ecdcc8', y: '#9799a5', t: 'duvar' },
    kantin: { z: 'seramik', zr: '#c8bda8', y: '#b8a084', t: 'duvar' }, resim: { z: 'marley', zr: '#b5a68c', y: '#b5aa86', t: 'duvar' }, lab: { z: 'seramik', zr: '#bcbfbc', y: '#93a4a7', t: 'duvar' }, bilgisayar: { z: 'linolyum', zr: '#7b8186', y: '#8f98a4', t: 'tavan' }, revir: { z: 'linolyum', zr: '#8b968e', y: '#9fb0a6', t: 'duvar' },
  };
  const SINIF_R = ['#9aa49c', '#b1a792', '#949da3', '#aa9c93', '#96a199', '#a9a192', '#979da6', '#a0a291'];
  const ic = o => ({ kz: o.z1 < -5 && o.tur !== 'koridor', kor: o.tur === 'koridor', mer: o.tur === 'merdiven', hol: o.tur === 'hol', x1: o.x1 <= -24 ? -23.9 : o.x1 + 0.1, x2: o.x2 >= 24 ? 23.9 : o.x2 - 0.1 });
  // lambalar: koridorda gömme kare, odalarda iki tüplü uzun (Gorsel.GLSL_LAMBA aynı düzeni yansıtır)
  const LAMBA = []; for (let kt = 0; kt < 2; kt++) for (let x = -21; x <= 21; x += 3) { LAMBA.push({ x, y: kt * KT + 3.3, z: 0, kt, kor: true, titrek: kt === 0 && x === -12 }); for (const z of [-7.2, -4.2, 4.2, 7.2]) if (z > 0 || x) LAMBA.push({ x, y: kt * KT + 3.3, z, kt }); }

  // ---------- Duvar yüzü: eksen 'x' (z = c sabit) ya da 'z' (x = c sabit); n: baktığı yön ----------
  function yuz(k, mat, eksen, c, n, a, b, y0, y1, bos, renk) {
    for (const [p, q, r, s] of parcala(a, b, y0, y1, bos)) {
      const o = { uvx: n * (eksen === 'x' ? 1 : -1) > 0 ? p + 50 : 50 - q, uvy: r }, h = [0, s - r, 0];
      if (eksen === 'x') { if (n > 0) k.q(mat, [p, r, c], [q - p, 0, 0], h, renk, o); else k.q(mat, [q, r, c], [p - q, 0, 0], h, renk, o); }
      else if (n > 0) k.q(mat, [c, r, q], [0, 0, p - q], h, renk, o); else k.q(mat, [c, r, p], [0, 0, q - p], h, renk, o);
    }
  }
  const yatay = (k, mat, x1, x2, z1, z2, y, yukari, renk, kay = 0) => (yukari ? k.q(mat, [x1, y, z2], [x2 - x1, 0, 0], [0, 0, z1 - z2], renk, { uvx: x1 + 48 + kay, uvy: 48 - z2 + kay }) : k.q(mat, [x1, y, z1], [x2 - x1, 0, 0], [0, 0, z2 - z1], renk, { uvx: x1 + 48 + kay, uvy: z1 + 48 + kay }));
  // süpürgelik: ön yüz + üst
  function supurge(k, eksen, c, n, a, b, y, bos, renk) {
    for (const [p, q] of parcala(a, b, y, y + 0.09, bos)) { yuz(k, 'kasa', eksen, c + n * 0.014, n, p, q, y, y + 0.09, [], renk); if (eksen === 'x') yatay(k, 'kasa', p, q, Math.min(c, c + n * 0.014), Math.max(c, c + n * 0.014), y + 0.09, true, renk); else yatay(k, 'kasa', Math.min(c, c + n * 0.014), Math.max(c, c + n * 0.014), p, q, y + 0.09, true, renk); }
  }

  // ---------- Oda kapısı: yerel +z odaya bakar; kanat 180° açılıp oda duvarına yaslanır ----------
  function odaKapisi(k, a, b, z, n, yan, y0, renk) {
    const F = k.ic((a + b) / 2, y0, z, n > 0 ? 0 : PI), s = yan * n, c = '#5d4a38', L = '#b58a5e';
    [-1, 1].forEach(q => { F.k('kasa', q * 0.583, 0, 0, 0.036, 2.4, 0.236, c, 0.004); [-1, 1].forEach(r => F.k('kasa', q * 0.640, 0, r * 0.111, 0.085, 2.46, 0.022, c, 0.005)); });
    F.k('kasa', 0, 2.364, 0, 1.2, 0.036, 0.236, c, 0.004); [-1, 1].forEach(r => F.k('kasa', 0, 2.40, r * 0.111, 1.365, 0.085, 0.022, c, 0.005)); F.k('metal', 0, 0, 0, 1.13, 0.012, 0.22, '#a8a49a', 0.003);
    const G = F.ic(s * 1.175, 0.012, 0.146);
    G.k('ahsap', 0, 0, 0, 1.12, 2.33, 0.042, L, 0.004, { oyna: 0.05 }); G.k('metal', 0, 0.02, 0.023, 1.06, 0.22, 0.004, '#b9b6ae', 0.001);
    G.k('kasa', -s * 0.18, 1.28, 0.022, 0.30, 0.78, 0.012, c, 0.003).k('isikKara', -s * 0.18, 1.32, 0.0275, 0.22, 0.70, 0.004, '#3b474c', 0);
    const h = s * 0.475; G.k('metal', h, 0.96, 0.024, 0.045, 0.20, 0.008, '#c9c6bd', 0.003).g('metal', silindir(0.010, 0.010, 0.05, 8), yer(h, 1.08, 0.025, PI / 2), '#d2cfc6').k('metal', h - s * 0.055, 1.07, 0.070, 0.13, 0.02, 0.016, '#d2cfc6', 0.005);
    [0.25, 1.2, 2.1].forEach(y => G.g('metal', silindir(0.011, 0.011, 0.10, 8), yer(-s * 0.565, y, 0.012), '#9c988e'));
    F.g('kasa', kure(0.022, 8, 6), yer(s * 1.05, 0.06, 0.125), '#2a2623');
  }

  // ---------- Pencere: yerel x boyunca, z = 0 iç yüz, 0.30 dış yüz ----------
  function pencere(k, w, h) {
    const a = w / 2, b = '#e6e6e1', d = '#dcdad2', z = 0.20;
    k.q('kasa', [-a, 0, 0.30], [0, 0, -0.30], [0, h, 0], d).q('kasa', [a, 0, 0], [0, 0, 0.30], [0, h, 0], d).q('kasa', [-a, h, 0], [w, 0, 0], [0, 0, 0.30], d);
    [-1, 1].forEach(s => k.k('kasa', s * (a - 0.03), 0, z, 0.06, h, 0.07, b, 0.006)); k.k('kasa', 0, 0, z, w, 0.06, 0.07, b, 0.006).k('kasa', 0, h - 0.06, z, w, 0.06, 0.07, b, 0.006).k('kasa', 0, 0.05, z, 0.075, h - 0.1, 0.075, b, 0.006);
    [-1, 1].forEach(s => { const c = s * (a / 2 - 0.006), g = a - 0.115; [-1, 1].forEach(q => k.k('kasa', c + q * g / 2, 0.075, z - 0.008, 0.038, h - 0.15, 0.066, b, 0)); [0.075, h - 0.113].forEach(y => k.k('kasa', c, y, z - 0.008, g, 0.038, 0.066, b, 0)); k.k('metal', s * 0.075, h * 0.46, z - 0.05, 0.018, 0.12, 0.022, '#d8d8d4', 0.004); });
    k.q('cam', [-a + 0.05, 0.05, z], [w - 0.1, 0, 0], [0, h - 0.1, 0], [1, 1, 1]);
    k.k('tas', 0, -0.03, -0.035, w + 0.10, 0.032, 0.21, '#efece4', 0.008).k('tas', 0, -0.045, 0.29, w + 0.14, 0.042, 0.17, '#d8d3c8', 0.008);
  }
  // ---------- Dış kapı: iki camlı kanat dışa açılıp cepheye yaslanır ----------
  function disKapi(k, w, renk) {
    const a = w / 2, h = 2.4, d = '#d9d4c8', kw = a - 0.05;
    k.q('kasa', [-a, 0, 0.30], [0, 0, -0.30], [0, h, 0], d).q('kasa', [a, 0, 0], [0, 0, 0.30], [0, h, 0], d).q('kasa', [-a, h, 0], [w, 0, 0], [0, 0, 0.30], d);
    [-1, 1].forEach(s => k.k('sacb', s * (a - 0.03), 0, 0.17, 0.06, h, 0.10, renk, 0.006)); k.k('sacb', 0, h - 0.07, 0.17, w, 0.07, 0.10, renk, 0.006).k('tas', 0, 0, 0.22, w, 0.032, 0.62, '#cfc9bc', 0.008);
    [-1, 1].forEach(s => { const G = k.ic(s * (a + kw / 2 + 0.01), 0.03, 0.345); [-1, 1].forEach(q => G.k('sacb', q * (kw / 2 - 0.045), 0, 0, 0.09, 2.3, 0.05, renk, 0.006)); [[0, 0.24], [1.02, 0.10], [2.2, 0.10]].forEach(([y, b]) => G.k('sacb', 0, y, 0, kw, b, 0.048, renk, 0.006)); G.q('cam', [-kw / 2 + 0.08, 0.2, 0], [kw - 0.16, 0, 0], [0, 2.02, 0], [1, 1, 1]); G.g('metal', boru([[-kw / 2 + 0.10, 1.07, 0.03], [-kw / 2 + 0.10, 1.07, 0.075], [kw / 2 - 0.10, 1.07, 0.075], [kw / 2 - 0.10, 1.07, 0.03]], 0.013, { seg: 7, adim: 14, duz: true }), null, '#cfccc4'); });
  }

  // ---------- Korkuluk (dikmeler ve ince çubuklar) ----------
  function korkuluk(k, a, b) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, y = a[1], c = '#c2c3c1', n = Math.max(1, Math.round(L / 1.1)), p = t => [a[0] + ux * t, a[2] + uz * t];
    k.g('metal', boru([[a[0], y + 0.97, a[2]], [b[0], y + 0.97, b[2]]], 0.026, { seg: 10, adim: 2, duz: true, kubbe: 0.6 }), null, '#d2d2cf'); [0.10, 0.82].forEach(h => k.g('metal', boru([[a[0], y + h, a[2]], [b[0], y + h, b[2]]], 0.012, { seg: 6, adim: 1, duz: true }), null, c));
    for (let i = 0; i <= n; i++) { const [x, z] = p(Math.min(L - 0.03, Math.max(0.03, L * i / n))); k.g('metal', silindir(0.021, 0.021, 0.97, 10), yer(x, y, z), c).g('metal', silindir(0.045, 0.05, 0.014, 12), yer(x, y, z), c); }
    const m = Math.round(L / 0.125); for (let i = 1; i < m; i++) { const [x, z] = p(L * i / m); k.g('metal', silindir(0.0065, 0.0065, 0.72, 5), yer(x, y + 0.10, z), c); }
  }

  // ================= Bir katın iç kabuğu =================
  function icKabuk(kt) {
    const tb = new Torba(), k = new Kalem(tb), y0 = kt * KT, zy = kt ? KT : 0.02, tv = y0 + 3.3; let sn = kt * 4;
    const bos = (L, a, b) => L.map(([p, q]) => ({ t1: p, t2: q, y1: y0 + a, y2: y0 + b })), pen = (C, g = 0.8) => C.map(c => [c - g, c + g]), kp = L => bos(L, -1, 2.4), YAN = bos([[-6.5, -5], [5, 6.5]], 1, 2.3), UCK = kt ? [] : bos([[-0.8, 0.8]], -1, 2.4);
    for (const o of Okul.ODALAR) {
      if (o.kat !== kt) continue; const st = STIL[o.tur] || STIL.koridor, q = ic(o), yr = lin(o.tur === 'sinif' ? SINIF_R[sn++ % 8] : st.y), zr = lin(st.zr), sr = lin(['parke'].includes(st.z) ? '#7a5a3c' : '#5f5d58'), { x1, x2 } = q;
      const z1 = q.kor ? -1.5 : q.kz ? -9.9 : q.hol ? 1.5 : 1.7, z2 = q.kor ? 1.5 : q.kz ? (q.mer ? -1.5 : -1.7) : 9.9, us = q.mer && !kt ? KT : tv;
      // zemin ve tavan (merdiven boşluğu hariç)
      const s = o.x1 < 0 ? -1 : 1, X = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
      if (q.mer && kt) { yatay(k, st.z, ...X(17.1, 21.6), z1, z2, zy, true, zr); yatay(k, st.z, ...X(21.6, 23.9), z1, -8.1, zy, true, zr); yatay(k, st.z, ...X(21.6, 23.9), -1.6, z2, zy, true, zr); } else yatay(k, st.z, x1, x2, z1, z2, zy, true, zr);
      if (q.mer && !kt) { yatay(k, st.t, ...X(17.1, 21.6), z1, z2, tv, false, [0.8, 0.8, 0.8]); yatay(k, st.t, ...X(21.6, 23.9), -1.6, z2, tv, false, [0.8, 0.8, 0.8]); } else yatay(k, st.t, x1, x2, z1, z2, tv, false, [0.96, 0.96, 0.95], 0.3);
      // duvarlar
      const D = (e, c, n, a, b, L = []) => { yuz(k, 'duvar', e, c, n, a, b, zy, us, L, yr); supurge(k, e, c, n, a, b, zy, L, sr); };
      if (q.kz) D('x', -9.9, 1, x1, x2, bos(pen(KUZ), 1, 2.3)); else if (!q.kor) D('x', 9.9, -1, x1, x2, [...bos(pen(kt ? [...GUN, 0] : GUN), 1, 2.3), ...(kt ? [] : bos([[-1.3, 1.3]], -1, 2.4))]);
      if (!q.kor && !q.mer && !q.hol) D('x', q.kz ? -1.7 : 1.7, q.kz ? -1 : 1, x1, x2, kp(kapilar(q.kz, kt)));
      D('z', x1, 1, z1, z2, x1 < -23 ? [...YAN, ...UCK] : []); D('z', x2, -1, z1, z2, x2 > 23 ? [...YAN, ...UCK] : []);
      if (q.kor) { D('x', -1.5, 1, -17.1, 17.1, kp(KAPI.k)); if (kt) D('x', 1.5, -1, -23.9, 23.9, kp(kapilar(false, 1))); else { D('x', 1.5, -1, -23.9, -3.9, kp(KAPI.g)); D('x', 1.5, -1, 3.9, 23.9, kp(KAPI.g)); } }
    }
    KAPI.k.forEach(([a, b, y]) => odaKapisi(k, a, b, -1.6, -1, y, zy)); kapilar(false, kt).forEach(([a, b, y]) => odaKapisi(k, a, b, 1.6, 1, y, zy));
    // lambalar
    LAMBA.forEach(l => {
      if (l.kt !== kt || l.titrek) return; const oda = !l.kor;
      if (oda) { k.k('kasa', l.x, tv - 0.07, l.z, 1.24, 0.07, 0.31, '#e9e9e4', 0.012, { oyna: 0 }); k.q('isik', [l.x - 0.575, tv - 0.0712, l.z - 0.12], [1.15, 0, 0], [0, 0, 0.24], [1, 1, 1], { uv4: IUV.uzun }); }
      else gomme(k, 'isik', l.x, tv);
    });
    if (!kt) merdivenler(k); else [-1, 1].forEach(s => {      // boşluğun korkuluğu ve döşeme kenarı
      korkuluk(k, [s * 21.6, KT, -8.06], [s * 21.6, KT, -1.6]); korkuluk(k, [s * 21.63, KT, -1.6], [s * 23.85, KT, -1.6]);
      k.k('kasa', s * 21.59, KT - 0.31, -4.85, 0.05, 0.325, 6.5, '#d9d5ca', 0.006).k('kasa', s * 22.75, KT - 0.31, -1.59, 2.3, 0.325, 0.05, '#d9d5ca', 0.006);
    });
    const g = new T.Group(); g.name = 'kabuk' + kt; tb.bitir(g, M, { golgeYok: /^metal$/ }); g.children.forEach(m => { if (/^(mozaik|marley|parke|seramik|linolyum|metal)$/.test(m.name)) m.castShadow = false; });
    if (!kt) { const t2 = new Torba(), k2 = new Kalem(t2), l = LAMBA.find(x => x.titrek); gomme(k2, 'isikT', l.x, tv); t2.bitir(g, M); }
    return g;
  }
  function gomme(k, mat, x, tv) { k.q(mat, [x - 0.285, tv - 0.004, -0.285], [0.57, 0, 0], [0, 0, 0.57], [1, 1, 1], { uv4: IUV.kare }); [-1, 1].forEach(s => k.k('kasa', x + s * 0.295, tv - 0.014, 0, 0.022, 0.014, 0.61, '#efefea', 0).k('kasa', x, tv - 0.014, s * 0.295, 0.61, 0.014, 0.022, '#efefea', 0)); }
  function merdivenler(k) {
    const yr = lin(STIL.merdiven.y);
    for (const s of [-1, 1]) {
      const cx = s * 22.75, w = 2.3;
      for (let i = 0; i < 12; i++) {
        const z = -2.6 - i * 0.5, ust = (i + 1) * 0.3;      // z: rıhtın yeri
        k.q('tas', [cx - w / 2, ust - 0.3 + (i ? 0 : 0.02), z], [w, 0, 0], [0, 0.262, 0], '#c9c4b8', { oyna: 0.03 });
        if (i < 11) k.k('tas', cx, ust - 0.04, z - 0.235, w + (0.02), 0.04, 0.53, '#e6e1d6', 0.007, { oyna: 0.04 }).k('kasa', cx, ust, z - 0.025, w - 0.12, 0.0035, 0.045, '#3c3a37', 0);
        else k.k('tas', cx, ust - 0.045, z + 0.005, w, 0.044, 0.06, '#e6e1d6', 0.007);
        yuz(k, 'duvar', 'z', s * 21.6, -s, z - 0.5, z, 0.02, Math.min(3.3, ust - 0.03), [], yr);
      }
      yuz(k, 'duvar', 'z', s * 21.6, -s, -9.9, -8.6, 0.02, 3.3, [], yr);
      // duvar tarafında tutamak
      k.g('metal', boru([[s * 23.82, 1.12, -2.35], [s * 23.82, 1.20, -2.6], [s * 23.82, 4.5, -8.1], [s * 23.82, 4.52, -8.5]], 0.022, { seg: 8, adim: 16, duz: true, kubbe: 0.6 }), null, '#cfcfcc'); for (let i = 0; i < 6; i++) { const t = 0.05 + i * 0.18; k.g('metal', boru([[s * 23.9, 1.12 + 3.3 * t, -2.6 - 5.5 * t], [s * 23.82, 1.18 + 3.3 * t, -2.6 - 5.5 * t]], 0.009, { seg: 5, adim: 1, duz: true }), null, '#bdbdba'); }
    }
  }

  // ================= Dış cephe ve çatı =================
  function cephe() {
    const tb = new Torba(), k = new Kalem(tb), krem = lin('#d8d2c2'), somon = lin('#a0705f'), tasR = lin('#8d877c'), beyaz = lin('#e4e0d5');
    const BANT = [[0, 0.6, tasR], [0.6, 3.2, krem], [3.2, 3.62, somon], [3.62, 6.5, krem], [6.5, 6.95, somon]], iki = L => [0, KT].flatMap(y => L.map(([a, b]) => ({ t1: a, t2: b, y1: y + 1, y2: y + 2.3 })));
    const gen = C => C.map(c => [c - 0.8, c + 0.8]);
    for (const [a, b, r] of BANT) {
      const p = r === somon ? 0.02 : r === tasR ? 0.035 : 0;
      yuz(k, 'siva', 'x', -10.2 - p, -1, -24.3, 24.3, a, b, iki(gen(KUZ)), r); yuz(k, 'siva', 'x', 10.2 + p, 1, -24.3, 24.3, a, b, [...iki(gen(GUN)), { t1: -0.8, t2: 0.8, y1: 4.6, y2: 5.9 }, { t1: -1.3, t2: 1.3, y1: -1, y2: 2.4 }], r);
      [-1, 1].forEach(s => yuz(k, 'siva', 'z', s * (24.2 + p), s, -10.2, 10.2, a, b, [...iki([[-6.5, -5], [5, 6.5]]), { t1: -0.8, t2: 0.8, y1: -1, y2: 2.4 }], r));
    }
    // kat silmeleri ve köşeler
    [[3.19, 0.05], [3.60, 0.05], [6.48, 0.05]].forEach(([y, h]) => { [-1, 1].forEach(s => { k.k('kasa', 0, y, s * 10.22, 48.7, h, 0.09, '#dcd6c6', 0.01).k('kasa', s * 24.23, y, 0, 0.09, h, 20.4, '#dcd6c6', 0.01); }); });
    [-1, 1].forEach(s => [-1, 1].forEach(q => k.k('siva', s * 24.24, 0, q * 10.14, 0.22, 6.95, 0.24, '#ddd6c4', 0.02).g('kasa', silindir(0.055, 0.055, 6.9, 10), yer(s * 24.42, 0.05, q * 9.85), '#cfccc4')));
    // pencere söveleri
    const sove = F => { [-1, 1].forEach(s => F.k('kasa', s * 0.86, -0.02, 0.315, 0.12, 1.36, 0.05, '#e9e5da', 0.01)); F.k('kasa', 0, 1.3, 0.315, 1.84, 0.12, 0.06, '#e9e5da', 0.01); };
    for (const y of [0, KT]) { KUZ.forEach(c => { const F = k.ic(c, y + 1, -9.9, PI); pencere(F, 1.6, 1.3); sove(F); }); (y ? [...GUN, 0] : GUN).forEach(c => { const F = k.ic(c, y + 1, 9.9); pencere(F, 1.6, 1.3); sove(F); }); [-1, 1].forEach(s => [-5.75, 5.75].forEach(z => pencere(k.ic(s * 23.9, y + 1, z, s * PI / 2), 1.5, 1.3))); }
    // bölme duvarının cama dayandığı yerler: kalın dikme
    for (const y of [0, KT]) { [-14, -4, 4, 14].forEach(x => k.k('kasa', x, y + 1, 10.03, 0.21, 1.3, 0.26, '#e6e6e1', 0.006)); k.k('kasa', 8, y + 1, -10.03, 0.21, 1.3, 0.26, '#e6e6e1', 0.006); }
    disKapi(k.ic(0, 0, 9.9), 2.6, '#6e2b2a'); [-1, 1].forEach(s => { const F = k.ic(s * 23.9, 0, 0, s * PI / 2); disKapi(F, 1.6, '#6e2b2a'); F.k('kasa', 0, 2.72, 0.75, 2.3, 0.10, 0.95, '#d9d3c4', 0.012); [-1, 1].forEach(q => F.cubuk('metal', [q * 0.95, 2.80, 1.12], [q * 0.95, 3.5, 0.33], 0.022, 0.022, '#8d8d8a', 0)); });
    // giriş saçağı (sütunsuz, gergi çubuklu)
    k.k('siva', 0, 2.86, 10.82, 5.2, 0.24, 1.26, '#a0705f', 0.03).k('kasa', 0, 2.845, 10.82, 5.0, 0.02, 1.14, '#e8e4d8', 0.004); [-1, 1].forEach(s => { k.cubuk('metal', [s * 2.2, 3.08, 11.25], [s * 2.2, 4.35, 10.24], 0.03, 0.03, '#8d8d8a', 0); k.q('isik', [s * 1.3 - 0.12, 2.843, 10.75], [0.24, 0, 0], [0, 0, 0.24], [0.5, 0.45, 0.36], { uv4: IUV.duz }); });
    // çatı: saçak altı, oluk, dört eğimli kiremit, mahya, bacalar
    const E = 24.95, Z = 10.95, y = 7.28, R = 13.8, H = 3.15; yatay(k, 'kasa', -E, E, -Z, Z, 6.98, false, lin('#d8d2c3')); [-1, 1].forEach(s => { k.k('kasa', 0, 6.97, s * Z, E * 2, 0.26, 0.05, '#d3cdbf', 0.01).k('kasa', s * E, 6.97, 0, 0.05, 0.26, Z * 2, '#d3cdbf', 0.01); k.g('sacb', boru([[-E, 7.24, s * (Z + 0.08)], [E, 7.24, s * (Z + 0.08)]], 0.07, { seg: 8, adim: 1, duz: true }), null, '#a9a59b').g('sacb', boru([[s * (E + 0.08), 7.24, -Z], [s * (E + 0.08), 7.24, Z]], 0.07, { seg: 8, adim: 1, duz: true }), null, '#a9a59b'); });
    const kr = lin('#ffffff'), e = 0.10; k.q4('kiremit', [[-E - e, y - 0.02, Z + e], [E + e, y - 0.02, Z + e], [R, y + H, 0], [-R, y + H, 0]], kr).q4('kiremit', [[E + e, y - 0.02, -Z - e], [-E - e, y - 0.02, -Z - e], [-R, y + H, 0], [R, y + H, 0]], kr).ucgen('kiremit', [E + e, y - 0.02, Z + e], [E + e, y - 0.02, -Z - e], [R, y + H, 0], kr).ucgen('kiremit', [-E - e, y - 0.02, -Z - e], [-E - e, y - 0.02, Z + e], [-R, y + H, 0], kr);
    const mah = (a, b) => k.g('kiremit', boru([a, b], 0.10, { seg: 8, adim: 1, duz: true }), null, '#d9b9a8'); mah([-R, y + H, 0], [R, y + H, 0]); [-1, 1].forEach(s => [-1, 1].forEach(q => mah([s * R, y + H, 0], [s * (E + e), y, q * (Z + e)])));
    [[-9, 3.2], [10, -3.6]].forEach(([x, z]) => k.k('siva', x, y + 1.2, z, 0.9, 2.5, 0.7, '#d8ccb0', 0.02).k('kasa', x, y + 3.7, z, 1.1, 0.10, 0.9, '#a49d90', 0.02));
    [[-21.55, 21.55, -10.1, 10.1, 3.34, 3.56], [-24.1, 24.1, -10.1, 10.1, 6.94, 7.2], ...[-1, 1].flatMap(s => [[-10.1, -8.15], [-1.55, 10.1]].map(([a, b]) => [Math.min(s * 21.5, s * 24.1), Math.max(s * 21.5, s * 24.1), a, b, 3.34, 3.56]))].forEach(([a, b, c, d, e, f]) => k.k('golgelik', (a + b) / 2, e, (c + d) / 2, b - a, f - e, d - c, [1, 1, 1], 0));      // görünmez, sadece gölge yapar
    const g = new T.Group(); g.name = 'dis'; tb.bitir(g, M); return g;
  }

  // ================= Işık haritası ve eşya dibi karartısı =================
  const N = 1024, B = 96, px = B / N, ix = x => Math.round((x + B / 2) / px - 0.5), xi = i => (i + 0.5) * px - B / 2; let gokD = null, lamD = null;
  function gez(x1, x2, z1, z2, f) { for (let j = Math.max(0, ix(z1 - 8)), jj = Math.min(N - 1, ix(z2 - 8)); j <= jj; j++) for (let i = Math.max(0, ix(x1)), ii = Math.min(N - 1, ix(x2)); i <= ii; i++) f(j * N + i, xi(i), xi(j) + 8); }
  function isikHaritasi() {
    const S = [0, 1].map(() => new Float32Array(N * N).fill(1)), L = [0, 1].map(() => new Float32Array(N * N)), C = [0, 1].map(() => new Float32Array(N * N).fill(1)), { min, max, hypot, exp, pow } = Math;
    const uz = (x, z, b) => hypot(max(b.x1 - x, 0, x - b.x2), max(b.z1 - z, 0, z - b.z2));
    // dışarı: binaya yakın yerde gökyüzünün yarısı kapalı, ağaç altı gölgeli
    gez(-40, 40, -20, 36, (q, x, z) => { const d = uz(x, z, Okul.BINA); let s = 1 - 0.36 * exp(-d / 2.6); if (Math.abs(x) < 2.7 && z > 10 && z < 11.6) s *= 0.72; S[0][q] = s; S[1][q] = 1 - 0.30 * exp(-d / 2.6); C[0][q] = 1 - 0.40 * exp(-d / 0.2); });
    Okul.SUSLER.filter(s => s.tur === 'agacTepe').forEach(a => gez(a.x - 3.4, a.x + 3.4, a.z - 3.4, a.z + 3.4, (q, x, z) => { const d = hypot(x - a.x, z - a.z) / 3.2; if (d < 1) S[0][q] *= 1 - 0.34 * (1 - d * d); }));
    for (let kt = 0; kt < 2; kt++) {
      const OD = Okul.ODALAR.filter(o => o.kat === kt), isikK = (A, x, z, alan) => { let s = A.reduce((t, o) => t + o.A * o.s, 0) / alan * 0.80 + 0.035; for (const o of A) { const dx = x - o.x, dz = z - o.z, dn = dx * o.nx + dz * o.nz; if (dn <= 0) continue; s += o.A * o.s * (dn + 0.35) / (PI * pow(dx * dx + dz * dz + 0.7, 1.5)) * 2.0; } return s; };
      const bilgi = OD.filter(o => o.tur !== 'koridor').map(o => {
        const q = ic(o), A = [], x1 = o.x1, x2 = o.x2; (q.kz ? KUZ : kt ? [...GUN, 0] : GUN).forEach(c => { const a = max(x1, c - 0.8), b = min(x2, c + 0.8); if (b - a > 0.1) A.push({ x: (a + b) / 2, z: q.kz ? -9.95 : 9.95, nx: 0, nz: q.kz ? 1 : -1, A: (b - a) * 1.3, s: q.kz ? 0.92 : 1.30 }); });
        if (Math.abs(x1) === 24 || x2 === 24) { const s = x1 < 0 ? -1 : 1; A.push({ x: s * 23.95, z: q.kz ? -5.75 : 5.75, nx: -s, nz: 0, A: 1.95, s: 1 }); if (q.mer) A.push({ x: s * 22.7, z: -5, nx: -s * 0.7, nz: 0.7, A: 1.6, s: 0.8 }); }
        if (q.hol) A.push({ x: 0, z: 9.95, nx: 0, nz: -1, A: 6.2, s: 1.2 }); return { o, q, A, alan: (x2 - x1) * 8.4 };
      });
      const kA = []; bilgi.forEach(b => { const y = b.q.kz ? 1 : -1, z = b.q.kz ? -1.6 : 1.6, n = b.q.mer ? 3 : b.q.hol ? 4 : 0; if (n) { const w = (b.o.x2 - b.o.x1) / n; for (let i = 0; i < n; i++) { const x = b.o.x1 + (i + 0.5) * w; kA.push({ x, z, nx: 0, nz: y, A: w * 3.1, s: 0.8 * isikK(b.A, x, z - y * 0.6, b.alan) }); } } else kapilar(b.q.kz, kt).forEach(([a, c]) => { const x = (a + c) / 2; if (x > b.o.x1 && x < b.o.x2) kA.push({ x, z, nx: 0, nz: y, A: 2.7, s: 0.85 * isikK(b.A, x, z - y * 0.6, b.alan) }); }); });
      if (!kt) [-1, 1].forEach(s => kA.push({ x: s * 23.95, z: 0, nx: -s, nz: 0, A: 3.7, s: 1 }));
      const kor = OD.find(o => o.tur === 'koridor'); bilgi.push({ o: kor, q: ic(kor), A: kA, alan: 48 * 3.2 });
      bilgi.forEach(b => {
        const { o, q } = b, z1 = q.kor ? -1.6 : q.kz ? -10.05 : 1.6, z2 = q.kor ? 1.6 : q.kz ? -1.6 : 10.05, lm = LAMBA.filter(l => l.kt === kt && l.x > o.x1 - (q.kor ? 1 : 0) && l.x < o.x2 && l.z > z1 && l.z < z2), acik = q.kor ? LAMBA.filter(l => l.kt === kt && !l.kor && Math.abs(l.z) < 5 && (Math.abs(l.x) > 17 && l.z < 0 || !kt && Math.abs(l.x) < 4 && l.z > 0)) : (q.hol || q.mer) ? LAMBA.filter(l => l.kt === kt && l.kor && l.x > o.x1 && l.x < o.x2) : [];
        const w = { x1: o.x1 <= -24 ? -23.9 : o.x1 + 0.1, x2: o.x2 >= 24 ? 23.9 : o.x2 - 0.1, z1: q.kor ? -1.5 : q.kz ? -9.9 : 1.7, z2: q.kor ? 1.5 : q.kz ? -1.7 : 9.9 };
        gez(o.x1 <= -24 ? -24.05 : o.x1, o.x2 >= 24 ? 24.05 : o.x2, z1, z2, (i, x, z) => {
          S[kt][i] = min(1, isikK(b.A, x, z, b.alan)); let l = 0.02 * lm.length; for (const a of lm) l += 0.72 / (1 + ((x - a.x) ** 2 + (z - a.z) ** 2) * 0.34); for (const a of acik) l += 0.45 / (1 + ((x - a.x) ** 2 + (z - a.z) ** 2) * 0.34);
          L[kt][i] = min(1, l * 0.62); const d = min(x - w.x1, w.x2 - x, z - w.z1, w.z2 - z); C[kt][i] = 1 - 0.34 * exp(-max(d, 0) / 0.11);
        });
      });
    }
    // eşya dipleri
    const DOLU = new Set(['dolap', 'kitaplik', 'tezgah', 'mobilya', 'piyano', 'yatak', 'sandik', 'konteyner', 'cali', 'agac', 'bahceDuvar', 'bank', 'metal', 'merdiven', 'otobus', 'masa']);
    Okul.KUTULAR.forEach(b => { if (!DOLU.has(b.m)) return; const kt = b.y1 < 0.3 ? 0 : Math.abs(b.y1 - KT) < 0.1 ? 1 : -1; if (kt < 0) return; const t = b.m === 'masa' || b.m === 'bank' || b.m === 'yatak' || b.m === 'otobus' ? 0.52 : 0.30, gen = b.m === 'otobus' ? 0.35 : 0.13; gez(b.x1 - 0.7, b.x2 + 0.7, b.z1 - 0.7, b.z2 + 0.7, (i, x, z) => { const d = uz(x, z, b); C[kt][i] *= d <= 0 ? t : 1 - (1 - t) * 0.85 * exp(-d / gen); }); });
    const V = new Uint8Array(N * N * 4), W = new Uint8Array(N * N * 4); for (let q = 0; q < N * N; q++) { V[q * 4] = Math.sqrt(S[0][q]) * 255; V[q * 4 + 1] = Math.sqrt(S[1][q]) * 255; V[q * 4 + 2] = Math.sqrt(L[0][q]) * 255; V[q * 4 + 3] = Math.sqrt(L[1][q]) * 255; W[q * 4] = C[0][q] * 255; W[q * 4 + 1] = C[1][q] * 255; W[q * 4 + 3] = 255; }
    gokD = S; lamD = L; const tex = d => { const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
    Gorsel.ORTAK.zIsikH.value = tex(V); Gorsel.ORTAK.zTemas.value = tex(W);
  }
  // bir noktanın aydınlığı: [gök, lamba] (göz alışması bunu kullanır)
  function ornekle(x, y, z) { const i = ix(x), j = ix(z - 8); if (!gokD || i < 0 || j < 0 || i >= N || j >= N) return [1, 0]; const kt = y > 3.4 ? 1 : 0; return [gokD[kt][j * N + i], lamD[kt][j * N + i]]; }
  const icinde = p => Math.abs(p.x) < 24.05 && Math.abs(p.z) < 10.05 && p.y < 7;

  // ================= Kurulum ve görünürlük =================
  // gruplar: { g, kt: 0 | 1 | -1 (her zaman), esya: true (sadece yakın katta) }
  const gruplar = [];
  function ekle(scene, g, kt = -1, esya = false) { scene.add(g); gruplar.push({ g, kt, esya, kutu: esya ? new T.Box3().setFromObject(g) : null }); if (esya) g.traverse(m => { if (m.isMesh && m.castShadow) Gorsel.uzakHaric.push(m); }); siraEkle(g, kt < 0 ? -6 : esya ? -8 : -9, kt < 0 ? -9 : esya ? -2 : -3); return g; }
  function kur(scene) {
    malzemeler(); [0, 1].forEach(k => { const g = ekle(scene, icKabuk(k), k), y = k * KT; Gorsel.ortuEkle(scene, g, new T.Box3(new T.Vector3(-23.9, y + 0.03, -9.9), new T.Vector3(23.9, y + 3.29, 9.9))); });
    // dış cephe: dört yüz ve çatı ayrı parça
    for (const [, g] of Sekil.grupBol(cephe(), (x, y, z) => (y > 6.96 ? 'cati' : z > 9.95 ? 'g' : z < -9.95 ? 'k' : x < 0 ? 'b' : 'd'))) { ekle(scene, g); Gorsel.ortuEkle(scene, g, null, 0.02); }
  }
  // Çizim sırası: öndeki büyük yüzeyler önce çizilirse arkada kalanlar boyanmaz (içeride duvarlar, dışarıda cephe ve bahçe önce)
  let sira = -1; const siralar = [];
  function siraEkle(g, ic, dis) { siralar.push([g, ic, dis]); sira = -1; }
  function siraKur(icte) { if (sira === icte) return; sira = icte; siralar.forEach(([g, a, b]) => g.traverse(m => { if (m.isMesh && !m.material.transparent) m.renderOrder = icte ? a : b; })); }
  const UZAK = { dusuk: [6, 7, 13], orta: [11, 7, 16], yuksek: [18, 12, 24], ultra: [60, 60, 60] };      // [dışarıdan, odadan, koridordan] metre
  function guncelle(p, zaman) {
    const icte = icinde(p), kt = p.y > 3.4 ? 1 : 0, u = Math.abs(p.x);
    siraKur(icte ? 1 : 0);
    // eşya: 1 = oda, 2 = koridor. Dışarıdan ya da başka odadan bakınca uzaktaki odaların eşyası çizilmez
    const [dis, oda, kor] = UZAK[Gorsel.kalite] || UZAK.yuksek, odada = Math.abs(p.z) > 1.9;
    for (const q of gruplar) {
      let v = true; if (q.kt >= 0) { const m = q.esya ? q.kutu.distanceToPoint(p) : 0; if (!icte) v = !q.esya || m < (q.esya === 2 ? dis * 2 : dis); else if (q.kt !== kt) v = q.esya ? u > 15.5 && m < 9 : u > 8.5; else if (q.esya === 1) v = m < (odada ? oda : kor); }
      q.g.visible = v;
    }
    if (M.isikT) { const t = zaman % 7.3, a = t < 0.05 || t > 0.14 && t < 0.22 || t > 0.9 && t < 0.95 || t > 4.1 && t < 4.16 ? 0.12 : 1; M.isikT.color.setRGB(5.4 * a, 5.5 * a, 5.3 * a); }
    return icte;
  }

  return { M, DOKULAR, IUV, malzemeler, Torba, Kalem, ton, lin, kutuAl, parcala, yuz, yatay, KUZ, GUN, KAPI, kapilar, STIL, LAMBA, AZ, ekle, siraEkle, kur, guncelle, isikHaritasi, ornekle, icinde, gruplar };
})();
