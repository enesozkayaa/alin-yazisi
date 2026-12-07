// =============================================================
// Alın Yazısı - 3D görüntü: okul binası, öğrenciler (alınlarında numara bandı),
// eşya kutuları, atılan bombalar, sis/flaş/yapışkan göl, tuzaklar, bayraklar.
// Kamera birinci şahıs; ölünce izleme kamerası.
// =============================================================

const Sahne = (() => {
  const O = Okul;
  const RENKLER = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0xfb8c00, 0x00acc1, 0xd81b60, 0x6d4c41, 0x546e7a];
  const TAKIM_RENK = [0xd8352a, 0x2a6ad8];
  const dokun = matchMedia('(pointer: coarse)').matches;
  let renderer, scene, camera;
  const saat = { t: 0 };

  function kur(canvas) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !dokun, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dokun ? 1.25 : 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9fd0f0);
    scene.fog = new THREE.Fog(0x9fd0f0, 45, 130);
    camera = new THREE.PerspectiveCamera(72, 1, 0.05, 260);
    camera.rotation.order = 'YXZ';
    scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x6a6458, 1.25));
    const gunes = new THREE.DirectionalLight(0xfff4e0, 1.0); gunes.position.set(30, 60, 20); scene.add(gunes);
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    haritaKur();
    boyutla(); addEventListener('resize', boyutla);
    return { renderer, scene, camera };
  }
  function boyutla() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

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
  const gurultu = (g, w, h, n, renk, a) => { g.fillStyle = renk; for (let i = 0; i < n; i++) { g.globalAlpha = Math.random() * a; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.globalAlpha = 1; };
  // her malzeme: [renk dokusu, u ölçeği (m), v ölçeği (m)]
  function malzemeler() {
    const D = {};
    D.duvar = [doku(128, 256, (g, w, h) => {
      g.fillStyle = '#f1e8d4'; g.fillRect(0, 0, w, h);
      const alt = h * (1 - 1.15 / 3.6);
      g.fillStyle = '#5f9a8c'; g.fillRect(0, alt, w, h - alt);
      g.fillStyle = '#3e6e62'; g.fillRect(0, alt - 3, w, 4);
      gurultu(g, w, h, 600, '#000', 0.05);
    }), 2, 3.6];
    D.dis = [doku(256, 128, (g, w, h) => {
      g.fillStyle = '#b4583c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8c8b0';
      for (let r = 0; r < 8; r++) { g.fillRect(0, r * 16, w, 2); const k = r % 2 ? 16 : 0; for (let x = k; x < w; x += 32) g.fillRect(x, r * 16, 2, 16); }
      gurultu(g, w, h, 900, '#3a1408', 0.18);
    }), 2, 1];
    D.karo = [doku(256, 256, (g, w, h) => {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d8cfbd' : '#ece5d6'; g.fillRect(i * 64, j * 64, 64, 64); }
      g.strokeStyle = '#a89f8d'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
      gurultu(g, w, h, 500, '#000', 0.06);
    }), 2, 2];
    D.tavan = [doku(128, 128, (g, w, h) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cfcabd'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }), 1.2, 1.2];
    D.cim = [doku(256, 256, (g, w, h) => { g.fillStyle = '#5c9a3a'; g.fillRect(0, 0, w, h); gurultu(g, w, h, 5000, '#2f6a1e', 0.5); gurultu(g, w, h, 3000, '#8ac85a', 0.4); }), 5, 5];
    D.masa = [doku(64, 64, (g, w, h) => { g.fillStyle = '#c89a5e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a87a40'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 8 + 3); g.lineTo(w, i * 8 + Math.random() * 6); g.stroke(); } }), 1, 1];
    D.mobilya = [doku(64, 64, (g, w, h) => { g.fillStyle = '#7a4e2c'; g.fillRect(0, 0, w, h); gurultu(g, w, h, 300, '#3a200c', 0.4); }), 1, 1];
    D.dolap = [doku(128, 128, (g, w, h) => {
      g.fillStyle = '#5a7fa8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3c5a7c'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h);
      g.fillStyle = '#2c4460'; for (let x = 8; x < w; x += 32) for (let y = 14; y < 40; y += 6) g.fillRect(x, y, 14, 2);
      g.fillStyle = '#c8d0d8'; for (let x = 24; x < w; x += 32) g.fillRect(x, 70, 3, 10);
    }), 1.6, 2];
    D.kitaplik = [doku(128, 128, (g, w, h) => {
      g.fillStyle = '#6a4424'; g.fillRect(0, 0, w, h);
      const renk = ['#b8302a', '#2a5ab8', '#e0b030', '#3a8a3a', '#7a3a9a', '#e07a20', '#e8e0d0'];
      for (let r = 0; r < 4; r++) { let x = 2; while (x < w - 4) { const bw = 5 + Math.random() * 7; g.fillStyle = renk[Math.floor(Math.random() * renk.length)]; g.fillRect(x, r * 32 + 5, bw - 1, 25 - Math.random() * 6); x += bw; } g.fillStyle = '#4a2c14'; g.fillRect(0, r * 32 + 29, w, 4); }
    }), 2, 2.2];
    D.merdiven = [doku(64, 64, (g, w, h) => { g.fillStyle = '#a8a49c'; g.fillRect(0, 0, w, h); gurultu(g, w, h, 600, '#4a4640', 0.3); g.fillStyle = '#6a665e'; g.fillRect(0, 0, w, 3); }), 1, 0.5];
    D.bahceDuvar = [doku(128, 64, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c84a30'; g.fillRect(0, 0, w, 8); gurultu(g, w, h, 800, '#6a5a40', 0.2); g.fillStyle = '#b0a488'; g.fillRect(0, h - 2, w, 2); }), 3, 2.6];
    D.otobus = [doku(128, 128, (g, w, h) => { g.fillStyle = '#f0b818'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a3440'; g.fillRect(6, h * 0.12, w - 12, h * 0.32); g.fillStyle = '#1a1a1a'; g.fillRect(0, h * 0.62, w, 6); }), 1.5, 2.9];
    D.cali = [doku(128, 128, (g, w, h) => { g.fillStyle = '#2f6a26'; g.fillRect(0, 0, w, h); gurultu(g, w, h, 3000, '#1a4214', 0.6); gurultu(g, w, h, 1500, '#5aa040', 0.5); }), 2, 1.1];
    D.agac = [doku(32, 64, (g, w, h) => { g.fillStyle = '#6a4a2e'; g.fillRect(0, 0, w, h); gurultu(g, w, h, 300, '#2a1a0a', 0.5); }), 0.6, 1];
    D.konteyner = [doku(64, 64, (g, w, h) => { g.fillStyle = '#2e6a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e4a26'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 2, h); }), 1, 1.5];
    D.sandik = [doku(64, 64, (g, w, h) => { g.fillStyle = '#b8864a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5226'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(3, 3); g.lineTo(w - 3, h - 3); g.stroke(); }), 1.2, 1.2];
    D.metal = [doku(16, 16, g => { g.fillStyle = '#8a9098'; g.fillRect(0, 0, 16, 16); }), 1, 1];
    D.bank = [doku(64, 32, (g, w, h) => { g.fillStyle = '#a8703a'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a4420'; g.fillRect(0, 10, w, 2); g.fillRect(0, 21, w, 2); }), 1, 0.5];
    D.cati = [doku(64, 64, (g, w, h) => { g.fillStyle = '#5a5a5e'; g.fillRect(0, 0, w, h); gurultu(g, w, h, 400, '#000', 0.2); }), 3, 3];
    D.piyano = [doku(16, 16, g => { g.fillStyle = '#1a1a1e'; g.fillRect(0, 0, 16, 16); }), 1, 1];
    D.tezgah = [doku(64, 64, (g, w, h) => { g.fillStyle = '#d8dcdc'; g.fillRect(0, 0, w, h); gurultu(g, w, h, 300, '#6a7070', 0.2); }), 1, 1];
    D.yatak = [doku(64, 64, (g, w, h) => { g.fillStyle = '#e8eef4'; g.fillRect(0, 0, w, h); g.fillStyle = '#7aa8d8'; g.fillRect(0, h * 0.55, w, h * 0.45); }), 1, 0.6];
    D.korkuluk = [doku(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#4a6a8a'; g.fillRect(0, 0, w, 6); for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 4, h); g.fillRect(0, h - 4, w, 4); }), 0.8, 1];
    D.tel = [doku(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#3a3a40'; for (let x = 0; x < w; x += 12) g.fillRect(x, 0, 4, h); g.fillRect(0, 0, w, 5); g.fillRect(0, h / 2, w, 4); }), 0.8, 1.3];
    return D;
  }

  // ---------- Harita ----------
  const KAPALI_YUZ = ['cim', 'karo'];
  function kutuYuzleri(dizi, b, su, sv, sadece) {
    const { x1, x2, y1, y2, z1, z2 } = b;
    // [normal, 4 köşe]; uv dünya ölçeğinde
    const yuz = (nx, ny, nz, k) => {
      const v = k.map(([x, y, z]) => {
        const u = nx !== 0 ? z : x, w = ny !== 0 ? z : y;
        return [x, y, z, u / su, w / sv];
      });
      [[0, 1, 2], [0, 2, 3]].forEach(t => t.forEach(i => { const p = v[i]; dizi.p.push(p[0], p[1], p[2]); dizi.n.push(nx, ny, nz); dizi.u.push(p[3], p[4]); }));
    };
    const yuzler = {
      ust: () => yuz(0, 1, 0, [[x1, y2, z2], [x2, y2, z2], [x2, y2, z1], [x1, y2, z1]]),
      alt: () => yuz(0, -1, 0, [[x1, y1, z1], [x2, y1, z1], [x2, y1, z2], [x1, y1, z2]]),
      xp: () => yuz(1, 0, 0, [[x2, y1, z2], [x2, y1, z1], [x2, y2, z1], [x2, y2, z2]]),
      xn: () => yuz(-1, 0, 0, [[x1, y1, z1], [x1, y1, z2], [x1, y2, z2], [x1, y2, z1]]),
      zp: () => yuz(0, 0, 1, [[x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]]),
      zn: () => yuz(0, 0, -1, [[x2, y1, z1], [x1, y1, z1], [x1, y2, z1], [x2, y2, z1]]),
    };
    (sadece || Object.keys(yuzler)).forEach(k => yuzler[k]());
  }
  function geometri(d) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
    g.computeBoundingSphere();
    return g;
  }
  let MAL = null;
  function haritaKur() {
    MAL = malzemeler();
    const diziler = {};
    const dz = m => (diziler[m] ||= { p: [], n: [], u: [] });
    for (const b of O.KUTULAR) {
      if (b.m === 'gorunmez') continue;
      if (b.m === 'kat') { kutuYuzleri(dz('karo'), b, ...MAL.karo.slice(1), ['ust']); kutuYuzleri(dz('tavan'), b, ...MAL.tavan.slice(1), ['alt']); kutuYuzleri(dz('duvar'), b, ...MAL.duvar.slice(1), ['xp', 'xn', 'zp', 'zn']); continue; }
      if (b.m === 'cim') { kutuYuzleri(dz('cim'), b, ...MAL.cim.slice(1), ['ust']); continue; }
      if (b.m === 'karo') { kutuYuzleri(dz('karo'), b, ...MAL.karo.slice(1), ['ust']); continue; }
      if (b.m === 'cam') { kutuYuzleri(dz('cam'), b, 1, 1); continue; }
      const m = MAL[b.m] ? b.m : 'duvar';
      kutuYuzleri(dz(m), b, ...MAL[m].slice(1));
    }
    for (const [m, d] of Object.entries(diziler)) {
      let mat;
      if (m === 'cam') mat = new THREE.MeshLambertMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
      else if (m === 'korkuluk' || m === 'tel') mat = new THREE.MeshLambertMaterial({ map: MAL[m][0], transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      else mat = new THREE.MeshLambertMaterial({ map: MAL[m][0] });
      const mesh = new THREE.Mesh(geometri(d), mat);
      if (m === 'cam') mesh.renderOrder = 5;
      scene.add(mesh);
    }
    // bahçe dışı: uzak çimen ve tepeler
    const dis = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: 0x6a9a48 }));
    dis.rotation.x = -Math.PI / 2; dis.position.y = -0.05; scene.add(dis);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, r = 110 + Math.random() * 40;
      const tepe = new THREE.Mesh(new THREE.SphereGeometry(30 + Math.random() * 25, 12, 8), new THREE.MeshLambertMaterial({ color: 0x5a8a40 }));
      tepe.scale.y = 0.35; tepe.position.set(Math.cos(a) * r, -4, Math.sin(a) * r); scene.add(tepe);
    }
    // uzaktaki apartmanlar
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2 + 0.1, r = 70 + Math.random() * 20, h = 10 + Math.random() * 18;
      const ap = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10), new THREE.MeshLambertMaterial({ color: [0xd8c8b0, 0xc8b8a8, 0xe0d0c0, 0xb8b0a8][i % 4] }));
      ap.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); scene.add(ap);
    }
    susleriKur();
  }

  function etiketDoku(yazi, w, h, ciz) { return doku(w, h, ciz, false); }
  function duzlem(en, boy, mat, x, y, z, ry = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), mat);
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
  }
  const TAHTA_YAZILARI = [['Matematik', '2x + 3 = 11', 'x = 4'], ['Türkçe', 'Alın yazısı', 'değişmez mi?'], ['Fen Bilgisi', 'H₂O = su', 'Ödev: s. 42'], ['Tarih', '1923', 'Cumhuriyet'], ['Coğrafya', 'Türkiye', '7 bölge'], ['İngilizce', 'Hello!', 'My number is...']];
  function susleriKur() {
    const sandalyeler = O.SUSLER.filter(s => s.tur === 'sandalye');
    if (sandalyeler.length) {
      const d = { p: [], n: [], u: [] };
      kutuYuzleri(d, { x1: -0.22, x2: 0.22, y1: 0.42, y2: 0.46, z1: -0.22, z2: 0.22 }, 1, 1);
      kutuYuzleri(d, { x1: 0.18, x2: 0.22, y1: 0.46, y2: 0.9, z1: -0.22, z2: 0.22 }, 1, 1);
      for (const [a, b] of [[-0.2, -0.2], [-0.2, 0.18], [0.18, -0.2], [0.18, 0.18]]) kutuYuzleri(d, { x1: a, x2: a + 0.04, y1: 0, y2: 0.42, z1: b, z2: b + 0.04 }, 1, 1);
      const im = new THREE.InstancedMesh(geometri(d), new THREE.MeshLambertMaterial({ color: 0x3a6ab0 }), sandalyeler.length);
      const m4 = new THREE.Matrix4();
      sandalyeler.forEach((s, i) => { m4.makeRotationY(s.yaw || 0); m4.setPosition(s.x, s.y, s.z); im.setMatrixAt(i, m4); });
      scene.add(im);
    }
    let tahtaNo = 0;
    for (const s of O.SUSLER) {
      switch (s.tur) {
        case 'tahta': {
          const yz = TAHTA_YAZILARI[tahtaNo++ % TAHTA_YAZILARI.length];
          const t = etiketDoku('', 512, 192, (g, w, h) => {
            g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#244a34'; g.fillRect(10, 10, w - 20, h - 20);
            g.fillStyle = '#f0f0e8'; g.globalAlpha = 0.85; g.font = 'bold 34px Nunito, sans-serif'; g.fillText(yz[0], 34, 56);
            g.font = '30px Nunito, sans-serif'; g.fillText(yz[1], 50, 108); g.fillText(yz[2], 50, 150); g.globalAlpha = 1;
          });
          duzlem(s.en, s.boy, new THREE.MeshLambertMaterial({ map: t }), s.x, s.y + s.boy / 2, s.z, Math.PI / 2);
          break;
        }
        case 'pano': {
          const t = etiketDoku('', 256, 128, (g, w, h) => {
            g.fillStyle = '#a87a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c89868'; g.fillRect(6, 6, w - 12, h - 12);
            const r = ['#fff8c0', '#c8f0ff', '#ffd0d8', '#d8ffc8']; for (let i = 0; i < 7; i++) { g.fillStyle = r[i % 4]; g.save(); g.translate(20 + Math.random() * (w - 60), 14 + Math.random() * (h - 54)); g.rotate((Math.random() - 0.5) * 0.3); g.fillRect(0, 0, 40, 34); g.restore(); }
          });
          duzlem(s.en, s.boy, new THREE.MeshLambertMaterial({ map: t }), s.x, s.y + s.boy / 2, s.z, -Math.PI / 2);
          break;
        }
        case 'istiklal': {
          const t = etiketDoku('', 256, 320, (g, w, h) => {
            g.fillStyle = '#c8a050'; g.fillRect(0, 0, w, h); g.fillStyle = '#fffaf0'; g.fillRect(10, 10, w - 20, h - 20);
            g.fillStyle = '#c81e1e'; g.fillRect(10, 10, w - 20, 50);
            g.fillStyle = '#fff'; g.font = 'bold 26px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText('İSTİKLÂL MARŞI', w / 2, 45);
            g.fillStyle = '#555'; for (let i = 0; i < 12; i++) g.fillRect(36, 80 + i * 18, 150 + Math.random() * 30, 4);
          });
          duzlem(0.8, 1.0, new THREE.MeshLambertMaterial({ map: t }), s.x, s.y + 0.5, s.z, Math.PI);
          break;
        }
        case 'agacTepe': {
          const mat = new THREE.MeshLambertMaterial({ color: 0x3f8a2e, flatShading: true });
          for (const [dx, dy, dz, r] of [[0, 0, 0, 1.7], [0.7, 0.8, 0.3, 1.2], [-0.6, 0.6, -0.4, 1.2]]) {
            const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat); m.position.set(s.x + dx, s.y + dy, s.z + dz); scene.add(m);
          }
          break;
        }
        case 'pota': {
          const tahta = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.06), new THREE.MeshLambertMaterial({ color: 0xffffff }));
          tahta.position.set(s.x, s.y + 0.4, s.z + s.yon * 0.15); scene.add(tahta);
          const cember = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 6, 16), new THREE.MeshLambertMaterial({ color: 0xe05a10 }));
          cember.rotation.x = Math.PI / 2; cember.position.set(s.x, s.y + 0.05, s.z + s.yon * 0.45); scene.add(cember);
          break;
        }
        case 'saha': {
          const t = etiketDoku('', 256, 320, (g, w, h) => {
            g.fillStyle = '#c86a40'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 4;
            g.strokeRect(8, 8, w - 16, h - 16); g.beginPath(); g.moveTo(8, h / 2); g.lineTo(w - 8, h / 2); g.stroke();
            g.beginPath(); g.arc(w / 2, h / 2, 30, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2, 8, 60, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(w / 2, h - 8, 60, Math.PI, 0); g.stroke();
          });
          const m = new THREE.Mesh(new THREE.PlaneGeometry(s.en, s.boy), new THREE.MeshLambertMaterial({ map: t }));
          m.rotation.x = -Math.PI / 2; m.position.set(s.x, 0.012, s.z); scene.add(m);
          break;
        }
        case 'yol': {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(s.en, s.boy), new THREE.MeshLambertMaterial({ color: 0xb8b0a0 }));
          m.rotation.x = -Math.PI / 2; m.position.set(s.x, 0.01, s.z); scene.add(m);
          break;
        }
        case 'bayrakDirek': {
          if (s.buyuk) {
            const t = etiketDoku('', 192, 128, turkBayragi);
            const b = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2, 8, 1), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
            b.position.set(s.x + 0.95, 6.3, s.z); scene.add(b); dalgalananlar.push(b);
          } else {
            const t = etiketDoku('', 96, 64, turkBayragi);
            const b = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.33), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
            b.position.set(s.x + 0.26, s.y + 1.75, s.z); scene.add(b);
            const d = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.9), new THREE.MeshLambertMaterial({ color: 0xc8a040 })); d.position.set(s.x, s.y + 0.95, s.z); scene.add(d);
          }
          break;
        }
        case 'sovale': {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.05), new THREE.MeshLambertMaterial({ map: etiketDoku('', 64, 80, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c030'; g.beginPath(); g.arc(40, 22, 12, 0, 7); g.fill(); g.fillStyle = '#4a9a3a'; g.fillRect(0, 52, w, 28); g.fillStyle = '#c84a30'; g.fillRect(12, 38, 18, 16); }) }));
          m.position.set(s.x, s.y + 1.2, s.z); m.rotation.x = -0.15; scene.add(m);
          break;
        }
        case 'iskelet': {
          const mat = new THREE.MeshLambertMaterial({ color: 0xf0ece0 });
          const kafa = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat); kafa.position.set(s.x, s.y + 1.6, s.z); scene.add(kafa);
          const g = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.55, 0.1), mat); g.position.set(s.x, s.y + 1.2, s.z); scene.add(g);
          const a = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.8, 0.08), mat); a.position.set(s.x, s.y + 0.5, s.z); scene.add(a);
          break;
        }
        case 'ekran': {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.55), new THREE.MeshLambertMaterial({ color: 0x1a1e24, emissive: 0x1a3a6a, emissiveIntensity: 0.6 }));
          m.position.set(s.x, s.y + 0.25, s.z); m.rotation.y = (s.yaw || 0) + Math.PI; scene.add(m);
          break;
        }
        case 'vitrin': {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.4), new THREE.MeshLambertMaterial({ color: 0xf0c030, emissive: 0x403000 }));
          m.position.set(s.x + 0.5, s.y + 2.25, s.z); scene.add(m);
          break;
        }
      }
    }
    // tavan lambaları (her odaya)
    const lamba = new THREE.MeshBasicMaterial({ color: 0xfffdf0 });
    const lg = new THREE.BoxGeometry(1.2, 0.05, 0.3);
    const lambalar = [];
    O.ODALAR.forEach(o => {
      const tavan = o.y + 3.3 - 0.03;
      if (o.tur === 'koridor') { for (let x = -21; x <= 21; x += 6) lambalar.push([x, tavan, 0]); return; }
      const cx = (o.x1 + o.x2) / 2, cz = (o.z1 + o.z2) / 2;
      if (o.tur === 'merdiven') return;
      lambalar.push([cx - 1.8, tavan, cz], [cx + 1.8, tavan, cz]);
    });
    const im = new THREE.InstancedMesh(lg, lamba, lambalar.length);
    const m4 = new THREE.Matrix4(); lambalar.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); im.setMatrixAt(i, m4); });
    scene.add(im);
    // oda tabelaları (kapıların üstünde)
    O.ODALAR.forEach(o => {
      if (o.tur === 'koridor' || o.tur === 'merdiven' || o.tur === 'hol') return;
      const t = etiketDoku('', 256, 64, (g, w, h) => { g.fillStyle = '#1a4a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 30px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.ad, w / 2, h / 2 + 2); });
      const cx = (o.x1 + o.x2) / 2, zz = o.yon < 0 ? -1.49 : 1.49;
      duzlem(1.6, 0.4, new THREE.MeshBasicMaterial({ map: t }), cx, o.y + 2.75, zz, o.yon < 0 ? 0 : Math.PI);
    });
  }
  const dalgalananlar = [];
  function turkBayragi(g, w, h) {
    g.fillStyle = '#e30a17'; g.fillRect(0, 0, w, h);
    const cx = w * 0.36, cy = h / 2, r = h * 0.25;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.fillStyle = '#e30a17'; g.beginPath(); g.arc(cx + r * 0.25, cy, r * 0.8, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath();
    const sx = cx + r * 0.95, sr = r * 0.42;
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? sr * 0.4 : sr; g.lineTo(sx + Math.cos(a + Math.PI / 2) * rr, cy + Math.sin(a + Math.PI / 2) * rr); }
    g.fill();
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
    const ten = new THREE.MeshLambertMaterial({ color: TEN[no % TEN.length] });
    const gomlek = new THREE.MeshLambertMaterial({ color: govdeRenk });
    const pantolon = new THREE.MeshLambertMaterial({ color: 0x2a3448 });
    const ayakkabi = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
    const sac = new THREE.MeshLambertMaterial({ color: SAC[(no * 3) % SAC.length] });
    const yaka = new THREE.MeshLambertMaterial({ color: 0xf8f8f8 });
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
    ust.add(kutuMesh(0.36, 0.42, 0.14, new THREE.MeshLambertMaterial({ color: RENKLER[renk % RENKLER.length] }), 0, 0.3, -0.2));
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
    const plaka = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.125), new THREE.MeshBasicMaterial({ map: t }));
    plaka.position.set(0, 0.255, 0.1735); bas.add(plaka);
    // dürbün (elde)
    const durbun = new THREE.Group();
    const dm = new THREE.MeshLambertMaterial({ color: 0x202020 });
    [-0.05, 0.05].forEach(x => { const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 8), dm); c2.rotation.x = Math.PI / 2; c2.position.set(x, 0.15, 0.27); durbun.add(c2); });
    durbun.visible = false; bas.add(durbun);
    // donma: buz
    const buz = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.95, 0.9), new THREE.MeshLambertMaterial({ color: 0x9ae0ff, transparent: true, opacity: 0.45, depthWrite: false }));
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
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4), new THREE.MeshLambertMaterial({ color: 0xdddddd }));
    d.position.set(0.12, 0.7, -0.3); K.sirtBayrak.add(d);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshLambertMaterial({ color: TAKIM_RENK[takim], side: THREE.DoubleSide, emissive: TAKIM_RENK[takim], emissiveIntensity: 0.3 }));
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
  function karakterSil(K) { scene.remove(K.g); temizle(K.g); }
  function temizle(o) {
    o.traverse?.(c => { c.geometry?.dispose?.(); const m = c.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose?.(); x.dispose?.(); }); });
  }
  function etiketYap(yazi, renk) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 30px Nunito, sans-serif'; const w = Math.min(250, g.measureText(yazi).width + 24);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.roundRect?.(128 - w / 2, 8, w, 46, 14); g.fill();
    g.fillStyle = renk; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(yazi, 128, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true }));
    s.scale.set(1.2, 0.3, 1);
    scene.add(s);
    return s;
  }

  // ---------- Eşya kutuları ----------
  const soruDoku = () => doku(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffcf3a'); gr.addColorStop(1, '#f08a1a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#fff'; g.font = 'bold 84px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w / 2, h / 2 + 4);
  }, false);
  let SORU = null;
  const kutular = new Map();
  function kutuKur(liste) {
    kutular.forEach(k => { scene.remove(k); }); kutular.clear();
    SORU ||= soruDoku();
    const mat = new THREE.MeshLambertMaterial({ map: SORU, emissive: 0x6a4a00, emissiveIntensity: 0.5 });
    const geo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
    liste.forEach(id => {
      const [x, y, z] = O.ESYA_YERLERI[id];
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y + 0.6, z); m.userData.y0 = y + 0.6;
      scene.add(m); kutular.set(id, m);
    });
  }
  function kutuGoster(id, v) { const k = kutular.get(id); if (k) k.visible = v; }

  // ---------- Atılanlar ve etkiler ----------
  const ESYA_RENK = { sis: 0x8a8a8a, flas: 0xf0f0f0, sersem: 0xf0d020, yavas: 0x50c050, dikkat: 0xe03030 };
  const ucanlar = new Map();
  function atilanYap(id, tur) {
    let m;
    if (tur === 'dikkat') m = saatYap();
    else {
      m = new THREE.Group();
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.17, 10), new THREE.MeshLambertMaterial({ color: ESYA_RENK[tur] || 0x888888 }));
      m.add(c); const ust = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshLambertMaterial({ color: 0x333333 })); ust.position.y = 0.11; m.add(ust);
    }
    scene.add(m); ucanlar.set(id, m); return m;
  }
  function saatYap() {
    const g = new THREE.Group();
    const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), new THREE.MeshLambertMaterial({ color: 0xd82020 }));
    govde.rotation.x = Math.PI / 2; govde.position.y = 0.12; g.add(govde);
    const yuz = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })); yuz.position.set(0, 0.12, 0.041); g.add(yuz);
    [-0.07, 0.07].forEach(x => { const z = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshLambertMaterial({ color: 0xd8c040 })); z.position.set(x, 0.23, 0); g.add(z); });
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
      const gol = new THREE.Mesh(new THREE.CircleGeometry(e.r, 28), new THREE.MeshLambertMaterial({ color: 0x4aa83a, transparent: true, opacity: 0.75, depthWrite: false, emissive: 0x1a4a10 }));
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
    const mat = new THREE.MeshLambertMaterial({ color: 0x3a3a3a });
    const halka = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 6, 20), mat); halka.rotation.x = Math.PI / 2; halka.position.y = 0.03; g.add(halka);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const dis = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 4), mat); dis.position.set(Math.cos(a) * 0.24, 0.07, Math.sin(a) * 0.24); g.add(dis); }
    const tabla = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 12), new THREE.MeshLambertMaterial({ color: 0x6a5a3a })); tabla.position.y = 0.02; g.add(tabla);
    if (benim) {
      const p = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 24), new THREE.MeshBasicMaterial({ color: 0x40ff80, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
      p.rotation.x = -Math.PI / 2; p.position.y = 0.03; g.add(p);
    }
    scene.add(g); tuzaklar.set(id, g);
  }
  function tuzakSil(id) { const m = tuzaklar.get(id); if (m) { scene.remove(m); tuzaklar.delete(id); } }

  // ---------- Bayraklar ----------
  let bayrakGrup = null;
  const bayrakM = [];
  function bayraklariKur(var_) {
    if (bayrakGrup) { scene.remove(bayrakGrup); bayrakGrup = null; bayrakM.length = 0; }
    if (!var_) return;
    bayrakGrup = new THREE.Group(); scene.add(bayrakGrup);
    [0, 1].forEach(tk => {
      const us = O.USLER[tk];
      const taban = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.05, 32), new THREE.MeshBasicMaterial({ color: TAKIM_RENK[tk], transparent: true, opacity: 0.35, depthWrite: false }));
      taban.position.set(us.x, 0.03, us.z); bayrakGrup.add(taban);
      const b = new THREE.Group();
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4), new THREE.MeshLambertMaterial({ color: 0xeeeeee })); d.position.y = 1.2; b.add(d);
      const kumas = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.65, 6, 1), new THREE.MeshLambertMaterial({ color: TAKIM_RENK[tk], side: THREE.DoubleSide, emissive: TAKIM_RENK[tk], emissiveIntensity: 0.35 }));
      kumas.position.set(0.52, 2.05, 0); b.add(kumas); dalgalananlar.push(kumas);
      const isik = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 16, 1, true), new THREE.MeshBasicMaterial({ color: TAKIM_RENK[tk], transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
      isik.position.y = 3; b.add(isik);
      b.position.set(us.x, 0, us.z); bayrakGrup.add(b); bayrakM[tk] = b;
    });
  }
  function bayrakKonum(tk, x, y, z, gorunur) { const b = bayrakM[tk]; if (!b) return; b.position.set(x, y, z); b.visible = gorunur; }

  // ---------- Kamera ----------
  function kameraFP(x, y, z, yaw, pitch, roll = 0, fov = 72) {
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, -yaw - Math.PI / 2, roll);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  function kameraTakip(s, yaw, pitch, uzak = 3.2) {
    const bx = s.x, by = s.y + 1.7, bz = s.z;
    const cp = Math.cos(pitch);
    let cx = bx - Math.cos(yaw) * cp * uzak, cy = by + Math.sin(pitch) * uzak + 0.4, cz = bz - Math.sin(yaw) * cp * uzak;
    const f = O.isinKes(bx, by, bz, cx, cy, cz, false);
    if (f < 1) { const k = Math.max(0.1, f - 0.08); cx = bx + (cx - bx) * k; cy = by + (cy - by) * k; cz = bz + (cz - bz) * k; }
    camera.position.set(cx, cy, cz);
    camera.lookAt(bx, by, bz);
    if (camera.fov !== 72) { camera.fov = 72; camera.updateProjectionMatrix(); }
  }
  function menuKamera(t) {
    const a = t * 0.06;
    camera.position.set(Math.cos(a) * 46, 20, Math.sin(a) * 46 + 6);
    camera.lookAt(0, 2, 4);
    if (camera.fov !== 60) { camera.fov = 60; camera.updateProjectionMatrix(); }
  }
  // Fotoğraf: yakın çekim (dar açı) render edilip bir tuvale kopyalanır
  function fotoCek(fov = 34) {
    const eski = camera.fov;
    camera.fov = fov; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const c = document.createElement('canvas');
    const w = 720, h = Math.round(720 / camera.aspect);
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
    camera.fov = eski; camera.updateProjectionMatrix();
    return c;
  }

  function ciz(dt, t) {
    saat.t += dt;
    for (const b of dalgalananlar) {
      const p = b.geometry.attributes.position;
      if (!b.userData.x0) b.userData.x0 = Array.from({ length: p.count }, (_, i) => p.getX(i));
      for (let i = 0; i < p.count; i++) { const x = b.userData.x0[i]; p.setZ(i, Math.sin(saat.t * 4 + x * 5) * 0.08 * (x + 0.6)); }
      p.needsUpdate = true;
    }
    kutular.forEach(k => { if (k.visible) { k.rotation.y += dt * 1.4; k.position.y = k.userData.y0 + Math.sin(saat.t * 2 + k.position.x) * 0.08; } });
    etkileriGuncelle(t, dt);
    renderer.render(scene, camera);
  }

  return {
    RENKLER, TAKIM_RENK, kur, ciz, get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; },
    karakterYap, karakterGuncelle, karakterSil, numaraYaz, sirtBayrakAyarla, etiketYap, temizle,
    kutuKur, kutuGoster, atilanYap, atilanKonum, atilanSil, etkiBaslat, etkileriTemizle,
    tuzakYap, tuzakSil, bayraklariKur, bayrakKonum,
    kameraFP, kameraTakip, menuKamera, fotoCek,
  };
})();
