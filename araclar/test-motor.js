// Botlarla motor testi: node test-motor.js [mod] [zorluk] [n]
const path = require('path');
const kok = process.argv[5] || path.join(__dirname, '..');
global.Okul = require(path.join(kok, 'okul.js'));
try { global.Akis = require(path.join(kok, 'akis.js')); } catch (e) { }
const Motor = require(path.join(kok, 'motor.js'));
const mod = process.argv[2] || 'herkes', zor = process.argv[3] || 'orta', n = +(process.argv[4] || 6);
const say = {};
const olaylar = [];
const oy = Array.from({ length: n }, (_, i) => ({ id: 'b' + i, ad: 'Bot' + i, bot: true, renk: i, takim: i % 2 }));
Motor.baslat(oy, { mod, botZorluk: zor, sure: 180, esya: true, turSayi: 3 }, { elle: true, herkese: m => { say[m.tip] = (say[m.tip] || 0) + 1; if (['oldu','tahmin','bayrak','turSonu','son'].includes(m.tip)) olaylar.push(m); } });
const t0 = Date.now();
let adim = 0;
while (Motor.durum && Motor.durum.faz !== 'son' && adim < 30 * 60 * 20) { Motor.tik(1 / 30); adim++; }
const M = Motor.durum;
console.log('mod', mod, 'zorluk', zor, 'sim sn', (adim / 30).toFixed(0), 'gerçek ms', Date.now() - t0);
console.log('mesajlar', JSON.stringify(say));
const neden = {}; olaylar.filter(m => m.tip === 'oldu').forEach(m => { neden[m.neden] = (neden[m.neden] || 0) + 1; });
console.log('ölüm nedenleri', JSON.stringify(neden));
const sonuc = {}; olaylar.filter(m => m.tip === 'tahmin').forEach(m => { sonuc[m.sonuc] = (sonuc[m.sonuc] || 0) + 1; });
console.log('tahmin', JSON.stringify(sonuc));
const son = olaylar.find(m => m.tip === 'son');
if (son) console.log('son', JSON.stringify(son.puan), 'kazananTakim', son.kazananTakim);
const b = olaylar.filter(m => m.tip === 'bayrak').map(m => m.olay); console.log('bayrak', b.join(','));
