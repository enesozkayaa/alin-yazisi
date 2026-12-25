// =============================================================
// Alın Yazısı - YEDEK: eski kutu öğrenciler ve basit etkiler. Karakter / Efekt modülleri yüklenemezse oyun bunlarla sürer.
// =============================================================

const KarakterEski = (() => {
  const O = Okul; let scene = null, RENKLER = [], TAKIM_RENK = [];
  function kur(s, r, t) { scene = s; RENKLER = r; TAKIM_RENK = t; }
  // ---------- Dokular (kodla çizilir) ----------
  function doku(w, h, ciz, tekrar = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    ciz(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  // ---------- Öğrenciler ----------
  const kutuMesh = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
  const TEN = [0xf2c8a0, 0xe0a878, 0xc68a5a, 0x8a5a3a, 0xf8d8b8];
  const SAC = [0x2a1a10, 0x5a3a20, 0x1a1a1a, 0xc89040, 0x8a4a20];
  function numaraCiz(g, w, h, n) {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c82020'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
    g.fillStyle = '#111'; g.font = 'bold 78px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(n || '????', w / 2, h / 2 + 3);
  }
  function karakterYap(renk, takim, no = 0) {
    const g = new THREE.Group();
    const govdeRenk = takim >= 0 ? TAKIM_RENK[takim] : RENKLER[renk % RENKLER.length];
    const ten = new THREE.MeshStandardMaterial({ color: TEN[no % TEN.length] });
    const gomlek = new THREE.MeshStandardMaterial({ color: govdeRenk });
    const pantolon = new THREE.MeshStandardMaterial({ color: 0x2a3448 });
    const ayakkabi = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
    const sac = new THREE.MeshStandardMaterial({ color: SAC[(no * 3) % SAC.length] });
    const yaka = new THREE.MeshStandardMaterial({ color: 0xf8f8f8 });
    const kalca = new THREE.Group(); kalca.position.y = 0.86; g.add(kalca);
    // bacak = uyluk + diz (baldır + ayakkabı) → yürürken dizden kırılır
    const dizler = [];
    const bacaklar = [-0.11, 0.11].map(x => {
      const b = new THREE.Group(); b.position.set(x, 0, 0);
      b.add(kutuMesh(0.18, 0.44, 0.2, pantolon, 0, -0.21, 0));
      const diz = new THREE.Group(); diz.position.y = -0.42; b.add(diz);
      diz.add(kutuMesh(0.16, 0.4, 0.18, pantolon, 0, -0.18, 0));
      diz.add(kutuMesh(0.18, 0.08, 0.27, ayakkabi, 0, -0.4, 0.04));
      dizler.push(diz);
      kalca.add(b); return b;
    });
    const ust = new THREE.Group(); kalca.add(ust);   // eğilme (Q/E) ekseni
    ust.add(kutuMesh(0.46, 0.6, 0.27, gomlek, 0, 0.3, 0));
    ust.add(kutuMesh(0.2, 0.1, 0.02, yaka, 0, 0.56, 0.14));
    // sırt çantası (oyuncu rengi)
    ust.add(kutuMesh(0.36, 0.42, 0.14, new THREE.MeshStandardMaterial({ color: RENKLER[renk % RENKLER.length] }), 0, 0.3, -0.2));
    // kol = pazı + dirsek (önkol + el) → dirsekten kırılır
    const dirsekler = [];
    const kollar = [-0.3, 0.3].map(x => {
      const k = new THREE.Group(); k.position.set(x, 0.56, 0);
      k.add(kutuMesh(0.14, 0.32, 0.15, gomlek, 0, -0.15, 0));
      const dirsek = new THREE.Group(); dirsek.position.y = -0.29; k.add(dirsek);
      dirsek.add(kutuMesh(0.12, 0.28, 0.13, gomlek, 0, -0.13, 0));
      dirsek.add(kutuMesh(0.11, 0.1, 0.12, ten, 0, -0.31, 0));
      dirsekler.push(dirsek);
      ust.add(k); return k;
    });
    const bas = new THREE.Group(); bas.position.y = 0.6; ust.add(bas);
    bas.add(kutuMesh(0.34, 0.36, 0.33, ten, 0, 0.18, 0));
    bas.add(kutuMesh(0.36, 0.1, 0.35, sac, 0, 0.38, -0.01));
    bas.add(kutuMesh(0.36, 0.26, 0.08, sac, 0, 0.25, -0.15));
    const goz = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    bas.add(kutuMesh(0.05, 0.05, 0.01, goz, -0.08, 0.14, 0.17)); bas.add(kutuMesh(0.05, 0.05, 0.01, goz, 0.08, 0.14, 0.17));
    bas.add(kutuMesh(0.1, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: 0x8a3a2a }), 0, 0.05, 0.17));
    // alın bandı + numara
    bas.add(kutuMesh(0.355, 0.11, 0.345, yaka, 0, 0.255, 0));
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const plaka = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.125), Gorsel.netMat({ map: t }));
    plaka.position.set(0, 0.255, 0.1735); bas.add(plaka);
    // dürbün (elde)
    const durbun = new THREE.Group();
    const dm = new THREE.MeshStandardMaterial({ color: 0x202020 });
    [-0.05, 0.05].forEach(x => { const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 8), dm); c2.rotation.x = Math.PI / 2; c2.position.set(x, 0.15, 0.27); durbun.add(c2); });
    durbun.visible = false; bas.add(durbun);
    // donma: buz
    const buz = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.95, 0.9), new THREE.MeshStandardMaterial({ color: 0x9ae0ff, transparent: true, opacity: 0.45, depthWrite: false }));
    buz.position.y = 0.97; buz.visible = false; g.add(buz);
    // bayrak (sırtta)
    const sirtBayrak = new THREE.Group(); sirtBayrak.visible = false; ust.add(sirtBayrak);
    scene.add(g);
    const K = { g, kalca, ust, bas, bacaklar, kollar, dizler, dirsekler, plaka, numCanvas: c, numDoku: t, durbun, buz, sirtBayrak, faz: 0, n: null };
    numaraYaz(K, '????');
    return K;
  }
  function numaraYaz(K, n) {
    if (K.n === n) return;
    K.n = n;
    numaraCiz(K.numCanvas.getContext('2d'), 256, 96, n);
    K.numDoku.needsUpdate = true;
  }
  function sirtBayrakAyarla(K, takim) {
    K.sirtBayrak.clear();
    if (takim === null || takim === undefined || takim < 0) { K.sirtBayrak.visible = false; return; }
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4), new THREE.MeshStandardMaterial({ color: 0xdddddd }));
    d.position.set(0.12, 0.7, -0.3); K.sirtBayrak.add(d);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshStandardMaterial({ color: TAKIM_RENK[takim], side: THREE.DoubleSide, emissive: TAKIM_RENK[takim], emissiveIntensity: 0.3 }));
    b.rotation.y = Math.PI / 2; b.position.set(0.12, 1.2, -0.6); K.sirtBayrak.add(b);
    K.sirtBayrak.visible = true;
  }
  // s: { x, y, z, yaw, pitch, hiz, yerde, egik, egim, geri, durbun, donmus, kos }
  function karakterGuncelle(K, s, dt) {
    K.g.position.set(s.x, s.y, s.z);
    K.g.rotation.y = Math.PI / 2 - s.yaw;
    const yuru = s.yerde && s.hiz > 0.4 && !s.donmus;
    K.faz += dt * (yuru ? Math.min(s.hiz, 6) * 2.4 : 0) * (s.geri ? -1 : 1);
    const genlik = yuru ? Math.min(s.kos ? 0.85 : 0.6, s.hiz * 0.16) : 0;
    const sn = Math.sin(K.faz), cs = Math.cos(K.faz) * (s.geri ? -1 : 1);
    const sw = sn * genlik;
    // diz: bacak öne savrulurken (havadaki adım) kırılır, basarken neredeyse düz
    const dizKatsayi = s.kos ? 2.1 : 1.6;
    const diz0 = 0.08 + genlik * dizKatsayi * Math.max(0, -cs) + genlik * 0.25 * Math.max(0, sn);
    const diz1 = 0.08 + genlik * dizKatsayi * Math.max(0, cs) + genlik * 0.25 * Math.max(0, -sn);
    const yumusak = Math.min(1, dt * 14);
    if (s.egik) {
      K.kalca.position.y += (0.56 - K.kalca.position.y) * yumusak;
      K.bacaklar[0].rotation.x = -1.2 + sw * 0.45; K.bacaklar[1].rotation.x = -1.2 - sw * 0.45;
      K.dizler[0].rotation.x = 1.65 - sw * 0.3; K.dizler[1].rotation.x = 1.65 + sw * 0.3;
      K.ust.rotation.x = 0.3;
    } else {
      // adım atarken gövde hafifçe iner-kalkar
      const hedefY = 0.86 - (yuru ? Math.abs(cs) * genlik * 0.05 : 0);
      K.kalca.position.y += (hedefY - K.kalca.position.y) * yumusak;
      K.bacaklar[0].rotation.x = sw; K.bacaklar[1].rotation.x = -sw;
      K.dizler[0].rotation.x = diz0; K.dizler[1].rotation.x = diz1;
      K.ust.rotation.x = s.kos ? 0.18 : 0.03;
    }
    if (!s.yerde) {
      K.bacaklar[0].rotation.x = -0.6; K.bacaklar[1].rotation.x = 0.25;
      K.dizler[0].rotation.x = 1.0; K.dizler[1].rotation.x = 0.5;
    }
    K.ust.rotation.z = (s.egim || 0) * 0.34;
    if (s.durbun) {
      K.kollar[0].rotation.x = K.kollar[1].rotation.x = -1.0; K.kollar[0].rotation.z = 0.35; K.kollar[1].rotation.z = -0.35;
      K.dirsekler[0].rotation.x = K.dirsekler[1].rotation.x = -1.7;
    } else {
      // kollar bacakların tersine sallanır, dirsekler hep biraz bükük; öne gelen kol daha çok bükülür
      const kolGenlik = s.kos ? 1.0 : 0.8;
      const k0 = -sw * kolGenlik, k1 = sw * kolGenlik;
      K.kollar[0].rotation.x = k0; K.kollar[1].rotation.x = k1;
      K.kollar[0].rotation.z = -0.06; K.kollar[1].rotation.z = 0.06;   // gövdeden hafif açık
      const taban = s.kos ? 1.25 : (s.egik ? 0.6 : 0.22);
      K.dirsekler[0].rotation.x = -(taban + Math.max(0, -k0) * 0.9);
      K.dirsekler[1].rotation.x = -(taban + Math.max(0, -k1) * 0.9);
    }
    K.durbun.visible = !!s.durbun;
    K.bas.rotation.x = -Math.max(-1.0, Math.min(1.0, s.pitch || 0)) * 0.85 - K.ust.rotation.x;
    K.buz.visible = !!s.donmus;
  }
  const temizle = o => { if (typeof Sahne !== 'undefined') Sahne.temizle(o); };
  function karakterSil(K) { scene.remove(K.g); temizle(K.g); }
  // ---------- Atılanlar ve etkiler ----------
  const ESYA_RENK = { sis: 0x8a8a8a, flas: 0xf0f0f0, sersem: 0xf0d020, yavas: 0x50c050, dikkat: 0xe03030 };
  const ucanlar = new Map();
  function atilanYap(id, tur) {
    let m;
    if (tur === 'dikkat') m = saatYap();
    else {
      m = new THREE.Group();
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.17, 10), new THREE.MeshStandardMaterial({ color: ESYA_RENK[tur] || 0x888888 }));
      m.add(c); const ust = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0x333333 })); ust.position.y = 0.11; m.add(ust);
    }
    scene.add(m); ucanlar.set(id, m); return m;
  }
  function saatYap() {
    const g = new THREE.Group();
    const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0xd82020 }));
    govde.rotation.x = Math.PI / 2; govde.position.y = 0.12; g.add(govde);
    const yuz = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })); yuz.position.set(0, 0.12, 0.041); g.add(yuz);
    [-0.07, 0.07].forEach(x => { const z = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8c040 })); z.position.set(x, 0.23, 0); g.add(z); });
    return g;
  }
  function atilanKonum(id, x, y, z, t) { const m = ucanlar.get(id); if (m) { m.position.set(x, y, z); m.rotation.set(t * 9, t * 5, 0); } }
  function atilanSil(id) { const m = ucanlar.get(id); if (m) { scene.remove(m); ucanlar.delete(id); } }
  let BULUT = null, YILDIZ = null, PARLA = null;
  const etkiler = [];   // { tur, grup, bit, bas, ... }
  function bulutDoku() {
    return BULUT ||= doku(128, 128, (g, w, h) => {
      const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(235,235,235,1)'); r.addColorStop(0.6, 'rgba(210,210,210,0.85)'); r.addColorStop(1, 'rgba(200,200,200,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, h);
    }, false);
  }
  function parlaDoku() {
    return PARLA ||= doku(128, 128, (g, w, h) => {
      const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,250,220,0.8)'); r.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, h);
    }, false);
  }
  function yildizDoku() {
    return YILDIZ ||= doku(64, 64, (g) => { g.fillStyle = '#ffe040'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 11 : 28; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); }, false);
  }
  function etkiBaslat(e, simdi) {
    const grup = new THREE.Group(); grup.position.set(e.x, e.y, e.z); scene.add(grup);
    const E = { tur: e.tur, grup, bas: simdi, bit: simdi + (e.sure || 1), x: e.x, y: e.y, z: e.z, r: e.r };
    if (e.tur === 'sis') {
      const mat = new THREE.SpriteMaterial({ map: bulutDoku(), transparent: true, depthWrite: false, opacity: 0.95, color: 0xdedede, fog: true });
      E.parcalar = [];
      for (let i = 0; i < 34; i++) {
        const s = new THREE.Sprite(mat.clone());
        const a = Math.random() * Math.PI * 2, r = Math.random() * e.r * 0.8, yy = Math.random() * 2.6;
        s.userData = { x: Math.cos(a) * r, y: yy + 0.3, z: Math.sin(a) * r, b: 2.4 + Math.random() * 1.6 };
        s.position.set(0, 0.3, 0); s.scale.set(0.1, 0.1, 1); grup.add(s); E.parcalar.push(s);
      }
    } else if (e.tur === 'yavas') {
      const gol = new THREE.Mesh(new THREE.CircleGeometry(e.r, 28), new THREE.MeshStandardMaterial({ color: 0x4aa83a, transparent: true, opacity: 0.75, depthWrite: false, emissive: 0x1a4a10 }));
      gol.rotation.x = -Math.PI / 2; gol.position.y = -e.y + (O.zeminY(e.x, e.z, e.y + 0.5) || 0) + 0.03; gol.scale.set(0.01, 0.01, 1); grup.add(gol); E.gol = gol;
    } else if (e.tur === 'dikkat') {
      const s = saatYap(); grup.add(s); E.saat = s;
      const halka = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 24), new THREE.MeshBasicMaterial({ color: 0xff4040, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
      halka.rotation.x = -Math.PI / 2; halka.position.y = 0.05; grup.add(halka); E.halka = halka;
    } else if (e.tur === 'flas') {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlaDoku(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      s.scale.set(6, 6, 1); grup.add(s); E.parla = s; E.bit = simdi + 0.6;
    } else if (e.tur === 'sersem') {
      E.parcalar = [];
      const mat = new THREE.SpriteMaterial({ map: yildizDoku(), transparent: true, depthWrite: false });
      for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(mat); const a = Math.random() * Math.PI * 2; s.userData = { vx: Math.cos(a) * 4, vy: 2 + Math.random() * 3, vz: Math.sin(a) * 4 }; s.scale.set(0.35, 0.35, 1); grup.add(s); E.parcalar.push(s); }
      const halka = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.5, 32), new THREE.MeshBasicMaterial({ color: 0xffe040, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
      halka.rotation.x = -Math.PI / 2; halka.position.y = 0.1; grup.add(halka); E.halka = halka; E.bit = simdi + 1.2;
    } else if (e.tur === 'foto') {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlaDoku(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      s.scale.set(1.6, 1.6, 1); grup.add(s); E.parla = s; E.bit = simdi + 0.25;
    }
    etkiler.push(E);
    return E;
  }
  function etkileriGuncelle(simdi, dt) {
    for (let i = etkiler.length - 1; i >= 0; i--) {
      const E = etkiler[i], k = (simdi - E.bas), kalan = E.bit - simdi;
      if (kalan <= 0) { scene.remove(E.grup); etkiler.splice(i, 1); continue; }
      if (E.tur === 'sis') {
        const buyu = Math.min(1, k / 1.2), sol = Math.min(1, kalan / 2.5);
        E.parcalar.forEach((s, j) => { const u = s.userData; s.position.set(u.x * buyu + Math.sin(simdi * 0.3 + j) * 0.2, u.y * (0.4 + buyu * 0.6), u.z * buyu); s.scale.set(u.b * buyu, u.b * buyu, 1); s.material.opacity = 0.95 * sol; });
      } else if (E.tur === 'yavas') {
        const buyu = Math.min(1, k / 0.6), sol = Math.min(1, kalan / 1.5);
        E.gol.scale.set(buyu, buyu, 1); E.gol.material.opacity = 0.75 * sol;
      } else if (E.tur === 'dikkat') {
        E.saat.rotation.z = Math.sin(simdi * 60) * 0.15; E.saat.position.y = Math.abs(Math.sin(simdi * 30)) * 0.04;
        const d = (k * 1.5) % 1; E.halka.scale.set(1 + d * 8, 1 + d * 8, 1); E.halka.material.opacity = 0.6 * (1 - d);
      } else if (E.tur === 'flas' || E.tur === 'foto') {
        const o = Math.max(0, kalan / (E.tur === 'flas' ? 0.6 : 0.25)); E.parla.material.opacity = o;
      } else if (E.tur === 'sersem') {
        E.parcalar.forEach(s => { const u = s.userData; u.vy -= 6 * dt; s.position.x += u.vx * dt; s.position.y = Math.max(0.1, s.position.y + u.vy * dt); s.position.z += u.vz * dt; s.material.opacity = Math.min(1, kalan); });
        const d = k / 1.2; E.halka.scale.set(1 + d * 10, 1 + d * 10, 1); E.halka.material.opacity = 0.8 * (1 - d);
      }
    }
  }
  function etkileriTemizle() { etkiler.forEach(E => scene.remove(E.grup)); etkiler.length = 0; ucanlar.forEach(m => scene.remove(m)); ucanlar.clear(); tuzaklar.forEach(m => scene.remove(m)); tuzaklar.clear(); }

  // ---------- Tuzaklar ----------
  const tuzaklar = new Map();
  function tuzakYap(id, x, y, z, benim) {
    const g = new THREE.Group(); g.position.set(x, y + 0.02, z);
    const mat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a });
    const halka = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 6, 20), mat); halka.rotation.x = Math.PI / 2; halka.position.y = 0.03; g.add(halka);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const dis = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 4), mat); dis.position.set(Math.cos(a) * 0.24, 0.07, Math.sin(a) * 0.24); g.add(dis); }
    const tabla = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x6a5a3a })); tabla.position.y = 0.02; g.add(tabla);
    if (benim) {
      const p = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 24), new THREE.MeshBasicMaterial({ color: 0x40ff80, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
      p.rotation.x = -Math.PI / 2; p.position.y = 0.03; g.add(p);
    }
    scene.add(g); tuzaklar.set(id, g);
  }
  function tuzakSil(id) { const m = tuzaklar.get(id); if (m) { scene.remove(m); tuzaklar.delete(id); } }
  return { kur, guncelle(dt, t) { if (etkiler.length) etkileriGuncelle(t, dt); }, karakterYap, karakterGuncelle, karakterSil, numaraYaz, sirtBayrakAyarla, atilanYap, atilanKonum, atilanSil, etkiBaslat, etkileriTemizle, tuzakYap, tuzakSil };
})();
