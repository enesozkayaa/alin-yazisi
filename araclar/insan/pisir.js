// =============================================================
// İnsan modellerini üretir → ../../insan-veri.js
//   node araclar/insan/pisir.js            : eksik/eskimiş her şey
//   node araclar/insan/pisir.js p suveter : yalnız bu parçalar + bütün tipler
//   node araclar/insan/pisir.js t 0 4      : yalnız bu tipler (parçalar hazırsa)
// Parçalar ayrı işlemlerde aynı anda yontulur, sonra tipler birleştirilir (birlestir.js)
// =============================================================
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const DEPO = path.join(__dirname, 'pisen'), BAG = { kravat: ['gomlek'], kravat_gevsek: ['gomlek_kivrik'], canta_sirt: ['suveter', 'gomlek_kivrik'] };
const kos = a => new Promise(ok => { const t = Date.now(), c = spawn(process.execPath, ['--max-old-space-size=3000', __filename, ...a], { stdio: ['ignore', 'pipe', 'pipe'] }); let s = ''; c.stdout.on('data', d => { s += d; }); c.stderr.on('data', d => { s += d; }); c.on('close', k => { console.log((k ? 'HATA ' : '') + a.slice(1).join(' ').padEnd(16), ((Date.now() - t) / 1000).toFixed(1) + ' sn', s.trim().slice(0, k ? 1500 : 400)); ok(!k); }); });
async function ana() {
  const T0 = Date.now(), [kip, ...ist] = process.argv.slice(2), { parca } = require('./giysiler.js'), { TIP, ESYA } = require('./tipler.js'), N = Math.max(4, Math.min(10, os.cpus().length - 8));
  const gerek = new Set(); [...TIP.map(t => t.parca), ...Object.values(ESYA)].forEach(L => L.forEach(p => { gerek.add(p[0]); (BAG[p[0]] || []).forEach(q => gerek.add(q)); })); for (const a of gerek) if (!parca[a]) throw new Error('parça yok: ' + a);
  let is_ = kip === 'p' ? new Set(ist) : kip === 't' ? new Set() : new Set([...gerek].filter(a => !fs.existsSync(path.join(DEPO, a + '.v8')))); if (kip === 'p') for (const [a, b] of Object.entries(BAG)) if (gerek.has(a) && b.some(q => is_.has(q))) is_.add(a);
  // bağımlılık sırasıyla koştur
  const biten = new Set(), bozuk = new Set(), bekle = new Set(is_); let calisan = 0; await new Promise(son => { const bak = () => { if (!bekle.size && !calisan) return son(); for (const a of bekle) { if (calisan >= N) break; if ((BAG[a] || []).some(q => bekle.has(q) || (is_.has(q) && !biten.has(q)))) continue; bekle.delete(a); calisan++; kos(['parca', a]).then(ok => { calisan--; biten.add(a); if (!ok) bozuk.add(a); bak(); }); } }; bak(); });
  if (bozuk.size) { console.log('bozuk parçalar:', [...bozuk].join(' ')); if (kip !== 'zorla') process.exit(1); }
  const tl = kip === 't' ? ist.map(Number) : TIP.map((_, i) => i); let sira = [...tl.map(i => ['tip', String(i)]), ]; await Promise.all(Array.from({ length: N }, async () => { while (sira.length) await kos(sira.shift()); }));
  require('./birlestir.js').topla(); console.log('toplam', ((Date.now() - T0) / 1000).toFixed(1), 'sn');
}
if (require.main === module) {
  const [a, b] = process.argv.slice(2);
  if (a === 'parca') { const K = require('./giysi-ortak.js'), L = require('./giysiler.js').parca[b](); K.yaz(b, L); console.log(L.map(p => p.mal + ':' + p.m.I.length / 3 + (p.m.P.some(v => !isFinite(v)) || p.m.N.some(v => !isFinite(v)) ? ' NaN!' : '')).join(' ')); }
  else if (a === 'tip') require('./birlestir.js').tip(+b);
  else ana();
}
