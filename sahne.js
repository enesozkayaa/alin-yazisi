// =============================================================
// Alın Yazısı - SAHNE: bütün parçaları (gökyüzü, okul, eşya, bahçe, öğrenciler, efektler) bir araya getirir.
// oyun.js sadece bu dosyayla konuşur. kur() hemen döner, okul arkada adım adım hazırlanır (hazirla).
// Karakter / Efekt modülleri yüklüyse onlar kullanılır; yoksa karakter-eski.js'teki basit hâlleri devreye girer.
// =============================================================

const Sahne = (() => {
  const T = THREE, O = Okul, PI = Math.PI;
  const RENKLER = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0xfb8c00, 0x00acc1, 0xd81b60, 0x6d4c41, 0x546e7a];
  const TAKIM_RENK = [0xd8352a, 0x2a6ad8];
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(72, 1, 0.06, 1400); camera.rotation.order = 'YXZ'; scene.add(camera);
  let kuruldu = false, hazir = false, sozu = null, saat = '', zaman = 0, goz = 1, gozIlk = true;
  const KY = () => (typeof Karakter !== 'undefined' && Karakter.yap && karakterHazir ? Karakter : null), EF = () => (typeof Efekt !== 'undefined' && Efekt.kur && efektHazir ? Efekt : null), KE = () => (typeof KarakterEski !== 'undefined' ? KarakterEski : null);
  let efektHazir = false, karakterHazir = false;
  let eller = null; const elD = { hiz: 0, kos: false, egik: false, yerde: true, esya: null, donmus: false, yaziyor: false, yazi: '' };      // ekrandaki kendi ellerim
  const nefes = () => new Promise(r => setTimeout(r, 0));
  // bir parça bozulursa oyun yine açılsın
  const dene = async (ad, f) => { try { return await f(); } catch (e) { console.error('Sahne ' + ad + ':', e); return null; } };

  // ================= Başlangıç =================
  function kur(canvas) {
    if (kuruldu) return; kuruldu = true;
    Gorsel.kur(canvas); addEventListener('resize', boyut); boyut();
    hazirla(canvas, perde);
    return { renderer: Gorsel.ren, scene, camera };
  }
  function boyut() { camera.aspect = (innerWidth || 1) / (innerHeight || 1); camera.updateProjectionMatrix(); }
  // yükleme perdesi (index.html'deki #yukleme)
  function perde(ad, o) { const p = document.getElementById('yukleme'); if (!p) return; const y = p.querySelector('span'), c = p.querySelector('i'); if (y) y.textContent = ad + (o < 1 ? '…' : ''); if (c) c.style.width = Math.round(o * 100) + '%'; if (o >= 1) { p.classList.add('bitti'); setTimeout(() => p.remove(), 900); } }
  function hazirla(canvas, ilerle = () => {}) {
    return sozu ??= (async () => {
      if (!kuruldu) { kuruldu = true; Gorsel.kur(canvas); addEventListener('resize', boyut); boyut(); }
      const adimlar = [
        ['Gökyüzü açılıyor', () => { Doku.gurultuKur(); Gorsel.gunesKur(scene); Gok.kur(scene); }],
        ['Boyalar karıştırılıyor', o => Doku.topluPisir(Bina.DOKULAR, k => ilerle('Boyalar karıştırılıyor', o + k * 0.12))],
        ['Duvarlar örülüyor', () => { Bina.kur(scene); }],
        ['Sıralar diziliyor', () => dene('Eşya', () => typeof Esya !== 'undefined' && Esya.kur(scene))],
        ['Bahçe düzenleniyor', () => dene('Bahçe', () => typeof Bahce !== 'undefined' && Bahce.kur(scene))],
        ['Işıklar yakılıyor', () => { Bina.isikHaritasi(); }],
        ['Öğrenciler geliyor', () => dene('Karakter', async () => { KE()?.kur(scene, RENKLER, TAKIM_RENK); if (typeof Karakter !== 'undefined' && Karakter.yap) { await Karakter.hazirla?.(() => {}); karakterHazir = true; } })],
        ['Son rötuşlar', () => dene('Efekt', async () => { if (typeof Efekt !== 'undefined' && Efekt.kur) { await Efekt.kur(scene); efektHazir = true; } if (typeof Eller !== 'undefined') { eller = Eller.yap(camera, scene); eller.gizle(true); } })],
        ['Koridorlar ölçülüyor', () => dene('Yollar', () => Okul.yolAgi())],      // botların yol haritası: oyunun ortasında kurulup takılma yapmasın
        ['Güneş doğuyor', () => saatAyarla(new URLSearchParams(location.search).get('saat') || 'ikindi')],
        ['Zil çalıyor', isit],
      ];
      for (let i = 0; i < adimlar.length; i++) { ilerle(adimlar[i][0], i / adimlar.length); await nefes(); await nefes(); await adimlar[i][1](i / adimlar.length); }
      hazir = true; if (gunBekler !== null) gunAyarla(gunBekler); ilerle('Hazır', 1); return true;
    })();
  }
  // Bütün boyama programları baştan derlensin: oyunda ilk bakışta takılma olmasın
  async function isit() {
    const ren = Gorsel.ren; menuKamera(2); Gorsel.boyutla(false); Bina.gruplar.forEach(q => { q.g.visible = true; }); camera.updateMatrixWorld();
    Gorsel.golgeTopla(scene); await dene('Prova', provaKur);
    if (ren.compileAsync) { ren.setRenderTarget(Gorsel.hedefler.ana || null); try { await Promise.race([ren.compileAsync(scene, camera), new Promise(r => setTimeout(r, 12000))]); } catch (e) { } ren.setRenderTarget(null); }
    await dene('Son boyama', Gorsel.provaSon); Gorsel.golgeYenile(); hazir = true; try { for (let i = 0; i < 3; i++) ciz(1 / 60, i / 60); } finally { hazir = false; } await dene('Prova sonu', provaBitir); cekimNo = -1; menuKamera(0);
  }
  // Prova: oyunda görünecek her şeyden bir tane, yükleme perdesinin arkasında bir kez çizilir. Yoksa maçın ilk karesinde ekran kartı programları derlenirken oyun donuyordu.
  // Sonra sahneden kaldırılır ama silinmez: silinseydi programlar da silinir, yeniden derlenirdi.
  const prova = [];
  function provaKur() {
    const u = camera.getWorldDirection(new T.Vector3()), yaw = Math.atan2(u.z, u.x), c = Math.cos(yaw), s = Math.sin(yaw), p = camera.position, yer = (i, j) => [p.x + c * i - s * j, 0.02, p.z + s * i + c * j];
    [[0, -1, 0], [1, 0, 1], [2, 1, 5]].forEach(([r, t, n], i) => {
      const K = karakterYap(r, t, n), y = yer(3.5, (i - 1) * 0.8); prova.push(K); numaraYaz(K, '1234'); if (i) sirtBayrakAyarla(K, i - 1);
      for (let q = 0; q < 6; q++) karakterGuncelle(K, { x: y[0], y: y[1], z: y[2], yaw: yaw + PI, pitch: 0, hiz: 0, yerde: true, donmus: i === 0, durbun: i === 1 }, 0.1);
    });
    const e = etiketYap('Prova', '#ffffff'); e.position.set(...yer(3.5, 0)); e.position.y = 2; prova.push({ g: e });
    kutuKur([0]); kutular.forEach(k => { [k.x, k.y, k.z] = yer(3, 1); }); kutuYaz(0); bayraklariKur(true); bayrakM.forEach((b, i) => b.position.set(...yer(4.5, i ? 1 : -1)));
    if (efektHazir) { Efekt.tuzakYap(-1, ...yer(3, 0), true); Efekt.atilanYap(-2, 'flas'); Efekt.atilanKonum(-2, yer(3, 0.4)[0], 1, yer(3, 0.4)[2], 0); }
    if (eller) { eller.gizle(false); Object.assign(elD, { esya: 'sis', yaziyor: true, yazi: '12' }); }
  }
  function provaBitir() {
    prova.forEach(K => { if (K._yeni) Karakter.beklet(K); else scene.remove(K.g); }); kutuKur([]); bayraklariKur(false); etkileriTemizle(); if (eller) { eller.gizle(true); Object.assign(elD, { esya: null, yaziyor: false, yazi: '' }); }
  }

  // ================= Günün saati =================
  // gok: pencerelerden giren gök ışığı · pen: cilalı zeminde yansıyan pencere · lam: floresan gücü · ic: içeride göz alışması
  const SAAT = {
    sabah: { gok: [2.5, 2.6, 2.9], pen: [2.0, 2.2, 2.6], lam: 4.0, ic: 2.10 }, ogle: { gok: [2.9, 3.0, 3.2], pen: [2.4, 2.6, 2.9], lam: 3.8, ic: 2.30 },
    ikindi: { gok: [2.7, 2.6, 2.6], pen: [2.4, 2.4, 2.5], lam: 4.0, ic: 2.16 }, aksam: { gok: [2.1, 1.8, 1.8], pen: [2.3, 1.7, 1.3], lam: 4.4, ic: 1.66 },
  };
  function saatAyarla(ad) {
    if (!SAAT[ad]) ad = 'ikindi'; if (ad === saat) return; saat = ad; const s = SAAT[ad], R = Gorsel.ORTAK;
    scene.environment = Gok.ayarla(ad, [0.24, 0.23, 0.21]);
    R.zGokOrt.value.setRGB(...s.gok); R.zGokR.value.setRGB(...s.pen).multiplyScalar(0.8); R.zLamba.value.setRGB(s.lam * 0.97, s.lam, s.lam * 0.95); R.zLambaP.value.setRGB(5.4, 5.6, 5.3);
    if (typeof Bahce !== 'undefined') Bahce.saatAyarla?.(ad); gozIlk = true; Gorsel.kesinti(); Gorsel.golgeYenile();
  }

  // ================= Her kare =================
  const kutular = new Map(), _onceki = new T.Vector3(1e6, 0, 0); let sonT = 0;
  function ciz(dt, t) {
    if (!hazir) return; dt = Math.min(0.1, dt || 0); zaman += dt; sonT = t;
    const p = camera.position, icte = Bina.guncelle(p, zaman); Gorsel.icKam = icte ? 1 : 0;
    if (_onceki.distanceToSquared(p) > 9) { gozIlk = true; Gorsel.kesinti(); Gorsel.golgeYenile(); } _onceki.copy(p);      // yeniden doğma / izlenen oyuncu değişimi: göz hemen alışsın
    // göz alışması: içeri girince yavaşça aydınlanır, dışarı çıkınca bir an gözün kamaşır
    const [g, l] = Bina.ornekle(p.x, p.y, p.z), hedef = icte ? SAAT[saat].ic * Math.min(1.5, Math.max(0.80, 1.02 / (0.35 + 0.50 * l + 0.55 * g))) : 1;
    goz += (hedef - goz) * (gozIlk ? 1 : 1 - Math.exp(-dt * (hedef > goz ? 1.5 : 2.6))); gozIlk = false; Gorsel.ekPoz = goz;
    if (typeof Esya !== 'undefined') Esya.guncelle?.(dt, zaman, p); if (typeof Bahce !== 'undefined') Bahce.guncelle?.(dt, zaman, p);
    kutuYaz(dt);
    if (bayrakGrup?.visible) for (const b of dalgali) dalgalan(b);
    if (EF()) Efekt.guncelle(dt, camera, t); KE()?.guncelle(dt, t);
    if (eller) eller.guncelle(dt, elD);
    Gorsel.ciz(scene, camera, dt);
  }
  // küçük bayraklar: kumaş dalgası (üst sınıf bayrak direği bahce.js'te)
  const dalgali = [];
  function dalgalan(b) { if (!b.visible) return; const p = b.geometry.attributes.position, x0 = b.userData.x0 ??= Float32Array.from({ length: p.count }, (_, i) => p.getX(i)); for (let i = 0; i < p.count; i++) { const u = x0[i] + 0.5, y = p.getY(i); p.setZ(i, (Math.sin(zaman * 5.2 - u * 6 + y * 2) * 0.075 + Math.sin(zaman * 8.7 - u * 11) * 0.02) * u); } p.needsUpdate = true; b.geometry.computeVertexNormals(); }

  // ================= Öğrenciler (Karakter modülüne devreder) =================
  const _v = new T.Vector3();
  function karakterYap(renk, takim, no = 0) {
    const Y = KY(); if (Y) { const K = Y.yap(renk, takim, no); K._yeni = true; scene.add(K.g); return K; }
    const e = KE(); e.kur(scene, RENKLER, TAKIM_RENK); return e.karakterYap(renk, takim, no);
  }
  function karakterGuncelle(K, s, dt) { if (K._yeni) Karakter.guncelle(K, s, dt, _v.set(s.x, s.y + 1, s.z).distanceTo(camera.position)); else KE().karakterGuncelle(K, s, dt); }
  // elenen olduğu yere çöker (alnındaki numara silinir); yeniden doğan ayakta başlar
  function karakterDusur(K) { if (!K._yeni) return false; Karakter.dusur(K); Karakter.numaraYaz(K, '××××'); return true; }
  function karakterKaldir(K) { if (K._yeni) { Karakter.kaldir(K); K.h.dus = 0; K.h.ilk = true; } }
  const adimHali = K => (K._yeni ? { faz: K.h.faz, guc: K.h.yg * Math.min(1, K.h.v / 3.6), kos: K.h.kos } : null);      // yürüyüşün neresinde: kamera ve eller adımla birlikte oynasın
  function karakterSil(K) { if (!K) return; if (K._yeni) { scene.remove(K.g); Karakter.sil(K); } else KE().karakterSil(K); }
  function numaraYaz(K, n) { if (K._yeni) Karakter.numaraYaz(K, n); else KE().numaraYaz(K, n); }
  function sirtBayrakAyarla(K, takim) { if (K._yeni) Karakter.sirtBayrak(K, takim); else KE().sirtBayrakAyarla(K, takim); }
  function temizle(o) { o.traverse?.(c => { c.geometry?.dispose?.(); const m = c.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.userData?.paylasimli) return; x.map?.dispose?.(); x.dispose?.(); }); }); }
  function tuval(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  function etiketYap(yazi, renk) {
    const t = tuval(256, 64, g => { g.font = 'bold 30px Nunito, sans-serif'; const w = Math.min(250, g.measureText(yazi).width + 24); g.fillStyle = 'rgba(12,14,18,0.62)'; g.beginPath(); g.roundRect?.(128 - w / 2, 8, w, 46, 14); g.fill(); g.fillStyle = renk; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(yazi, 128, 32); });
    const s = new T.Sprite(Gorsel.netMat({ map: t, depthTest: true, transparent: true, depthWrite: false }, T.SpriteMaterial)); s.scale.set(1.2, 0.3, 1); scene.add(s); return s;
  }

  // ================= Eşya kutuları =================
  let KUTU = null;
  function kutuModeli() {
    const t = tuval(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f2b632'); gr.addColorStop(1, '#d9851c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a4d10'; g.lineWidth = 7; g.strokeRect(20, 20, w - 40, h - 40); g.strokeStyle = 'rgba(255,238,190,.75)'; g.lineWidth = 3; g.strokeRect(26, 26, w - 52, h - 52); g.fillStyle = '#fff8e6'; g.strokeStyle = '#7a430c'; g.lineWidth = 12; g.font = 'bold 168px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('?', w / 2, h / 2 + 10); g.fillText('?', w / 2, h / 2 + 10); g.fillStyle = 'rgba(90,50,10,.10)'; for (let i = 0; i < 260; i++) g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 14, 1); });
    const geo = Sekil.kutu(0.42, 0.42, 0.42, 0.026), u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 0.42 + 0.5, u.getY(i) / 0.42 + 0.5);
    const mat = new T.MeshStandardMaterial({ map: t, roughness: 0.42, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55 }), h = tuval(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,200,90,.9)'); r.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    return { geo, mat, hale: new T.MeshBasicMaterial({ map: h, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.55 }), daire: new T.PlaneGeometry(1.1, 1.1).rotateX(-PI / 2) };
  }
  const GUN = ['ikindi', 'sabah', 'ogle', 'aksam'];      // her maçta günün başka saati (hangisi olduğunu oda sahibi söyler: herkeste aynı)
  function gunAyarla(n) { if (hazir && n >= 0 && !/[?&]saat=/.test(location.search)) saatAyarla(GUN[n % 4]); else gunBekler = n; }
  let gunBekler = null;
  // Bütün kutular tek çizim komutuyla, altlarındaki ışık da ikinci bir komutla çizilir
  const kutuYer = new T.Object3D(); let kutuA = null, haleA = null;
  function kutuYaz(dt) {
    if (!kutuA) return; let n = 0;
    kutular.forEach(k => { if (!k.gorunur) return; k.don += dt * 1.3; kutuYer.position.set(k.x, k.y + Math.sin(zaman * 2 + k.x) * 0.06, k.z); kutuYer.rotation.y = k.don; kutuYer.updateMatrix(); kutuA.setMatrixAt(n, kutuYer.matrix); kutuYer.position.y = k.y - 0.565; kutuYer.rotation.y = 0; kutuYer.updateMatrix(); haleA.setMatrixAt(n++, kutuYer.matrix); });
    kutuA.count = haleA.count = n; kutuA.visible = haleA.visible = n > 0; kutuA.instanceMatrix.needsUpdate = haleA.instanceMatrix.needsUpdate = true;
  }
  function kutuKur(liste) {
    if (!kutuA) { KUTU ??= kutuModeli(); const n = O.ESYA_YERLERI.length; kutuA = new T.InstancedMesh(KUTU.geo, KUTU.mat, n); haleA = new T.InstancedMesh(KUTU.daire, KUTU.hale, n); kutuA.castShadow = kutuA.receiveShadow = true; kutuA.name = haleA.name = 'kutu'; for (const q of [kutuA, haleA]) { q.frustumCulled = false; scene.add(q); } }
    kutular.clear();
    liste.forEach(id => { const [x, y, z] = O.ESYA_YERLERI[id]; kutular.set(id, { x, y: y + 0.6, z, don: id * 0.7, gorunur: true }); }); kutuYaz(0);
  }
  function kutuGoster(id, v) { const k = kutular.get(id); if (k) k.gorunur = v; }

  // ================= Atılanlar, etkiler, tuzaklar (Efekt modülüne devreder) =================
  const ef = ad => (...a) => { const E = EF(); return E && E[ad] ? E[ad](...a) : KE()?.[ad]?.(...a); };
  const atilanYap = ef('atilanYap'), atilanKonum = ef('atilanKonum'), atilanSil = ef('atilanSil'), tuzakYap = ef('tuzakYap'), tuzakSil = ef('tuzakSil');
  function etkiBaslat(e, simdi) { const E = EF(); return E ? E.basla(e, simdi) : KE()?.etkiBaslat(e, simdi); }
  function etkileriTemizle() { EF()?.temizle(); KE()?.etkileriTemizle(); }

  // ================= Takım bayrakları =================
  let bayrakGrup = null; const bayrakM = [];
  function bayraklariKur(var_) {
    if (bayrakGrup) { bayrakGrup.visible = var_; bayrakM.forEach((b, tk) => { b.position.set(O.USLER[tk].x, 0, O.USLER[tk].z); b.visible = true; }); return; } if (!var_) return;
    bayrakGrup = new T.Group(); scene.add(bayrakGrup);
    [0, 1].forEach(tk => {
      const us = O.USLER[tk], r = TAKIM_RENK[tk], halka = new T.Mesh(new T.RingGeometry(2.25, 2.55, 48), new T.MeshStandardMaterial({ color: r, transparent: true, opacity: 0.85, depthWrite: false, roughness: 0.8 })), ic = new T.Mesh(new T.CircleGeometry(2.25, 40), new T.MeshStandardMaterial({ color: r, transparent: true, opacity: 0.28, depthWrite: false }));
      halka.rotation.x = ic.rotation.x = -PI / 2; halka.position.set(us.x, 0.022, us.z); ic.position.set(us.x, 0.018, us.z); halka.receiveShadow = ic.receiveShadow = true; bayrakGrup.add(halka, ic);
      const b = new T.Group(), d = new T.Mesh(Sekil.silindir(0.022, 0.026, 2.4, 12), new T.MeshStandardMaterial({ color: 0xc9c9c6, metalness: 0.8, roughness: 0.35 })), top = new T.Mesh(new T.SphereGeometry(0.045, 14, 10), new T.MeshStandardMaterial({ color: 0xd2a23c, metalness: 0.9, roughness: 0.3 })), g = new T.PlaneGeometry(1.0, 0.65, 16, 8);
      const kumas = new T.Mesh(g, new T.MeshStandardMaterial({ color: r, side: T.DoubleSide, roughness: 0.75, emissive: r, emissiveIntensity: 0.35 })); top.position.y = 2.43; kumas.position.set(0.52, 2.03, 0); [d, top, kumas].forEach(m => { m.castShadow = m.receiveShadow = true; b.add(m); }); dalgali.push(kumas);
      const isik = new T.Mesh(new T.CylinderGeometry(0.42, 0.55, 5, 20, 1, true), new T.MeshBasicMaterial({ color: r, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); isik.position.y = 2.6; b.add(isik); b.position.set(us.x, 0, us.z); bayrakGrup.add(b); bayrakM[tk] = b;
    });
  }
  function bayrakKonum(tk, x, y, z, gorunur) { const b = bayrakM[tk]; if (!b) return; b.position.set(x, y, z); b.visible = gorunur; }

  // ================= Kameralar =================
  const aci = f => { if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } };
  function kameraFP(x, y, z, yaw, pitch, roll = 0, fov = 72) { camera.position.set(x, y, z); camera.rotation.set(pitch, -yaw - PI / 2, roll); aci(fov); }
  function kameraTakip(s, yaw, pitch, uzak = 3.2) {
    const bx = s.x, by = s.y + 1.7, bz = s.z, cp = Math.cos(pitch); let cx = bx - Math.cos(yaw) * cp * uzak, cy = by + Math.sin(pitch) * uzak + 0.4, cz = bz - Math.sin(yaw) * cp * uzak;
    const f = O.isinKes(bx, by, bz, cx, cy, cz, false); if (f < 1) { const k = Math.max(0.1, f - 0.08); cx = bx + (cx - bx) * k; cy = by + (cy - by) * k; cz = bz + (cz - bz) * k; }
    camera.position.set(cx, cy, cz); camera.lookAt(bx, by, bz); aci(72);
  }
  // Menü çekimleri: a → b kameranın yolu, c → d baktığı yer
  const CEKIM = [
    { a: [-15.5, 1.55, 0.75], b: [-8.5, 1.65, -0.35], c: [2, 1.5, -0.2], d: [8, 1.4, 0.1] },
    { a: [-14.5, 1.9, 25.4], b: [-4.6, 3.1, 25.6], c: [0, 3.6, 10], d: [2, 3.4, 10] },
    { a: [-5.0, 1.75, 2.9], b: [-6.4, 1.55, 4.2], c: [-13.9, 1.25, 6.4], d: [-13.9, 1.45, 5.6] },
    { a: [7.1, 1.75, -2.5], b: [5.0, 1.6, -3.3], c: [1.0, 1.1, -9.2], d: [2.4, 1.0, -9.6] },
    { a: [-16.5, 1.5, 12.2], b: [-14.6, 2.3, 17], c: [-6, 2.2, 24], d: [-6.5, 2.4, 27] },
    { a: [27, 9.5, 33], b: [17, 11.5, 36], c: [2, 3, 8], d: [-3, 3, 8] },
  ], CEKIM_SURE = 14; let cekimNo = -1; const _a = new T.Vector3(), _b = new T.Vector3();
  function menuKamera(t) {
    const n = Math.floor(t / CEKIM_SURE) % CEKIM.length, c = CEKIM[n], q = (t % CEKIM_SURE) / CEKIM_SURE, s = q * q * (3 - 2 * q) * 0.6 + q * 0.4;
    if (n !== cekimNo) { cekimNo = n; gozIlk = true; Gorsel.kesinti(); Gorsel.golgeYenile(); }
    camera.position.lerpVectors(_a.fromArray(c.a), _b.fromArray(c.b), s); camera.lookAt(_a.fromArray(c.c).lerp(_b.fromArray(c.d), s)); aci(56);
  }
  // Fotoğraf: yakın çekim (dar açı) çizilip bir tuvale kopyalanır
  function fotoCek(fov = 34) {
    const eski = camera.fov; aci(fov); if (hazir) Gorsel.ciz(scene, camera, 0);
    const c = document.createElement('canvas'), w = 720, h = Math.round(720 / camera.aspect); c.width = w; c.height = h; c.getContext('2d').drawImage(Gorsel.ren.domElement, 0, 0, w, h); aci(eski); return c;
  }

  return {
    RENKLER, TAKIM_RENK, kur, hazirla, get hazir() { return hazir; }, saatAyarla, gunAyarla, get saat() { return saat; }, ciz, scene, camera, get renderer() { return Gorsel.ren; },
    elDurumu(d) { if (!eller) return; eller.gizle(!d); if (d) Object.assign(elD, d); }, elAt: t => eller?.at(t), elFoto: () => eller?.foto(), elRenk: h => eller?.renk(h),
    adimTozu: (x, y, z, kos) => { if (efektHazir) Efekt.adimTozu(x, y, z, kos); }, toz: (x, y, z) => { if (efektHazir) Efekt.toz(x, y, z, 14, 0.9); },
    karakterYap, karakterGuncelle, karakterDusur, karakterKaldir, adimHali, karakterSil, numaraYaz, sirtBayrakAyarla, etiketYap, temizle,
    kutuKur, kutuGoster, atilanYap, atilanKonum, atilanSil, etkiBaslat, etkileriTemizle, tuzakYap, tuzakSil, bayraklariKur, bayrakKonum,
    kameraFP, kameraTakip, menuKamera, fotoCek, CEKIM, _prova: prova,
  };
})();
