// =============================================================
// 8 ÖĞRENCİ TİPİ: hangi parçalar, hangi renk/doku/desen, hangi vücut ölçüsü
// Malzeme: { r: renk, d: doku katmanı, s: desen, p: pürüz çarpanı }  (model.js'teki gölgelendiriciyle aynı numaralar)
// ANA ve IKI yer tutucudur: oyunda oyuncunun (ya da takımın) rengi olur
// =============================================================
const DOKU = { kumas: 0, orgu: 1, deri: 2, sac: 3, ten: 4, yun: 5 };
const DESEN = { duz: 0, gomlek: 1, deri: 7, sac: 9, ten: 10, goz: 11, orgu: 29, kravat: 30, ekose: 31, corap: 32, esarp: 33, canta: 34, bant: 35, pant: 36, spor: 37, hirka: 38, taban: 39 };
const M = (r, d, s = 'duz', p = 1) => ({ r, d: DOKU[d], s: DESEN[s], p }), ANA = '#ff00ff', IKI = '#ff0080';
const ten = r => M(r, 'ten', 'ten'), sac = r => M(r, 'sac', 'sac', 0.85), deri = (r, p = 1) => M(r, 'deri', 'deri', p), GOZ = M('#ffffff', 'ten', 'goz');
const BEYAZ = M('#eceef0', 'kumas', 'gomlek'), YAKA = M('#f0f2f4', 'kumas'), KRV = M(IKI, 'kumas', 'kravat', 0.75), KRAVAT = [{ ana: KRV, dugum: KRV }, 2, { katMal: { dugum: 8 } }], SUVETER = M(ANA, 'orgu', 'orgu'), HIRKA = { ana: M(ANA, 'orgu', 'hirka'), bant: M(ANA, 'orgu', 'duz'), dugme: M('#e6e2d8', 'ten', 'duz', 0.6) };
const LASTIK = { ana: M('#f4f4f2', 'orgu', 'bant') }, MOKASEN = r => ({ ana: deri(r, 0.55), taban: deri('#101012') }), SPOR = (r, sr, bg = '#f3f3f0') => ({ ana: M(r, 'deri', 'spor', 0.9), taban: M('#ecebe5', 'ten', 'taban', 1.1), bag: M(bg, 'kumas'), serit: M(sr, 'deri', 'duz', 0.8) });
const ERKEK = { gov: [0.92, 0.92], omuz: 0.94, kol: 0.86, on: 0.85, el: 0.95, bacak: 0.94, baldir: 0.93, boyun: 0.87, bas: 1.03, ayak: 0.96 }, KIZ = { gov: [0.89, 0.91], omuz: 0.86, kol: 0.78, on: 0.77, el: 0.87, bacak: 0.88, baldir: 0.84, boyun: 0.82, bas: 1.015, ayak: 0.89 };
// ek: { az: 1 → orta uzaklıkta çizilmez, 2 → yalnız uzakta çizilmez }
const TIP = [
  { ad: 'Kısa saçlı', boy: 0.965, okce: [0.026, 0.018], olcu: ERKEK, parca: [
    ['bas0', { ten: ten('#d9aa86') }, 0], ['gozler', { goz: GOZ }, 0, { az: 2 }], ['el', { ten: ten('#d5a581') }, 0], ['sac_modern', { ana: sac('#2b1d13') }, 1], ['bant_modern', LASTIK, 7],
    ['gomlek', { ana: BEYAZ }, 1], ['kravat', ...KRAVAT], ['suveter', { ana: SUVETER }, 3], ['yaka', { ana: YAKA }, 7],
    ['pant_okul', { ana: M('#4b4f58', 'yun', 'pant') }, 2], ['corap_kisa', { ana: M('#25272e', 'orgu', 'corap') }, 0, { az: 2 }], ['mokasen', MOKASEN('#17161a'), 1]] },
  { ad: 'Kıvırcık', boy: 0.968, okce: [0.028, 0], olcu: { ...ERKEK, gov: [0.90, 0.90], kol: 0.85, on: 0.84, bas: 1.02 }, parca: [
    ['bas2', { ten: ten('#c99871') }, 0], ['gozler', { goz: GOZ }, 0, { az: 2 }], ['el_kol', { ten: ten('#c5936c') }, 0], ['sac_kivircik', { ana: sac('#23160e') }, 1], ['bant_kivircik', LASTIK, 7],
    ['gomlek_kivrik', { ana: BEYAZ }, 1], ['kravat_gevsek', ...KRAVAT], ['suveter', { ana: SUVETER }, 3], ['yaka_acik', { ana: YAKA }, 7],
    ['pant_okul', { ana: M('#232c44', 'yun', 'pant') }, 2], ['corap_kisa', { ana: M('#e6e6e3', 'orgu', 'corap') }, 0, { az: 2 }], ['spor', SPOR('#ececea', '#2a3a63'), 1], ['canta_sirt', { ana: M(IKI, 'kumas', 'canta'), kayis: M('#23262d', 'kumas', 'canta') }, 6]] },
  { ad: 'Yandan ayrık', boy: 0.962, okce: [0.026, 0.018], olcu: { ...ERKEK, gov: [0.95, 0.96], kol: 0.88, on: 0.86, boyun: 0.90 }, parca: [
    ['bas4', { ten: ten('#e0b491') }, 0], ['gozler', { goz: GOZ }, 0, { az: 2 }], ['el', { ten: ten('#dcaf8c') }, 0], ['sac_yan', { ana: sac('#5b3d25') }, 1], ['bant_yan', LASTIK, 7], ['gozluk', { metal: M('#1d1f25', 'ten', 'duz', 0.5) }, 0, { az: 1 }],
    ['gomlek', { ana: BEYAZ }, 1], ['kravat', ...KRAVAT], ['hirka', HIRKA, 5, { azMal: { dugme: 1 } }], ['yaka', { ana: YAKA }, 7],
    ['pant_okul', { ana: M('#3b3f49', 'yun', 'pant') }, 2], ['corap_kisa', { ana: M('#1d1f26', 'orgu', 'corap') }, 0, { az: 2 }], ['mokasen', MOKASEN('#2c1c14'), 1]] },
  { ad: 'At kuyruklu', boy: 0.958, okce: [0.026, 0.018], kadin: 1, olcu: KIZ, etek: [0.98, 0.605, 0.47], kuyruk: [0, 1.804, -0.083], parca: [
    ['bas1', { ten: ten('#e6bb9b') }, 0], ['gozler', { goz: GOZ }, 0, { az: 2 }], ['el_kadin', { ten: ten('#e2b696') }, 0], ['sac_kuyruk', { ana: sac('#3a2416'), toka: M(IKI, 'orgu', 'duz') }, 1], ['bant_topla', LASTIK, 7],
    ['gomlek', { ana: BEYAZ }, 1], ['kravat', ...KRAVAT], ['suveter', { ana: SUVETER }, 3], ['yaka', { ana: YAKA }, 7],
    ['etek_pile', { ana: M('#565b67', 'yun', 'ekose') }, 2], ['corap', { ana: M('#1e2230', 'orgu', 'corap') }, 0], ['mokasen', MOKASEN('#1a1416'), 1]] },
  { ad: 'Uzun saçlı', boy: 0.960, okce: [0.028, 0], kadin: 1, olcu: { ...KIZ, gov: [0.90, 0.92] }, etek: [0.98, 0.605, 0.47], parca: [
    ['bas3', { ten: ten('#dcae8b') }, 0], ['gozler', { goz: GOZ }, 0, { az: 2 }], ['el_kadin', { ten: ten('#d8a986') }, 0], ['sac_uzun', { ana: sac('#6b4424') }, 6], ['bant_uzun', LASTIK, 7],
    ['gomlek', { ana: BEYAZ }, 1], ['hirka', HIRKA, 5, { azMal: { dugme: 1 } }], ['yaka_acik', { ana: YAKA }, 7],
    ['etek_pile', { ana: M('#252e49', 'yun', 'duz') }, 2], ['corap', { ana: M('#2a2c33', 'orgu', 'corap') }, 0], ['spor', SPOR('#f0eeec', '#b9bdc6'), 1]] },
  { ad: 'Başörtülü', boy: 0.956, okce: [0.028, 0], kadin: 1, olcu: { ...KIZ, gov: [0.91, 0.93] }, etek: [0.98, 0.52, 0.10], parca: [
    ['bas5', { ten: ten('#e3b795') }, 0], ['gozler', { goz: GOZ }, 0, { az: 2 }], ['el_kadin', { ten: ten('#dfb290') }, 0], ['ortu', { ana: M('#26345c', 'kumas', 'esarp', 0.85) }, 6], ['bant_ortu', LASTIK, 7],
    ['gomlek', { ana: BEYAZ }, 1], ['hirka', HIRKA, 5, { azMal: { dugme: 1 } }],
    ['etek_uzun', { ana: M('#4a4e59', 'yun', 'duz') }, 2], ['corap', { ana: M('#23252c', 'orgu', 'corap') }, 0], ['spor', SPOR('#e4e6ea', '#3a4a78'), 1]] },
  { ad: 'Perde saçlı', boy: 0.966, okce: [0.028, 0], olcu: { ...ERKEK, gov: [0.90, 0.91], kol: 0.84, on: 0.83 }, parca: [
    ['bas6', { ten: ten('#bd8a64') }, 0], ['gozler', { goz: GOZ }, 0, { az: 2 }], ['el', { ten: ten('#b98560') }, 0], ['sac_perde', { ana: sac('#17110e') }, 1], ['bant_perde', LASTIK, 7],
    ['gomlek', { ana: BEYAZ }, 1], ['kravat_gevsek', ...KRAVAT], ['hirka', HIRKA, 5, { azMal: { dugme: 1 } }], ['yaka_acik', { ana: YAKA }, 7],
    ['pant_okul', { ana: M('#2b3040', 'yun', 'pant') }, 2], ['corap_kisa', { ana: M('#e6e6e3', 'orgu', 'corap') }, 0, { az: 2 }], ['spor', SPOR('#33363f', '#d9dadc', '#868a95'), 1]] },
  { ad: 'Küt saçlı', boy: 0.957, okce: [0.026, 0.018], kadin: 1, olcu: { ...KIZ, gov: [0.89, 0.90] }, parca: [
    ['bas7', { ten: ten('#edc6aa') }, 0], ['gozler', { goz: GOZ }, 0, { az: 2 }], ['el_kol', { ten: ten('#e8c0a3') }, 0], ['sac_kut', { ana: sac('#4b2c1c') }, 1], ['bant_kut', LASTIK, 7],
    ['gomlek_kivrik', { ana: BEYAZ }, 1], ['kravat', ...KRAVAT], ['suveter', { ana: SUVETER }, 3], ['yaka', { ana: YAKA }, 7],
    ['pant_okul', { ana: M('#5a5e69', 'yun', 'pant') }, 2], ['corap_kisa', { ana: M('#25272e', 'orgu', 'corap') }, 0, { az: 2 }], ['mokasen', MOKASEN('#3a2418'), 1]] },
];
module.exports = { TIP, ESYA: {}, DOKU, DESEN };
