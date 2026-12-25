// Gerçek oyunu sessizce denemek için (sayfaya konsoldan yüklenir, oyunun parçası değil)
//   localhost:8788/?grafik=yuksek  →  (0,eval)(await (await fetch('araclar/deneme-oyun.js',{cache:'reload'})).text())
//   await basla({mod:'herkes'}, 9)   await oyna(5)   await cek('ad', [null, [x,y,z,yaw,pitch,fov], …], sütun)
{ const K = window.AudioContext || window.webkitAudioContext; if (K && !K.susturuldu) { K.susturuldu = 1; const eski = K.prototype.createGain; Object.defineProperty(K.prototype, 'destination', { get() { return this._sus ??= (() => { const g = eski.call(this); g.gain.value = 0; return g; })(); } }); } HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; }
var HATA = window.HATA ??= []; if (!window.hataKur) { window.hataKur = 1; addEventListener('error', e => HATA.push(String(e.message) + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', e => HATA.push('SOZ ' + (e.reason?.stack || e.reason))); for (const ad of ['error', 'warn']) { const e = console[ad]; console[ad] = (...a) => { HATA.push(ad + ': ' + a.map(q => q?.stack || String(q)).join(' ').slice(0, 700)); e(...a); }; } }
// sekme arkadayken de tam hızda çalışan saat
var tikAt = window.tikAt ??= (() => { const W = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 8);']))), L = new Set(); W.onmessage = () => L.forEach(f => f()); return L; })();
var bekle = ms => new Promise(r => { const t = performance.now() + ms, f = () => { if (performance.now() >= t) { tikAt.delete(f); r(); } }; tikAt.add(f); });
var yazma = ad => { try { localStorage.setItem = () => { }; } catch (e) { } Storage.prototype.setItem = () => { }; };      // deneme kullanıcının ayarlarını değiştirmesin
yazma();
var basla = async (ayar = {}, bot = 5, ad = 'Deneme') => {
  document.getElementById('adim').value = ad; if (!Oyun.G) document.getElementById('botlaBtn').click(); await bekle(60);
  const say = () => document.querySelectorAll('#lobiListe li').length - 1; for (let i = 0; i < 12 && say() < bot; i++) document.getElementById('botEkleBtn').click(); for (let i = 0; i < 12 && say() > bot; i++) document.querySelector('#lobiListe li:last-child button')?.click();
  const S = { mod: 'secMod', sure: 'secSure', botZorluk: 'secZorluk', esya: 'secEsya', turSayi: 'secTur' }; for (const k in ayar) document.querySelector(`#${S[k]} [data-v="${ayar[k] === true ? 1 : ayar[k] === false ? 0 : ayar[k]}"]`)?.click();
  document.getElementById('baslaBtn').click(); await bekle(80); return JSON.stringify(Oyun.durum()).slice(0, 200);
};
// gerçek zamanda oynat; her: her karede çağrılır (kare no, sn); ciz=false: çizmeden (hızlı)
var olcum = { kare: [], ciz: [] };
var oyna = async (sn = 1, her = null, ciz = true) => {
  const eski = Sahne.ciz; if (!ciz) Sahne.ciz = () => { }; let son = performance.now(), n = 0; const bas = son;
  try { while (performance.now() - bas < sn * 1000) { await bekle(ciz ? 2 : 14); const t = performance.now(), dt = Math.min(50, t - son); if (dt < 14) continue; son = t; her?.(n++, (t - bas) / 1000); Oyun.kare(dt, 1); olcum.kare.push(performance.now() - t); } } finally { Sahne.ciz = eski; }
  return n;
};
var cek = async (ad, L = [null], sut = 3, W = 1650, H = 1080) => {
  const S = document.getElementById('sahne'), c = document.createElement('canvas'), sat = Math.ceil(L.length / sut); c.width = W; c.height = H; const x = c.getContext('2d'), w = W / sut, h = H / sat, oran = w / h;
  for (let i = 0; i < L.length; i++) {
    let B = L[i]; if (typeof B === 'function') B = await B(); if (Array.isArray(B)) { Sahne.kameraFP(B[0], B[1], B[2], B[3], B[4] || 0, 0, B[5] || 72); Gorsel.kesinti(); for (let j = 0; j < 3; j++) Sahne.ciz(0.3, Oyun.G?.t || 0); } Sahne.ciz(0.016, Oyun.G?.t || 0);
    const kw = Math.min(S.width, S.height * oran), kh = kw / oran; x.drawImage(S, (S.width - kw) / 2, (S.height - kh) / 2, kw, kh, (i % sut) * w, Math.floor(i / sut) * h, w - 2, h - 2);
  }
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)); await fetch('http://127.0.0.1:8872/' + ad + '.jpg', { method: 'POST', body: b }); return ad + ' ' + Math.round(b.size / 1024) + ' KB';
};
'deneme-oyun hazir'
// Yürüyüş şeridi: bir öğrenci (no: tip) düz çizgide yürür, kamera yanında gider. await serit('ad', {no, v, n: kare sayısı, ara: kareler arası sn, bas:[x,y,z], yon, aci: bakış açısı, uz, onceki: sn, ek(s,t)})
var serit = async (ad, S, sut = 6, W = 1680, H = 900) => {
  const T0 = document.getElementById('sahne'), L = Array.isArray(S) ? S : [S], hepsi = []; for (const o of L) for (let i = 0; i < (o.n || 6); i++) hepsi.push([o, i]);
  const c = document.createElement('canvas'), sat = Math.ceil(hepsi.length / sut); c.width = W; c.height = H; const x = c.getContext('2d'), w = W / sut, h = H / sat, oran = w / h; let K = null, son = null, s = null, t = 0;
  const gizle = []; Oyun.G?.govdeler.forEach(q => { gizle.push([q.K.g, q.K.g.visible], [q.et, q.et.visible]); q.K.g.visible = q.et.visible = false; }); Sahne.elDurumu?.(null);
  for (let i = 0; i < hepsi.length; i++) {
    const [o, j] = hepsi[i], dt = 1 / 60, v = o.v ?? 3.6, y = o.yon ?? 0, b = o.bas || [-8, 0, 20];
    const ilerlet = sn => { for (let q = 0; q < Math.round(sn / dt); q++) { t += dt; s.x += Math.cos(y) * v * dt; s.z += Math.sin(y) * v * dt; s.y = o.merdiven ? Okul.duzY(s.x, s.z, s.y) : b[1]; o.ek?.(s, t, K); Sahne.karakterGuncelle(K, s, dt); } };
    if (o !== son) { if (K) Sahne.karakterSil(K); son = o; K = Sahne.karakterYap(o.renk ?? 1, o.takim ?? -1, o.no ?? 1); Sahne.numaraYaz(K, '4821'); t = 0; s = { x: b[0], y: b[1], z: b[2], yaw: o.bak ?? y, pitch: 0, hiz: v, yerde: true, egim: 0, egik: !!o.egik, kos: v > 4.5 }; ilerlet(o.onceki ?? 1.2); } else ilerlet(o.ara ?? 0.06);
    const a = y + (o.aci ?? Math.PI / 2), uz = o.uz ?? 2.6; Sahne.kameraFP(s.x + Math.cos(a) * uz, s.y + (o.yuk ?? 1.0), s.z + Math.sin(a) * uz, a + Math.PI, o.egim ?? -0.04, 0, o.fov ?? 44); if (j === 0) { Gorsel.kesinti(); for (let q = 0; q < 3; q++) Sahne.ciz(0.3, t); } Sahne.ciz(0.016, t);
    const kw = Math.min(T0.width, T0.height * oran), kh = kw / oran; x.drawImage(T0, (T0.width - kw) / 2, (T0.height - kh) / 2, kw, kh, (i % sut) * w, Math.floor(i / sut) * h, w - 2, h - 2);
  }
  if (K) Sahne.karakterSil(K); gizle.forEach(([g, v]) => { g.visible = v; });
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)); await fetch('http://127.0.0.1:8872/' + ad + '.jpg', { method: 'POST', body: b }); return ad + ' ' + Math.round(b.size / 1024) + ' KB';
};
'deneme-oyun hazir'
// Birisi elenince yanında bir kamera kurup olayı kare kare çeker. await elemeCek('ad', {n: kare, ara: sn, enCok: bekleme sn, kez: kaç eleme})
var elemeCek = async (ad, o = {}) => {
  const n = o.n || 7, kez = o.kez || 3, W = o.W || 1750, H = o.H || 250 * kez, S = document.getElementById('sahne'), c = document.createElement('canvas'), x = c.getContext('2d'), w = W / n, h = H / kez, oran = w / h, G = Oyun.G, not = []; c.width = W; c.height = H;
  for (let e = 0; e < kez; e++) {
    let k = null; const eski = new Set(G.olu), bas = performance.now();
    while (!k && performance.now() - bas < (o.enCok || 12) * 1000) { await oyna(0.05, null, false); for (const no of G.olu) if (!eski.has(no) && no !== G.benNo && G.govdeler.get(no)?.K.g.visible) { k = no; break; } for (const no of [...eski]) if (!G.olu.has(no)) eski.delete(no); }
    if (k === null) { not.push('eleme olmadı'); break; } const B = G.govdeler.get(k), y0 = B.s.yaw, px = B.s.x, py = B.s.y, pz = B.s.z; let en = null, ed = -1; for (let q = 0; q < 12; q++) { const a = y0 + 0.6 + q * Math.PI / 6, uz = 2.6 * Okul.isinKes(px, py + 1.3, pz, px + Math.cos(a) * 2.9, py + 1.5, pz + Math.sin(a) * 2.9, false); if (uz > ed + 0.15) { ed = uz; en = a; } }
    for (let i = 0; i < n; i++) { if (i) await oyna(o.ara || 0.16, null, false); Sahne.elDurumu?.(null); Sahne.kameraFP(px + Math.cos(en) * ed, py + 1.45, pz + Math.sin(en) * ed, en + Math.PI, -0.22, 0, 58); if (!i) Gorsel.kesinti(); for (let j = 0; j < (i ? 1 : 3); j++) Sahne.ciz(i ? (o.ara || 0.16) : 0.001, G.t); const kw = Math.min(S.width, S.height * oran), kh = kw / oran; x.drawImage(S, (S.width - kw) / 2, (S.height - kh) / 2, kw, kh, i * w, e * h, w - 2, h - 2); }
    not.push(k + ' @' + [px, py, pz].map(v => v.toFixed(1)));
  }
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)); await fetch('http://127.0.0.1:8872/' + ad + '.jpg', { method: 'POST', body: b }); return ad + ' ' + Math.round(b.size / 1024) + ' KB ' + not.join(' | ');
};
'deneme-oyun hazir'
// Hangi karede yeni ekran kartı programı derlendi / kare uzadı? derlemeBak() ile başlar, derlemeSon() ile biter
var derlemeKay = [], derlemeEski = null;
var derlemeBak = () => { derlemeKay.length = 0; if (derlemeEski) return; derlemeEski = Sahne.ciz; const P = Gorsel.ren.info.programs; Sahne.ciz = (...a) => { const s0 = new Set(P.map(p => p.id)), t0 = performance.now(); derlemeEski(...a); const s = performance.now() - t0, y = P.filter(p => !s0.has(p.id)); if (s > 60 || y.length) derlemeKay.push([Math.round(s) + ' ms', y.map(p => (p.name || p.type) + '#' + p.id), Oyun.G ? +Oyun.G.t.toFixed(1) : 'menü']); }; };
var derlemeSon = () => { if (derlemeEski) Sahne.ciz = derlemeEski; derlemeEski = null; return JSON.stringify(derlemeKay); };
'deneme-oyun hazir'
