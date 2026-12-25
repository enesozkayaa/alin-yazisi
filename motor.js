// =============================================================
// Alın Yazısı - oyun motoru. Sadece oda sahibinde (ya da botlu oyunda) çalışır.
// Numaraları dağıtır, yazılan tahminleri kontrol eder, elemeleri, modları, eşyaları
// ve botları yönetir. Oyuncular kendi gövdelerini kendileri yürütüp konum gönderir.
// Node'da araclar/test-motor.js ile denenir.
// =============================================================

const Motor = (() => {
  const O = typeof Okul !== 'undefined' ? Okul : require('./okul.js');
  const GERI_SAYIM = 4, TUR_ARASI = 6, YANLIS_HAK = 3, TAHMIN_ARA = 0.35;
  const ESYALAR = {
    sis: { ad: 'Sis bombası', em: '💨', at: true, fitil: 1.3, aciklama: 'Fırlat: kalın bir sis bulutu çıkar, içinden sayı okunmaz.' },
    flas: { ad: 'Flaş bombası', em: '⚡', at: true, fitil: 1.4, aciklama: 'Fırlat: patlamaya bakanların gözü birkaç saniye kamaşır.' },
    dikkat: { ad: 'Dikkat dağıtıcı', em: '⏰', at: true, fitil: 0.8, aciklama: 'Çalar saat fırlat: düştüğü yerde çalar, herkes oraya bakar.' },
    sersem: { ad: 'Sersemletme bombası', em: '💫', at: true, fitil: 1.3, aciklama: 'Fırlat: yakındakiler sersemler, 4 saniye sayı yazamaz.' },
    yavas: { ad: 'Yavaşlatma bombası', em: '🐌', at: true, fitil: 1.0, aciklama: 'Fırlat: yere yapışkan bir göl yayılır, içindekiler yavaşlar.' },
    tuzak: { ad: 'Tuzak', em: '🪤', aciklama: 'Ayağının dibine kurulur. Basan rakip 4 saniye donar.' },
    durbun: { ad: 'Dürbün', em: '🔭', hak: 25, aciklama: 'Basılı tut (sağ tık / Z): uzaktaki sayıları okursun. 25 saniyelik pili var.' },
    kamera: { ad: 'Fotoğraf makinesi', em: '📷', hak: 3, aciklama: 'Fotoğraf çek: fotoğraf birkaç saniye ekranda kalır, sayıyı oradan oku. 3 poz.' },
  };
  const ESYA_TURLERI = Object.keys(ESYALAR);
  const ESYA_KAPASITE = 3, KUTU_DOLMA = 22;
  const ZORLUK = {
    kolay: { okuMes: 7, okuSure: 1.3, gecikme: [2.6, 4.6], hata: 0.22, donus: 3.2, unut: 0.6, esya: 0.25 },
    orta: { okuMes: 10, okuSure: 0.9, gecikme: [1.5, 2.9], hata: 0.12, donus: 5, unut: 0.75, esya: 0.5 },
    zor: { okuMes: 13, okuSure: 0.6, gecikme: [0.9, 1.8], hata: 0.06, donus: 7, unut: 0.9, esya: 0.8 },
  };
  let M = null, cikisFn = null, sayac = null, isci = null;
  const yay = m => cikisFn && cikisFn.herkese(m);
  const aktifler = () => M.oyuncular.filter(o => !o.cikti);
  const yv = v => Math.round(v * 100) / 100, iv = v => Math.round(v * 200);      // iv: konum paketinde tam sayı (boy 5 mm, açı 0,3 derece); paket küçük kalır
  let tikAn = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const takimli = () => M.ayar.mod === 'takim' || M.ayar.mod === 'bayrak';
  const rakipMi = (a, b) => a !== b && (!takimli() || M.oyuncular[a].takim !== M.oyuncular[b].takim);
  const canli = no => !M.olu[no] && !M.oyuncular[no].cikti && M.govde[no];

  function baslat(oyuncular, ayar, cikis) {
    durdur();
    cikisFn = cikis;
    M = {
      ayar: { mod: 'herkes', sure: 300, botZorluk: 'orta', esya: true, turSayi: 3, ...ayar },
      oyuncular: oyuncular.map((o, no) => ({ ...o, no, cikti: false, takim: o.takim ?? -1 })),
      t: -GERI_SAYIM, faz: 'oyun', tur: 0, idSay: 1,
      puan: {}, eleme: {}, olum: {}, turGalibi: {}, takimPuan: [0, 0], saat: {}, gun: Math.floor(Math.random() * 4),
    };
    M.oyuncular.forEach(o => { M.puan[o.no] = 0; M.eleme[o.no] = 0; M.olum[o.no] = 0; M.turGalibi[o.no] = 0; });
    yay({ tip: 'basla', oyuncular: M.oyuncular.map(o => ({ no: o.no, id: o.id, ad: o.ad, bot: !!o.bot, renk: o.renk, takim: o.takim })), ayar: M.ayar });
    turBaslat();
    if (!cikis.elle) {
      let son = performance.now();
      // sayfa yavaşlayınca adımlar arka arkaya işlenir; tikAn: işlenen adımın gerçek zamanı (ms)
      const adimla = () => { const s = performance.now(), dt = Math.min(0.5, (s - son) / 1000); son = s; if (dt <= 0) return; for (let k = Math.ceil(dt / 0.05), i = 0; i < k && M; i++) { tikAn = s - (k - 1 - i) * dt / k * 1000; tik(dt / k); } tikAn = null; };
      try {
        const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33);'], { type: 'text/javascript' }));
        isci = new Worker(url); URL.revokeObjectURL(url);
        isci.onmessage = adimla;
      } catch (e) { isci = null; sayac = setInterval(adimla, 1000 / 30); }
    }
  }
  function durdur() { clearInterval(sayac); sayac = null; if (isci) { isci.terminate(); isci = null; } M = null; }

  // ---------- Numaralar ----------
  function yeniNumara(haric) {
    const kullanilan = new Set(Object.values(M.numara || {}));
    for (let i = 0; i < 200; i++) {
      const n = String(1000 + Math.floor(Math.random() * 9000));
      if (!kullanilan.has(n) && n !== haric) return n;
    }
    return String(1000 + Math.floor(Math.random() * 9000));
  }

  // ---------- Tur (son kalan modunda birden çok tur; diğerlerinde tek) ----------
  function turBaslat() {
    if (aktifler().length < 2) { oyunSonu(); return; }
    M.tur++;
    Object.assign(M, {
      faz: 'oyun', govde: {}, numara: {}, yanlis: {}, olu: {}, dogus: {}, envanter: {}, ucanlar: [], etkiler: [], tuzaklar: [],
      donma: {}, sersem: {}, kor: {}, bot: {}, isin: {}, sonTahmin: {}, sonDurum: -Infinity, bitti: false, algiT: 0, kontrolT: 0,
      kutular: M.ayar.esya ? O.ESYA_YERLERI.map(([x, y, z], id) => ({ id, x, y, z, dolu: true, t: 0 })) : [],
    });
    if (M.tur > 1) M.t = -GERI_SAYIM;
    if (M.ayar.mod === 'bayrak') M.bayraklar = [0, 1].map(tk => ({ takim: tk, durum: 'ev', x: O.USLER[tk].x, y: 0, z: O.USLER[tk].z, tasiyan: null, yerdeT: 0 }));
    else M.bayraklar = null;
    const yerler = {};
    aktifler().forEach(o => {
      const [x, y, z, yaw] = dogusYeri(o.no, yerler);
      yerler[o.no] = [x, y, z, yaw];
      M.govde[o.no] = O.yeniGovde(x, y, z, yaw); M.isin[o.no] = [x, z];
      M.numara[o.no] = yeniNumara();
      M.yanlis[o.no] = 0; M.envanter[o.no] = [];
      if (o.bot) M.bot[o.no] = yeniBot(o.no);
    });
    yay({ tip: 'tur', tur: M.tur, t: M.t, yerler, numara: { ...M.numara }, puan: puanlar(), kutular: M.kutular.map(k => k.id), bayraklar: M.bayraklar, sure: turSuresi(), gun: M.gun = (M.gun + 1) % 4 });      // gun: herkeste günün aynı saati
  }
  const turSuresi = () => (M.ayar.mod === 'sonkalan' ? 150 : M.ayar.sure);
  const puanlar = () => ({ p: { ...M.puan }, e: { ...M.eleme }, o: { ...M.olum }, g: { ...M.turGalibi }, tk: [...M.takimPuan] });

  function dogusYeri(no, ayrilan = {}) {
    const doluNoktalar = [];
    for (const k in M.govde) if (+k !== no && !M.olu[k]) doluNoktalar.push(M.govde[k]);
    for (const k in ayrilan) doluNoktalar.push({ x: ayrilan[k][0], y: ayrilan[k][1], z: ayrilan[k][2] });
    let adaylar;
    const tk = M.oyuncular[no].takim;
    if (takimli() && tk >= 0) adaylar = O.TAKIM_DOGUS[tk];
    else adaylar = O.DOGUS;
    const puanla = ([x, y, z]) => {
      let en = 99;
      for (const g of doluNoktalar) en = Math.min(en, Math.hypot(g.x - x, g.z - z) + Math.abs(g.y - y) * 3);
      return en + Math.random() * (takimli() ? 3 : 6);
    };
    let enIyi = adaylar[0], ep = -1;
    for (const a of adaylar) { const p = puanla(a); if (p > ep) { ep = p; enIyi = a; } }
    const [x, y, z] = enIyi;
    // yüzü binanın ortasına / rakip üsse dönük
    const yaw = takimli() ? (tk === 0 ? 0 : Math.PI) : Math.atan2(-z, -x) + rnd(-0.6, 0.6);
    return [x + rnd(-0.3, 0.3), y, z + rnd(-0.3, 0.3), yaw];
  }

  // ---------- Tahmin ----------
  function tahmin(no, s) {
    if (!M || M.faz !== 'oyun' || M.bitti) return;
    if (!canli(no)) return;
    s = String(s || '').replace(/\D/g, '').slice(0, 4);
    if (s.length !== 4) return;
    if (M.t < 0) { yay({ tip: 'tahmin', no, sonuc: 'erken' }); return; }
    if ((M.sersem[no] ?? -1) > M.t) { yay({ tip: 'tahmin', no, sonuc: 'sersem' }); return; }
    if (M.t - (M.sonTahmin[no] ?? -9) < TAHMIN_ARA) return;
    M.sonTahmin[no] = M.t;
    if (s === M.numara[no]) { yay({ tip: 'tahmin', no, sonuc: 'kendi', s }); return; }
    const hedef = aktifler().find(o => o.no !== no && canli(o.no) && M.numara[o.no] === s);
    if (hedef) {
      if (!rakipMi(no, hedef.no)) { yay({ tip: 'tahmin', no, sonuc: 'takim', hedef: hedef.no, s }); return; }
      eleme(no, hedef.no, s);
      return;
    }
    M.yanlis[no] = (M.yanlis[no] || 0) + 1;
    const kalan = YANLIS_HAK - M.yanlis[no];
    yay({ tip: 'tahmin', no, sonuc: 'yanlis', kalan, s });
    if (kalan <= 0) olum(no, 'yanlis', null);
  }
  function eleme(katil, kurban, s) {
    M.puan[katil] += 1; M.eleme[katil] += 1;
    if (M.ayar.mod === 'takim') M.takimPuan[M.oyuncular[katil].takim] += 1;
    olum(kurban, 'elendi', katil, s);
    if (!M || M.bitti && M.faz !== 'oyun') return;
    // eleyenin numarası değişir
    const eski = M.numara[katil];
    M.numara[katil] = yeniNumara(eski);
    yay({ tip: 'numara', no: katil, n: M.numara[katil], neden: 'eleme' });
    // botlar bunu fark eder (çoğu zaman): eski numarayı unutur
    for (const b in M.bot) {
      const bot = M.bot[b], z = ZORLUK[M.ayar.botZorluk] || ZORLUK.orta;
      if (bot.bilinen[katil] && Math.random() < z.unut) delete bot.bilinen[katil];
    }
  }
  function olum(no, neden, katil, s) {
    if (!M || M.olu[no] || !M.govde[no]) return;
    const g = M.govde[no];
    const dogusSure = M.ayar.mod === 'sonkalan' ? null : M.ayar.mod === 'bayrak' ? 5 : 3;
    M.olu[no] = { t: M.t };
    if (dogusSure !== null) M.dogus[no] = M.t + dogusSure;
    M.olum[no] += 1;
    M.envanter[no] = [];
    delete M.donma[no]; delete M.sersem[no];
    // bayrak düşer
    if (M.bayraklar) M.bayraklar.forEach(b => { if (b.tasiyan === no) { Object.assign(b, { durum: 'yerde', tasiyan: null, x: g.x, y: g.y, z: g.z, yerdeT: M.t }); yay({ tip: 'bayrak', olay: 'dustu', takim: b.takim, no, x: yv(g.x), y: yv(g.y), z: yv(g.z) }); } });
    for (const b in M.bot) delete M.bot[b].bilinen[no];
    yay({ tip: 'oldu', no, neden, katil, s, n: M.numara[no], x: yv(g.x), y: yv(g.y), z: yv(g.z), dogus: dogusSure, puan: puanlar() });
    if (M.ayar.mod === 'sonkalan') {
      const kalan = aktifler().filter(o => canli(o.no));
      if (kalan.length <= 1) turBitti(kalan[0] ? kalan[0].no : null, 'sonKalan');
    }
  }
  function dogur(no) {
    delete M.dogus[no]; delete M.olu[no];
    const [x, y, z, yaw] = dogusYeri(no);
    M.govde[no] = O.yeniGovde(x, y, z, yaw); M.isin[no] = [x, z];
    M.numara[no] = yeniNumara(M.numara[no]);
    M.yanlis[no] = 0; M.envanter[no] = [];
    if (M.bot[no]) M.bot[no] = yeniBot(no);
    yay({ tip: 'dogdu', no, p: [yv(x), y, yv(z), yv(yaw)], n: M.numara[no] });
  }

  function turBitti(kazanan, neden) {
    if (M.bitti) return;
    M.bitti = true;
    if (kazanan !== null && kazanan !== undefined) { M.turGalibi[kazanan] += 1; M.puan[kazanan] += 3; }
    const son = M.tur >= M.ayar.turSayi || aktifler().length < 2;
    M.faz = 'turArasi'; M.fazBitis = M.t + TUR_ARASI; M.sonMu = son;
    yay({ tip: 'turSonu', kazanan, neden, tur: M.tur, son, puan: puanlar(), kalan: TUR_ARASI });
  }
  function oyunSonu(neden = 'sure') {
    if (!M || M.faz === 'son') return;
    M.faz = 'son'; M.bitti = true;
    const l = aktifler().map(o => o.no);
    const anahtar = no => M.ayar.mod === 'sonkalan' ? M.turGalibi[no] * 1000 + M.eleme[no] * 10 - M.olum[no] * 0.01 : M.puan[no] * 1000 - M.olum[no];
    l.sort((a, b) => anahtar(b) - anahtar(a));
    let kazananTakim = null;
    if (takimli()) kazananTakim = M.takimPuan[0] > M.takimPuan[1] ? 0 : M.takimPuan[1] > M.takimPuan[0] ? 1 : -1;
    yay({ tip: 'son', sira: l, puan: puanlar(), kazananTakim, neden });
    clearInterval(sayac); sayac = null;
    if (isci) { isci.terminate(); isci = null; }
  }

  // ---------- Eşyalar ----------
  function esyaVer(no, kutu) {
    const env = M.envanter[no];
    if (env.length >= ESYA_KAPASITE) return false;
    // aynı türden çok birikmesin
    const tur = ESYA_TURLERI[Math.floor(Math.random() * ESYA_TURLERI.length)];
    const e = { tur, hak: ESYALAR[tur].hak ?? 1 };
    env.push(e);
    kutu.dolu = false; kutu.t = M.t + KUTU_DOLMA;
    yay({ tip: 'kutu', id: kutu.id, dolu: false, no, tur, hak: e.hak });
    if (M.bot[no] && tur === 'durbun') { M.bot[no].durbunT = M.t + 25; env.pop(); }
    return true;
  }
  function kullan(no, m) {
    if (!canli(no) || M.t < 0) return;
    const env = M.envanter[no], i = m.i | 0, e = env[i];
    if (!e || e.tur !== m.tur) return;
    const g = M.govde[no], D = ESYALAR[e.tur];
    if (D.at) {
      if (!Array.isArray(m.o) || !Array.isArray(m.v) || ![...m.o, ...m.v].every(Number.isFinite)) return;
      if (Math.hypot(m.o[0] - g.x, m.o[2] - g.z) > 2.5) return;
      const hz = Math.hypot(...m.v); if (hz > 20) return;
      env.splice(i, 1);
      firlat(no, e.tur, m.o, m.v);
    } else if (e.tur === 'tuzak') {
      env.splice(i, 1);
      const y = O.zeminY(g.x, g.z, g.y + 0.3);
      const tz = { id: M.idSay++, sahip: no, x: yv(g.x), y: yv(Number.isFinite(y) ? y : g.y), z: yv(g.z), t: M.t };
      M.tuzaklar.push(tz);
      yay({ tip: 'tuzak', ...tz });
    } else if (e.tur === 'kamera') {
      e.hak--; if (e.hak <= 0) env.splice(i, 1);
      yay({ tip: 'foto', no, hak: e.hak });
    } else if (e.tur === 'durbun') {
      env.splice(i, 1);   // pil bitti
    }
    yay({ tip: 'envanter', no, l: env.map(x => [x.tur, x.hak]) });
  }
  function firlat(no, tur, o, v) {
    const u = { id: M.idSay++, tur, sahip: no, o: o.map(yv), v: v.map(yv), t0: M.t };
    u.son = O.ucusKonum(u.o, u.v, ESYALAR[tur].fitil);
    u.patlaT = M.t + ESYALAR[tur].fitil;
    M.ucanlar.push(u);
    yay({ tip: 'atildi', id: u.id, tur, sahip: no, o: u.o, v: u.v, t0: yv(M.t) });
  }
  function patla(u) {
    const { x, y, z } = u.son, sisler = sisListesi();
    const etki = { tur: u.tur, x: yv(x), y: yv(y), z: yv(z), id: u.id };
    if (u.tur === 'sis') { etki.r = 4.6; etki.bit = M.t + 13; M.etkiler.push(etki); }
    else if (u.tur === 'yavas') { etki.r = 4.2; etki.bit = M.t + 11; M.etkiler.push(etki); }
    else if (u.tur === 'dikkat') { etki.r = 20; etki.bit = M.t + 8; M.etkiler.push(etki); }
    const liste = [];
    if (u.tur === 'sersem') {
      aktifler().forEach(o => {
        const g = M.govde[o.no]; if (!canli(o.no)) return;
        const d = Math.hypot(g.x - x, g.y + 1 - y, g.z - z);
        if (d < 5.5 && O.gorusVar(x, y + 0.2, z, g.x, g.y + 1.2, g.z)) { const s = d < 3 ? 4.5 : 3.2; M.sersem[o.no] = M.t + s; liste.push([o.no, s]); }
      });
    }
    if (u.tur === 'flas') {
      // botların gözü (insanlar kendi ekranında hesaplar)
      for (const b in M.bot) {
        const g = M.govde[b]; if (!g || M.olu[b]) continue;
        const gy = O.gozY(g), d = Math.hypot(g.x - x, gy - y, g.z - z);
        if (d > 22 || !O.gorusVar(x, y + 0.15, z, g.x, gy, g.z, sisler)) continue;
        const a = Math.atan2(z - g.z, x - g.x), fark = Math.abs(aci(a - g.yaw));
        const bak = fark < 1.6 ? 1 - fark / 2 : 0.15;
        M.kor[b] = M.t + Math.max(0.5, 3.6 * bak * (1 - d / 26));
      }
    }
    yay({ tip: 'patladi', ...etki, l: liste.length ? liste : undefined });
  }
  const sisListesi = () => M.etkiler.filter(e => e.tur === 'sis' && e.bit > M.t);
  const aci = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  function hizKatsayi(no, g) {
    let k = 1;
    for (const e of M.etkiler) if (e.tur === 'yavas' && e.bit > M.t && Math.hypot(g.x - e.x, g.z - e.z) < e.r && Math.abs(g.y - e.y) < 1.5) k = 0.35;
    if (M.bayraklar && M.bayraklar.some(b => b.tasiyan === no)) k *= 0.9;
    return k;
  }

  // ---------- Bayrak kapmaca ----------
  function bayrakKontrol() {
    const hedef = 3;
    for (const b of M.bayraklar) {
      if (b.durum === 'yerde' && M.t - b.yerdeT > 20) { eveDon(b, null); continue; }
      if (b.durum === 'tasiniyor') {
        const g = M.govde[b.tasiyan];
        if (!g || M.olu[b.tasiyan]) { b.durum = 'yerde'; b.tasiyan = null; b.yerdeT = M.t; continue; }
        b.x = g.x; b.y = g.y; b.z = g.z;
        // kendi üssüne getirdi ve kendi bayrağı evde
        const tk = M.oyuncular[b.tasiyan].takim, us = O.USLER[tk], kendi = M.bayraklar[tk];
        if (Math.hypot(g.x - us.x, g.z - us.z) < 2.6 && g.y < 1 && kendi.durum === 'ev') {
          const no = b.tasiyan;
          M.takimPuan[tk] += 1; M.puan[no] += 3;
          eveDon(b, null, true);
          yay({ tip: 'bayrak', olay: 'sayi', takim: b.takim, no, puan: puanlar() });
          if (M.takimPuan[tk] >= hedef) { oyunSonu('bayrak'); return; }
        }
        continue;
      }
      for (const o of aktifler()) {
        const g = M.govde[o.no]; if (!canli(o.no) || (M.donma[o.no] ?? -1) > M.t) continue;
        if (Math.hypot(g.x - b.x, g.z - b.z) > 1.4 || Math.abs(g.y - b.y) > 1.5) continue;
        if (o.takim === b.takim) { if (b.durum === 'yerde') { eveDon(b, o.no); break; } }
        else if (!M.bayraklar.some(x => x.tasiyan === o.no)) {
          b.durum = 'tasiniyor'; b.tasiyan = o.no;
          yay({ tip: 'bayrak', olay: 'aldi', takim: b.takim, no: o.no });
          break;
        }
      }
    }
  }
  function eveDon(b, no, sessiz) {
    Object.assign(b, { durum: 'ev', tasiyan: null, x: O.USLER[b.takim].x, y: 0, z: O.USLER[b.takim].z });
    if (!sessiz) yay({ tip: 'bayrak', olay: 'dondu', takim: b.takim, no });
  }

  // ---------- Botlar ----------
  function yeniBot(no) {
    return { durum: 'gez', yol: [], yolI: 0, hedef: null, bilinen: {}, okuma: {}, yazT: null, yazHedef: null, odak: null, gorulen: {}, sonPoz: null, takildiT: 0, esyaT: M.t + rnd(3, 8), kacT: 0, bakT: 0, durbunT: 0, gezT: 0, kosT: 0 };
  }
  function botAlgi(no, b, z) {
    const g = M.govde[no], gy = O.gozY(g), sisler = sisListesi();
    const kor = (M.kor[no] ?? -1) > M.t;
    const mes = z.okuMes * (b.durbunT > M.t ? 1.9 : 1);
    b.gorunenler = [];
    let bakiliyor = null;
    for (const o of aktifler()) {
      const e = o.no; if (!rakipMi(no, e) || !canli(e)) { delete b.okuma[e]; continue; }
      const h = M.govde[e], hy = O.gozY(h) + 0.1;
      const dx = h.x - g.x, dz = h.z - g.z, d = Math.hypot(dx, dz, hy - gy);
      if (d > 28 || kor) { b.okuma[e] = Math.max(0, (b.okuma[e] || 0) - 0.05); continue; }
      const yonum = Math.abs(aci(Math.atan2(dz, dx) - g.yaw));
      const gorus = O.gorusVar(g.x, gy, g.z, h.x, hy, h.z, sisler);
      if (!gorus) { b.okuma[e] = Math.max(0, (b.okuma[e] || 0) - 0.05); continue; }
      // her iki yönde: o bana dönük mü? (yüzü görünür)
      const onunYonu = Math.abs(aci(Math.atan2(-dz, -dx) - h.yaw));
      const yuzDonuk = onunYonu < 1.05;
      if (yonum < 1.25) b.gorunenler.push({ no: e, d, yuzDonuk });
      else if (d < 9 && Math.random() < 0.25) b.gorunenler.push({ no: e, d, yuzDonuk, arkada: true });   // ayak sesi duydu
      if (yuzDonuk && d < 12) bakiliyor = bakiliyor && bakiliyor.d < d ? bakiliyor : { no: e, d };
      if (yonum < 1.0 && yuzDonuk && d < mes) {
        b.okuma[e] = (b.okuma[e] || 0) + 0.1 * (1.25 - (d / mes) * 0.6);
        if (b.okuma[e] >= z.okuSure && b.bilinen[e] !== M.numara[e]) {
          b.bilinen[e] = M.numara[e];
          if (b.yazHedef === null) { b.yazHedef = e; b.yazT = M.t + rnd(...z.gecikme); }
        }
      } else b.okuma[e] = Math.max(0, (b.okuma[e] || 0) - 0.03);
      // fotoğraf makinesiyle anında oku
      if (yonum < 0.6 && yuzDonuk && d < mes * 1.7 && b.bilinen[e] !== M.numara[e]) {
        const env = M.envanter[no], k = env.findIndex(x => x.tur === 'kamera');
        if (k >= 0 && Math.random() < 0.5) { kullan(no, { i: k, tur: 'kamera' }); b.bilinen[e] = M.numara[e]; if (b.yazHedef === null) { b.yazHedef = e; b.yazT = M.t + rnd(...z.gecikme) * 0.8; } }
      }
    }
    b.bakiliyor = bakiliyor;
    // odak: numarasını bilmediğim en yakın görünen rakip
    const bilinmeyen = b.gorunenler.filter(v => !b.bilinen[v.no]).sort((p, q) => p.d - q.d);
    b.odak = bilinmeyen.length ? bilinmeyen[0].no : (b.gorunenler.length && b.yazHedef !== null ? b.yazHedef : null);
    if (b.odak !== null && !canli(b.odak)) b.odak = null;
    botEsya(no, b, z);
  }
  function botEsya(no, b, z) {
    if (M.t < b.esyaT || !M.envanter[no].length) return;
    b.esyaT = M.t + rnd(2, 5);
    if (Math.random() > z.esya) return;
    const env = M.envanter[no], g = M.govde[no];
    const bul = t => env.findIndex(x => x.tur === t);
    const hedef = b.odak !== null ? M.govde[b.odak] : null;
    const at = (i, hx, hy, hz) => {
      const gy = O.gozY(g), dx = hx - g.x, dz = hz - g.z, d = Math.hypot(dx, dz) || 1;
      const hz0 = Math.min(13, 4 + d * 0.9), vy = 2 + d * 0.18 + (hy - gy) * 0.4;
      kullan(no, { i, tur: env[i].tur, o: [g.x + dx / d * 0.5, gy, g.z + dz / d * 0.5], v: [dx / d * hz0, vy, dz / d * hz0] });
    };
    let i;
    if (b.bakiliyor && !b.bilinen[b.bakiliyor.no] && (i = bul('sis')) >= 0) { at(i, g.x + Math.cos(g.yaw) * 2, g.y, g.z + Math.sin(g.yaw) * 2); return; }
    if (hedef) {
      for (const t of ['flas', 'sersem', 'yavas']) if ((i = bul(t)) >= 0 && Math.hypot(hedef.x - g.x, hedef.z - g.z) < 13) { at(i, hedef.x, hedef.y, hedef.z); return; }
    }
    if ((i = bul('tuzak')) >= 0 && Math.random() < 0.5) { kullan(no, { i, tur: 'tuzak' }); return; }
    if ((i = bul('dikkat')) >= 0 && !hedef) { const a = g.yaw + rnd(-0.5, 0.5); at(i, g.x + Math.cos(a) * 12, g.y, g.z + Math.sin(a) * 12); return; }
    if ((i = bul('durbun')) >= 0) { env.splice(i, 1); b.durbunT = M.t + 25; }
  }
  function botYaz(no, b, z) {
    if (b.yazHedef === null || M.t < b.yazT) return;
    const e = b.yazHedef; b.yazHedef = null;
    if (!canli(e) || !b.bilinen[e]) { botSiradaki(b, z); return; }
    let s = b.bilinen[e];
    // bazen yanlış yazar: bir rakamı karıştırır
    const hata = z.hata * (M.yanlis[no] >= 2 ? 0.4 : 1);
    if (Math.random() < hata) {
      const i = Math.floor(Math.random() * 4), r = Math.random() < 0.5 ? (+s[i] + 1) % 10 : (+s[i] + 9) % 10;
      s = s.slice(0, i) + r + s.slice(i + 1);
      if (i === 0 && s[0] === '0') s = '1' + s.slice(1);
    }
    delete b.bilinen[e];
    tahmin(no, s);
    botSiradaki(b, z);
  }
  function botSiradaki(b, z) {
    for (const k in b.bilinen) if (canli(+k)) { b.yazHedef = +k; b.yazT = M.t + rnd(...z.gecikme) * 0.7; return; }
  }
  function botHedefSec(no, b) {
    const g = M.govde[no];
    const D = O.yolAgi();
    // bayrak kapmaca: amaç
    if (M.bayraklar) {
      const tk = M.oyuncular[no].takim, rakipB = M.bayraklar[1 - tk], kendiB = M.bayraklar[tk];
      if (rakipB.tasiyan === no) return O.USLER[tk];
      if (kendiB.durum === 'yerde') return kendiB;
      if (kendiB.durum === 'tasiniyor' && no % 2 === 0) return M.govde[kendiB.tasiyan];
      if (no % 3 !== 2 && rakipB.durum !== 'tasiniyor') return rakipB;
    }
    // dikkat dağıtıcı
    const dk = M.etkiler.find(e => e.tur === 'dikkat' && e.bit > M.t && Math.hypot(e.x - g.x, e.z - g.z) < e.r);
    if (dk && Math.random() < 0.7) return dk;
    // en son görülen rakibin oralara
    if (Math.random() < 0.45) {
      const l = aktifler().filter(o => rakipMi(no, o.no) && canli(o.no));
      if (l.length) { const h = M.govde[l[Math.floor(Math.random() * l.length)].no]; return { x: h.x + rnd(-4, 4), y: h.y, z: h.z + rnd(-4, 4) }; }
    }
    return D[Math.floor(Math.random() * D.length)];
  }
  function botYolKur(no, b, hedef) {
    const g = M.govde[no];
    const a = O.enYakinDugum(g.x, g.y, g.z), h = O.enYakinDugum(hedef.x, hedef.y ?? 0, hedef.z, false);
    b.yol = O.yolBul(a, h); b.yolI = 0; b.hedef = hedef;
    if (!b.yol.length) b.yol = [h];
  }
  function botGirdi(no, b, z, dt) {
    const g = M.govde[no];
    const gi = { ileri: 0, yan: 0, yaw: g.yaw, pitch: 0, kos: false, hizKat: hizKatsayi(no, g) };
    if ((M.donma[no] ?? -1) > M.t) { gi.hizKat = 0; return gi; }
    const kor = (M.kor[no] ?? -1) > M.t, sersem = (M.sersem[no] ?? -1) > M.t;
    let hx = null, hz = null, bakYaw = null, bakPitch = 0, direkt = false;
    const odak = b.odak !== null && !kor ? M.govde[b.odak] : null;
    if (odak) {
      const dx = odak.x - g.x, dz = odak.z - g.z, d = Math.hypot(dx, dz);
      bakYaw = Math.atan2(dz, dx);
      bakPitch = Math.atan2(O.gozY(odak) - O.gozY(g), d);
      const ist = z.okuMes * (b.durbunT > M.t ? 1.4 : 0.6);
      if (!b.bilinen[b.odak] && d > ist) { hx = odak.x; hz = odak.z; direkt = Math.abs(odak.y - g.y) < 1; }
      else if (d < 2.5) { hx = g.x - dx; hz = g.z - dz; direkt = true; }   // çok yakın: biraz geri
      else { // yana adım at (yerinde dönüp durma)
        const s = Math.sin(M.t * 0.9 + no) > 0 ? 1 : -1; hx = g.x - dz / d * 2 * s; hz = g.z + dx / d * 2 * s; direkt = true;
      }
    }
    if (hx === null) {
      // yolda yürü
      if (!b.yol.length || b.yolI >= b.yol.length || M.t > b.gezT) { botYolKur(no, b, botHedefSec(no, b)); b.gezT = M.t + rnd(12, 25); b.kos = Math.random() < 0.35; }
      let n = b.yol[b.yolI];
      while (n && Math.hypot(n.x - g.x, n.z - g.z) < 0.7 && Math.abs(n.y - g.y) < 1.2) { b.yolI++; n = b.yol[b.yolI]; }
      if (n) { hx = n.x; hz = n.z; }
      const dk = M.etkiler.find(e => e.tur === 'dikkat' && e.bit > M.t && Math.hypot(e.x - g.x, e.z - g.z) < e.r);
      if (dk && !odak) bakYaw = Math.atan2(dk.z - g.z, dk.x - g.x);
    }
    if (hx !== null) {
      const dx = hx - g.x, dz = hz - g.z, d = Math.hypot(dx, dz);
      if (d > 0.15) {
        const hareket = Math.atan2(dz, dx);
        if (bakYaw === null) bakYaw = hareket;
        const fark = hareket - g.yaw;
        gi.ileri = Math.cos(fark); gi.yan = Math.sin(fark);
      }
    }
    if (bakYaw !== null) {
      const fark = aci(bakYaw - g.yaw), mx = (sersem ? z.donus * 0.4 : z.donus) * dt;
      gi.yaw = g.yaw + Math.max(-mx, Math.min(mx, fark));
    }
    gi.pitch = (g.pitch || 0) + (bakPitch - (g.pitch || 0)) * Math.min(1, dt * 5);
    gi.kos = b.kos && !odak;
    if (sersem) { gi.hizKat *= 0.6; gi.yan += Math.sin(M.t * 7) * 0.5; }
    return gi;
  }
  function botKare(no, dt) {
    const b = M.bot[no], g = M.govde[no], z = ZORLUK[M.ayar.botZorluk] || ZORLUK.orta;
    if (!b || !g) return;
    if (M.t >= 0) botYaz(no, b, z);
    const gi = botGirdi(no, b, z, dt);
    O.adim(g, gi, dt);
    g.anim = (g.yerde ? 1 : 0) | (Math.hypot(g.vx, g.vz) > 0.6 ? 2 : 0) | (g.egik ? 4 : 0) | (gi.ileri < -0.3 ? 8 : 0) | (b.durbunT > M.t && b.odak !== null ? 16 : 0) | ((M.donma[no] ?? -1) > M.t ? 32 : 0) | (gi.kos && Math.hypot(g.vx, g.vz) > 4 ? 64 : 0);
    // takıldı mı?
    if (!b.sonPoz || M.t - b.sonPoz.t > 1.5) {
      if (b.sonPoz && Math.hypot(g.x - b.sonPoz.x, g.z - b.sonPoz.z) < 0.35 && b.odak === null && (M.donma[no] ?? -1) < M.t) { b.yol = []; b.gezT = 0; }
      b.sonPoz = { x: g.x, z: g.z, t: M.t };
    }
  }

  // ---------- Girdiler ----------
  function girdi(id, m) {
    if (!M) return;
    const o = M.oyuncular.find(x => x.id === id && !x.bot); if (!o) return;
    const no = o.no;
    switch (m.tip) {
      case 'ben': {
        const g = M.govde[no]; if (!g || M.olu[no] || !Array.isArray(m.d) || m.d.length < 9 || !m.d.slice(0, 9).every(Number.isFinite)) return;
        if (M.isin?.[no]) { if (Math.hypot(m.d[0] - M.isin[no][0], m.d[2] - M.isin[no][1]) > 4) return; delete M.isin[no]; }
        [g.x, g.y, g.z, g.yaw, g.pitch, g.anim, g.egim] = m.d; g.vx = m.d[7] || 0; g.vz = m.d[8] || 0;
        { const simdi = performance.now(), t = Number.isFinite(m.t) ? m.t : simdi, S = M.saat[no] ||= Akis.saat(); Akis.geldi(S, t, simdi); g.ts = t + S.fark; }      // bu konumun, ev sahibinin saatiyle zamanı: ekranlarda düzgün aksın
        g.egik = !!(g.anim & 4); g.boy = g.egik ? O.EGIK_BOY : O.BOY;
        break;
      }
      case 'tahmin': tahmin(no, m.s); break;
      case 'kullan': kullan(no, m); break;
      case 'oldum': if (m.neden === 'duvar' && canli(no) && M.t > 0) olum(no, 'duvar', null); break;
    }
  }
  function cikis(id) {
    if (!M) return;
    const o = M.oyuncular.find(x => x.id === id && !x.bot); if (!o || o.cikti) return;
    if (M.faz === 'oyun' && M.govde[o.no] && !M.olu[o.no]) olum(o.no, 'cikti', null);
    if (!M) return;
    o.cikti = true;
    delete M.dogus[o.no];
    yay({ tip: 'cikti', no: o.no });
    if (aktifler().filter(x => !x.bot).length === 0 || aktifler().length < 2) oyunSonu('kisi');
  }

  // ---------- Zaman ----------
  function tik(dt) {
    if (!M) return;
    M.t += dt;
    if (M.faz === 'son') return;
    if (M.faz === 'turArasi') { if (M.t >= M.fazBitis) { if (M.sonMu) oyunSonu('tur'); else turBaslat(); } return; }
    // botlar
    M.algiT -= dt;
    const algi = M.algiT <= 0; if (algi) M.algiT = 0.1;
    for (const no in M.bot) {
      if (!canli(+no)) continue;
      const z = ZORLUK[M.ayar.botZorluk] || ZORLUK.orta;
      if (algi) botAlgi(+no, M.bot[no], z);
      botKare(+no, dt);
      if (!M || M.bitti) return;
    }
    // atılanlar
    for (let i = M.ucanlar.length - 1; i >= 0; i--) { const u = M.ucanlar[i]; if (M.t >= u.patlaT) { M.ucanlar.splice(i, 1); patla(u); } }
    M.etkiler = M.etkiler.filter(e => e.bit > M.t);
    // kutular, tuzaklar, bayrak (saniyede 10 kez)
    M.kontrolT -= dt;
    if (M.kontrolT <= 0) {
      M.kontrolT = 0.1;
      for (const k of M.kutular) {
        if (!k.dolu) { if (M.t >= k.t) { k.dolu = true; yay({ tip: 'kutu', id: k.id, dolu: true }); } continue; }
        for (const o of aktifler()) {
          const g = M.govde[o.no]; if (!canli(o.no)) continue;
          if (Math.hypot(g.x - k.x, g.z - k.z) < 1.0 && Math.abs(g.y - k.y) < 1.2 && esyaVer(o.no, k)) break;
        }
      }
      for (let i = M.tuzaklar.length - 1; i >= 0; i--) {
        const tz = M.tuzaklar[i];
        for (const o of aktifler()) {
          const g = M.govde[o.no]; if (!canli(o.no) || !rakipMi(tz.sahip, o.no)) continue;
          if (Math.hypot(g.x - tz.x, g.z - tz.z) < 0.75 && Math.abs(g.y - tz.y) < 0.8) {
            M.tuzaklar.splice(i, 1);
            M.donma[o.no] = M.t + 4;
            yay({ tip: 'dondu', no: o.no, sure: 4, id: tz.id, sahip: tz.sahip });
            break;
          }
        }
      }
      if (M.bayraklar) { bayrakKontrol(); if (!M || M.faz === 'son') return; }
    }
    // yeniden doğma
    for (const no in M.dogus) if (M.t >= M.dogus[no] && !M.oyuncular[no].cikti) dogur(+no);
    // süre
    if (M.t >= turSuresi()) {
      if (M.ayar.mod === 'sonkalan') turBitti(null, 'sure');
      else oyunSonu('sure');
      return;
    }
    // durum yayını
    if (M.t - M.sonDurum >= 0.055) {
      M.sonDurum = M.t;
      const l = [], ps = tikAn ?? performance.now();
      aktifler().forEach(o => {
        const g = M.govde[o.no]; if (!g || M.olu[o.no]) return;
        l.push([o.no, iv(g.x), iv(g.y), iv(g.z), iv(g.yaw), iv(g.pitch || 0), g.anim | 0, iv(g.egim || 0), o.bot || g.ts === undefined ? 0 : Math.max(0, Math.min(2000, Math.round(ps - g.ts)))]);      // sonuncu: konum kaç ms önceki
      });
      const m = { tip: 'd', t: yv(M.t), ps: Math.round(ps), l };
      if (M.bayraklar) m.b = M.bayraklar.map(b => [b.durum === 'ev' ? 0 : b.durum === 'yerde' ? 1 : 2, yv(b.x), yv(b.y), yv(b.z), b.tasiyan ?? -1]);
      yay(m);
    }
  }

  return {
    ESYALAR, ESYA_TURLERI, YANLIS_HAK, ZORLUK,
    baslat, durdur, tik, girdi, cikis,
    get durum() { return M; },
  };
})();
if (typeof module !== 'undefined') module.exports = Motor;
