// =============================================================
// Alın Yazısı - ÖĞRENCİLER
// Ağlar ve gölgelendirici model.js'te, hareket hareket.js'te; burada kişiler kurulur: alındaki dört haneli sayı,
// oyuncu/takım rengi, sırttaki bayrak, dürbün, buz ve elenince yere oturma.
// Kullanım: await Karakter.hazirla(ilerle); K = Karakter.yap(renk, takim, no); sahneye K.g eklenir;
// her kare Karakter.guncelle(K, durum, dt, uzaklik); Karakter.numaraYaz(K, n); Karakter.sirtBayrak(K, takim|null); Karakter.sil(K)
// Karakter +z yönüne bakar; grup.rotation.y = PI/2 - yaw.
// =============================================================
const Karakter = (() => {
  const T = THREE, H = Hareket, NK = H.NK, { min, max, sin, cos, PI, exp, abs, floor } = Math;
  const RENKLER = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0xfb8c00, 0x00acc1, 0xd81b60, 0x6d4c41, 0x546e7a], TAKIM_RENK = [0xd8352a, 0x2a6ad8];
  // yüz boyası: saç/kaş rengi, göz rengi, şakak ve ensedeki saç dibi
  const YUZ = [
    { sac: '#2b1d13', goz: '#4a301c', dip: 0.85 }, { sac: '#23160e', goz: '#38241a', dip: 0.80 }, { sac: '#5b3d25', goz: '#5f4a2a', dip: 0.85 },
    { sac: '#3a2416', goz: '#5a3d22', dip: 0.75, kadin: 1 }, { sac: '#6b4424', goz: '#5e4e2c', dip: 0.70, kadin: 1 }, { sac: '#3d291a', goz: '#4d3420', dip: 0, kadin: 1 },
    { sac: '#17110e', goz: '#2e1d14', dip: 0.80 }, { sac: '#4b2c1c', goz: '#4b3826', dip: 0.75, kadin: 1 },
  ];
  const SIRA = [0, 3, 1, 4, 2, 5, 6, 7];      // no → tip: yan yana gelenler farklı olsun
  const UZAK = { dusuk: 6, orta: 8, yuksek: 11, ultra: 14 };      // tam ayrıntılı modelin kullanıldığı uzaklık (m)

  // ---------- Hazırlık: her adım kısa, sayfa donmaz ----------
  const nefes = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  let soz = null;
  function hazirla(ilerle) {
    return soz ??= (async () => {
      const nk = Model.KATMAN.length, nt = YUZ.length, n = nk + nt; let i = 0; const adim = async () => { ilerle?.(++i / n); await nefes(); };
      Model.dokuBasla(); for (let q = 0; q < nk; q++) { Model.dokuKatman(q); await adim(); } Model.dokuBitir(); for (let q = 0; q < nt; q++) { Model.geo(q); bantOlc(q); await adim(); } ortak(); return true;
    })();
  }

  // ---------- Alın bandı ----------
  // kart ölçüsü eski modeldekiyle aynı (0.34 x 0.125 m); hafif kavisli; saçın önünde durur, hiçbir şey onu örtmez
  const KW = 0.34, KH = 0.125, KR = 0.78, CW = 512, CH = 256, YH = 192;
  function bantOlc(no) {
    const t = H.tipi(no), g = Model.geo(no), P = g.attributes.position.array, X = g.attributes.zX.array, y0 = t.J[13] - 0.012, by = H.BANT_AYAK - y0; let bz = 0.05;
    for (let i = 0, n = P.length / 3; i < n; i++) { const s = X[i * 4 + 1]; if (s !== 9 && s !== 33 && s !== 35 && s !== 10) continue; const x = P[i * 3], y = P[i * 3 + 1] - t.J[13] - by, z = P[i * 3 + 2] - t.J[14]; if (z < 0 || abs(x) > KW / 2 || abs(y) > KH / 2 + 0.004) continue; bz = max(bz, z + x * x / (2 * KR)); }
    t.by = by; t.bz = bz + 0.0115;
  }
  let kartGeo = null;
  function kartKur() {
    const nx = 10, P = [], N = [], U = [], I = [], k = 0.0045, vA = (CH - YH) / CH, koy = (z0, ters) => {
      const o = P.length / 3; for (let j = 0; j < 2; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, x = (u - 0.5) * KW, a = x / KR; P.push(x, (j - 0.5) * KH, -x * x / (2 * KR) + z0); N.push(ters * sin(a), 0, ters * cos(a)); U.push(u, ters > 0 ? vA + j * (1 - vA) : 0.12); }
      for (let i = 0; i < nx; i++) { const a = o + i, b = a + nx + 1; if (ters > 0) I.push(a, a + 1, b + 1, a, b + 1, b); else I.push(a, b + 1, a + 1, a, b, b + 1); } return o;
    }, a = koy(0, 1), b = koy(-k, -1);
    // kenar: ön ve arka yüzü birleştiren ince şerit (arka yüzün gri köşeleri + öne kopya)
    const cev = []; for (let i = 0; i <= nx; i++) cev.push(i); for (let i = nx; i >= 0; i--) cev.push(nx + 1 + i); const c0 = P.length / 3; for (const q of [a, b]) for (const i of cev) { const v = (q + i) * 3; P.push(P[v], P[v + 1], P[v + 2]); N.push(0, 0, 1); U.push(0.5, 0.12); }
    const m = cev.length; for (let i = 0; i < m; i++) { const j = (i + 1) % m, p = c0 + i, q = c0 + j; I.push(p, p + m, q + m, p, q + m, q); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  function numaraYaz(K, n) {
    const y = n || n === 0 ? String(n) : '????'; if (y === K.sayi) return; K.sayi = y; const x = K.tuval.getContext('2d');
    x.fillStyle = '#6b6964'; x.fillRect(0, 0, CW, CH); x.fillStyle = '#ffffff'; x.fillRect(0, 0, CW, YH); x.fillStyle = '#c82020'; x.fillRect(0, 0, CW, 14); x.fillRect(0, YH - 14, CW, 14);
    x.fillStyle = '#000'; x.font = 'bold 156px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(y, CW / 2, YH / 2 + 6); K.kartDoku.needsUpdate = true;
  }

  // ---------- Paylaşılan küçük ağlar: dürbün, buz, bayrak direği ----------
  function birles(L) {   // [geometri, renk] → tek ağ (köşe renkli)
    const P = [], N = [], C = [], I = [], c = new T.Color(); for (const [g, r] of L) { const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal; c.set(r); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); } for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + o); g.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  const tornaZ = (L, dil = 20) => new T.LatheGeometry(L.map(([r, z]) => new T.Vector2(r, z)), dil).rotateX(PI / 2);      // z ekseni boyunca torna: [yarıçap, z]
  let O = null;
  function ortak() {
    if (O) return O; const mal = (o, ad) => { const m = new T.MeshStandardMaterial(o); m.name = ad; m.userData.paylasimli = true; return m; };
    // dürbün: iki gövde, mercekler, köprü (göz hizasında, orta nokta 0,0,0; ileri +z)
    const d = []; for (const s of [1, -1]) { const x = s * 0.0325; d.push([tornaZ([[0.0001, 0.010], [0.0125, 0.010], [0.0165, 0.012], [0.0165, 0.030], [0.0135, 0.034], [0.0135, 0.052], [0.0190, 0.064], [0.0225, 0.112], [0.0235, 0.114], [0.0235, 0.140], [0.0205, 0.140], [0.0200, 0.134]]).translate(x, 0, 0), 0x1b1d20], [tornaZ([[0.0200, 0.134], [0.0120, 0.1365], [0.0001, 0.1375]]).translate(x, 0, 0), 0x18304a], [tornaZ([[0.0239, 0.120], [0.0243, 0.121], [0.0243, 0.127], [0.0239, 0.128]]).translate(x, 0, 0), 0x7c1f22]); }
    d.push([new T.BoxGeometry(0.044, 0.010, 0.030).translate(0, 0.003, 0.072), 0x222428], [tornaZ([[0.0001, 0.050], [0.0065, 0.050], [0.0065, 0.066], [0.0001, 0.066]], 12).translate(0, 0.008, 0), 0x2c2f34]);
    // buz: köşeli, düzensiz blok
    const b = new T.IcosahedronGeometry(1, 3), p = b.attributes.position, h = (x, y, z) => { const q = sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return q - floor(q); };
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = (abs(x) ** 3.2 + abs(y) ** 5 + abs(z) ** 3.2) ** (-1 / 3.6), k = n * (0.95 + 0.09 * h(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50))); p.setXYZ(i, x * k * 0.42, max(0.004, 0.965 + y * k * 0.985), z * k * 0.415); } b.computeVertexNormals();
    // direk: sırttaki küçük yuvadan çıkar, hafif geriye yatar (bayrağın yeri eskisiyle aynı)
    const dir = new T.Vector3(0.012, 1.30, -0.145), dg = new T.CylinderGeometry(0.0105, 0.0125, dir.length(), 10).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize())).translate(0.108 + dir.x / 2, 0.965 + dir.y / 2, -0.158 + dir.z / 2);
    const direk = [[dg, 0xd9d9d6], [new T.SphereGeometry(0.019, 12, 8).translate(0.108 + dir.x, 0.965 + dir.y + 0.008, -0.158 + dir.z), 0xc9a24a], [new T.BoxGeometry(0.046, 0.150, 0.036).translate(0.109, 1.045, -0.163), 0x26282e]];
    return (O = { durbun: birles(d), durbunM: mal({ vertexColors: true, roughness: 0.42, metalness: 0.15 }, 'durbun'), buz: b, buzM: mal({ color: 0x9ae0ff, roughness: 0.10, metalness: 0, transparent: true, opacity: 0.34, depthWrite: false, emissive: 0x2a6a90, emissiveIntensity: 0.10 }, 'buz'), direk: birles(direk), direkM: mal({ vertexColors: true, roughness: 0.45, metalness: 0.2 }, 'direk'), kart: (kartGeo = kartKur()) });
  }

  // ---------- İskelet: kemikler ve kişinin boyası tek küçük dokuda ----------
  class Iskelet {
    constructor() { this.boneMatrices = new Float32Array(1024); const t = this.boneTexture = new T.DataTexture(this.boneMatrices, 16, 16, T.RGBAFormat, T.FloatType); t.needsUpdate = true; this.boneTextureSize = 16; this.bones = []; this.boneInverses = []; this.frame = -1; }
    update() { }
    dispose() { this.boneTexture.dispose(); }
  }
  // kemik dönüşlerini gölgelendiricinin okuyacağı yere yaz
  function durusYaz(K, dt) {
    const h = K.h; H.coz(h, dt, K.lod); const { R, P, t } = h, J = t.J, B = K.isk.boneMatrices;
    for (let b = 0, i = 0, r = 0, j = 0; b < NK; b++, i += 16, r += 9, j += 3) {
      const x = J[j], y = J[j + 1], z = J[j + 2]; B[i] = R[r]; B[i + 1] = R[r + 3]; B[i + 2] = R[r + 6]; B[i + 4] = R[r + 1]; B[i + 5] = R[r + 4]; B[i + 6] = R[r + 7]; B[i + 8] = R[r + 2]; B[i + 9] = R[r + 5]; B[i + 10] = R[r + 8];
      B[i + 12] = P[j] - R[r] * x - R[r + 1] * y - R[r + 2] * z; B[i + 13] = P[j + 1] - R[r + 3] * x - R[r + 4] * y - R[r + 5] * z; B[i + 14] = P[j + 2] - R[r + 6] * x - R[r + 7] * y - R[r + 8] * z; B[i + 15] = 1;
    }
    B[960] = h.kirp; B[961] = h.gozX; B[962] = h.gozY; B[983] = K.kiragi; K.isk.boneTexture.needsUpdate = true;
  }
  // m ağını b kemiğine bağla: (x, y, z) kemiğe göre yer, e: ölçek
  function bagla(K, m, b, x, y, z, e = 1) {
    const { R, P } = K.h, r = b * 9, p = b * 3, M = m.matrix.elements; M[0] = R[r] * e; M[1] = R[r + 3] * e; M[2] = R[r + 6] * e; M[4] = R[r + 1] * e; M[5] = R[r + 4] * e; M[6] = R[r + 7] * e; M[8] = R[r + 2] * e; M[9] = R[r + 5] * e; M[10] = R[r + 8] * e;
    M[12] = P[p] + R[r] * x + R[r + 1] * y + R[r + 2] * z; M[13] = P[p + 1] + R[r + 3] * x + R[r + 4] * y + R[r + 5] * z; M[14] = P[p + 2] + R[r + 6] * x + R[r + 7] * y + R[r + 8] * z; m.matrixWorldNeedsUpdate = true;
  }

  // ---------- Kişi kur ----------
  const _c = new T.Color(), YOK = () => { };
  function ag(K, mal, ad) { const m = new T.SkinnedMesh(K.geo, mal); m.name = 'ogrenci-' + ad; m.skeleton = K.isk; m.bindMode = 'detached'; m.matrixAutoUpdate = false; m.raycast = YOK; m.boundingSphere = K.kure; m.boundingBox = K.geo.boundingBox; return m; }
  function parca(K, geo, mal, ad) { const m = new T.Mesh(geo, mal); m.name = ad; m.matrixAutoUpdate = false; m.raycast = YOK; K.g.add(m); return m; }
  // renk: '#rrggbb', 0xrrggbb ya da RENKLER sırası
  const renkAl = r => _c.set(typeof r === 'number' && r >= 0 && r < RENKLER.length ? RENKLER[r | 0] : r ?? RENKLER[0]);
  function yap(renk, takim, no = 0) {
    ortak(); const tip = SIRA[((no | 0) % SIRA.length + SIRA.length) % SIRA.length], y = YUZ[tip], geo = Model.geo(tip); bantOlc(tip); const h = H.kur(tip), v = h.t.v, A = geo.userData.aralik, g = new T.Group(); g.name = 'ogrenci';
    const K = { g, tip, no, h, geo, isk: new Iskelet(), kure: new T.Sphere(new T.Vector3(0, 0.95, 0), 1.35), lod: 0, sayi: null, kiragi: 0, bayrak: null, buz: null, durbun: null };
    const B = K.isk.boneMatrices, boya = (i, c) => { B[i] = c.r; B[i + 1] = c.g; B[i + 2] = c.b; }; boya(964, _c.set(y.sac)); boya(968, _c.set(y.goz)); B[971] = y.dip; B[963] = v.J[Model.KN.kolL][0] / v.s; B[972] = 1 / v.s; B[973] = v.dip; B[974] = v.bas; const te = v.mt.find(q => q[2] === 10); _c.set(te ? te[0] : 0xd0a080); B[976] = _c.r; B[977] = y.kadin || 0; B[978] = _c.g; B[979] = _c.b;
    // süveter/hırka: takım (yoksa oyuncu) rengi · kravat, çanta, toka: takımda oyuncu rengi, tekte aynı rengin koyusu
    const tk = takim !== null && takim !== undefined && takim >= 0; if (tk) { boya(980, _c.set(TAKIM_RENK[takim] ?? takim)); boya(984, renkAl(renk)); } else { boya(980, renkAl(renk)); _c.multiplyScalar(0.30); boya(984, _c); }
    const govde = K.govde = ag(K, Model.mal('giysi'), 'govde'), ten = K.ten = ag(K, Model.mal('ten'), 'ten'); govde.castShadow = govde.receiveShadow = ten.receiveShadow = true; govde.customDepthMaterial = Model.golgeMal();
    govde.onBeforeRender = () => { const a = A[K.lod + 1]; geo.setDrawRange(a[0], a[1]); }; ten.onBeforeRender = () => { geo.setDrawRange(A[0][0], A[0][1]); }; govde.onBeforeShadow = () => { const a = A[K.golgeYakin ? 2 : 3]; geo.setDrawRange(a[0], a[1]); }; g.add(govde, ten);
    // alındaki sayı kartı: ışıktan etkilenmez, hep okunur
    K.tuval = document.createElement('canvas'); K.tuval.width = CW; K.tuval.height = CH; const d = K.kartDoku = new T.CanvasTexture(K.tuval); d.colorSpace = T.SRGBColorSpace; d.anisotropy = 8; const mo = { map: d, color: 0xffffff }; K.kart = parca(K, kartGeo, typeof Gorsel !== 'undefined' && Gorsel.netMat ? Gorsel.netMat(mo, T.MeshBasicMaterial) : new T.MeshBasicMaterial({ ...mo, toneMapped: false }), 'alin-karti'); numaraYaz(K, null);
    H.ilerle(h, 0, 0, 0, 0, 0.016); h.ilk = true; durusYaz(K, 0.016); bagla(K, K.kart, H.BAS, 0, h.t.by, h.t.bz); return K;
  }

  // ---------- Her kare ----------
  // s = { x, y, z, yaw, pitch, hiz, kos, geri, yerde, egik, egim, donmus, durbun }
  function guncelle(K, s, dt, uzaklik = 0) {
    const g = K.g, h = K.h; g.position.set(s.x, s.y, s.z); g.rotation.y = PI / 2 - s.yaw; dt = min(dt, 0.1);
    h.yerde = !!s.yerde; h.don = !!s.donmus; h.egH = s.egik ? 1 : 0; h.kosH = s.kos && s.hiz > 0.4 ? 1 : 0; h.yanH = s.egim || 0; h.pitch = s.pitch || 0; h.durH = s.durbun ? 1 : 0; H.ilerle(h, s.x, s.y, s.z, g.rotation.y, dt, s.basti);
    const yk = UZAK[typeof Gorsel === 'undefined' ? 'yuksek' : Gorsel.kalite] || 12, l = uzaklik < (K.lod === 0 ? yk + 0.5 : yk - 0.5) ? 0 : uzaklik < (K.lod <= 1 ? 62 : 58) ? 1 : 2; K.lod = l; K.ten.visible = l === 0; K.govde.castShadow = uzaklik < 45; K.golgeYakin = uzaklik < 6; ayakGolge(K, s);
    K.kiragi += ((s.donmus ? 1 : 0) - K.kiragi) * (1 - exp(-dt / 0.12)); if (K.kiragi < 0.004) K.kiragi = 0; durusYaz(K, s.donmus ? 0 : dt); bagla(K, K.kart, H.BAS, 0, h.t.by, h.t.bz);
    if (s.durbun || K.durbun) { const m = K.durbun ??= durbunYap(K), G = h.t.GOZ, J = h.t.J, e = h.dur; m.visible = e > 0.25; if (m.visible) bagla(K, m, H.BAS, 0, G[1] - J[13] - 0.10 * (1 - e), G[2] - J[14] + 0.012 + 0.05 * (1 - e)); }
    if (s.donmus || K.buz) { const m = K.buz ??= buzYap(K); m.visible = K.kiragi > 0.05; if (m.visible) { const q = 1 - 0.165 * h.eg, b = 0.86 + 0.14 * K.kiragi, M = m.matrix.elements; M[0] = M[10] = b * (1 + 0.10 * h.eg); M[5] = b * q; M[14] = 0.03 + 0.08 * h.eg; m.matrixWorldNeedsUpdate = true; } }
    if (K.bayrak?.visible) bayrakSalla(K, dt);
  }
  // ---------- Ayak altındaki yumuşak gölge: herkes tek çizimde (yer x (1 - gölge)); koyuluğu kişiye göre: okulun içi çok aydınlık, orada daha koyu ----------
  const AG_EN = 24, agKim = []; let agTop = null;
  function agSakla(i) { const M = agTop.instanceMatrix.array, j = i * 16; M[j] = M[j + 2] = M[j + 5] = M[j + 8] = M[j + 10] = 0; agTop.instanceMatrix.needsUpdate = true; }
  function ayakGolge(K, s) {
    const g = K.g, h = K.h; if (!g.parent) return;
    if (!agTop) {
      const n = 64, v = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = max(0, min(1, (1 - Math.hypot((i + 0.5) / n * 2 - 1, (j + 0.5) / n * 2 - 1)) * 1.25)), q = (j * n + i) * 4; v[q] = v[q + 1] = v[q + 2] = Math.round(255 * a * a * (3 - 2 * a)); v[q + 3] = 255; }
      const doku = new T.DataTexture(v, n, n, T.RGBAFormat); doku.magFilter = doku.minFilter = T.LinearFilter; doku.needsUpdate = true;
      agTop = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: doku, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.OneMinusSrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false, fog: false }), AG_EN);
      agTop.name = 'ayak-golgeleri'; agTop.frustumCulled = false; agTop.raycast = YOK; agTop.renderOrder = 1; agTop.count = 0; agTop.instanceMatrix.setUsage(T.DynamicDrawUsage); agTop.instanceColor = new T.InstancedBufferAttribute(new Float32Array(AG_EN * 3), 3); agTop.instanceColor.setUsage(T.DynamicDrawUsage);
      agTop.onBeforeRender = () => { for (let i = 0; i < agKim.length; i++) { const k = agKim[i]; if (k && !(k.g.visible && k.g.parent) && agTop.instanceMatrix.array[i * 16 + 5]) agSakla(i); } };      // gizlenen kişinin gölgesi yerde kalmasın
    }
    if (agTop.parent !== g.parent) g.parent.add(agTop);
    if (K.agNo === undefined) { let i = agKim.indexOf(null); if (i < 0) i = agKim.length; if (i >= AG_EN) return; agKim[i] = K; K.agNo = i; agTop.count = agKim.length; K.yerY = s.y; }
    if (s.yerde) K.yerY = s.y; if (!g.visible) { agSakla(K.agNo); return; }
    const y = max(0, min(3, s.y - K.yerY)), e = h.eg, w = (0.76 + 0.22 * e + 0.10 * h.kos + 0.4 * y) * (1 + 0.25 * h.dus), koyu = (abs(s.x) < 24 && abs(s.z) < 10 ? 0.86 : 0.55) * exp(-y * 1.5), R = agTop.instanceColor.array, l = w * (1.12 + 0.25 * h.dus), t = 0.02 + 0.10 * e, c = cos(g.rotation.y), q = sin(g.rotation.y), M = agTop.instanceMatrix.array, j = K.agNo * 16;
    M[j] = c * w; M[j + 2] = -q * w; M[j + 5] = 1; M[j + 8] = q * l; M[j + 10] = c * l; M[j + 12] = s.x + q * t; M[j + 13] = K.yerY + 0.030; M[j + 14] = s.z + c * t; M[j + 15] = 1; R[K.agNo * 3] = R[K.agNo * 3 + 1] = R[K.agNo * 3 + 2] = koyu; agTop.instanceMatrix.needsUpdate = agTop.instanceColor.needsUpdate = true;      // okulun içinde döşeme 2 cm yukarıda: gölge onun da üstünde kalır
  }
  const durbunYap = K => { const m = parca(K, O.durbun, O.durbunM, 'durbun'); m.castShadow = true; return m; }, buzYap = K => { const m = parca(K, O.buz, O.buzM, 'buz'); m.renderOrder = 2; return m; };

  // ---------- Sırttaki bayrak ----------
  const BX = 9, BY = 4;
  function sirtBayrak(K, takim) {
    if (takim === null || takim === undefined || takim === false) { if (K.bayrak) K.bayrak.visible = K.direk.visible = false; return; }
    if (!K.bayrak) {
      K.direk = parca(K, O.direk, O.direkM, 'bayrak-direk'); K.direk.castShadow = true; const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: T.DoubleSide }); m.name = 'sirt-bayragi';
      const b = K.bayrak = parca(K, new T.PlaneGeometry(0.6, 0.4, BX, BY), m, 'sirt-bayragi'); b.castShadow = true; b.geometry.boundingSphere = new T.Sphere(new T.Vector3(0.12, 2.06, -0.6), 0.55); K.dalga = Math.random() * 9;
    }
    const m = K.bayrak.material; m.color.set(TAKIM_RENK[takim] ?? takim); m.emissive.copy(m.color); m.emissiveIntensity = 0.3; K.bayrak.visible = K.direk.visible = true; bayrakSalla(K, 0);
  }
  function bayrakSalla(K, dt) {
    const h = K.h, J = h.t.J, hz = min(1, h.v / 5), p = K.bayrak.geometry.attributes.position, t = (K.dalga += dt * (3.2 + 7 * hz)), n = K.bayrak.geometry.attributes.normal;
    for (let i = 0; i < p.count; i++) { const u = (i % (BX + 1)) / BX, w = 0.5 - floor(i / (BX + 1)) / BY, a = t - u * 5.5 + w * 0.9, gen = 0.018 + 0.052 * u, yat = u * (h.donme * 0.035); p.setXYZ(i, 0.120 + sin(a) * gen * u ** 0.4 + yat, 2.06 + w * 0.4 - u * u * 0.10 * (1 - hz), -0.304 - u * (0.585 - 0.03 * (1 - hz))); n.setXYZ(i, 1, 0, cos(a) * gen * 9); } p.needsUpdate = n.needsUpdate = true;
    const b = H.GOGUS, x = -J[b * 3], y = -J[b * 3 + 1], z = -J[b * 3 + 2]; bagla(K, K.bayrak, b, x, y, z); bagla(K, K.direk, b, x, y, z);
  }

  // ---------- Elenince olduğu yere oturur (isteğe bağlı) ----------
  function dusur(K) { K.h.dusH = 1; }
  function kaldir(K) { K.h.dusH = 0; }

  function beklet(K) { if (K.agNo !== undefined) { agKim[K.agNo] = null; agSakla(K.agNo); K.agNo = undefined; } K.g.removeFromParent(); }      // sahneden al ama silme (yüklemedeki prova öğrencileri: ekran kartı programları elde kalsın)
  function sil(K) { if (!K || !K.isk) return; K.isk.dispose(); K.kartDoku.dispose(); K.kart.material.dispose(); if (K.agNo !== undefined) { agKim[K.agNo] = null; agSakla(K.agNo); K.agNo = undefined; } if (K.bayrak) { K.bayrak.geometry.dispose(); K.bayrak.material.dispose(); } K.g.removeFromParent(); K.g.clear(); K.isk = null; }

  return { RENKLER, TAKIM_RENK, hazirla, yap, guncelle, numaraYaz, sirtBayrak, dusur, kaldir, beklet, sil };
})();
