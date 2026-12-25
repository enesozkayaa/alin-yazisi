// =============================================================
// Alın Yazısı - oyuncu tarafı: menüler, bekleme odası, kontroller, kamera, ekran yazıları.
// Herkes kendi öğrencisini kendi bilgisayarında yürütür ve konumunu oda sahibine gönderir;
// numaraları, tahminleri, elemeleri, eşyaları ve botları oda sahibindeki motor yönetir (motor.js).
// =============================================================

const Oyun = (() => {
  const SURUM = 3;   // sw.js ONBELLEK numarasıyla aynı tut; oyuncular farklı sürümdeyse uyarı çıkar
  const $ = id => document.getElementById(id);
  const O = Okul, ES = Motor.ESYALAR;
  const dokun = matchMedia('(pointer: coarse)').matches;
  if (dokun) document.body.classList.add('dokun');
  $('surumYazi').textContent = 'Sürüm ' + SURUM;
  const kacis = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const renkHex = r => hex(Sahne.RENKLER[r % Sahne.RENKLER.length]);
  const TAKIM_AD = ['Kırmızı', 'Mavi'], TAKIM_EM = ['🔴', '🔵'], TAKIM_HEX = ['#ff5a4a', '#5a9aff'];
  const BOT_ADLARI = ['Çalışkan Can', 'Haylaz Hakan', 'Kopyacı Kaan', 'Nöbetçi Nur', 'Başkan Bora', 'Tebeşir Tuna', 'Teneffüs Ece', 'Karne Kerem', 'Zil Zeynep', 'Defter Deniz'];
  const AZAMI = 10;
  const MOD_AD = { herkes: '⚔️ Herkes herkese', sonkalan: '👑 Son kalan kazanır', takim: '🤝 Takım savaşı', bayrak: '🚩 Bayrak kapmaca' };
  const MOD_ACIKLAMA = {
    herkes: 'Herkes tek başına. Elenen 3 saniye sonra başka yerde yeniden doğar (yeni numarayla). Süre bitince en çok eleyen kazanır.',
    sonkalan: 'Yeniden doğma yok! Ayakta kalan son öğrenci turu kazanır (+3). Her eleme +1. Birkaç tur oynanır.',
    takim: 'Kırmızı ve Mavi takım. Takım arkadaşının numarasını yazarsan ceza yok. En çok eleyen takım kazanır.',
    bayrak: 'Rakip takımın bayrağını kap, kendi üssüne getir (kendi bayrağın üssündeyken). 3 bayrak getiren ya da süre bitince önde olan kazanır.',
  };
  const takimli = m => m === 'takim' || m === 'bayrak';

  Sahne.kur($('sahne'));
  // görüntü kalitesi: bütün dokular ona göre hazırlandığı için sayfa yeniden açılır
  { const g = $('grafik'); try { g.value = localStorage.getItem('ay.grafik') || 'oto'; } catch (e) { } if (!g.value) g.value = 'oto'; g.onchange = () => { try { localStorage.setItem('ay.grafik', g.value); const a = $('adim').value.trim(); if (a) localStorage.setItem('ay.ad', a.slice(0, 14)); } catch (e) { } location.reload(); }; }
  let mod = null;   // 'yerel' | 'ev' | 'misafir'
  const ayarVarsayilan = () => ({ mod: 'herkes', sure: 300, botZorluk: 'orta', esya: true, turSayi: 3 });
  let lobi = { ayar: ayarVarsayilan(), botlar: [], takim: {} };
  try { const k = JSON.parse(localStorage.getItem('ay.ayar') || 'null'); if (k) lobi.ayar = { ...lobi.ayar, ...k }; } catch (e) { }
  let G = null;   // oyun durumu
  let adim = '';
  const kam = { yaw: 0, pitch: 0 };

  // ---------- Giriş ----------
  try { $('adim').value = localStorage.getItem('ay.ad') || ''; } catch (e) { }
  function adAl() {
    const ad = $('adim').value.trim().slice(0, 14);
    if (!ad) { $('girisDurum').textContent = 'Önce adını yaz.'; $('adim').focus(); return null; }
    try { localStorage.setItem('ay.ad', ad); } catch (e) { }
    Ses.baslat(); adim = ad;
    return ad;
  }
  $('botlaBtn').onclick = () => {
    if (!adAl()) return;
    Ag.kapat(); mod = 'yerel';
    if (!lobi.botlar.length) for (let i = 0; i < 5; i++) botEkle(true);
    ekranGoster('lobi'); lobiCiz(); mikCiz();
  };
  $('odaKurBtn').onclick = () => { const ad = adAl(); if (!ad) return; mod = 'ev'; lobi.botlar = []; $('girisDurum').textContent = 'Oda açılıyor…'; Ag.odaAc(ad); };
  $('katilBtn').onclick = () => {
    const ad = adAl(); if (!ad) return;
    const kod = $('odaKoduGir').value.trim().toUpperCase();
    if (kod.length < 5) { $('girisDurum').textContent = 'Oda kodunu yaz (5 harf).'; return; }
    odadayim = hazirDedim = false; mod = 'misafir'; $('girisDurum').textContent = 'Bağlanılıyor…'; Ag.katil(kod, ad);
  };
  $('odaKoduGir').addEventListener('keydown', e => { if (e.key === 'Enter') $('katilBtn').click(); });
  function ekranGoster(ad) {
    ['giris', 'lobi', 'turSonu', 'sonuc'].forEach(e => $(e).classList.toggle('gizli', e !== ad));
    $('hud').classList.toggle('gizli', !['hud', 'turSonu', 'sonuc'].includes(ad));
    if (ad !== 'hud' && document.pointerLockElement) document.exitPointerLock?.();
  }

  // ---------- Ağ ----------
  const benimId = () => (mod === 'yerel' ? 'ben' : Ag.benimId);
  const insanlar = () => (mod === 'yerel' ? [{ id: 'ben', ad: adim }] : Ag.oyuncular);
  const tumOyuncular = () => [...insanlar().map(o => ({ id: o.id, ad: o.ad, ses: o.ses })), ...lobi.botlar.map(b => ({ ...b, bot: true }))];
  const yonetici = () => mod === 'ev' || mod === 'yerel';
  function yay(m) { if (mod === 'yerel') mesaj(m); else Ag.yayinla(m); }
  function eve(m) { if (mod === 'yerel') Motor.girdi('ben', m); else Ag.eveGonder(m); }
  const motorCikis = { herkese: m => yay(m) };
  // Okul herkesin telefonunda yüklenmeden zil çalmasın: misafir "hazırım" der, oda sahibi (en çok 20 sn) bekler
  const hazirlar = new Set(); let odadayim = false, hazirDedim = false, baslaBekler = 0;
  const bekleYazi = () => (mod === 'yerel' ? '⏳ Okul hazırlanıyor, zil birazdan çalacak…' : `⏳ Okul yükleniyor: ${yuklenenler().map(p => p.ad).join(', ')}. Hazır olunca zil kendiliğinden çalar.`);
  const yuklenenler = () => insanlar().filter(o => (o.id === benimId() ? !Sahne.hazir : !hazirlar.has(o.id)));
  setInterval(() => {
    if (mod === 'misafir' && odadayim && Sahne.hazir && !hazirDedim) { hazirDedim = true; eve({ tip: 'hazir' }); }
    if (!baslaBekler) return; if (!yonetici() || (G && !G.bitti)) { baslaBekler = 0; return; }
    const l = yuklenenler(); if (!l.length || (performance.now() - baslaBekler > 20000 && Sahne.hazir)) { baslaBekler = 0; baslat(true); }
  }, 250);
  Ag.kabulKurali(n => {
    if (G && !G.bitti) return 'Oyun başladı; bitince tekrar dene.';
    if (n + lobi.botlar.length >= AZAMI) return `Oda dolu (en fazla ${AZAMI} kişi).`;
    return true;
  });
  Ag.on('oda', ({ kod }) => { $('lobiKod').textContent = kod; ekranGoster('lobi'); lobiYay(); lobiCiz(); mikCiz(); });
  Ag.on('hata', m => { $('girisDurum').textContent = m; $('lobiDurum').textContent = m; });
  Ag.on('oyuncular', () => { if (mod === 'ev') { while (Ag.oyuncular.length + lobi.botlar.length > AZAMI && lobi.botlar.length) lobi.botlar.pop(); lobiYay(); } lobiCiz(); });
  Ag.on('mesaj', m => mesaj(m));
  Ag.on('evMesaj', (m, id) => { if (m.tip === 'hazir') { hazirlar.add(id); if (!G) lobiCiz(); return; } if (G && !G.bitti) Motor.girdi(id, m); });
  Ag.on('koptu', o => { if (mod === 'ev' && G && !G.bitti) Motor.cikis(o.id); });
  Ag.on('evKoptu', () => menuyeDon('Oda sahibiyle bağlantı koptu.'));

  // ---------- Bekleme odası ----------
  const SECIMLER = [['secMod', 'mod', String], ['secSure', 'sure', Number], ['secTur', 'turSayi', Number], ['secEsya', 'esya', v => v === '1'], ['secZorluk', 'botZorluk', String]];
  const ayarYazi = (k, v) => (k === 'esya' ? (v ? '1' : '0') : String(v));
  function botEkle(sessiz) {
    if (tumOyuncular().length >= AZAMI) { if (!sessiz) $('lobiDurum').textContent = `En fazla ${AZAMI} oyuncu.`; return; }
    const kullanilan = new Set(lobi.botlar.map(b => b.ad));
    const ad = BOT_ADLARI.find(a => !kullanilan.has(a)) || 'Bot';
    lobi.botlar.push({ id: 'bot-' + Math.random().toString(36).slice(2, 7), ad });
    if (!sessiz) lobiDegisti();
  }
  $('botEkleBtn').onclick = () => { if (yonetici()) botEkle(); };
  const takimAl = (id, i) => (lobi.takim[id] ?? (i % 2));
  $('karistirBtn').onclick = () => {
    if (!yonetici()) return;
    const L = tumOyuncular().map(p => p.id);
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    lobi.takim = {}; L.forEach((id, i) => { lobi.takim[id] = i % 2; });
    Ses.tik(); lobiDegisti();
  };
  function lobiYay() { if (mod === 'ev') Ag.yayinla({ tip: 'lobi', lobi, surum: SURUM }); }
  function lobiDegisti() { try { localStorage.setItem('ay.ayar', JSON.stringify(lobi.ayar)); } catch (e) { } if (mod === 'ev') lobiYay(); lobiCiz(); }
  function lobiCiz() {
    const L = tumOyuncular();
    const a = lobi.ayar, tk = takimli(a.mod);
    $('lobiBaslik').textContent = mod === 'yerel' ? '🤖 Botlarla oyun' : 'Bekleme odası';
    $('odaBilgi').classList.toggle('gizli', mod === 'yerel');
    $('lobiMikBtn').classList.toggle('gizli', mod === 'yerel');
    $('lobiListe').innerHTML = L.map((p, i) => {
      const t = takimAl(p.id, i);
      const rozet = tk ? `<button class="takimRozet" data-takim="${p.id}" style="--t:${TAKIM_HEX[t]}" ${yonetici() ? '' : 'disabled'}>${TAKIM_EM[t]} ${TAKIM_AD[t]}</button>` : '';
      return `<li style="--r:${tk ? TAKIM_HEX[t] : renkHex(i)}"><span>${p.id === benimId() ? '⭐ ' : ''}${p.bot ? '🤖 ' : ''}${kacis(p.ad)}${p.ses ? ' 🎤' : ''}${mod === 'ev' && !p.bot && p.id !== benimId() && !hazirlar.has(p.id) ? ' ⏳' : ''}</span><span>${rozet}${p.bot && yonetici() ? ` <button data-sil="${p.id}">✖</button>` : ''}</span></li>`;
    }).join('');
    $('lobiListe').querySelectorAll('[data-sil]').forEach(b => { b.onclick = () => { lobi.botlar = lobi.botlar.filter(x => x.id !== b.dataset.sil); lobiDegisti(); }; });
    $('lobiListe').querySelectorAll('[data-takim]').forEach(b => { b.onclick = () => { if (!yonetici()) return; const id = b.dataset.takim, i = L.findIndex(p => p.id === id); lobi.takim[id] = 1 - takimAl(id, i); Ses.tik(); lobiDegisti(); }; });
    SECIMLER.forEach(([el, k]) => $(el).querySelectorAll('button').forEach(b => { b.classList.toggle('secili', b.dataset.v === ayarYazi(k, a[k])); b.disabled = !yonetici(); }));
    $('satirZorluk').classList.toggle('gizli', !lobi.botlar.length);
    $('satirTur').classList.toggle('gizli', a.mod !== 'sonkalan');
    $('satirSure').classList.toggle('gizli', a.mod === 'sonkalan');
    $('karistirBtn').classList.toggle('gizli', !tk || !yonetici());
    $('botEkleBtn').classList.toggle('gizli', !yonetici() || L.length >= AZAMI);
    $('modAciklama').textContent = MOD_ACIKLAMA[a.mod] || '';
    const sureYazi = a.mod === 'sonkalan' ? `${a.turSayi} tur` : `${a.sure / 60} dk`;
    $('ayarOzet').textContent = `${L.length} oyuncu · ${MOD_AD[a.mod]} · ${sureYazi} · ${a.esya ? '🎒 eşyalı' : '🚫 eşyasız'}`;
    $('baslaBtn').classList.toggle('gizli', !yonetici());
    if (yonetici()) {
      let d = L.length < 2 ? (mod === 'yerel' ? 'En az 1 bot ekle.' : 'En az 2 oyuncu gerekli. Oda kodunu gönder ya da bot ekle.') : 'Hazır olunca zili çal!';
      if (tk && L.length >= 2) { const s = [0, 0]; L.forEach((p, i) => s[takimAl(p.id, i)]++); if (!s[0] || !s[1]) d = 'İki takımda da en az 1 kişi olmalı.'; }
      $('lobiDurum').textContent = baslaBekler ? bekleYazi() : d;
    } else if (!/Sürümün/.test($('lobiDurum').textContent)) $('lobiDurum').textContent = 'Oda sahibi oyunu başlatacak…';
  }
  SECIMLER.forEach(([el, k, f]) => $(el).querySelectorAll('button').forEach(b => { b.onclick = () => { if (!yonetici()) return; lobi.ayar[k] = f(b.dataset.v); Ses.tik(); lobiDegisti(); }; }));
  $('kodKopyalaBtn').onclick = () => { navigator.clipboard?.writeText(Ag.kod).then(() => { $('lobiDurum').textContent = 'Kod kopyalandı.'; }).catch(() => {}); };
  $('lobiCikBtn').onclick = () => menuyeDon('');
  $('lobiMikBtn').onclick = mikDegistir;
  $('baslaBtn').onclick = baslat;
  function baslat(simdi) {
    if (!yonetici()) return;
    const L = tumOyuncular(), a = lobi.ayar;
    const geri = msg => { if (G) { oyunTemizle(); ekranGoster('lobi'); lobiCiz(); } $('lobiDurum').textContent = msg; };
    if (L.length < 2) return geri('En az 2 oyuncu gerekli (bot ekleyebilirsin).');
    if (takimli(a.mod)) { const s = [0, 0]; L.forEach((p, i) => s[takimAl(p.id, i)]++); if (!s[0] || !s[1]) return geri('İki takımda da en az 1 kişi olmalı.'); }
    Ses.baslat();
    const yuk = yuklenenler(); if (yuk.length && simdi !== true) { if (baslaBekler && Sahne.hazir) baslaBekler = 0; else { baslaBekler = performance.now(); return geri(bekleYazi()); } }
    Motor.baslat(L.map((p, i) => ({ id: p.id, ad: p.ad, bot: !!p.bot, renk: i, takim: takimli(a.mod) ? takimAl(p.id, i) : -1 })), { ...a }, motorCikis);
  }
  function menuyeDon(neden) {
    Motor.durdur();
    Ag.kapat();
    oyunTemizle();
    mod = null; odadayim = hazirDedim = false; baslaBekler = 0; hazirlar.clear();
    ekranGoster('giris');
    $('girisDurum').textContent = neden || '';
    mikCiz();
  }
  $('lobiyeBtn').onclick = () => {
    if (mod === 'ev') { Motor.durdur(); Ag.yayinla({ tip: 'lobiyeDon' }); }
    else { if (mod === 'yerel') Motor.durdur(); oyunTemizle(); ekranGoster('lobi'); lobiCiz(); }
  };
  $('tekrarBtn').onclick = () => { if (yonetici()) baslat(); };
  $('cikBtn').onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); if (confirm('Oyundan çıkılsın mı?')) menuyeDon(''); };
  $('sesBtn').onclick = () => { const a = Ses.degistir(); $('sesBtn').textContent = a ? '🔊' : '🔇'; };
  $('sesBtn').textContent = Ses.acik ? '🔊' : '🔇';
  $('mikBtn').onclick = mikDegistir;
  $('tabloBtn').onclick = () => tabloGoster(!G?.tabloAcik);
  $('tamEkranBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) navigator.keyboard?.lock?.().catch(() => {}); else navigator.keyboard?.unlock?.(); });
  async function mikDegistir() {
    if (mod === 'yerel' || !mod) return;
    if (Ag.sesAcik) Ag.sesKapat(); else if (!(await Ag.sesAc())) { akis('🎤 Mikrofona izin verilmedi.', 'kotu'); $('lobiDurum').textContent = 'Mikrofona izin verilmedi.'; }
    mikCiz();
  }
  function mikCiz() {
    const a = Ag.sesAcik;
    $('lobiMikBtn').textContent = a ? '🎤 Mikrofon açık' : '🎤 Mikrofon kapalı';
    $('mikBtn').classList.toggle('acik', a); $('mikBtn').classList.toggle('kapali', !a);
    $('mikBtn').classList.toggle('gizli', mod === 'yerel');
  }

  // ---------- Küçük yardımcılar ----------
  function akis(yazi, tur) {
    const d = document.createElement('div'); d.textContent = yazi; if (tur) d.className = tur;
    $('akis').prepend(d);
    while ($('akis').children.length > 6) $('akis').lastChild.remove();
    setTimeout(() => d.remove(), 7000);
  }
  let buyukZaman = null;
  function buyuk(yazi, alt, sure = 1600) {
    $('buyukYazi').innerHTML = kacis(yazi) + (alt ? `<small>${kacis(alt)}</small>` : '');
    $('buyukYazi').classList.add('goster');
    clearTimeout(buyukZaman); buyukZaman = setTimeout(() => $('buyukYazi').classList.remove('goster'), sure);
  }
  const ad = no => G?.oyuncular[no]?.ad || '?';
  const takimOf = no => G?.oyuncular[no]?.takim ?? -1;
  const takimModu = () => G && takimli(G.ayar.mod);
  const arkadasMi = no => takimModu() && no !== G.benNo && takimOf(no) === takimOf(G.benNo);
  // dinleyiciye (kameraya) uzaklığa göre ses gücü; başka kattaysa kısık
  function sesGucu(x, y, z, menzil = 30) {
    const c = Sahne.camera.position; const d = Math.hypot(c.x - x, c.z - z), dy = Math.abs(c.y - y);
    return Math.max(0, Math.min(1, 1.1 - d / menzil)) * (dy > 2.5 ? 0.35 : 1);
  }
  const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  // Çizimdeki yükseklik: basamaklarda gövde de göz de rampadaymış gibi akar, kaldırıma çıkınca zıplamaz.
  // Havada gerçek yükseklik geçerlidir; ikisi arasındaki fark 0,07 saniyede erir. (Kurallar gerçek yüksekliği kullanır.)
  const yukYeni = () => ({ yer: null, f: 0 });
  function yukseklik(Y, x, y, z, yerde, dt) {
    const h = yerde ? O.duzY(x, z, y) : y;
    if (Y.yer === null || Math.hypot(x - Y.x, z - Y.z) > 2 || Math.abs(h - Y.h) > 1.5) Y.f = 0;
    else if (Y.yer !== yerde) Y.f += Y.h - h;
    else if (yerde && Math.abs(h - Y.h) > 0.03 + 0.7 * Math.hypot(x - Y.x, z - Y.z)) Y.f += Y.h - h;
    Y.f = Math.max(-0.45, Math.min(0.45, Y.f)) * Math.exp(-dt / 0.07); if (Math.abs(Y.f) < 0.0005) Y.f = 0;
    Y.yer = yerde; Y.x = x; Y.z = z; Y.h = h; return h + Y.f;
  }

  // ---------- Oyun kurulumu ----------
  function govdeleriSil() { if (G) G.govdeler.forEach(c => { Sahne.karakterSil(c.K); Sahne.scene.remove(c.et); Sahne.temizle(c.et); }); }
  function oyunTemizle() {
    govdeleriSil();
    G = null;
    Sahne.etkileriTemizle(); Sahne.bayraklariKur(false); Sahne.kutuKur([]);
    ['izlePanel', 'olumPanel', 'foto', 'fotoBuyuk', 'durbunGoz', 'donmaKatman', 'sersemYazi', 'duvarUyari', 'bayrakYazi', 'takimSkor', 'tablo', 'durbunPil'].forEach(e => $(e).classList.add('gizli'));
    document.body.classList.remove('sersem');
    $('flasKatman').style.opacity = 0;
    kontrolGoster(false);
    $('akis').innerHTML = ''; $('ipucu').textContent = '';
    if (document.pointerLockElement) document.exitPointerLock?.();
  }
  function oyunKur(m) {
    oyunTemizle();
    const benNo = m.oyuncular.findIndex(p => p.id === benimId() && !p.bot);
    G = {
      oyuncular: m.oyuncular, ayar: m.ayar, benNo, t: -4, tur: 0, numara: {}, govdeler: new Map(), ben: null,
      olu: new Set(), cikti: new Set(), puan: { p: {}, e: {}, o: {}, g: {}, tk: [0, 0] }, envanter: [], secili: 0, yaz: '', yanlisKalan: Motor.YANLIS_HAK,
      etkiler: [], ucanlar: new Map(), tuzaklar: new Map(), bayraklar: null, donmaBit: -9, sersemBit: -9, korBit: -9, korSure: 1,
      duvar: 0, faz: 'oyun', bitti: false, izle: null, olum: null, sonGonder: 0, sure: 300, durbunTut: false, durbunDokun: false, foto: null, tabloAcik: false, goz: null, inis: 0, inisV: 0,
    };
    G.oyuncular.forEach(p => { G.puan.p[p.no] = 0; G.puan.e[p.no] = 0; G.puan.o[p.no] = 0; G.puan.g[p.no] = 0; });
    ekranGoster('hud');
  }
  function turKur(m) {
    govdeleriSil(); G.govdeler.clear();
    Sahne.etkileriTemizle();
    Object.assign(G, {
      tur: m.tur, t: m.t, sure: m.sure, numara: { ...m.numara }, olu: new Set(), faz: 'oyun', izle: null, olum: null, envanter: [], secili: 0, yaz: '', yanlisKalan: Motor.YANLIS_HAK,
      etkiler: [], ucanlar: new Map(), tuzaklar: new Map(), donmaBit: -9, sersemBit: -9, korBit: -9, duvar: 0, sonGonder: 0, sonGeriSayi: null, durbunTut: false, durbunDokun: false,
    });
    if (m.puan) G.puan = m.puan;
    G.ben = null;
    const tk = takimModu();
    for (const [nos, [x, y, z, yaw]] of Object.entries(m.yerler)) {
      const no = +nos, p = G.oyuncular[no]; if (!p || G.cikti.has(no)) continue;
      const K = Sahne.karakterYap(p.renk, tk ? p.takim : -1, no);
      Sahne.numaraYaz(K, G.numara[no]);
      const renk = tk ? TAKIM_HEX[p.takim] : renkHex(p.renk);
      const et = Sahne.etiketYap((p.bot ? '🤖 ' : '') + p.ad, renk);
      const s = { x, y, z, yaw, pitch: 0, hiz: 0, yerde: true, egim: 0 };
      // ayağın yere değdiği an: adım sesi, bahçede hafif toz (çömelen sessizdir)
      s.basti = (bx, bz, g) => {
        if (g !== 1 || !G || !s.yerde || s.egik) return; const ben = no === G.benNo && G.ben, q = ben ? (s.hiz > 1.5 ? 0.6 : 0) : s.hiz > 0 ? sesGucu(s.x, s.y, s.z, 20) * 0.8 : 0; if (q <= 0.016) return;
        Ses.adim(q, s.kos); if (!ben) Sahne.adimTozu?.(bx, s.y, bz, s.kos);
      };
      G.govdeler.set(no, { K, et, s, iz: [], saat: Akis.saat(), ts: -1e15, yuk: yukYeni(), dustu: 0 });
      if (no === G.benNo) { G.ben = O.yeniGovde(x, y, z, yaw); G.goz = null; kam.yaw = yaw; kam.pitch = 0; Sahne.elRenk?.(renk); }
    }
    G.gunNo = m.gun; Sahne.gunAyarla?.(m.gun);
    Sahne.kutuKur(m.kutular || []);
    G.bayraklar = m.bayraklar;
    Sahne.bayraklariKur(!!m.bayraklar);
    $('fazYazi').textContent = MOD_AD[G.ayar.mod] + (G.ayar.mod === 'sonkalan' ? ` · ${G.tur}/${G.ayar.turSayi}. tur` : '');
    $('turSonu').classList.add('gizli'); ekranGoster('hud');
    $('olumPanel').classList.add('gizli'); $('izlePanel').classList.add('gizli');
    $('takimSkor').classList.toggle('gizli', !tk);
    kontrolGoster(!!G.ben);
    numaramCiz(); yazCiz(); envCiz(); puanCiz();
    if (G.ben) {
      const bilgi = tk ? `Sen ${TAKIM_EM[takimOf(G.benNo)]} ${TAKIM_AD[takimOf(G.benNo)]} takımdasın.` : 'Rakiplerinin alnındaki numaraya bak!';
      buyuk(`🏷️ Numaran: ${G.numara[G.benNo]}`, bilgi, 3200);
    } else izlemeyeBasla();
  }
  // okul yüklenmeden başlanmışsa (yavaş telefon) basit gövdelerin yerine gerçek öğrenciler geçer
  function gercekGovdeler() {
    G.govdeler.forEach((c, no) => {
      if (c.K._yeni) return; const p = G.oyuncular[no], K = Sahne.karakterYap(p.renk, takimModu() ? p.takim : -1, no); if (!K._yeni) { Sahne.karakterSil(K); return; }
      Sahne.karakterSil(c.K); c.K = K; c.bayrak = undefined; Sahne.numaraYaz(K, G.numara[no]); if (G.olu.has(no)) K.g.visible = false;
    });
    if (G.gunNo !== undefined) Sahne.gunAyarla?.(G.gunNo);
  }
  function numaramCiz(degisti) {
    const n = G?.numara[G.benNo] || '----';
    $('numaramYazi').textContent = n;
    if (degisti) { const e = $('numaram'); e.classList.remove('degisti'); void e.offsetWidth; e.classList.add('degisti'); }
  }
  function puanCiz() {
    if (!G) return;
    const P = G.puan, sk = G.ayar.mod === 'sonkalan';
    const sira = G.oyuncular.map(p => p.no).sort((a, b) => (sk ? (P.g[b] - P.g[a]) * 100 : 0) + (P.p[b] - P.p[a]));
    $('puanTablo').innerHTML = sira.slice(0, dokun ? 5 : 10).map(no => {
      const p = G.oyuncular[no];
      const renk = takimModu() ? TAKIM_HEX[p.takim] : renkHex(p.renk);
      return `<li class="${no === G.benNo ? 'ben' : ''} ${G.cikti.has(no) ? 'cikti' : ''} ${G.olu.has(no) ? 'olu' : ''}" style="--r:${renk}"><span><i></i>${p.bot ? '🤖' : ''}${kacis(p.ad)}${G.olu.has(no) ? ' 💀' : ''}</span><b>${sk ? '👑' + (P.g[no] || 0) + ' ' : ''}${P.p[no] ?? 0}</b></li>`;
    }).join('');
    if (takimModu()) $('takimSkor').innerHTML = `<span class="k">🔴 ${P.tk[0]}</span> — <span class="m">${P.tk[1]} 🔵</span>${G.ayar.mod === 'bayrak' ? ' <small>/ 3 🚩</small>' : ''}`;
    if (G.tabloAcik) tabloCiz();
  }
  function tabloGoster(v) { if (!G) return; G.tabloAcik = v; $('tablo').classList.toggle('gizli', !v); if (v) tabloCiz(); }
  function tabloCiz() {
    const P = G.puan, sk = G.ayar.mod === 'sonkalan';
    const sira = G.oyuncular.map(p => p.no).sort((a, b) => (sk ? (P.g[b] - P.g[a]) * 100 : 0) + (P.p[b] - P.p[a]));
    $('tabloBaslik').textContent = `📋 ${MOD_AD[G.ayar.mod]}`;
    $('tabloIc').innerHTML = `<tr><th>Öğrenci</th>${takimModu() ? '<th>Takım</th>' : ''}${sk ? '<th>👑 Tur</th>' : ''}<th>🎯 Eleme</th><th>💀 Ölüm</th><th>Puan</th></tr>` + sira.map(no => {
      const p = G.oyuncular[no];
      return `<tr class="${no === G.benNo ? 'ben' : ''} ${G.cikti.has(no) ? 'cikti' : ''}"><td class="ad" style="--r:${takimModu() ? TAKIM_HEX[p.takim] : renkHex(p.renk)}">${p.bot ? '🤖 ' : ''}${kacis(p.ad)}</td>${takimModu() ? `<td>${TAKIM_EM[p.takim]}</td>` : ''}${sk ? `<td>${P.g[no] || 0}</td>` : ''}<td>${P.e[no] || 0}</td><td>${P.o[no] || 0}</td><td><b>${P.p[no] || 0}</b></td></tr>`;
    }).join('');
  }

  // ---------- Yazma ----------
  function yazCiz() {
    if (!G) return;
    const sp = $('yazilan').children;
    for (let i = 0; i < 4; i++) sp[i].textContent = G.yaz[i] || '';
    const kalan = Math.max(0, G.yanlisKalan);
    $('haklar').innerHTML = Array.from({ length: Motor.YANLIS_HAK }, (_, i) => `<span class="${i < kalan ? '' : 'bos'}">❤️</span>`).join('');
    const kapali = !G.ben || G.t < G.sersemBit;
    $('yazilan').classList.toggle('kapali', kapali);
    $('tusTakimi').classList.toggle('kapali', kapali);
    $('yazKutu').classList.toggle('gizli', !G.ben);
  }
  function yazSalla() { const e = $('yazilan'); e.classList.remove('sallan', 'dogru'); void e.offsetWidth; e.classList.add('sallan'); }
  function rakamBas(r) {
    if (!G || !G.ben || G.faz !== 'oyun') return;
    if (G.t < G.sersemBit) { Ses.yanlis(); yazSalla(); return; }
    if (G.yaz.length >= 4) return;
    G.yaz += r; Ses.tus(); yazCiz();
  }
  function rakamSil() { if (!G || !G.yaz) return; G.yaz = G.yaz.slice(0, -1); Ses.sil(); yazCiz(); }
  function yazGonder() {
    if (!G || !G.ben) return;
    if (G.yaz.length !== 4) { yazSalla(); return; }
    if (G.t < 0) { akis('⏳ Zil daha çalmadı!'); return; }
    if (G.t < G.sersemBit) { yazSalla(); return; }
    eve({ tip: 'tahmin', s: G.yaz });
    G.yaz = ''; yazCiz();
  }
  $('tusTakimi').querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); Ses.baslat();
    const r = b.dataset.r;
    if (r === 'sil') rakamSil(); else if (r === 'ok') yazGonder(); else rakamBas(r);
  }));

  // ---------- Eşyalar ----------
  function envCiz() {
    if (!G) return;
    const l = G.envanter;
    // dürbün seçilmez (o sağ tık / Z ile kullanılır): seçim hep başka bir eşyada durur
    if (G.secili >= l.length || l[G.secili]?.[0] === 'durbun') { const j = l.findIndex(x => x[0] !== 'durbun'); G.secili = j >= 0 ? j : 0; }
    const kutu = [];
    for (let i = 0; i < 3; i++) {
      const e = l[i];
      if (!e) { kutu.push(`<div class="slot bos"></div>`); continue; }
      const D = ES[e[0]];
      const hak = e[0] === 'kamera' ? `<small>${e[1]}</small>` : e[0] === 'durbun' ? `<small>${Math.ceil(e[1])}s</small>` : '';
      const durbun = e[0] === 'durbun', secili = i === G.secili && !durbun;
      const tus = dokun ? '' : durbun ? '<span class="tusYazi">Sağ tık</span>' : secili ? '<span class="tusYazi">F</span>' : '';
      kutu.push(`<div class="slot ${secili ? 'secili' : ''} ${durbun ? 'durbunSlot' : ''}" data-i="${i}" title="${kacis(D.ad)}: ${kacis(D.aciklama)}">${D.em}${hak}${tus}</div>`);
    }
    $('envanter').innerHTML = kutu.join('');
    $('envanter').querySelectorAll('[data-i]').forEach(s => s.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      const i = +s.dataset.i;
      if (G.envanter[i]?.[0] === 'durbun') { G.durbunDokun = !G.durbunDokun; Ses.tik(); return; }   // dürbüne dokununca aç/kapa
      G.secili = i; Ses.tik(); envCiz();
    }));
    $('envanter').classList.toggle('gizli', !G.ben || !G.ayar.esya);
    const sec = l[G.secili];
    $('esyaBtn').classList.toggle('gizli2', !sec || sec[0] === 'durbun');
    $('esyaBtn').textContent = sec ? ES[sec[0]].em : '🎒';
    $('durbunBtn').classList.toggle('gizli2', !durbunVar());
  }
  const durbunVar = () => !!G?.envanter.some(e => e[0] === 'durbun');
  // R / fare tekeri: dürbünü atlayarak sıradaki eşyaya geç
  function esyaDegistir(yon) {
    if (!G) return;
    const l = G.envanter, n = l.length; if (!n) return;
    let i = G.secili;
    for (let k = 0; k < n; k++) { i = (i + yon + n) % n; if (l[i][0] !== 'durbun') break; }
    if (l[i][0] === 'durbun') return;
    G.secili = i; Ses.tik(); envCiz();
  }
  function esyaKullan(i = G?.secili) {
    if (!G || !G.ben || G.faz !== 'oyun') return;
    // sol tık / F dürbünü açmaz; dürbün sağ tık / Z ile
    if (G.envanter[i]?.[0] === 'durbun' && i === G.secili) { const j = G.envanter.findIndex(x => x[0] !== 'durbun'); if (j < 0) { akis('🔭 Dürbünü kullanmak için sağ tık / Z basılı tut.'); return; } i = G.secili = j; }
    const e = G.envanter[i]; if (!e) { if (G.ayar.esya) akis('🎒 Eşyan yok. Sarı ? kutulara yürü.'); return; }
    if (G.t < 0) { akis('⏳ Zil daha çalmadı!'); return; }
    const tur = e[0], D = ES[tur];
    if (D.at) {
      const p = G.ben, goz = O.basKonum(p), cp = Math.cos(kam.pitch);
      const f = [Math.cos(kam.yaw) * cp, Math.sin(kam.pitch), Math.sin(kam.yaw) * cp];
      const o = [goz.x + f[0] * 0.35, goz.y - 0.1, goz.z + f[2] * 0.35];
      const v = [f[0] * 12 + p.vx * 0.4, f[1] * 12 + 2.6, f[2] * 12 + p.vz * 0.4];
      // önce kendi listemizden düş: ev sahibinin cevabı (envanter) hemen gelebilir
      G.envanter.splice(i, 1); Ses.firlat(); Sahne.elAt?.(tur);
      eve({ tip: 'kullan', i, tur, o: o.map(r2), v: v.map(r2) });
    } else if (tur === 'tuzak') {
      G.envanter.splice(i, 1);
      akis('🪤 Tuzak kuruldu. Rakip basarsa 4 saniye donar!', 'iyi'); Ses.tikirti(); Sahne.elAt?.('tuzak');
      eve({ tip: 'kullan', i, tur });
    } else if (tur === 'kamera') {
      fotoCek();
      e[1]--; if (e[1] <= 0) G.envanter.splice(i, 1);
      eve({ tip: 'kullan', i, tur });
    } else if (tur === 'durbun') { G.durbunDokun = !G.durbunDokun; }
    envCiz();
  }
  function fotoCek() {
    Ses.deklansor();
    $('flasKatman').style.transition = 'none'; $('flasKatman').style.opacity = 0.6;
    requestAnimationFrame(() => { $('flasKatman').style.transition = 'opacity .4s'; $('flasKatman').style.opacity = 0; });
    const c = Sahne.fotoCek(durbunAktif() ? 12 : 30); Sahne.elFoto?.();
    const t = $('fotoTuval'); t.width = c.width; t.height = c.height; t.getContext('2d').drawImage(c, 0, 0);
    $('foto').classList.remove('gizli'); $('foto').style.animation = 'none'; void $('foto').offsetWidth; $('foto').style.animation = '';
    G.fotoBit = G.t + 7;
    G.foto = c;
  }
  $('foto').addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    if (!G?.foto) return;
    const t = $('fotoBuyukTuval'); t.width = G.foto.width; t.height = G.foto.height; t.getContext('2d').drawImage(G.foto, 0, 0);
    $('fotoBuyuk').classList.remove('gizli'); G.fotoBit = G.t + 7;
    if (document.pointerLockElement) document.exitPointerLock();
  });
  $('fotoBuyuk').addEventListener('pointerdown', () => $('fotoBuyuk').classList.add('gizli'));
  const durbunAktif = () => !!(G?.ben && durbunVar() && (G.durbunTut || G.durbunDokun) && G.t >= 0);

  // ---------- Mesajlar ----------
  function mesaj(m) {
    switch (m.tip) {
      case 'lobi':
        if (mod === 'ev' || mod === 'yerel') return;
        lobi = m.lobi; odadayim = true;
        if (m.surum !== SURUM) $('lobiDurum').textContent = `⚠️ Sürümün farklı (sen ${SURUM}, oda ${m.surum}). Sayfayı yenile.`;
        lobiCiz(); return;
      case 'lobiyeDon': oyunTemizle(); ekranGoster('lobi'); lobiCiz(); return;
      case 'basla': oyunKur(m); return;
    }
    if (!G) return;
    switch (m.tip) {
      case 'tur': turKur(m); break;
      case 'd': durumGeldi(m); break;
      case 'numara': {
        G.numara[m.no] = m.n;
        const c = G.govdeler.get(m.no); if (c) Sahne.numaraYaz(c.K, m.n);
        if (m.no === G.benNo) { numaramCiz(true); Ses.numaraDegisti(); akis(`🔄 Numaran değişti: ${m.n}. Seni ezberleyenler şaşıracak!`, 'iyi'); }
        break;
      }
      case 'tahmin': tahminSonucu(m); break;
      case 'oldu': oldu(m); break;
      case 'dogdu': dogdu(m); break;
      case 'kutu': {
        Sahne.kutuGoster(m.id, m.dolu);
        if (!m.dolu && m.no === G.benNo) {
          G.envanter.push([m.tur, m.hak]);
          Ses.kutuAl(); akis(`🎒 ${ES[m.tur].em} ${ES[m.tur].ad} aldın! ${ES[m.tur].aciklama}`, 'iyi');
          if (G.envanter.length === 1) G.secili = 0;
          envCiz();
        }
        break;
      }
      case 'envanter': if (m.no === G.benNo) { G.envanter = m.l.map(e => [e[0], e[1]]); envCiz(); } break;
      case 'atildi': {
        const u = { x: m.o[0], y: m.o[1], z: m.o[2], vx: m.v[0], vy: m.v[1], vz: m.v[2] };
        G.ucanlar.set(m.id, { tur: m.tur, u, t0: m.t0, simT: 0 });
        Sahne.atilanYap(m.id, m.tur);
        if (m.sahip !== G.benNo) Ses.firlat(sesGucu(u.x, u.y, u.z, 20));
        break;
      }
      case 'patladi': patladi(m); break;
      case 'tuzak': {
        const benim = m.sahip === G.benNo || arkadasMi(m.sahip);
        G.tuzaklar.set(m.id, m); Sahne.tuzakYap(m.id, m.x, m.y, m.z, benim);
        break;
      }
      case 'dondu': {
        G.tuzaklar.delete(m.id); Sahne.tuzakSil(m.id);
        const c = G.govdeler.get(m.no);
        Ses.tuzakKapan(c ? sesGucu(c.s.x, c.s.y, c.s.z, 25) : 0.5);
        if (m.no === G.benNo) { G.donmaBit = G.t + m.sure; Ses.dondun(); buyuk('🧊 TUZAĞA BASTIN!', `${m.sure} saniye kıpırdayamazsın. Yüzünü saklayamazsın!`, 2000); }
        else if (m.sahip === G.benNo) { akis(`🪤 ${ad(m.no)} tuzağına bastı! Dondu, hemen numarasına bak!`, 'iyi'); Ses.kutuAl(); }
        else akis(`🪤 ${ad(m.no)} bir tuzağa bastı`);
        break;
      }
      case 'foto': {
        if (m.no !== G.benNo) { const c = G.govdeler.get(m.no); if (c) { Sahne.etkiBaslat({ tur: 'foto', x: c.s.x + Math.cos(c.s.yaw) * 0.35, y: c.s.y + 1.6, z: c.s.z + Math.sin(c.s.yaw) * 0.35 }, G.t); Ses.deklansor(sesGucu(c.s.x, c.s.y, c.s.z, 18)); } }
        break;
      }
      case 'bayrak': bayrakOlay(m); break;
      case 'turSonu': turSonu(m); break;
      case 'cikti': {
        G.cikti.add(m.no); akis(`🚪 ${ad(m.no)} oyundan çıktı`, 'kotu');
        const c = G.govdeler.get(m.no); if (c) { Sahne.karakterSil(c.K); Sahne.scene.remove(c.et); Sahne.temizle(c.et); G.govdeler.delete(m.no); }
        puanCiz(); break;
      }
      case 'son': oyunSonu(m); break;
    }
  }
  function tahminSonucu(m) {
    if (m.no !== G.benNo) return;
    if (m.sonuc === 'yanlis') {
      G.yanlisKalan = m.kalan; yazSalla(); Ses.yanlis(); yazCiz();
      if (m.kalan > 0) { akis(`❌ ${m.s} kimsenin numarası değil! ${m.kalan} hakkın kaldı.`, 'kotu'); buyuk('❌ YANLIŞ!', `${m.kalan} hakkın kaldı`, 1100); }
    } else if (m.sonuc === 'takim') { Ses.takim(); akis(`🤝 ${m.s} takım arkadaşın ${ad(m.hedef)}! Ceza yok.`); buyuk('🤝 Takım arkadaşın!', ad(m.hedef), 1300); }
    else if (m.sonuc === 'kendi') { Ses.takim(); akis('🙃 Bu senin kendi numaran!'); }
    else if (m.sonuc === 'sersem') { yazSalla(); akis('💫 Sersemken yazamazsın!', 'kotu'); }
    else if (m.sonuc === 'erken') akis('⏳ Zil daha çalmadı!');
  }
  function oldu(m) {
    G.olu.add(m.no);
    if (m.puan) G.puan = m.puan;
    const c = G.govdeler.get(m.no);
    const ben = m.no === G.benNo, eleyenBen = m.katil === G.benNo;
    if (c) {
      // alnındaki numara silinir, olduğu yere çöker, defter yapraklarına karışıp kaybolur
      const s = c.s; c.et.visible = false; Object.assign(s, { hiz: 0, kos: false, geri: false, durbun: false, donmus: false }); c.dustu = !ben && Sahne.karakterDusur?.(c.K) ? 1.05 : 0; c.vy = 0; if (!c.dustu) c.K.g.visible = false;
      Sahne.etkiBaslat({ tur: 'eleme', x: s.x, y: s.y, z: s.z, renk: takimModu() ? TAKIM_HEX[takimOf(m.no)] : renkHex(G.oyuncular[m.no].renk) }, G.t);
    }
    const kurbanAd = ad(m.no);
    if (m.neden === 'elendi') akis(`🎯 ${ad(m.katil)} → ${kurbanAd} (${m.s})`, ben ? 'kotu' : eleyenBen ? 'iyi' : '');
    else if (m.neden === 'yanlis') akis(`❌ ${kurbanAd} 3 kez yanlış yazdı, elendi!`, ben ? 'kotu' : '');
    else if (m.neden === 'duvar') akis(`⚠️ ${kurbanAd} duvara sürtündü, elendi!`, ben ? 'kotu' : '');
    if (eleyenBen) {
      const e = $('yazilan'); e.classList.remove('sallan', 'dogru'); void e.offsetWidth; e.classList.add('dogru');
      Ses.dogru(); buyuk('🎯 ELEDİN!', `${kurbanAd} (${m.s}) · numaran değişiyor…`, 1700);
    } else if (!ben && c) Ses.olum(sesGucu(c.s.x, c.s.y, c.s.z));
    if (ben) {
      const yer = G.ben || (c && c.s) || { x: 0, y: 0, z: 0 };
      G.ben = null; G.yaz = ''; G.envanter = []; G.duvar = 0; G.durbunTut = G.durbunDokun = false;
      G.olum = { x: yer.x, y: yer.y, z: yer.z, katil: m.katil, dogusT: m.dogus ? G.t + m.dogus : null, neden: m.neden };
      Ses.elendin();
      const baslik = m.neden === 'elendi' ? '💀 ELENDİN!' : m.neden === 'yanlis' ? '❌ 3 YANLIŞ!' : m.neden === 'duvar' ? '⚠️ DUVARA SÜRTÜNDÜN!' : '💀 ELENDİN!';
      const alt = m.neden === 'elendi' ? `${ad(m.katil)} senin numaranı (${m.s}) yazdı` : m.neden === 'yanlis' ? 'Üç kez yanlış numara yazdın' : m.neden === 'duvar' ? 'Duvara yapışık durdun, sayaç doldu' : '';
      $('olumBaslik').textContent = baslik; $('olumAlt').textContent = alt;
      $('olumPanel').classList.remove('gizli');
      $('duvarUyari').classList.add('gizli'); $('durbunGoz').classList.add('gizli'); $('donmaKatman').classList.add('gizli');
      kontrolGoster(false); yazCiz(); envCiz();
      if (!m.dogus) setTimeout(() => { if (G && !G.ben && G.faz === 'oyun') { $('olumPanel').classList.add('gizli'); izlemeyeBasla(); } }, 2600);
    }
    puanCiz();
  }
  function dogdu(m) {
    G.olu.delete(m.no);
    G.numara[m.no] = m.n;
    const c = G.govdeler.get(m.no); if (!c) return;
    const [x, y, z, yaw] = m.p;
    Object.assign(c.s, { x, y, z, yaw, pitch: 0, egim: 0, hiz: 0, yerde: true, egik: false, kos: false, geri: false, durbun: false, donmus: false });
    c.iz.length = 0; c.saat = Akis.saat(); c.ts = -1e15; c.yuk = yukYeni(); c.dustu = 0; Sahne.karakterKaldir?.(c.K); c.K.g.visible = true;
    Sahne.numaraYaz(c.K, m.n);
    if (m.no === G.benNo) {
      G.ben = O.yeniGovde(x, y, z, yaw); G.goz = null; G.olum = null; G.izle = null; G.yanlisKalan = Motor.YANLIS_HAK; G.yaz = ''; G.envanter = []; G.duvar = 0;
      kam.yaw = yaw; kam.pitch = 0;
      $('olumPanel').classList.add('gizli'); $('izlePanel').classList.add('gizli');
      kontrolGoster(true); numaramCiz(true); yazCiz(); envCiz();
      buyuk('🔁 YENİDEN DOĞDUN', `Yeni numaran: ${m.n}`, 1600); Ses.basla();
    }
    puanCiz();
  }
  function patladi(m) {
    G.ucanlar.delete(m.id); Sahne.atilanSil(m.id);
    const k = sesGucu(m.x, m.y, m.z, 35);
    if (m.tur === 'sis' || m.tur === 'yavas' || m.tur === 'dikkat') {
      G.etkiler.push({ tur: m.tur, x: m.x, y: m.y, z: m.z, r: m.r, bit: m.bit });
      Sahne.etkiBaslat({ tur: m.tur, x: m.x, y: m.y, z: m.z, r: m.r, sure: m.bit - G.t }, G.t);
    }
    if (m.tur === 'sis') Ses.sis(k);
    else if (m.tur === 'yavas') Ses.yavas(k);
    else if (m.tur === 'dikkat') Ses.saatCal(Math.max(0.15, k), 8);
    else if (m.tur === 'flas') {
      Sahne.etkiBaslat({ tur: 'flas', x: m.x, y: m.y, z: m.z }, G.t); Ses.flas(k);
      // gözüm kamaştı mı? (bakış yönüne ve uzaklığa göre)
      if (G.ben) {
        const goz = O.basKonum(G.ben), d = Math.hypot(goz.x - m.x, goz.y - m.y, goz.z - m.z);
        if (d < 22 && O.gorusVar(m.x, m.y + 0.15, m.z, goz.x, goz.y, goz.z, sisListesi())) {
          const cp = Math.cos(kam.pitch), fx = Math.cos(kam.yaw) * cp, fy = Math.sin(kam.pitch), fz = Math.sin(kam.yaw) * cp;
          const nok = ((m.x - goz.x) * fx + (m.y - goz.y) * fy + (m.z - goz.z) * fz) / (d || 1);
          const bak = nok > 0 ? 0.35 + 0.65 * nok : 0.12;
          const sure = 3.8 * bak * (1 - d / 26);
          if (sure > 0.3) { G.korBit = G.t + sure; G.korSure = sure; }
        }
      }
    } else if (m.tur === 'sersem') {
      Sahne.etkiBaslat({ tur: 'sersem', x: m.x, y: m.y, z: m.z }, G.t); Ses.sersem(k);
      (m.l || []).forEach(([no, s]) => {
        if (no === G.benNo) { G.sersemBit = G.t + s; G.yaz = ''; Ses.cinla(s); yazCiz(); }
      });
    }
  }
  const sisListesi = () => G.etkiler.filter(e => e.tur === 'sis' && e.bit > G.t);
  function bayrakOlay(m) {
    const tk = m.takim, bizim = takimOf(G.benNo) === tk;
    if (m.olay === 'aldi') { akis(`🚩 ${ad(m.no)} ${TAKIM_EM[tk]} ${TAKIM_AD[tk]} bayrağı kaptı!`, bizim ? 'kotu' : 'iyi'); Ses.bayrak(); if (m.no === G.benNo) buyuk('🚩 BAYRAK SENDE!', 'Kendi üssüne götür!', 2000); }
    else if (m.olay === 'dustu') akis(`🏳️ ${TAKIM_AD[tk]} bayrak yere düştü!`);
    else if (m.olay === 'dondu') akis(`↩️ ${TAKIM_AD[tk]} bayrak üssüne döndü`);
    else if (m.olay === 'sayi') {
      if (m.puan) G.puan = m.puan;
      const kazTk = takimOf(m.no);
      akis(`🎉 ${ad(m.no)} bayrağı getirdi! ${TAKIM_EM[kazTk]} +1`, kazTk === takimOf(G.benNo) ? 'iyi' : 'kotu');
      buyuk(`${TAKIM_EM[kazTk]} BAYRAK GELDİ!`, `${ad(m.no)} sayı yaptı`, 1800); Ses.sayi(); puanCiz();
    }
  }
  function durumGeldi(m) {
    const fark = m.t - G.t;
    if (Math.abs(fark) > 0.3) G.t = m.t; else G.t += fark * 0.1;
    // her konum, ne zamana ait olduğuyla birlikte izine eklenir; ekrandaki yeri her karede bu izden okunur (akis.js)
    const simdi = performance.now(), B = 1 / 200;
    m.l.forEach(([no, x, y, z, yaw, pitch, anim, egim, yas]) => {
      if (no === G.benNo && G.ben) return;
      const c = G.govdeler.get(no), ts = m.ps - (yas || 0); if (!c || ts < c.ts + 4) return;      // aynı konum ikinci kez geldi
      if (ts - c.ts > 700) c.saat = Akis.saat();      // uzun ara (sekmesi kapalıydı): bekletmeden devam
      c.ts = ts; Akis.geldi(c.saat, ts, simdi); Akis.ekle(c.iz, ts, x * B, z * B, y * B, yaw * B, (anim & 3) === 3 ? 1 : 0, [pitch * B, anim, egim * B]);
    });
    if (m.b) G.bayrakDurum = m.b;
  }
  function turSonu(m) {
    G.faz = 'turArasi'; if (m.puan) G.puan = m.puan;
    if (document.pointerLockElement) document.exitPointerLock();
    const kaz = m.kazanan;
    $('turSonuBaslik').textContent = kaz === null || kaz === undefined ? '⏰ SÜRE BİTTİ' : kaz === G.benNo ? '👑 TURU KAZANDIN!' : `👑 ${ad(kaz)} KAZANDI`;
    $('turSonuAlt').textContent = kaz === null || kaz === undefined ? 'Kimse son kalan olamadı, bu tur berabere.' : `${ad(kaz)} ayakta kalan son öğrenci oldu (+3).`;
    tabloDoldur($('turTablo'));
    $('turSonuBekle').textContent = m.son ? 'Oyun bitiyor…' : 'Sonraki tur birazdan… Yeni numaralar dağıtılıyor!';
    ekranGoster('turSonu');
    if (kaz === G.benNo) Ses.kazandi(); else Ses.zil();
    puanCiz();
  }
  function tabloDoldur(el) {
    const P = G.puan, sk = G.ayar.mod === 'sonkalan';
    const sira = G.oyuncular.map(p => p.no).sort((a, b) => (sk ? (P.g[b] - P.g[a]) * 100 : 0) + (P.p[b] - P.p[a]));
    el.innerHTML = `<tr><th>Öğrenci</th>${sk ? '<th>👑</th>' : ''}<th>🎯</th><th>💀</th><th>Puan</th></tr>` + sira.map(no => {
      const p = G.oyuncular[no];
      return `<tr class="${no === G.benNo ? 'ben' : ''} ${G.cikti.has(no) ? 'cikti' : ''}"><td class="ad" style="--r:${takimModu() ? TAKIM_HEX[p.takim] : renkHex(p.renk)}">${p.bot ? '🤖 ' : ''}${kacis(p.ad)}</td>${sk ? `<td>${P.g[no] || 0}</td>` : ''}<td>${P.e[no] || 0}</td><td>${P.o[no] || 0}</td><td><b>${P.p[no] || 0}</b></td></tr>`;
    }).join('');
  }
  function oyunSonu(m) {
    G.bitti = true; G.faz = 'son'; if (m.puan) G.puan = m.puan;
    if (document.pointerLockElement) document.exitPointerLock();
    tabloGoster(false);
    let baslik, alt = '', kazandim;
    if (takimModu() && m.kazananTakim !== null) {
      if (m.kazananTakim < 0) { baslik = '🤝 BERABERE!'; kazandim = false; }
      else { kazandim = takimOf(G.benNo) === m.kazananTakim; baslik = `${TAKIM_EM[m.kazananTakim]} ${TAKIM_AD[m.kazananTakim].toLocaleUpperCase('tr')} TAKIM KAZANDI!`; }
      alt = `🔴 ${G.puan.tk[0]} — ${G.puan.tk[1]} 🔵`;
    } else {
      const ilk = m.sira[0]; kazandim = ilk === G.benNo;
      baslik = kazandim ? '🏆 KAZANDIN!' : `🏆 ${ad(ilk).toLocaleUpperCase('tr')} KAZANDI!`;
      alt = `${MOD_AD[G.ayar.mod]} bitti.`;
    }
    $('sonucBaslik').textContent = baslik; $('sonucAlt').textContent = alt;
    tabloDoldur($('sonucTablo'));
    $('tekrarBtn').classList.toggle('gizli', !yonetici());
    $('lobiyeBtn').classList.toggle('gizli', mod === 'misafir');
    $('sonucBekle').classList.toggle('gizli', yonetici());
    ekranGoster('sonuc');
    if (kazandim) Ses.kazandi(); else Ses.kaybetti();
  }

  // ---------- Klavye / fare / dokunmatik ----------
  const tus = new Set();
  let ziplaBas = false, egilDokun = false, egimDokun = 0;
  const joy = { x: 0, y: 0, id: null };
  addEventListener('keydown', e => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab', 'backspace'].includes(k) && G) e.preventDefault();
    if (e.ctrlKey && G && G.faz === 'oyun') e.preventDefault();
    if (G && /^[0-9]$/.test(e.key) && !e.repeat) { rakamBas(e.key); return; }
    if (!e.repeat) {
      if (k === 'enter' && G) yazGonder();
      if (k === 'backspace' && G) rakamSil();
      if (k === ' ') ziplaBas = true;
      if (k === 'f' && G?.ben) esyaKullan();
      if (k === 'r' && G?.ben) esyaDegistir(1);
      if (k === 'tab' && G) tabloGoster(true);
      if (k === 'm') mikDegistir();
      if (G?.izle && !G.ben) { if (k === 'q') izleDegistir(-1); else if (k === 'e') izleDegistir(1); }
    }
    tus.add(k);
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); tus.delete(k); if (k === 'tab' && G) tabloGoster(false); });
  addEventListener('blur', () => { tus.clear(); joy.x = joy.y = 0; egilDokun = false; egimDokun = 0; if (G) { G.durbunTut = false; tabloGoster(false); } });
  const kanvas = $('sahne');
  let surukle = null;
  const oyunda = () => G && G.faz === 'oyun' && !$('hud').classList.contains('gizli');
  kanvas.addEventListener('pointerdown', e => {
    Ses.baslat();
    if (!oyunda()) return;
    if (e.pointerType === 'mouse') {
      if (e.button === 2) { if (G) G.durbunTut = true; }
      if (document.pointerLockElement === kanvas) { if (e.button === 0) esyaKullan(); return; }
      try { kanvas.requestPointerLock?.(); } catch (x) { }
    }
    surukle = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { kanvas.setPointerCapture(e.pointerId); } catch (x) { }
  });
  addEventListener('mouseup', e => { if (e.button === 2 && G) G.durbunTut = false; });
  kanvas.addEventListener('pointermove', e => {
    if (document.pointerLockElement === kanvas) return;
    if (!surukle || surukle.id !== e.pointerId) return;
    kameraCevir(e.clientX - surukle.x, e.clientY - surukle.y, e.pointerType === 'touch' ? 1.4 : 1);
    surukle.x = e.clientX; surukle.y = e.clientY;
  });
  const birak = e => { if (surukle && surukle.id === e.pointerId) surukle = null; };
  kanvas.addEventListener('pointerup', birak); kanvas.addEventListener('pointercancel', birak);
  addEventListener('contextmenu', e => { if (G) e.preventDefault(); });
  document.addEventListener('mousemove', e => { if (document.pointerLockElement === kanvas && oyunda()) kameraCevir(e.movementX, e.movementY, 0.85); });
  document.addEventListener('pointerlockchange', () => ipucuCiz());
  kanvas.addEventListener('wheel', e => { if (G?.ben) { e.preventDefault(); esyaDegistir(e.deltaY > 0 ? 1 : -1); } }, { passive: false });
  function kameraCevir(dx, dy, k = 1) {
    if (durbunAktif()) k *= 0.3;
    if (G && G.t < G.sersemBit) { dx += (Math.random() - 0.5) * 6; dy += (Math.random() - 0.5) * 6; }
    kam.yaw += dx * 0.0042 * k;
    kam.pitch = Math.max(-1.45, Math.min(1.45, kam.pitch - dy * 0.0038 * k));
  }
  // joystick
  const J = $('joystick'), JT = $('joyTop');
  J.addEventListener('pointerdown', e => { e.preventDefault(); Ses.baslat(); joy.id = e.pointerId; try { J.setPointerCapture(e.pointerId); } catch (x) { } joyAyarla(e); });
  J.addEventListener('pointermove', e => { if (joy.id === e.pointerId) joyAyarla(e); });
  const joyBirak = e => { if (joy.id !== e.pointerId) return; joy.id = null; joy.x = joy.y = 0; JT.style.transform = ''; };
  J.addEventListener('pointerup', joyBirak); J.addEventListener('pointercancel', joyBirak); J.addEventListener('lostpointercapture', joyBirak);
  function joyAyarla(e) {
    const r = J.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    joy.x = dx; joy.y = dy; JT.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  }
  const basiliTut = (el, bas, birak2) => {
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Ses.baslat(); el.classList.add('basili'); try { el.setPointerCapture(e.pointerId); } catch (x) { } bas(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, () => { el.classList.remove('basili'); birak2?.(); }));
  };
  basiliTut($('ziplaBtn'), () => { ziplaBas = true; });
  // telefonda eğilme: dokununca açılır/kapanır
  $('egilBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); egilDokun = !egilDokun; $('egilBtn').classList.toggle('basili', egilDokun); });
  basiliTut($('solEgBtn'), () => { egimDokun = -1; }, () => { if (egimDokun < 0) egimDokun = 0; });
  basiliTut($('sagEgBtn'), () => { egimDokun = 1; }, () => { if (egimDokun > 0) egimDokun = 0; });
  $('esyaBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); esyaKullan(); });
  $('durbunBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (G) { G.durbunDokun = !G.durbunDokun; $('durbunBtn').classList.toggle('basili', G.durbunDokun); } });
  function kontrolGoster(v) {
    document.querySelectorAll('.kontrol').forEach(e => e.classList.toggle('gizli2', !v));
    if (!v) { egilDokun = false; $('egilBtn').classList.remove('basili'); }
    $('nisangah').classList.toggle('gizli', !v);
  }
  kontrolGoster(false);
  function girdiAl() {
    const v = k => tus.has(k);
    let ileri = (v('w') || v('arrowup') ? 1 : 0) - (v('s') || v('arrowdown') ? 1 : 0);
    let yan = (v('d') || v('arrowright') ? 1 : 0) - (v('a') || v('arrowleft') ? 1 : 0);
    if (joy.id !== null) { ileri = -joy.y; yan = joy.x; }
    const egim = egimDokun || ((v('e') ? 1 : 0) - (v('q') ? 1 : 0));
    return { ileri, yan, zipla: ziplaBas || v(' '), egil: v('control') || v('c') || egilDokun, kos: v('shift') || (joy.id !== null && Math.hypot(joy.x, joy.y) > 0.95), yaw: kam.yaw, pitch: kam.pitch, egim };
  }
  function ipucuCiz() {
    if (!G || dokun) { $('ipucu').textContent = ''; return; }
    if (!G.ben) { $('ipucu').textContent = G.izle ? '◀ ▶ (Q / E): başka öğrenciyi izle · fareyle sürükle: döndür' : ''; return; }
    const kilit = document.pointerLockElement === kanvas;
    $('ipucu').textContent = `Rakam + Enter: numara yaz · WASD · Shift koş · C eğil · Q/E yana eğil · F / sol tık: eşya · R: eşya değiştir · sağ tık / Z: dürbün · Tab: tablo · ${kilit ? 'Esc: fareyi bırak' : 'Sahneye tıkla: fareyle bak'}`;
  }

  // ---------- Kendi öğrencim ----------
  function hizKat(p) {
    let k = 1;
    for (const e of G.etkiler) if (e.tur === 'yavas' && e.bit > G.t && Math.hypot(p.x - e.x, p.z - e.z) < e.r && Math.abs(p.y - e.y) < 1.5) k = 0.35;
    if (G.bayrakDurum && G.bayrakDurum.some(b => b[4] === G.benNo)) k *= 0.9;
    if (durbunAktif()) k *= 0.5;
    if (G.t < G.sersemBit) k *= 0.6;
    if (G.t < G.donmaBit) k = 0;
    return k;
  }
  function benimKare(dt) {
    const p = G.ben;
    const g = girdiAl();
    ziplaBas = false;
    g.hizKat = hizKat(p);
    if (G.t < G.donmaBit) { g.zipla = false; g.egim = 0; }
    if (G.t < G.sersemBit) { g.yan += Math.sin(G.t * 6) * 0.4; }
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let i = 0; i < n; i++) {
      const ol = O.adim(p, g, h);
      ol.forEach(o => { if (o.tip === 'zipla') Ses.zipla(); else if (o.tip === 'indi') { Ses.indi(o.guc); G.inisV -= Math.min(1.1, o.guc * 0.11); } });
      g.zipla = false;
    }
    // duvara sürtünme / yüz saklama sayacı
    const dd = G.t > 0 && G.t >= G.donmaBit ? O.duvarDurumu(p) : null;
    if (dd) { G.duvar = Math.min(1, G.duvar + dt / 3.5); G.duvarUyariT = (G.duvarUyariT || 0) - dt; if (G.duvarUyariT <= 0) { G.duvarUyariT = 0.45 - G.duvar * 0.3; Ses.uyari(); } }
    else G.duvar = Math.max(0, G.duvar - dt / 2);
    if (G.duvar >= 1 && !G.duvarGitti) { G.duvarGitti = true; eve({ tip: 'oldum', neden: 'duvar' }); }
    if (G.duvar < 0.5) G.duvarGitti = false;
    const goster = G.duvar > 0.04;
    $('duvarUyari').classList.toggle('gizli', !goster);
    if (goster) $('duvarCubuk').style.width = (G.duvar * 100).toFixed(0) + '%';
    // dürbün pili
    if (durbunAktif()) {
      const e = G.envanter.find(x => x[0] === 'durbun');
      e[1] -= dt;
      if (e[1] <= 0) { const i = G.envanter.indexOf(e); eve({ tip: 'kullan', i, tur: 'durbun' }); G.envanter.splice(i, 1); G.durbunDokun = false; akis('🔭 Dürbünün pili bitti.'); envCiz(); }
      G.pilT = (G.pilT || 0) - dt; if (G.pilT <= 0) { G.pilT = 0.5; envCiz(); }
    }
    // konum gönder (saniyede 15; zamanıyla birlikte)
    const hiz = Math.hypot(p.vx, p.vz);
    if (G.t - G.sonGonder > 1 / 15 - dt / 2 || G.t < G.sonGonder) {
      G.sonGonder = G.t;
      const geri = (g.ileri < -0.3) ? 8 : 0;
      const anim = (p.yerde ? 1 : 0) | (hiz > 0.6 ? 2 : 0) | (p.egik ? 4 : 0) | geri | (durbunAktif() ? 16 : 0) | (G.t < G.donmaBit ? 32 : 0) | (hiz > 4.5 ? 64 : 0);
      eve({ tip: 'ben', t: Math.round(kareAn), d: [r3(p.x), r3(p.y), r3(p.z), r3(p.yaw), r3(p.pitch), anim, r3(p.egim), r2(p.vx), r2(p.vz)] });
    }
  }

  // ---------- Ölünce: izleme ----------
  function izlemeyeBasla() {
    if (!G || G.faz !== 'oyun' || G.ben) return;
    G.izle = { no: null };
    $('izlePanel').classList.remove('gizli');
    izleDegistir(0);
    ipucuCiz();
  }
  function izleAdaylari() { return [...G.govdeler.keys()].filter(no => no !== G.benNo && !G.olu.has(no)); }
  function izleDegistir(yon) {
    if (!G?.izle) return;
    const l = izleAdaylari(); if (!l.length) return;
    let i = l.indexOf(G.izle.no);
    i = i < 0 ? 0 : (i + yon + l.length) % l.length;
    G.izle.no = l[i];
    $('izleAd').textContent = `👀 ${ad(G.izle.no)}`;
  }
  $('izleOnceBtn').onclick = () => izleDegistir(-1);
  $('izleSonraBtn').onclick = () => izleDegistir(1);

  // ---------- Sesli sohbet: yakındakini daha çok duy ----------
  function sesSeviyeleri() {
    if (!G || mod === 'yerel' || !Ag.sesAcik) return;
    const benCanli = !!G.ben, c0 = Sahne.camera.position;
    G.oyuncular.forEach(p => {
      if (p.bot || p.no === G.benNo) return;
      let v;
      const oCanli = !G.olu.has(p.no);
      if (benCanli && !oCanli) v = 0;                         // ölüler yaşayanlara numara söyleyemesin
      else if (!benCanli) v = 1;
      else if (arkadasMi(p.no)) v = 1;
      else { const c = G.govdeler.get(p.no); if (!c) v = 0; else { const d = Math.hypot(c.s.x - c0.x, c.s.z - c0.z), dy = Math.abs(c.s.y - c0.y); v = Math.max(0, Math.min(1, 1.2 - d / 22)) * (dy > 2.5 ? 0.4 : 1); } }
      Ag.seviyeAyarla(p.id, v);
    });
  }

  // ---------- Ana döngü ----------
  const DUR = {};
  let son = performance.now(), kareAn = son, elleSur = 0, menuT = 0, ipucuT = 0, hudT = 0, sesT = 0;
  function kare(dt) {
    if (G && G.faz !== 'son') {
      G.t += dt;
      const t = G.t;
      // geri sayım
      if (G.faz === 'oyun' && t < 0.9) {
        const n = Math.ceil(-t);
        if (n !== G.sonGeriSayi) { G.sonGeriSayi = n; if (n > 0 && n <= 3) { buyuk(String(n), n === 3 ? 'Numaraları ezberlemeye hazır ol!' : '', 900); Ses.geriSayim(); } else if (n <= 0) { buyuk('🔔 ZİL ÇALDI!', 'Numaraları yaz!', 900); Ses.zil(); } }
      }
      if (G.ben && G.faz === 'oyun') benimKare(dt);
      if (Sahne.hazir && G.gercekTur !== G.tur) { G.gercekTur = G.tur; gercekGovdeler(); }
      // diğer öğrenciler
      const kp = Sahne.camera.position;
      G.govdeler.forEach((c, no) => {
        const s = c.s;
        if (G.olu.has(no)) {
          c.et.visible = false;
          if (c.dustu > 0 && (c.dustu -= dt) > 0) { if (!s.yerde) { const yer = O.zeminY(s.x, s.z, s.y + 0.3); c.vy -= 20 * dt; s.y += c.vy * dt; if (s.y <= yer) { s.y = yer; s.yerde = true; } } Sahne.karakterGuncelle(c.K, s, dt); return; }
          if (c.dustu < 0) { c.dustu = 0; Sahne.toz?.(s.x, s.y + 0.35, s.z); } c.K.g.visible = false; return;
        }
        let donmus = false, durbun = false, geri = false, kos = false;
        if (no === G.benNo && G.ben) {
          const p = G.ben;
          Object.assign(s, { x: p.x, y: yukseklik(c.yuk, p.x, p.y, p.z, p.yerde, dt), z: p.z, yaw: p.yaw, pitch: p.pitch, hiz: Math.hypot(p.vx, p.vz), yerde: p.yerde, egik: p.egik, egim: p.egim }); kos = s.hiz > 4.5; donmus = G.t < G.donmaBit;
        } else if (Akis.bak(c.iz, Akis.an(c.saat, kareAn, dt * 1000), DUR)) {
          const [bas, a, yat] = DUR.n, k = 1 - Math.exp(-dt * 14);
          s.x = DUR.x; s.z = DUR.z; s.yaw = DUR.yaw; s.pitch += (bas - s.pitch) * k; s.egim += (yat - s.egim) * k;
          s.hiz = a & 2 ? (a & 64 ? 5.4 : a & 4 ? 1.7 : 3.6) : 0; s.yerde = !!(a & 1); s.egik = !!(a & 4);
          geri = !!(a & 8); durbun = !!(a & 16); donmus = !!(a & 32); kos = !!(a & 64);
          s.y = yukseklik(c.yuk, DUR.x, DUR.y, DUR.z, s.yerde, dt);
        }
        s.geri = geri; s.durbun = durbun; s.donmus = donmus; s.kos = kos;
        Sahne.karakterGuncelle(c.K, s, dt);
        const kendim = no === G.benNo && G.ben;
        c.K.g.visible = !kendim;
        // isim etiketi: takım arkadaşı her zaman, diğerleri yakındaysa
        const d = Math.hypot(s.x - kp.x, s.z - kp.z);
        c.et.visible = !kendim && (arkadasMi(no) || d < 11 || !G.ben);
        const ek = durbunAktif() ? 0.36 : 1; c.et.scale.set(1.2 * ek, 0.3 * ek, 1);      // dürbünde isim, yüzün önüne geçecek kadar büyümesin
        c.et.position.set(s.x, s.y + (s.egik ? 1.55 : 2.15) - (1 - ek) * 0.13, s.z);
        // sırttaki bayrak
        const tasidigi = G.bayrakDurum ? G.bayrakDurum.findIndex(b => b[4] === no) : -1;
        if (c.bayrak !== tasidigi) { c.bayrak = tasidigi; Sahne.sirtBayrakAyarla(c.K, tasidigi >= 0 ? tasidigi : null); }
      });
      // bayraklar (direk)
      if (G.bayrakDurum) G.bayrakDurum.forEach((b, tk) => Sahne.bayrakKonum(tk, b[1], b[2], b[3], b[4] < 0));
      // havadaki eşyalar (herkes aynı hesabı yapar)
      G.ucanlar.forEach((a, id) => {
        const gecen = Math.max(0, G.t - a.t0), fitil = ES[a.tur].fitil;
        while (a.simT + O.UCUS_DT <= Math.min(gecen, fitil)) { O.ucusAdim(a.u); a.simT += O.UCUS_DT; }
        Sahne.atilanKonum(id, a.u.x, a.u.y, a.u.z, gecen);
      });
      G.etkiler = G.etkiler.filter(e => e.bit > G.t);
      // kamera
      kameraKare(dt);
      // ekran
      hudT -= dt;
      if (hudT <= 0 && G.faz === 'oyun') { hudT = 0.12; hudCiz(); }
      ipucuT -= dt; if (ipucuT <= 0) { ipucuT = 0.6; ipucuCiz(); }
      sesT -= dt; if (sesT <= 0) { sesT = 0.4; sesSeviyeleri(); }
    } else if (!G) {
      menuT += dt;
      Sahne.menuKamera(menuT);
    }
    // ekrandaki kendi ellerim
    { const b = G && G.faz !== 'son' ? G.ben : null, e = b && G.envanter[G.secili], h = b ? Math.hypot(b.vx, b.vz) : 0; Sahne.elDurumu?.(b ? { hiz: h, kos: h > 4.5, egik: b.egik, yerde: b.yerde, esya: e && e[0] !== 'durbun' ? e[0] : null, donmus: G.t < G.donmaBit, yaziyor: G.yaz.length > 0, yazi: G.yaz, faz: G.adimFaz } : null); }
    Sahne.ciz(dt, G ? G.t : menuT);
  }
  function kameraKare(dt) {
    const t = G.t;
    if (G.ben) {
      const p = G.ben, goz = O.basKonum(p);
      const sersem = t < G.sersemBit;
      const roll = -p.egim * 0.13 + (sersem ? Math.sin(t * 3.1) * 0.12 : 0);
      const yawS = kam.yaw + (sersem ? Math.sin(t * 2.3) * 0.08 : 0);
      // göz: basamakta akar, çömelince ve yere inince yumuşak iner; adımla birlikte belli belirsiz oynar (yalnız çizim)
      const B = G.govdeler.get(G.benNo), boy = goz.y - p.y; G.goz = G.goz === null ? boy : G.goz + (boy - G.goz) * (1 - Math.exp(-dt / 0.072));
      G.inisV += (-G.inis * 190 - G.inisV * 21) * dt; G.inis = Math.max(-0.09, G.inis + G.inisV * dt);
      const A = B && Sahne.adimHali?.(B.K), g = A && !durbunAktif() ? A.guc : 0, f = A ? A.faz * 2 * Math.PI : 0, yan = g * (0.0045 + 0.002 * (A?.kos || 0)) * Math.sin(f); if (A) G.adimFaz = A.faz;
      const y = (B ? B.s.y : p.y) + G.goz + G.inis + g * (0.0070 + 0.0065 * (A?.kos || 0)) * Math.sin(2 * f - 1.3);
      Sahne.kameraFP(goz.x - Math.sin(yawS) * yan, y, goz.z + Math.cos(yawS) * yan, yawS, kam.pitch + (sersem ? Math.sin(t * 1.7) * 0.06 : 0), roll, durbunAktif() ? 16 : 72);
    } else if (G.olum && G.olum.dogusT !== null) {
      // öldüğün yerden, seni eleyene bak
      const o = G.olum, k = G.govdeler.get(o.katil);
      let yaw = kam.yaw, pitch = -0.1;
      if (k && !G.olu.has(o.katil)) { yaw = Math.atan2(k.s.z - o.z, k.s.x - o.x); pitch = Math.atan2(k.s.y + 1.5 - (o.y + 1.2), Math.hypot(k.s.x - o.x, k.s.z - o.z)); }
      Sahne.kameraFP(o.x, o.y + 1.2, o.z, yaw, pitch, 0.25, 60);
    } else if (G.izle) {
      let c = G.govdeler.get(G.izle.no);
      if (!c || G.olu.has(G.izle.no)) { izleDegistir(0); c = G.govdeler.get(G.izle.no); }
      if (c) Sahne.kameraTakip(c.s, kam.yaw, Math.max(-0.3, Math.min(0.9, -kam.pitch + 0.25)), 3.4);
    } else if (G.olum) Sahne.kameraFP(G.olum.x, G.olum.y + 1.2, G.olum.z, kam.yaw, kam.pitch, 0, 72);
  }
  function hudCiz() {
    const t = G.t;
    const kalan = Math.max(0, G.sure - Math.max(0, t));
    $('sayac').textContent = t < 0 ? `⏳ ${Math.ceil(-t)}` : `${Math.floor(kalan / 60)}:${String(Math.floor(kalan % 60)).padStart(2, '0')}`;
    $('sayac').classList.toggle('az', t >= 0 && kalan < 20);
    // etki katmanları
    const kor = Math.max(0, G.korBit - t);
    $('flasKatman').style.transition = 'none';
    if (kor > 0) $('flasKatman').style.opacity = Math.min(1, Math.pow(kor / Math.min(1.2, G.korSure), 0.6)).toFixed(2);
    else if (+$('flasKatman').style.opacity > 0 && t > (G.fotoBit || 0) - 6.5) $('flasKatman').style.opacity = 0;
    const sersem = t < G.sersemBit;
    document.body.classList.toggle('sersem', sersem && !!G.ben);
    $('sersemYazi').classList.toggle('gizli', !(sersem && G.ben));
    $('donmaKatman').classList.toggle('gizli', !(t < G.donmaBit && G.ben));
    const db = durbunAktif();
    $('durbunGoz').classList.toggle('gizli', !db);
    const dbe = G.envanter.find(x => x[0] === 'durbun');
    $('durbunPil').classList.toggle('gizli', !db);
    if (db && dbe) $('durbunPil').textContent = `🔭 Pil: ${Math.ceil(dbe[1])} sn`;
    $('durbunBtn').classList.toggle('basili', !!G.durbunDokun);
    if (G.fotoBit && t > G.fotoBit && $('fotoBuyuk').classList.contains('gizli')) { $('foto').classList.add('gizli'); G.fotoBit = 0; }
    yazCiz();
    // ölüm paneli: yeniden doğma sayacı
    if (G.olum && G.olum.dogusT !== null && !G.ben) {
      const k = Math.max(0, G.olum.dogusT - t);
      const neden = G.olum.neden === 'elendi' ? `${ad(G.olum.katil)} seni eledi` : G.olum.neden === 'yanlis' ? 'Üç kez yanlış yazdın' : G.olum.neden === 'duvar' ? 'Duvara sürtündün' : '';
      $('olumAlt').textContent = `${neden} · ${Math.ceil(k)} sn sonra yeniden doğacaksın`;
    }
    // bayrak bilgisi
    if (G.bayrakDurum && G.ben) {
      const benimTk = takimOf(G.benNo);
      const tasiyorum = G.bayrakDurum.some(b => b[4] === G.benNo);
      const bizimki = G.bayrakDurum[benimTk];
      let y = '';
      if (tasiyorum) y = `🚩 Bayrak sende! ${benimTk === 0 ? 'Batıdaki 🔴 üsse (sol bahçe)' : 'Doğudaki 🔵 üsse (sağ bahçe)'} götür${bizimki[0] !== 0 ? ' — ama önce kendi bayrağınız geri gelmeli!' : ''}`;
      else if (bizimki[0] === 2) y = `⚠️ Bayrağınızı ${ad(bizimki[4])} kaçırıyor! Numarasını yaz!`;
      else if (bizimki[0] === 1) y = '🏳️ Bayrağınız yerde! Üstüne yürüyüp geri gönder.';
      $('bayrakYazi').classList.toggle('gizli', !y); $('bayrakYazi').textContent = y;
      $('bayrakYazi').style.setProperty('--b', TAKIM_HEX[benimTk]);
    } else $('bayrakYazi').classList.add('gizli');
  }
  function dongu(simdi) {
    const dt = Math.min(0.05, Math.max(0, (simdi - son) / 1000)); son = kareAn = simdi;
    if (!elleSur || simdi - elleSur > 500) { elleSur = 0; kare(dt); }
    requestAnimationFrame(dongu);
  }
  requestAnimationFrame(dongu);

  // Test kapısı: önizleme gizliyken kareyi elle ilerletmek ve durumu okumak için
  // (gorunenler: ekranda yüzü görünen rakiplerin numaraları — botlarla otomatik deneme için)
  function gorunenler() {
    if (!G?.ben) return [];
    const goz = O.basKonum(G.ben), l = [];
    G.govdeler.forEach((c, no) => {
      if (no === G.benNo || G.olu.has(no)) return;
      const hy = c.s.y + (c.s.egik ? O.EGIK_GOZ : O.GOZ) + 0.1, d = Math.hypot(c.s.x - goz.x, hy - goz.y, c.s.z - goz.z);
      const yon = Math.atan2(c.s.z - goz.z, c.s.x - goz.x);
      let f = yon - kam.yaw; while (f > Math.PI) f -= 2 * Math.PI; while (f < -Math.PI) f += 2 * Math.PI;
      let y2 = Math.atan2(goz.z - c.s.z, goz.x - c.s.x) - c.s.yaw; while (y2 > Math.PI) y2 -= 2 * Math.PI; while (y2 < -Math.PI) y2 += 2 * Math.PI;
      if (Math.abs(f) < 0.6 && Math.abs(y2) < 1.0 && d < 12 && O.gorusVar(goz.x, goz.y, goz.z, c.s.x, hy, c.s.z, sisListesi())) l.push({ no, n: G.numara[no], d: +d.toFixed(1), arkadas: arkadasMi(no) });
    });
    return l;
  }
  return {
    kare(ms = 16, n = 1) { elleSur = performance.now(); for (let i = 0; i < n; i++) { kareAn = performance.now(); kare(ms / 1000); } return Oyun.durum(); },
    serbest() { elleSur = 0; },
    durum() { return G ? { faz: G.faz, tur: G.tur, t: +G.t.toFixed(2), benNo: G.benNo, numara: G.numara[G.benNo], yanlisKalan: G.yanlisKalan, puan: G.puan, ben: G.ben && { x: +G.ben.x.toFixed(1), y: +G.ben.y.toFixed(1), z: +G.ben.z.toFixed(1) }, olu: [...G.olu], envanter: G.envanter, duvar: +G.duvar.toFixed(2) } : { mod }; },
    tusBas(k, v = true) { if (v) tus.add(k); else tus.delete(k); },
    yaz(s) { for (const r of String(s)) rakamBas(r); yazGonder(); },
    gorunenler, esyaKullan, kam, get G() { return G; },
  };
})();
