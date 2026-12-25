// Oyun Dükkanı kapağı ve simge: oyunun gerçek okulunda "fotoğraf" çeker (oyunun parçası değil, geliştirme aracı).
// Aynı kare; mercek, piksel ve güneş her seferinde azıcık kaydırılarak onlarca kez çizilir, ortalaması alınır: gerçek mercek bulanıklığı, pürüzsüz kenar, yumuşak gölge.
//   Oyun sayfasında (index.html?grafik=ultra&saat=ikindi): kapak-yazi.js ve bu dosya yüklenir, sonra: await Kapak.kur(); await Kapak.cek('ad', 24)
const Kapak = (() => {
  const T = THREE, PI = Math.PI, V3 = (x, y, z) => new T.Vector3(x, y, z), W = 1280, H = 800, bekle = ms => new Promise(r => setTimeout(r, ms));
  let S = null, ciz0 = null; const kisiler = [];
  // yerel eksen: x sağ, y yukarı, z kameraya doğru. aci: -PI/2 kamera koridor boyunca doğuya, 0 bahçeden okula (kuzeye) bakar
  const YER = { x: -17.0, y: 0, z: 0, aci: -PI / 2 }, dunya = (x, z) => { const c = Math.cos(YER.aci), q = Math.sin(YER.aci); return [YER.x + x * c + z * q, YER.z - x * q + z * c]; }, yon = a => { const [x0, z0] = dunya(0, 0), [x, z] = dunya(Math.sin(a), Math.cos(a)); return Math.atan2(z - z0, x - x0); };      // a: 0 kameraya bakar, + sağa döner (radyan)
  function kisi({ renk, no, x, z, a = 0, sayi, tk = -1, d = {}, kos = 0, faz = null, egim = 0, bak = 0 }) {
    const K = Sahne.karakterYap(renk, tk, no), [wx, wz] = dunya(x, z), yaw = yon(a), hiz = kos ? (kos > 1 ? 5.4 : 3.6) : 0, s = { x: wx, y: YER.y, z: wz, yaw, pitch: bak, hiz, kos: kos > 1, yerde: true, egim, ...d };
    Sahne.numaraYaz(K, String(sayi)); let n = 90; const adim = 1 / 60;
    const yuru = t => { const g = hiz * t; Sahne.karakterGuncelle(K, { ...s, x: wx - Math.cos(yaw) * g, z: wz - Math.sin(yaw) * g }, adim); };
    for (let i = n; i >= 0; i--) yuru(i * adim); if (hiz && faz !== null) { let j = 0; while (j++ < 90 && Math.abs(((K.h.faz - faz + 1.5) % 1) - 0.5) > 0.012) { for (const k of [1]) { s.x = wx; yuruSon(K, s, hiz, yaw, j * adim * 0.5); } } }
    kisiler.push(K); return K;
  }
  const yuruSon = (K, s, hiz, yaw, t) => Sahne.karakterGuncelle(K, { ...s, x: s.x + Math.cos(yaw) * hiz * t, z: s.z + Math.sin(yaw) * hiz * t }, 1 / 120);
  function temel() {
    ciz0 = Sahne.ciz; Sahne.ciz = () => { }; Sahne.menuKamera = () => { }; Sahne.kameraFP = () => { }; Gorsel.sabit = true; Gorsel.dinamik = 1; document.querySelectorAll('body > *:not(canvas):not(script)').forEach(e => { e.style.display = 'none'; });
    S = new T.Group(); S.position.set(YER.x, YER.y, YER.z); S.rotation.y = YER.aci; Sahne.scene.add(S);
  }
  const ekle = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const a = new T.Mesh(g, m); a.position.set(x, y, z); a.rotation.set(rx, ry, rz); a.castShadow = a.receiveShadow = true; S.add(a); return a; };
  // Kadro: bütün öğrenci tipleri yan yana (kapakta kimin duracağını seçmek için)
  function kadro() { temel(); for (let i = 0; i < 10; i++) kisi({ renk: i, no: i, x: (i % 5 - 2) * 0.62, z: i < 5 ? 0 : -1.5, sayi: String(i).repeat(4) }); }
  // tahtadaki tebeşir izleri: silinmiş tozlar, alnı numaralı çöp adam, küçük karalamalar
  function tebesir(en, boy) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * boy / en); const g = c.getContext('2d'), r = Sekil.rastgele(11), w = c.width, h = c.height;
    g.filter = 'blur(14px)'; for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(235,240,228,' + (0.012 + r() * 0.028) + ')'; g.lineWidth = 50 + r() * 90; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 160 * (r() - 0.5), y + 110 * (r() - 0.5), x + 420 * (r() - 0.3), y + 90 * (r() - 0.5)); g.stroke(); } g.filter = 'none';
    const ciz = (P, renk = '244,242,230', kal = 7) => { for (let t = 0; t < 3; t++) { g.strokeStyle = 'rgba(' + renk + ',' + (0.42 - t * 0.1) + ')'; g.lineWidth = kal - t * 1.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach(([x, y], i) => { const a = x + (r() - 0.5) * 3, b = y + (r() - 0.5) * 3; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); } }, daire = (x, y, a, b = a) => Array.from({ length: 30 }, (_, i) => [x + Math.cos(i / 28 * 6.283) * a, y + Math.sin(i / 28 * 6.283) * b]);
    const yaz = (t, x, y, b, renk = '244,242,230', a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.font = 'bold ' + b + 'px "Segoe Print", "Comic Sans MS"'; g.textAlign = 'center'; g.fillStyle = 'rgba(' + renk + ',0.66)'; g.fillText(t, 0, 0); g.restore(); };
    // çöp adam ve alnındaki kart
    const X = w * 0.040, Y = h * 0.44, q = h / 420; ciz(daire(X, Y, 34 * q), '244,242,230', 6); ciz([[X - 54 * q, Y - 74 * q], [X + 54 * q, Y - 77 * q], [X + 54 * q, Y - 35 * q], [X - 54 * q, Y - 32 * q], [X - 54 * q, Y - 74 * q]], '255,190,180', 5); yaz('????', X, Y - 43 * q, 30 * q, '255,214,120'); ciz([[X, Y + 34 * q], [X, Y + 116 * q]], '244,242,230', 6); ciz([[X - 46 * q, Y + 78 * q], [X, Y + 54 * q], [X + 48 * q, Y + 26 * q]], '244,242,230', 6); ciz([[X - 34 * q, Y + 176 * q], [X, Y + 116 * q], [X + 36 * q, Y + 176 * q]], '244,242,230', 6);
    yaz('1453 ✓', w * 0.961, h * 0.25, 32 * q, '244,242,230', -0.06); yaz('7316', w * 0.961, h * 0.47, 33 * q, '255,214,120', 0.04); ciz([[w * 0.940, h * 0.42], [w * 0.982, h * 0.43]], '255,150,140', 6); yaz('kim?', w * 0.961, h * 0.72, 36 * q, '170,215,255', -0.05);
    const d = g.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] *= 0.62 + 0.55 * r(); g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  // havada uçuşan defter yaprakları
  function kagitlar(L) {
    const c = document.createElement('canvas'); c.width = 420; c.height = 594; const g = c.getContext('2d'); g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, 420, 594); g.strokeStyle = '#a9c4e4'; g.lineWidth = 2; for (let y = 70; y < 590; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(420, y); g.stroke(); } g.strokeStyle = '#e08a8a'; g.beginPath(); g.moveTo(62, 0); g.lineTo(62, 594); g.stroke(); g.fillStyle = '#33415f'; g.font = 'bold 30px "Segoe Print", "Comic Sans MS"'; ['8264', '1453', '3957', '7316', '4857 ?', '1923 !'].forEach((t, i) => g.fillText(t, 84 + (i % 2) * 120, 100 + i * 78)); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; const mat = new T.MeshStandardMaterial({ map: m, roughness: 0.85, side: T.DoubleSide });
    L.forEach(([x, y, z, rx, ry, rz, b = 0.12, o = 1]) => { const p = new T.PlaneGeometry(0.21 * o, 0.297 * o, 12, 16), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / (0.105 * o), v = a.getY(i) / (0.148 * o); a.setZ(i, b * o * 0.21 * (u * u * 0.8 + 0.5 * u * v - 0.4 * v * v)); } p.computeVertexNormals(); ekle(p, mat, x, y, z, rx, ry, rz); });
  }
  function isik(x, y, z, renk, guc, hx = 0, hy = 1.3, hz = -0.3) { const l = new T.DirectionalLight(renk, guc); S.add(l, l.target); l.position.set(x, y, z); l.target.position.set(hx, hy, hz); return l; }
  function kur(mekan = 'koridor') {
    if (mekan === 'bahce') Object.assign(YER, { x: 0, y: 0, z: 21, aci: 0 }); temel(); const { kutu, uvKutu, silindir } = Sekil, tahta = Doku.mat('kaplama', { renk: '#b98a55', olcek: 1.2 }), yesil = Doku.mat('boya', { renk: '#1f4f3d', puruz: 1.15 }), krem = new T.MeshPhysicalMaterial({ color: 0xfff6e2, roughness: 0.30, clearcoat: 0.7, clearcoatRoughness: 0.2 }), sari = new T.MeshPhysicalMaterial({ color: 0xffb01a, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.16 });
    // yeşil tahta: ahşap çerçeve, tebeşirlik
    const TW = 2.36, TH = 0.43, ty = 0.225, tz = 0.50; ekle(uvKutu(kutu(TW, TH, 0.03, 0.004), {}), yesil, 0, ty + TH / 2, tz); const iz = ekle(new T.PlaneGeometry(TW, TH), new T.MeshStandardMaterial({ map: tebesir(TW, TH), transparent: true, roughness: 1, depthWrite: false }), 0, ty + TH / 2, tz + 0.0165); iz.castShadow = false;
    const cer = (w, h, x, y) => ekle(uvKutu(kutu(w, h, 0.07, 0.012), {}), tahta, x, y, tz + 0.012); cer(TW + 0.13, 0.062, 0, ty + TH + 0.026); cer(TW + 0.13, 0.062, 0, ty - 0.026); cer(0.062, TH + 0.02, -TW / 2 - 0.031, ty + TH / 2); cer(0.062, TH + 0.02, TW / 2 + 0.031, ty + TH / 2);
    const o = { font: '400|Lilita One', kalin: 0.052, pah: 0.0080, pahSeg: 6, boy: 0.238, ara: 0.009 }, y1 = Yazi.yazi('ALIN', { ...o, mat: krem }), y2 = Yazi.yazi('YAZISI', { ...o, mat: sari }), bos = 0.105, top = y1.W + bos + y2.W;
    y1.g.position.set(-top / 2 + y1.W / 2, ty + 0.092, tz + 0.03); y2.g.position.set(top / 2 - y2.W / 2, ty + 0.092, tz + 0.03); for (const q of [y1.g, y2.g]) { q.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); S.add(q); } window.OLCU = [y1.W, y2.W, top];
    kisi({ renk: 0, no: 0, x: -0.80, z: -0.28, a: 0.34, sayi: 1923, egim: -0.7, bak: -0.02 }); kisi({ renk: 1, no: 1, x: 0.84, z: -0.22, a: -0.26, sayi: 4857, d: { durbun: true } });
    kisi({ renk: 2, no: 2, x: 0.02, z: -3.6, a: 0.02, sayi: 7316, kos: 2, faz: 0.3 }); kisi({ renk: 3, no: 3, x: -1.0, z: -6.4, a: 0.5, sayi: 2684 }); kisi({ renk: 4, no: 4, x: 1.15, z: -8.6, a: -0.6, sayi: 9531 });
    kagitlar([[-1.03, 0.705, -0.10, -0.08, 0.35, 0.16, 0.10], [-1.22, 1.70, -0.9, 0.5, 0.5, 0.6, 0.2], [-0.30, 1.96, -1.4, -0.7, 0.3, -0.5, 0.25], [0.42, 1.36, -0.5, 0.4, -0.7, 0.35, 0.22], [1.36, 1.05, -0.7, -0.4, 0.5, -0.4, 0.2], [0.38, 1.98, -2.6, 0.9, 0.2, 0.9, 0.2], [-0.42, 1.12, -2.0, 0.2, 0.9, 0.2, 0.2], [-1.30, 0.86, 0.75, -0.5, 0.6, 0.5, 0.25], [1.22, 1.72, 0.9, 0.6, -0.5, -0.6, 0.25]]);
    if (mekan === 'koridor') { window.IS = [isik(-2.8, 3.2, 3.0, 0xffdcae, 2.3), isik(2.4, 2.6, -4.5, 0xcfe2ff, 1.8)]; }
    Sahne.scene.updateMatrixWorld(true);
  }
  // Simge: yeşil tahtanın önünde dürbünle bakan öğrenci, kenarda ahşap çerçeve
  function simge() {
    temel(); const { kutu, uvKutu } = Sekil, tahta = Doku.mat('kaplama', { renk: '#a8743c', olcek: 0.6 }), yesil = Doku.mat('boya', { renk: '#1f5a44', puruz: 1.2 }), B = 0.80, y0 = 1.635, z0 = -0.42;
    ekle(uvKutu(kutu(B, B, 0.03, 0.004), {}), yesil, 0, y0, z0); const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), r = Sekil.rastgele(5); g.filter = 'blur(16px)'; for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(235,240,228,' + (0.02 + r() * 0.04) + ')'; g.lineWidth = 50 + r() * 60; g.beginPath(); const x = r() * 1024, y = r() * 1024; g.moveTo(x, y); g.quadraticCurveTo(x + 160 * (r() - 0.5), y + 110 * (r() - 0.5), x + 320 * (r() - 0.3), y + 90 * (r() - 0.5)); g.stroke(); } g.filter = 'none';
    g.fillStyle = 'rgba(244,242,230,0.62)'; g.font = 'bold 92px "Segoe Print", "Comic Sans MS"'; g.textAlign = 'center'; g.fillText('2+2=?', 232, 178); g.fillStyle = 'rgba(255,214,120,0.66)'; g.fillText('kim?', 805, 176); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; ekle(new T.PlaneGeometry(B, B), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false }), 0, y0, z0 + 0.0165).castShadow = false;
    const e = 0.052, k = B / 2 - 0.02; for (const q of [-1, 1]) { ekle(uvKutu(kutu(B + e, e, 0.05, 0.010), {}), tahta, 0, y0 + q * k, z0 + 0.02); ekle(uvKutu(kutu(e, B - 0.09, 0.05, 0.010), {}), tahta, q * k, y0, z0 + 0.02); }
    kisi({ renk: 1, no: 1, x: 0, z: 0, a: 0, sayi: 4857, d: { durbun: true } }); isik(-1.9, 3.0, 2.6, 0xffe0b6, 2.3, 0, 1.6, 0); isik(1.8, 2.2, -0.2, 0xcfe2ff, 1.4, 0, 1.6, 0); Sahne.scene.updateMatrixWorld(true); Object.assign(KAM, { yer: [0, y0, 1.12], bak: [0, y0, 0], fov: 28.6, mercek: 0.004, odak: [0, y0, 0.12] });
  }
  // kamera (yerel eksende): yer, bak, açı, mercek yarıçapı, odak noktası, pozlama
  const KAM = { yer: [0, 1.16, 3.72], bak: [0, 1.00, -0.25], fov: 30, mercek: 0.013, odak: [0, 1.2, 0.0], poz: null };
  const elma = (u, v) => { const r = Math.sqrt(u), a = v * 2 * PI; return [r * Math.cos(a), r * Math.sin(a)]; }, dizi = (i, a) => (0.5 + a * (i + 1)) % 1;
  async function cek(ad, N = 24, o = {}) {
    Object.assign(KAM, o); const t0 = performance.now(), k = Sahne.camera, ren = Gorsel.ren, gl = ren.getContext(), D = ren.domElement, yerel = a => S.localToWorld(V3(...a)), y0 = yerel(KAM.yer), b0 = yerel(KAM.bak), f0 = yerel(KAM.odak), gun = Gorsel.gunes.clone(); S.updateMatrixWorld(true);
    const w = D.width, h = D.height, X = new Float32Array(w * h * 3), P = new Uint8Array(w * h * 4); k.fov = KAM.fov; k.aspect = w / h; k.near = 0.05; const ileri = b0.clone().sub(y0).normalize(), sag = ileri.clone().cross(V3(0, 1, 0)).normalize(), ust = sag.clone().cross(ileri), uz = f0.clone().sub(y0).dot(ileri);
    for (let i = 0; i < N; i++) {
      const [mx, my] = N > 1 ? elma(dizi(i, 0.7548776662), dizi(i, 0.5698402910)) : [0, 0], [gx, gy] = N > 1 ? elma(dizi(i, 0.8191725134), dizi(i, 0.6710436067)) : [0, 0], a = KAM.mercek * mx, b = KAM.mercek * my;
      k.fov = KAM.fov; k.aspect = w / h; k.position.copy(y0).addScaledVector(sag, a).addScaledVector(ust, b); k.up.set(0, 1, 0); k.lookAt(k.position.clone().add(ileri)); const pb = h / 2 / Math.tan(KAM.fov * PI / 360) / uz;
      k.setViewOffset(w, h, -a * pb + dizi(i, 0.6180339887) - 0.5, b * pb + dizi(i, 0.4142135624) - 0.5, w, h); k.updateProjectionMatrix(); k.updateMatrixWorld();
      if (i === 0) for (let j = 0; j < 40; j++) ciz0(j < 39 ? 0.1 : 0, 0);      // göz alışması, görünen bölümler
      Gorsel.gunes.copy(gun).add(V3(gx * 0.01, gy * 0.01, -gx * 0.01)).normalize(); Gorsel.golgeYenile(); Gorsel.kesinti(); if (KAM.poz) Gorsel.ekPoz = KAM.poz; Gorsel.ciz(Sahne.scene, k, 0.0001); ren.setRenderTarget(null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, P); for (let q = 0, s = 0; q < P.length; q += 4) { X[s++] += P[q]; X[s++] += P[q + 1]; X[s++] += P[q + 2]; }
      if (i % 4 === 3) await bekle(0);
    }
    Gorsel.gunes.copy(gun); k.clearViewOffset(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), R = x.createImageData(w, h); let g = 7;
    for (let y = 0; y < h; y++) for (let u = 0; u < w; u++) { const q = (y * w + u) * 4, s = ((h - 1 - y) * w + u) * 3; g = (g * 1103515245 + 12345) & 0x7fffffff; const n = (g / 0x7fffffff - 0.5) * 1.6, kx = u / w * 2 - 1, ky = y / h * 2 - 1, kk = 1 - 0.13 * Math.max(0, kx * kx * 0.8 + ky * ky * 0.8 - 0.35), eg = t => { const c = Math.min(1, Math.max(0, t / N / 255)); return c + 0.44 * (c * c * (3 - 2 * c) - c); }, a0 = eg(X[s]), a1 = eg(X[s + 1]), a2 = eg(X[s + 2]), l = a0 * 0.3 + a1 * 0.59 + a2 * 0.11, ya = t => (l + (t - l) * 1.10) * 255 * kk + n; R.data[q] = ya(a0); R.data[q + 1] = ya(a1); R.data[q + 2] = ya(a2); R.data[q + 3] = 255; }
    x.putImageData(R, 0, 0); window.SON = c; return ad + ' ' + w + 'x' + h + ' ' + Math.round(performance.now() - t0) + ' ms poz ' + (+Gorsel.ekPoz).toFixed(2) + ' ' + await gonder(ad + '.jpg', c, 'image/jpeg', 0.92);
  }
  async function png(ad, boy) { const k = document.createElement('canvas'), c = window.SON; k.width = k.height = boy; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; let a = c; while (a.width > boy * 2) { const y = document.createElement('canvas'); y.width = y.height = a.width >> 1; y.getContext('2d').drawImage(a, 0, 0, y.width, y.width); a = y; } x.drawImage(a, 0, 0, boy, boy); return ad + ' ' + await gonder(ad + '.png', k, 'image/png'); }
  async function gonder(ad, c, tur, kal) { const b = await new Promise(r => c.toBlob(r, tur, kal)); await fetch('http://127.0.0.1:8872/' + ad, { method: 'POST', body: b }); return Math.round(b.size / 1024) + ' KB'; }
  return { kur, simge, kadro, cek, png, kisi, ekle, gonder, KAM, YER, kisiler, get S() { return S; }, W, H };
})();
