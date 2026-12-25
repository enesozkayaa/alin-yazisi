// =============================================================
// Alın Yazısı - dünya: okul binası (2 kat, sınıflar, koridorlar, merdivenler, bahçe),
// çarpışma kutuları, fizik, görüş hattı, bot yol ağı ve atılan eşyaların uçuşu.
// Hem tarayıcıda hem Node'da (testler) çalışır.
// =============================================================

const Okul = (() => {
  // ---------- Ölçüler ----------
  const KAT = 3.6;              // üst katın zemini
  const R = 0.3, BOY = 1.75, EGIK_BOY = 1.2, GOZ = 1.6, EGIK_GOZ = 1.05;
  const HIZ = 3.6, KOSU_HIZ = 5.4, EGIK_HIZ = 1.7, GERI_KAT = 0.8, G = 20, ZIPLA = 5.4;
  const SINIR = { x1: -36, x2: 36, z1: -16, z2: 32 };   // okul bahçesi duvarı
  const BINA = { x1: -24, x2: 24, z1: -10, z2: 10 };

  // Görüşü kesmeyen malzemeler (cam, tel çit, korkuluk)
  const SEFFAF = new Set(['cam', 'tel', 'korkuluk', 'gorunmez']);
  const KUTULAR = [];
  const SUSLER = [];            // sadece görüntü (kara tahta, ağaç tepesi, pota...)
  const ODALAR = [];            // { ad, x1, x2, z1, z2, y, tur }
  function K(x1, x2, y1, y2, z1, z2, m = 'duvar') {
    const b = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), y1: Math.min(y1, y2), y2: Math.max(y1, y2), z1: Math.min(z1, z2), z2: Math.max(z1, z2), m };
    KUTULAR.push(b); return b;
  }
  const S = (tur, o) => SUSLER.push({ tur, ...o });

  // delikli duvar: [a,b] aralıklarında kapı (üstü lento) ya da pencere (altı/üstü duvar, ortası cam)
  function parcala(a1, a2, delikler, fn) {
    const l = delikler.filter(d => d.b > a1 && d.a < a2).sort((p, q) => p.a - q.a);
    let c = a1;
    for (const d of l) { if (d.a > c) fn(c, d.a, null); fn(Math.max(c, d.a), Math.min(a2, d.b), d); c = Math.max(c, d.b); }
    if (c < a2) fn(c, a2, null);
  }
  function parca(eksen, sabit, a, b, y0, h, d, m, kal, camYok) {
    const kut = (y1, y2, mm) => (eksen === 'x' ? K(a, b, y1, y2, sabit - kal / 2, sabit + kal / 2, mm) : K(sabit - kal / 2, sabit + kal / 2, y1, y2, a, b, mm));
    if (!d) kut(y0, y0 + h, m);
    else if (d.t === 'k') kut(y0 + 2.4, y0 + h, m);
    else if (d.t === 'p') { kut(y0, y0 + 1.0, m); if (!camYok) kut(y0 + 1.0, y0 + 2.3, 'cam'); kut(y0 + 2.3, y0 + h, m); }
  }
  function duvarX(z, x1, x2, y0, h, delikler = [], m = 'duvar', kal = 0.2, camYok) { parcala(x1, x2, delikler, (a, b, d) => parca('x', z, a, b, y0, h, d, m, kal, camYok)); }
  function duvarZ(x, z1, z2, y0, h, delikler = [], m = 'duvar', kal = 0.2, camYok) { parcala(z1, z2, delikler, (a, b, d) => parca('z', x, a, b, y0, h, d, m, kal, camYok)); }
  const kapi = (a, b) => ({ a, b, t: 'k' }), pen = (a, b) => ({ a, b, t: 'p' }), bos = (a, b) => ({ a, b, t: 'b' });
  // dış duvar: içte sıva (0.1), dışta tuğla (0.2). yon: dışarısı +1 ya da -1 yönünde
  function disX(z, yon, x1, x2, y0, h, d) { duvarX(z - yon * 0.05, x1, x2, y0, h, d, 'duvar', 0.1, true); duvarX(z + yon * 0.1, x1, x2, y0, h, d, 'dis', 0.2); }
  function disZ(x, yon, z1, z2, y0, h, d) { duvarZ(x - yon * 0.05, z1, z2, y0, h, d, 'duvar', 0.1, true); duvarZ(x + yon * 0.1, z1, z2, y0, h, d, 'dis', 0.2); }

  // ---------- Bina ----------
  // Zeminler
  K(-40, 40, -1, 0, -20, 36, 'cim');
  K(BINA.x1, BINA.x2, -0.5, 0.02, BINA.z1, BINA.z2, 'karo');
  // üst kat döşemesi (merdiven boşlukları hariç): üstü karo, altı tavan
  const BOSLUK = 21.6;
  K(-24, 24, KAT - 0.3, KAT, -1.6, 10, 'kat');
  K(-BOSLUK, BOSLUK, KAT - 0.3, KAT, -10, -1.6, 'kat');
  K(-24, -BOSLUK, KAT - 0.3, KAT, -10, -8.1, 'kat');
  K(BOSLUK, 24, KAT - 0.3, KAT, -10, -8.1, 'kat');
  K(-24.3, 24.3, 6.9, 7.3, -10.3, 10.3, 'cati');
  const KAT_H = 3.3, UST_H = 3.3;   // duvar yükseklikleri (kat arası döşeme 0.3)

  // Pencereler: odaların dış duvarında
  const penKuzey = [], penGuney = [];
  for (let x = -15.5; x < 16; x += 3) { if (Math.abs(x) > 1) penKuzey.push(pen(x - 0.8, x + 0.8)); }
  for (let x = -22.5; x < 23; x += 3) { if (Math.abs(x) > 3) penGuney.push(pen(x - 0.8, x + 0.8)); }
  for (const y0 of [0, KAT]) {
    const h = y0 ? UST_H : KAT_H;
    disX(-10, -1, -24.3, 24.3, y0, h + 0.3, penKuzey);
    disX(10, 1, -24.3, 24.3, y0, h + 0.3, y0 ? [...penGuney, pen(-0.8, 0.8)] : [...penGuney, kapi(-1.3, 1.3)]);
    disZ(-24, -1, -10, 10, y0, h + 0.3, y0 ? [pen(-6.5, -5), pen(5, 6.5)] : [kapi(-0.8, 0.8), pen(-6.5, -5), pen(5, 6.5)]);
    disZ(24, 1, -10, 10, y0, h + 0.3, y0 ? [pen(-6.5, -5), pen(5, 6.5)] : [kapi(-0.8, 0.8), pen(-6.5, -5), pen(5, 6.5)]);
  }
  // koridor duvarları ve odalar
  // kuzey sıra: [x1, x2, ad (zemin), ad (üst), kapılar, tür]
  const KUZEY = [
    [-24, -17, 'Merdiven', 'Merdiven', null, 'merdiven'],
    [-17, -8, 'Sınıf 1-A', 'Sınıf 2-A', [[-16, -14.8], [-10.2, -9]], 'sinif'],
    [-8, 0, 'Müdür Odası', 'Öğretmenler Odası', [[-2.2, -1]], ['mudur', 'ogretmen']],
    [0, 8, 'Kütüphane', 'Müzik Sınıfı', [[1, 2.2], [6, 7.2]], ['kutuphane', 'muzik']],
    [8, 17, 'Sınıf 1-B', 'Sınıf 2-B', [[9, 10.2], [15, 16.2]], 'sinif'],
    [17, 24, 'Merdiven', 'Merdiven', null, 'merdiven'],
  ];
  const GUNEY = [
    [-24, -14, 'Kantin', 'Resim Atölyesi', [[-22.5, -21.3], [-16, -14.8]], ['kantin', 'resim']],
    [-14, -4, 'Sınıf 1-C', 'Sınıf 2-C', [[-13, -11.8], [-6.2, -5]], 'sinif'],
    [-4, 4, 'Giriş Holü', 'Revir', null, ['hol', 'revir']],
    [4, 14, 'Sınıf 1-D', 'Sınıf 2-D', [[5, 6.2], [12, 13.2]], 'sinif'],
    [14, 24, 'Laboratuvar', 'Bilgisayar Sınıfı', [[14.8, 16], [21.5, 22.7]], ['lab', 'bilgisayar']],
  ];
  for (const [kat, y0] of [[0, 0], [1, KAT]]) {
    const h = kat ? UST_H : KAT_H;
    // koridor kuzey duvarı (merdiven odaları koridora açık)
    const dK = [bos(-24, -17), bos(17, 24)];
    KUZEY.forEach(([a, , , , kp]) => kp && kp.forEach(([p, q]) => dK.push(kapi(p, q))));
    duvarX(-1.6, -24, 24, y0, h, dK);
    const dG = [];
    GUNEY.forEach(([a, b, , , kp, tur]) => {
      if (kp) kp.forEach(([p, q]) => dG.push(kapi(p, q)));
      else if (kat === 0) dG.push(bos(a, b));          // giriş holü koridora açık
      else dG.push(kapi(-3, -1.8), kapi(1.8, 3));        // revir
    });
    duvarX(1.6, -24, 24, y0, h, dG);
    // bölme duvarları
    [-17, -8, 0, 8, 17].forEach(x => duvarZ(x, -10, -1.6, y0, h));
    [-14, -4, 4, 14].forEach(x => duvarZ(x, 1.6, 10, y0, h));
    KUZEY.forEach(([a, b, ad0, ad1, , tur]) => ODALAR.push({ ad: kat ? ad1 : ad0, x1: a, x2: b, z1: -10, z2: -1.6, y: y0, kat, tur: Array.isArray(tur) ? tur[kat] : tur, yon: -1 }));
    GUNEY.forEach(([a, b, ad0, ad1, , tur]) => ODALAR.push({ ad: kat ? ad1 : ad0, x1: a, x2: b, z1: 1.6, z2: 10, y: y0, kat, tur: Array.isArray(tur) ? tur[kat] : tur, yon: 1 }));
  }
  ODALAR.push({ ad: 'Koridor', x1: -24, x2: 24, z1: -1.6, z2: 1.6, y: 0, kat: 0, tur: 'koridor' });
  ODALAR.push({ ad: 'Üst Koridor', x1: -24, x2: 24, z1: -1.6, z2: 1.6, y: KAT, kat: 1, tur: 'koridor' });

  // Merdivenler: koridordan kuzeye doğru 12 basamak (0.3 yükseklik, 0.5 derinlik)
  const MERDIVENLER = [];
  for (const yon of [-1, 1]) {
    const xa = yon < 0 ? -23.85 : BOSLUK, xb = yon < 0 ? -BOSLUK : 23.85;
    for (let i = 0; i < 12; i++) K(xa, xb, 0, (i + 1) * 0.3, -2.6 - (i + 1) * 0.5, -2.6 - i * 0.5, 'merdiven');
    // sahanlık (basamakların bitişi ile duvar arası) zaten üst kat döşemesi; altını doldur
    K(xa, xb, 0, KAT - 0.3, -10, -8.6, 'duvar');
    // üst katta boşluğun kenarında korkuluk
    const kx = yon < 0 ? -BOSLUK : BOSLUK;
    K(kx - 0.05, kx + 0.05, KAT, KAT + 1.0, -8.1, -1.6, 'korkuluk');
    K(xa, xb, KAT, KAT + 1.0, -1.65, -1.55, 'korkuluk');
    MERDIVENLER.push({ alt: { x: (xa + xb) / 2, y: 0, z: -2.0 }, ust: { x: (xa + xb) / 2, y: KAT, z: -9.1 } });
  }

  // ---------- Eşyalar (mobilya) ----------
  function sinifDoşe(o) {
    // sıralar 3x3, tahta batı duvarında
    const cx = (o.x1 + o.x2) / 2, cz = (o.z1 + o.z2) / 2, y = o.y;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      // sıralar bot yol ağının ızgarasına göre dizili: aralarda geçit kalır
      const x = o.x1 + 0.75 + 1.15 * (2 + i * 2), z = o.z1 + 0.75 + 1.15 * (1 + j * 2);
      K(x - 0.5, x + 0.5, y, y + 0.75, z - 0.3, z + 0.3, 'masa');
      S('sandalye', { x: x + 0.5, y, z, yaw: 0 });
    }
    K(o.x1 + 0.4, o.x1 + 1.1, y, y + 0.8, cz - 0.6, cz + 0.6, 'mobilya');   // öğretmen masası
    S('tahta', { x: o.x1 + 0.12, y: y + 1.0, z: cz, eksen: 'z', en: 3.6, boy: 1.3 });
    S('pano', { x: o.x2 - 0.12, y: y + 1.2, z: cz, eksen: 'z', en: 2.4, boy: 1.0 });
  }
  function odaDoşe(o) {
    const y = o.y, cx = (o.x1 + o.x2) / 2, cz = (o.z1 + o.z2) / 2;
    switch (o.tur) {
      case 'sinif': sinifDoşe(o); break;
      case 'kutuphane':
        for (const x of [o.x1 + 1.6, o.x1 + 3.6]) K(x - 0.3, x + 0.3, y, y + 2.2, -8.6, -4.4, 'kitaplik');
        K(o.x2 - 2.2, o.x2 - 0.9, y, y + 0.75, -7.5, -5.0, 'masa');
        K(o.x1 + 0.1, o.x1 + 0.6, y, y + 2.2, -9.8, -7.4, 'kitaplik');
        break;
      case 'muzik':
        K(o.x1 + 0.6, o.x1 + 2.2, y, y + 1.1, -9.4, -8.6, 'piyano');
        for (let i = 0; i < 5; i++) S('sandalye', { x: o.x1 + 2 + i * 1.1, y, z: -4, yaw: Math.PI / 2 });
        K(o.x2 - 1.2, o.x2 - 0.6, y, y + 1.6, -9.6, -8.4, 'mobilya');
        break;
      case 'mudur':
        K(cx - 1.0, cx + 1.0, y, y + 0.8, -7.4, -6.6, 'mobilya');
        K(o.x1 + 0.1, o.x1 + 0.6, y, y + 2.0, -9.8, -6.8, 'dolap');
        S('bayrakDirek', { x: o.x2 - 0.7, y, z: -9.3 });
        break;
      case 'ogretmen':
        K(cx - 1.4, cx + 1.4, y, y + 0.78, -6.6, -5.0, 'masa');
        K(o.x1 + 0.1, o.x1 + 0.6, y, y + 2.0, -9.8, -6.0, 'dolap');
        break;
      case 'kantin':
        for (const z of [4.4, 7.4]) K(o.x1 + 3, o.x2 - 3, y, y + 0.78, z - 0.45, z + 0.45, 'masa');
        K(o.x1 + 0.1, o.x1 + 0.8, y, y + 1.0, 2.6, 9.8, 'tezgah');
        break;
      case 'resim':
        for (const [x, z] of [[-21, 5], [-17.5, 5], [-21, 8], [-17.5, 8]]) K(x - 0.7, x + 0.7, y, y + 0.78, z - 0.5, z + 0.5, 'masa');
        S('sovale', { x: -19.2, y, z: 3.2 });
        break;
      case 'revir':
        for (const x of [-2.6, 0, 2.6]) K(x - 0.5, x + 0.5, y, y + 0.6, 7.6, 9.8, 'yatak');
        S('perde', { x: -1.3, y, z: 8.7 });
        break;
      case 'lab':
        for (const z of [4.6, 7.6]) K(16, 21.5, y, y + 0.95, z - 0.5, z + 0.5, 'tezgah');
        K(o.x2 - 0.6, o.x2 - 0.1, y, y + 2.0, 2.2, 4.4, 'dolap');
        S('iskelet', { x: 15, y, z: 9.3 });
        break;
      case 'bilgisayar':
        K(o.x2 - 0.9, o.x2 - 0.1, y, y + 0.78, 2.4, 9.6, 'masa');
        K(15.2, 21.6, y, y + 0.78, 9.1, 9.8, 'masa');
        K(17, 21, y, y + 0.78, 5.4, 6.4, 'masa');
        for (let z = 3; z < 9.5; z += 1.4) S('ekran', { x: o.x2 - 0.5, y: y + 0.78, z, yaw: Math.PI });
        for (let x = 17.5; x < 21; x += 1.4) S('ekran', { x, y: y + 0.78, z: 5.9, yaw: -Math.PI / 2 });
        break;
      case 'hol':
        S('vitrin', { x: -3.85, y: 0, z: 5.5 });
        K(-3.9, -3.3, 0, 2.0, 4.2, 6.8, 'dolap');
        K(3.3, 3.9, 0, 1.2, 4.0, 7.0, 'mobilya');
        S('istiklal', { x: 0, y: 2.55, z: 9.82 });
        break;
    }
  }
  ODALAR.forEach(o => { if (o.tur !== 'koridor' && o.tur !== 'merdiven') odaDoşe(o); });
  // koridor dolapları (kapı aralarında)
  for (const y of [0, KAT]) {
    for (const [a, b] of [[-7.4, -4.6], [3, 5.6], [10.8, 14.4]]) K(a, b, y, y + 1.9, -1.6 + 0.1, -1.1, 'dolap');
    for (const [a, b] of [[-10.8, -7.2], [7, 11]]) K(a, b, y, y + 1.9, 1.1, 1.5, 'dolap');
  }

  // ---------- Bahçe ----------
  // bahçe duvarı (güneyde demir kapı: görülür ama geçilmez)
  const BD = 0.3;
  duvarX(SINIR.z1, SINIR.x1, SINIR.x2, 0, 2.6, [], 'bahceDuvar', BD * 2);
  duvarX(SINIR.z2, SINIR.x1, SINIR.x2, 0, 2.6, [{ a: -3, b: 3, t: 'b' }], 'bahceDuvar', BD * 2);
  K(-3, 3, 0, 2.6, SINIR.z2 - 0.1, SINIR.z2 + 0.1, 'tel');
  duvarZ(SINIR.x1, SINIR.z1, SINIR.z2, 0, 2.6, [], 'bahceDuvar', BD * 2);
  duvarZ(SINIR.x2, SINIR.z1, SINIR.z2, 0, 2.6, [], 'bahceDuvar', BD * 2);
  // servis otobüsü
  K(8, 10.6, 0, 2.9, 20, 29, 'otobus');
  // basket potaları
  for (const z of [13.6, 28.4]) { K(-8.12, -7.88, 0, 3.05, z - 0.12, z + 0.12, 'metal'); S('pota', { x: -8, y: 3.05, z, yon: z < 20 ? 1 : -1 }); }
  S('saha', { x: -8, z: 21, en: 12, boy: 15 });
  S('yol', { x: 0, z: 21, en: 3, boy: 22 });
  // ağaçlar
  const AGACLAR = [[-20, 16], [-27, 25], [18, 15], [25, 25], [-30, -12], [30, -12], [-15, 29], [15, 29.5], [29, 8], [-29, 8], [-12, -13], [12, -13]];
  AGACLAR.forEach(([x, z]) => { K(x - 0.28, x + 0.28, 0, 2.4, z - 0.28, z + 0.28, 'agac'); S('agacTepe', { x, y: 3.2, z }); });
  // çalılar (eğilen arkasına saklanır)
  [[-24, -16, 18.6, 19.4], [16, 24, 18.6, 19.4], [-6, -3, 15, 15.8], [3, 6, 15, 15.8], [-33, -29, 14, 14.8], [29, 33, 14, 14.8], [-2, 2, -13.4, -12.6]]
    .forEach(([a, b, c, d]) => K(a, b, 0, 1.1, c, d, 'cali'));
  // banklar
  [[-12, -10, 11.4, 11.9], [10, 12, 11.4, 11.9], [-34.5, -34, -4, -2], [34, 34.5, 2, 4], [-1, 1, 30.8, 31.3]].forEach(([a, b, c, d]) => K(a, b, 0, 0.45, c, d, 'bank'));
  // çöp konteynerleri (arka bahçe)
  [[-7, -4.6, -15.6, -14.2], [4.6, 7, -15.6, -14.2], [-20, -18.6, -15.6, -14.2]].forEach(([a, b, c, d]) => K(a, b, 0, 1.5, c, d, 'konteyner'));
  // yan bahçelerde sandıklar (bayrak üslerinin önü)
  for (const s of [-1, 1]) {
    [[29, -5.5], [32.5, 5.5], [27.5, 3], [33, -9]].forEach(([x, z]) => K(s * x - 0.6, s * x + 0.6, 0, 1.2, z - 0.6, z + 0.6, 'sandik'));
  }
  // okul bayrak direği (giriş önü)
  K(5.9, 6.1, 0, 7, 12.9, 13.1, 'metal'); S('bayrakDirek', { x: 6, y: 0, z: 13, buyuk: true });

  // ---------- Kutu sorgusu (ızgara) ----------
  const HUCRE = 4, IX = x => Math.floor((x + 44) / HUCRE), IZ = z => Math.floor((z + 24) / HUCRE);
  const izgara = new Map();
  KUTULAR.forEach((b, i) => {
    b.i = i;
    if (b.m === 'cim' || b.m === 'karo') { b.buyuk = true; return; }
    for (let a = IX(b.x1); a <= IX(b.x2); a++) for (let c = IZ(b.z1); c <= IZ(b.z2); c++) {
      const k = a * 1000 + c; if (!izgara.has(k)) izgara.set(k, []); izgara.get(k).push(b);
    }
  });
  const BUYUKLER = KUTULAR.filter(b => b.buyuk);
  let damga = 0;
  function yakinKutular(x1, x2, z1, z2, out = []) {
    out.length = 0; damga++;
    for (const b of BUYUKLER) { b._d = damga; out.push(b); }
    for (let a = IX(x1); a <= IX(x2); a++) for (let c = IZ(z1); c <= IZ(z2); c++) {
      const l = izgara.get(a * 1000 + c); if (!l) continue;
      for (const b of l) if (b._d !== damga) { b._d = damga; out.push(b); }
    }
    return out;
  }
  const TMP = [], TMP2 = [], TMP3 = [];

  // (x,z) noktasında, yUst'ün altındaki en yüksek zemin
  function zeminY(x, z, yUst) {
    let en = -Infinity;
    for (const b of yakinKutular(x, x, z, z, TMP2)) {
      if (x >= b.x1 && x <= b.x2 && z >= b.z1 && z <= b.z2 && b.y2 <= yUst + 0.05 && b.y2 > en) en = b.y2;
    }
    return en;
  }
  // ---------- Merdivenin görüntüsü (kurallar bunları kullanmaz) ----------
  const BASAMAK = [0.3, 0.5];      // bir basamağın yüksekliği ve derinliği
  const merdivende = (x, z) => Math.abs(x) > BOSLUK && Math.abs(x) < 23.9 && z < -1.7 && z > -10;
  // kaçıncı basamak (0: ilk basamağın ön kenarı, 12: sahanlık); merdivende değilse -1
  function basamakNo(x, z, y) { if (!merdivende(x, z)) return -1; const u = (-2.6 - z) / BASAMAK[1]; return u >= 0 && Math.abs((u + 0.5) * BASAMAK[0] - y) < 1.4 ? u : -1; }
  // ayağın basacağı yükseklik (y: kişinin bulunduğu yükseklik)
  function basamakY(x, z, y) {
    if (merdivende(x, z)) { const u = (-2.6 - z) / BASAMAK[1], h = u < 0 ? 0.02 : Math.min(12, Math.floor(u) + 1) * BASAMAK[0]; if (Math.abs(h - y) < 1.4) return h; }
    const h = zeminY(x, z, y + 0.2); return Math.abs(h - y) > 0.25 ? y : h;
  }
  // merdivende basamak basamak zıplamayan, yokuş gibi akan yükseklik
  function duzY(x, z, y) { if (!merdivende(x, z)) return y; const r = Math.max(0.02, Math.min(KAT, ((-2.6 - z) / BASAMAK[1] + 0.5) * BASAMAK[0])); return Math.abs(r - y) < 0.75 ? r : y; }
  // Işın: a'dan b'ye ilk çarpma oranı (0..1). gorus: cam/çit gibi saydamları geç
  function isinKes(ax, ay, az, bx, by, bz, gorus = true) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    let en = 1;
    for (const b of yakinKutular(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), TMP3)) {
      if (gorus && SEFFAF.has(b.m)) continue;
      let t0 = 0, t1 = en, ok = true;
      for (let e = 0; e < 3; e++) {
        const o = e === 0 ? ax : e === 1 ? ay : az, d = e === 0 ? dx : e === 1 ? dy : dz;
        const mn = e === 0 ? b.x1 : e === 1 ? b.y1 : b.z1, mx = e === 0 ? b.x2 : e === 1 ? b.y2 : b.z2;
        if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { ok = false; break; } continue; }
        let ta = (mn - o) / d, tb = (mx - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
        if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < en && t0 >= 0) en = t0;
    }
    return en;
  }
  // sis bulutları da görüşü keser: [{x,y,z,r}]
  function sistenGecer(ax, ay, az, bx, by, bz, sisler) {
    if (!sisler) return true;
    const dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz || 1;
    for (const s of sisler) {
      let t = ((s.x - ax) * dx + (s.y - ay) * dy + (s.z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
      const px = ax + dx * t - s.x, py = ay + dy * t - s.y, pz = az + dz * t - s.z;
      if (px * px + py * py + pz * pz < s.r * s.r * 0.8) return false;
    }
    return true;
  }
  function gorusVar(ax, ay, az, bx, by, bz, sisler) {
    return isinKes(ax, ay, az, bx, by, bz, true) >= 0.999 && sistenGecer(ax, ay, az, bx, by, bz, sisler);
  }

  // ---------- Fizik ----------
  function yeniGovde(x, y, z, yaw = 0) {
    return { x, y, z, vx: 0, vy: 0, vz: 0, yaw, pitch: 0, yerde: true, havaT: 0, boy: BOY, egik: false, egim: 0 };
  }
  let igDamga = 0;
  function eksen(p, kutular, e, d, yerde) {
    if (e !== 'y' && !d) return;
    p[e] += d;
    const boy = p.boy || BOY;
    for (const b of kutular) {
      if (b._ig === igDamga) continue;
      if (!(p.x + R > b.x1 && p.x - R < b.x2 && p.y + boy > b.y1 && p.y < b.y2 && p.z + R > b.z1 && p.z - R < b.z2)) continue;
      if (e === 'y') {
        if (d <= 0) { p.y = b.y2; p.vy = 0; p.yerde = true; }
        else { p.y = b.y1 - boy - 0.001; p.vy = Math.min(0, p.vy); }
      } else {
        if (yerde && b.y2 - p.y <= 0.45 && b.y2 - p.y > 0 && bosMu(p.x, b.y2 + 0.01, p.z, boy - 0.02)) { p.y = b.y2; continue; }   // basamağa çık
        if (e === 'x') { p.x = d > 0 ? b.x1 - R - 0.001 : b.x2 + R + 0.001; p.vx = 0; }
        else { p.z = d > 0 ? b.z1 - R - 0.001 : b.z2 + R + 0.001; p.vz = 0; }
      }
    }
  }
  function bosMu(x, y, z, h) {
    for (const b of yakinKutular(x - 1, x + 1, z - 1, z + 1, TMP2)) {
      if (x + R > b.x1 && x - R < b.x2 && y + h > b.y1 && y < b.y2 - 0.001 && z + R > b.z1 && z - R < b.z2) return false;
    }
    return true;
  }
  function egilme(p, egil) {
    if (p.boy === undefined) p.boy = BOY;
    if (egil && p.boy > EGIK_BOY) p.boy = EGIK_BOY;
    else if (!egil && p.boy < BOY && bosMu(p.x, p.y + 0.01, p.z, BOY - 0.02)) p.boy = BOY;
    p.egik = p.boy < BOY;
  }
  // g: { ileri, yan (-1..1), yaw, pitch, egil, kos, zipla, hizKat, egim (-1..1) }
  function adim(p, g, dt) {
    const ol = [];
    egilme(p, !!g.egil);
    p.yaw = g.yaw; p.pitch = g.pitch || 0;
    let ileri = g.ileri || 0, yan = g.yan || 0;
    const l0 = Math.hypot(ileri, yan); if (l0 > 1) { ileri /= l0; yan /= l0; }
    let hiz = p.egik ? EGIK_HIZ : (g.kos && ileri > 0.3 ? KOSU_HIZ : HIZ);
    if (ileri < -0.1) hiz *= GERI_KAT;
    hiz *= g.hizKat ?? 1;
    const fx = Math.cos(g.yaw), fz = Math.sin(g.yaw);
    const ix = fx * ileri - fz * yan, iz = fz * ileri + fx * yan;
    if (p.yerde) { const a = Math.min(1, 12 * dt); p.vx += (ix * hiz - p.vx) * a; p.vz += (iz * hiz - p.vz) * a; }
    else { const a = Math.min(1, 2 * dt); p.vx += (ix * hiz - p.vx) * a; p.vz += (iz * hiz - p.vz) * a; }
    if (p.yerde) p.havaT = 0; else p.havaT += dt;
    if (g.zipla && p.yerde && !p.egik) { p.vy = ZIPLA; p.yerde = false; ol.push({ tip: 'zipla' }); }
    p.vy = Math.max(-30, p.vy - G * dt);
    const kutular = yakinKutular(p.x - 2, p.x + 2, p.z - 2, p.z + 2, TMP);
    // içine girdiğimiz kutu (yeni doğma vb.): az derinse üstüne çık, değilse yok say
    igDamga++;
    for (const b of kutular) {
      if (p.x + R > b.x1 && p.x - R < b.x2 && p.y + p.boy > b.y1 && p.y < b.y2 && p.z + R > b.z1 && p.z - R < b.z2) {
        if (b.y2 - p.y < 0.5) { p.y = b.y2; if (p.vy < 0) p.vy = 0; } else b._ig = igDamga;
      }
    }
    const eskiYerde = p.yerde, vyOnce = p.vy;
    p.yerde = false;
    const parca = Math.max(1, Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vz)) * dt / 0.2));
    for (let i = 0; i < parca; i++) {
      eksen(p, kutular, 'x', p.vx * dt / parca, eskiYerde);
      eksen(p, kutular, 'z', p.vz * dt / parca, eskiYerde);
    }
    eksen(p, kutular, 'y', p.vy * dt, eskiYerde);
    // basamak inerken yere yapış (merdivenden inerken zıplamasın)
    if (!p.yerde && eskiYerde && p.vy <= 0) {
      const zy = zeminY(p.x, p.z, p.y + 0.05);
      if (zy > p.y - 0.42) { p.y = zy; p.vy = 0; p.yerde = true; }
    }
    if (p.yerde && !eskiYerde && vyOnce < -6) ol.push({ tip: 'indi', guc: -vyOnce });
    p.x = Math.max(SINIR.x1 + 0.4, Math.min(SINIR.x2 - 0.4, p.x));
    p.z = Math.max(SINIR.z1 + 0.4, Math.min(SINIR.z2 - 0.4, p.z));
    if (p.y < -3) { p.y = 0.1; p.vy = 0; }
    // eğilme (Q/E): duvarın içine girmeyecek kadar
    const hedefEgim = Math.max(-1, Math.min(1, g.egim || 0));
    p.egim += (hedefEgim - p.egim) * Math.min(1, dt * 10);
    return ol;
  }
  const gozY = p => p.y + (p.egik ? EGIK_GOZ : GOZ);
  // yana eğilince baş ne kadar kayabilir (0..0.55 m): duvara çarpmasın
  function egimPayi(p, yon) {
    const sx = -Math.sin(p.yaw) * yon, sz = Math.cos(p.yaw) * yon, y = gozY(p);
    const f = isinKes(p.x, y, p.z, p.x + sx * 0.75, y, p.z + sz * 0.75, false);
    return Math.max(0, Math.min(0.55, f * 0.75 - 0.18));
  }
  function basKonum(p) {
    const pay = p.egim ? egimPayi(p, Math.sign(p.egim)) : 0;
    const k = Math.abs(p.egim) * pay;
    const s = Math.sign(p.egim);
    return { x: p.x - Math.sin(p.yaw) * s * k, y: gozY(p) - Math.abs(p.egim) * 0.08, z: p.z + Math.cos(p.yaw) * s * k, kayma: k * s };
  }

  // ---------- Duvara sürtünme (yüz saklama) ----------
  // 0: sorun yok, 1: duvara yapışık yürüyor ya da duvara dönüp duruyor
  const YUKSEK = b => b.y2 - b.y1 >= 1.5 && !['korkuluk', 'merdiven', 'cim', 'karo', 'kat', 'cati'].includes(b.m);
  function duvarDurumu(p) {
    const boy = p.boy || BOY;
    let enYakin = 9, nx = 0, nz = 0;
    for (const b of yakinKutular(p.x - 1.2, p.x + 1.2, p.z - 1.2, p.z + 1.2, TMP2)) {
      if (!YUKSEK(b) || b.y2 < p.y + 0.5 || b.y1 > p.y + boy - 0.2) continue;
      const cx = Math.max(b.x1, Math.min(b.x2, p.x)), cz = Math.max(b.z1, Math.min(b.z2, p.z));
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz) - R;
      if (d < enYakin) { enYakin = d; const l = Math.hypot(dx, dz) || 1; nx = dx / l; nz = dz / l; }
    }
    const hiz = Math.hypot(p.vx, p.vz);
    // duvara dönük mü? göz hizasından ileri ışın
    const y = gozY(p), fx = Math.cos(p.yaw), fz = Math.sin(p.yaw);
    const on = isinKes(p.x, y, p.z, p.x + fx * 1.1, y, p.z + fz * 1.1, false) * 1.1;
    const onAlt = isinKes(p.x, y - 0.5, p.z, p.x + fx * 1.1, y - 0.5, p.z + fz * 1.1, false) * 1.1;
    const doniik = Math.min(on, onAlt) < 0.85 && on < 1.0;
    if (doniik && hiz < 1.2) return { tur: 'donuk', d: enYakin };
    if (enYakin < 0.12 && hiz > 1.0) {
      const vt = Math.abs(p.vx * -nz + p.vz * nx);   // duvara paralel hız
      if (vt > 0.8) return { tur: 'surtunme', d: enYakin };
    }
    return null;
  }

  // ---------- Atılan eşyaların uçuşu (her yerde aynı sonuç: sabit adım) ----------
  const UCUS_DT = 1 / 60, UR = 0.12;
  function ucusAdim(u) {
    u.vy -= 14 * UCUS_DT;
    for (const e of ['x', 'y', 'z']) {
      const d = u['v' + e] * UCUS_DT;
      u[e] += d;
      for (const b of yakinKutular(u.x - 0.5, u.x + 0.5, u.z - 0.5, u.z + 0.5, TMP)) {
        if (b.m === 'gorunmez') continue;
        if (u.x + UR > b.x1 && u.x - UR < b.x2 && u.y + UR > b.y1 && u.y - UR < b.y2 && u.z + UR > b.z1 && u.z - UR < b.z2) {
          const mn = e === 'x' ? b.x1 : e === 'y' ? b.y1 : b.z1, mx = e === 'x' ? b.x2 : e === 'y' ? b.y2 : b.z2;
          u[e] = d > 0 ? mn - UR - 0.001 : mx + UR + 0.001;
          u['v' + e] *= -0.35;
          if (e === 'y') { u.vx *= 0.7; u.vz *= 0.7; }
        }
      }
    }
    u.x = Math.max(SINIR.x1 + 0.5, Math.min(SINIR.x2 - 0.5, u.x));
    u.z = Math.max(SINIR.z1 + 0.5, Math.min(SINIR.z2 - 0.5, u.z));
  }
  // o: başlangıç, v: hız, t saniye sonra nerede?
  function ucusKonum(o, v, t) {
    const u = { x: o[0], y: o[1], z: o[2], vx: v[0], vy: v[1], vz: v[2] };
    const n = Math.min(600, Math.round(t / UCUS_DT));
    for (let i = 0; i < n; i++) ucusAdim(u);
    return u;
  }

  // ---------- Yer listeleri ----------
  const DOGUS = [
    [-12, 0, 0], [12, 0, 0], [0, 0, 6], [-19, 0, 6], [19, 0, 6], [4.8, 0, -6], [-4, 0, -6], [-19.3, 0, -6],
    [-12, KAT, 0], [12, KAT, 0], [0, KAT, 5], [-19, KAT, 4], [19, KAT, 4], [4, KAT, -6], [-4, KAT, -3.5], [19.3, KAT, -6],
    [-20, 0, 23], [20, 0, 23], [0, 0, 26], [-31, 0, -9], [31, 0, -9], [-31, 0, 10], [31, 0, 10], [0, 0, -14.5],
  ];
  const USLER = [{ x: -31, y: 0, z: 0 }, { x: 31, y: 0, z: 0 }];   // bayrak üsleri (kırmızı, mavi)
  const TAKIM_DOGUS = [
    [[-32, 0, -3], [-32, 0, 3], [-30, 0, -7], [-30, 0, 7], [-34, 0, 0], [-26.5, 0, -1.8], [-26.5, 0, 1.8]],
    [[32, 0, -3], [32, 0, 3], [30, 0, -7], [30, 0, 7], [34, 0, 0], [26.5, 0, -1.8], [26.5, 0, 1.8]],
  ];
  const ESYA_YERLERI = [
    [-6, 0, 0], [6, 0, 0], [0, 0, 6], [-19, 0, 5.8], [20.5, 0, 6.1], [5.5, 0, -3],
    [-20, 0, 26], [20, 0, 26], [0, 0, 18], [-30, 0, -13.5], [30, 0, -13.5], [-34, 0, 22], [34, 0, 22],
    [-6, KAT, 0], [6, KAT, 0], [4, KAT, -6.5], [-19, KAT, 2.6], [17, KAT, 3], [-19.3, KAT, -9], [19.3, KAT, -9], [0, KAT, 5],
  ];

  // ---------- Bot yol ağı ----------
  let AG = null;
  function serbestMi(x, y, z, r = 0.42) {
    for (const b of yakinKutular(x - 1, x + 1, z - 1, z + 1, TMP2)) {
      if (b.y2 <= y + 0.12 || b.y1 >= y + 1.7) continue;
      if (x + r > b.x1 && x - r < b.x2 && z + r > b.z1 && z - r < b.z2) return false;
    }
    return zeminY(x, z, y + 0.3) > y - 0.35;
  }
  function yolAcik(a, b) {
    if (Math.abs(a.y - b.y) > 0.3) return false;
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.ceil(d / 0.25));
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
      if (!serbestMi(x, a.y, z, 0.36)) return false;
    }
    return true;
  }
  function yolAgi() {
    if (AG) return AG;
    const D = [];
    const ekle = (x, y, z, ek) => { if (serbestMi(x, y, z)) { D.push({ x, y, z, k: [], ...ek }); return D[D.length - 1]; } return null; };
    for (const y of [0, KAT]) {
      for (let x = -22; x <= 22; x += 3) ekle(x, y, 0);
      ODALAR.forEach(o => {
        if (o.y !== y || o.tur === 'koridor') return;
        for (let x = o.x1 + 0.75; x < o.x2 - 0.6; x += 1.15) for (let z = o.z1 + 0.75; z < o.z2 - 0.6; z += 1.15) ekle(x, y, z, { oda: o.ad });
      });
    }
    // kapılar: kapı boşluğunun iki yanına düğüm
    KUZEY.concat(GUNEY).forEach(([a, b, , , kp], i) => {
      if (!kp) return;
      const kuzey = i < KUZEY.length;
      for (const y of [0, KAT]) kp.forEach(([p, q]) => { const x = (p + q) / 2; ekle(x, y, kuzey ? -1.0 : 1.0); ekle(x, y, kuzey ? -2.3 : 2.3); });
    });
    ekle(-2.4, KAT, 1.0); ekle(-2.4, KAT, 2.3); ekle(2.4, KAT, 1.0); ekle(2.4, KAT, 2.3);
    // dış kapılar
    for (const s of [-1, 1]) { ekle(s * 23.2, 0, 0); ekle(s * 25.2, 0, 0); }
    ekle(0, 0, 9.2); ekle(0, 0, 11.0);
    // bahçe ızgarası
    for (let x = SINIR.x1 + 1.5; x <= SINIR.x2 - 1.5; x += 3) for (let z = SINIR.z1 + 1.5; z <= SINIR.z2 - 1.5; z += 3) {
      if (x > BINA.x1 - 0.8 && x < BINA.x2 + 0.8 && z > BINA.z1 - 0.8 && z < BINA.z2 + 0.8) continue;
      ekle(x, 0, z, { dis: true });
    }
    // merdiven
    const mer = [];
    MERDIVENLER.forEach(m => { const a = ekle(m.alt.x, 0, m.alt.z), b = ekle(m.ust.x, KAT, m.ust.z); if (a && b) mer.push([a, b]); });
    D.forEach((n, i) => { n.i = i; });
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {
      const a = D[i], b = D[j], d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d > (a.dis && b.dis ? 4.4 : a.oda && b.oda ? 2.4 : 4.6) || Math.abs(a.y - b.y) > 0.3) continue;
      if (yolAcik(a, b)) { a.k.push(j); b.k.push(i); }
    }
    mer.forEach(([a, b]) => { a.k.push(b.i); b.k.push(a.i); });
    AG = D;
    return D;
  }
  // en yakın düğüm: yakından uzağa bakılır, ilk görülen alınır (her düğüme ışın atmak botları takıyordu)
  let UZ = null;
  function enYakinDugum(x, y, z, gorulen = true) {
    const D = yolAgi(), N = D.length; if (!UZ || UZ.length !== N) UZ = new Float64Array(N);
    let en = null, ed = Infinity, sira = null;
    for (let i = 0; i < N; i++) { const n = D[i]; UZ[i] = Math.abs(n.y - y) > 1.2 ? Infinity : Math.hypot(n.x - x, n.z - z); }
    for (let k = 0; k < N && !en; k++) {
      let c = -1;
      if (k < 12) { let v = Infinity; for (let i = 0; i < N; i++) if (UZ[i] < v) { v = UZ[i]; c = i; } }
      else { sira ??= Array.from(UZ.keys()).filter(i => UZ[i] < Infinity).sort((a, b) => UZ[a] - UZ[b] || a - b); c = sira[k - 12] ?? -1; }
      if (c < 0) break; const n = D[c], d = UZ[c]; if (k < 12) UZ[c] = Infinity;
      if (!gorulen || d < 1 || isinKes(x, y + 0.6, z, n.x, n.y + 0.6, n.z, false) >= 0.999) en = n;
    }
    if (!en) for (const n of D) { const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 3; if (d < ed) { ed = d; en = n; } }
    return en;
  }
  // A* yol bulma: düğüm listesi döner. Açık düğümler küçükten büyüğe duran bir yığında tutulur; eşitlikte önce eklenen önce çıkar
  let GY = null, FY = null, ON = null, SR = null, KP = null; const YF = [], YS = [], YI = [];
  const kucuk = (a, b) => YF[a] < YF[b] || (YF[a] === YF[b] && YS[a] < YS[b]), degis = (a, b) => { let t = YF[a]; YF[a] = YF[b]; YF[b] = t; t = YS[a]; YS[a] = YS[b]; YS[b] = t; t = YI[a]; YI[a] = YI[b]; YI[b] = t; };
  function yiginKoy(f, s, i) { let k = YF.length; YF.push(f); YS.push(s); YI.push(i); while (k > 0) { const u = (k - 1) >> 1; if (!kucuk(k, u)) break; degis(k, u); k = u; } }
  function yiginAl() { const i = YI[0], son = YF.length - 1; degis(0, son); YF.pop(); YS.pop(); YI.pop(); let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let c = k; if (a < son && kucuk(a, c)) c = a; if (b < son && kucuk(b, c)) c = b; if (c === k) break; degis(k, c); k = c; } return i; }
  function yolBul(a, b) {
    const D = yolAgi(), N = D.length;
    if (!a || !b) return [];
    if (!GY || GY.length !== N) { GY = new Float64Array(N); FY = new Float64Array(N); ON = new Int32Array(N); SR = new Int32Array(N); KP = new Uint8Array(N); }
    GY.fill(Infinity); ON.fill(-1); SR.fill(-1); KP.fill(0); YF.length = YS.length = YI.length = 0;
    const h = n => Math.hypot(n.x - b.x, n.z - b.z) + Math.abs(n.y - b.y) * 2;
    let say = 0, tur = 0; GY[a.i] = 0; FY[a.i] = h(a); SR[a.i] = say++; yiginKoy(FY[a.i], SR[a.i], a.i);
    while (YF.length && tur < 5000) {
      const c = yiginAl(); if (KP[c]) continue; tur++;
      if (c === b.i) { const yol = [D[c]]; let k = c; while (ON[k] >= 0) { k = ON[k]; yol.unshift(D[k]); } return yol; }
      KP[c] = 1; const n = D[c];
      for (const j of n.k) {
        if (KP[j]) continue;
        const m = D[j], gy = GY[c] + Math.hypot(m.x - n.x, m.z - n.z) + Math.abs(m.y - n.y) * 1.5;
        if (gy < GY[j]) { ON[j] = c; GY[j] = gy; FY[j] = gy + h(m); if (SR[j] < 0) SR[j] = say++; yiginKoy(FY[j], SR[j], j); }
      }
    }
    return [];
  }
  function odaAdi(x, y, z) {
    const kat = y > KAT - 1 ? 1 : 0;
    if (x < BINA.x1 || x > BINA.x2 || z < BINA.z1 || z > BINA.z2) return 'Bahçe';
    const o = ODALAR.find(o => o.kat === kat && x >= o.x1 && x <= o.x2 && z >= o.z1 && z <= o.z2 && o.tur !== 'koridor') || ODALAR.find(o => o.kat === kat && o.tur === 'koridor');
    return o ? o.ad : '';
  }

  return {
    KAT, R, BOY, EGIK_BOY, GOZ, EGIK_GOZ, HIZ, KOSU_HIZ, SINIR, BINA, KUTULAR, SUSLER, ODALAR, MERDIVENLER, SEFFAF,
    DOGUS, USLER, TAKIM_DOGUS, ESYA_YERLERI, UCUS_DT,
    yakinKutular, zeminY, BASAMAK, basamakNo, basamakY, duzY, isinKes, gorusVar, sistenGecer, yeniGovde, adim, bosMu, gozY, basKonum, egimPayi,
    duvarDurumu, ucusAdim, ucusKonum, yolAgi, enYakinDugum, yolBul, serbestMi, odaAdi,
  };
})();
if (typeof module !== 'undefined') module.exports = Okul;
