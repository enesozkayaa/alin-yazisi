// Öğrencileri deneme sahnesi. Konsoldan: sira() sekiz tip yan yana · koy(no,x,z,{...}) · gec(sn) · pano([...],sütun) · await kaydet('AY-O-ad')
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(+(Q.get('fov') || 30), 1, 0.05, 2000);
Gorsel.kur(document.getElementById('sahne')); Doku.gurultuKur(); Gorsel.gunesKur(scene); Gok.kur(scene); scene.environment = Gok.ayarla(Q.get('saat') || 'ikindi');
{ const yer = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), Doku.mat(Q.get('zemin') || 'beton', {})), u = yer.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 140, u.getY(i) * 140); yer.rotation.x = -Math.PI / 2; yer.receiveShadow = true; scene.add(yer); }
const k = yorungeKamera(cam, document.getElementById('sahne'), { uz: 5, y: 1, pitch: 0.1, yaw: 0.4 }), bak = o => Object.assign(k, o);
let L = []; const ZO = -26;      // okulun iç ışık haritasının dışında
// herkes bir adım: q.git = [hız, yön (gövdeye göre, 0 ileri, PI geri, PI/2 sol)], q.don dönüş hızı
function ilerlet(dt) { for (const q of L) { const s = q.s, ry = Math.PI / 2 - s.yaw; if (q.git) { const a = ry + q.git[1]; s.x += Math.sin(a) * q.git[0] * dt; s.z += Math.cos(a) * q.git[0] * dt; s.hiz = q.git[0]; } else s.hiz = 0; if (q.don) s.yaw += q.don * dt; q.her?.(s, dt); Karakter.guncelle(q.K, s, dt, q.uz ?? q.K.g.position.distanceTo(cam.position)); } }
function koy(no, x = 0, z = 0, o = {}) { const K = Karakter.yap(o.renk ?? no % 10, o.takim ?? -1, no); scene.add(K.g); Karakter.numaraYaz(K, o.sayi ?? 1000 + (no * 2741 + 3819) % 9000); if (o.bayrak !== undefined) Karakter.sirtBayrak(K, o.bayrak); const q = { K, no, git: o.git, don: o.don, uz: o.uz, her: o.her, s: { x, y: 0, z, yaw: Math.PI / 2 - (o.yon || 0), pitch: 0, hiz: 0, kos: false, geri: false, yerde: true, egik: false, egim: 0, donmus: false, durbun: false, ...o.s } }; L.push(q); return q; }
function sil() { L.forEach(q => Karakter.sil(q.K)); L = []; }
function gec(sn, dt = 1 / 60) { for (let t = 0; t < sn - 1e-6; t += dt) ilerlet(dt); }
function sira(ara = 0.95, o = {}) { sil(); const D = [0, 2, 4, 1, 3, 5, 6, 7]; D.forEach((no, i) => koy(no, (i - 3.5) * ara, ZO, o)); gec(1.5); }
function kareCiz(dt, dur) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); k.uygula(); if (!dur) ilerlet(dt); Gorsel.ciz(scene, cam, dt); }
function don(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) kareCiz(dt, window.dur); return Gorsel.olcum; }
let sonK = performance.now(); (function dongu() { requestAnimationFrame(dongu); const s = performance.now(), dt = Math.min(0.05, (s - sonK) / 1000); sonK = s; if (!window.elle && window.hazir) kareCiz(dt); })();
// birden çok bakış tek resimde: pano([{yaw,pitch,uz,x,y,z,fov, once(){…}}, …], sütun)
function pano(Li, sut = 3, kare = 3, W = 1800, H = 1200) {
  window.elle = true; let c = document.getElementById('pano'); if (!c) { c = document.createElement('canvas'); c.id = 'pano'; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:5'; document.body.append(c); }
  const S = document.getElementById('sahne'), sat = Math.ceil(Li.length / sut); c.width = W; c.height = H; const x = c.getContext('2d'), w = W / sut, h = H / sat, oran = w / h; let r; window.dur = true;
  Li.forEach((b, i) => { b.once?.(); Object.assign(k, { x: 0, z: 0, y: 1, pitch: 0.05 }, b); cam.fov = b.fov || 30; k.uygula(); for (const o of L) Karakter.guncelle(o.K, o.s, 0, o.uz ?? o.K.g.position.distanceTo(cam.position)); r = don(kare); const kw = Math.min(S.width, S.height * oran), kh = kw / oran; x.drawImage(S, (S.width - kw) / 2, (S.height - kh) / 2, kw, kh, (i % sut) * w, Math.floor(i / sut) * h, w - 2, h - 2); if (b.ad) { x.fillStyle = '#000a'; x.fillRect((i % sut) * w, Math.floor(i / sut) * h, 8 + b.ad.length * 9, 22); x.fillStyle = '#fff'; x.font = '15px system-ui'; x.fillText(b.ad, (i % sut) * w + 4, Math.floor(i / sut) * h + 16); } }); window.dur = false;
  return JSON.stringify(r);
}
(async () => { const t = performance.now(); await Karakter.hazirla(); window.hazirSure = Math.round(performance.now() - t); window.hazir = true; document.title = 'hazir'; })().catch(e => { document.title = 'HATA ' + e.message; window.hataMetni = e.stack; });
// Hareket resmi: her öğrenci başka bir iş yapar. kay: tipleri kaydırır, sn: ne kadar yürüsünler
function hareketler(kay = 0, sn = 1.37) {
  sil(); const zip = q => { q.t = (q.t || 0) + 1 / 60; const y = 4.6 * q.t - 6.5 * q.t * q.t; q.s.y = Math.max(0, y); q.s.yerde = y <= 0; if (y <= 0) q.t = 0; }, I = [['yürü', { git: [3.6, 0] }], ['koş', { git: [5.4, 0], s: { kos: true } }], ['geri', { git: [2.9, Math.PI], s: { geri: true } }], ['yan', { git: [3.6, Math.PI / 2] }], ['çömel', { s: { egik: true } }], ['çömel yürü', { git: [1.7, 0], s: { egik: true } }], ['zıpla', { zip: 1 }], ['yasla', { s: { egim: 1 } }], ['dürbün', { s: { durbun: true } }], ['donmuş', { s: { donmus: true } }], ['bayrak', { takim: 0, bayrak: 0 }], ['düştü', { dus: 1 }]];
  I.forEach(([ad, o], i) => { const q = koy(i + kay, (i - 5.5) * 6, ZO, o); q.ad = ad; if (o.zip) q.her = () => zip(q); if (o.dus) q.dus = 1; }); gec(0.7); L.forEach(q => { if (q.dus) Karakter.dusur(q.K); }); gec(sn); return L.map(q => q.ad);
}
const bakis = (o = {}, sec) => L.map((q, i) => ({ yaw: (q.ry ?? 0) + (o.yaw ?? 0), pitch: o.pitch ?? 0.06, uz: o.uz ?? 4.2, x: q.s.x, z: q.s.z, y: (o.y ?? 0.95) + q.s.y * 0.5, fov: o.fov ?? 28, ad: q.ad || '' + i })).filter((_, i) => !sec || sec.includes(i));
