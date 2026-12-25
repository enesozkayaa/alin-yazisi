// =============================================================
// Alın Yazısı - AKIŞ
// Konum paketleri saniyede 15 kez ve düzensiz aralıklarla gelir. Burada zaman damgalarına göre dizilip
// az gecikmeli, kesintisiz bir harekete çevrilir: herkes (oyuncu da bot da) aynı düzgünlükte yürür. Her öğrencinin kendi saati vardır.
// Ev sahibi oyuncuların saatini kendi saatine çevirmek için, ekranlar çizmek için kullanır. Zamanlar milisaniye, boylar metre.
// =============================================================
const Akis = (() => {
  const { min, max, hypot, abs, PI } = Math, EN = 8, UZAT = 80;      // paket gecikirse en çok 80 ms aynı hızla devam
  const aci = a => { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; };

  // ---------- İz: bir kişinin son konumları ----------
  function ekle(iz, t, x, z, y, yaw, h, n) {
    const s = iz[iz.length - 1];
    if (s && t <= s.t) { if (t < s.t - 1500) iz.length = 0; else if (t < s.t) return; else iz.pop(); }
    const e = iz[iz.length - 1]; if (e && hypot(x - e.x, z - e.z) > max(2.5, 9 * (t - e.t) / 1000 + 1)) iz.length = 0;      // ışınlandıysa araya kayma koyma
    const q = iz.length >= EN ? iz.shift() : {}; q.t = t; q.x = x; q.z = z; q.y = y; q.yaw = yaw; q.h = h; q.n = n; iz.push(q);
  }
  // t anındaki duruş (o'ya yazılır). Hızı da süreklidir: köşelerde ve paket aralarında sıçramaz
  function bak(iz, t, o) {
    const N = iz.length; if (!N) return false; let i = N - 1; while (i > 0 && iz[i].t > t) i--; const a = iz[i], b = iz[i + 1];
    if (!b || t <= a.t) {
      o.x = a.x; o.z = a.z; o.y = a.y; o.yaw = a.yaw; o.h = a.h; o.n = a.n;
      if (!b && i > 0 && t > a.t && (a.h === 1 || a.h === 2)) { const p = iz[i - 1], d = a.t - p.t, u = min(UZAT, t - a.t) / d; if (d < 400) { o.x += (a.x - p.x) * u; o.z += (a.z - p.z) * u; o.y += (a.y - p.y) * u; } }
      return true;
    }
    const d = b.t - a.t, u = (t - a.t) / d, sx = b.x - a.x, sz = b.z - a.z; let vx = sx, vz = sz;
    if (i > 0) { const p = iz[i - 1], q = d / (a.t - p.t); vx = (a.x - p.x) * q; vz = (a.z - p.z) * q; const l = hypot(vx, vz), m = 2.5 * hypot(sx, sz); if (l > m) { vx *= m / (l || 1); vz *= m / (l || 1); } }
    const u2 = u * u, u3 = u2 * u, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3 + u3 - u2;      // başta önceki, sonda şimdiki parçanın hızı
    o.x = a.x + vx * h1 + sx * h2; o.z = a.z + vz * h1 + sz * h2; o.y = a.y + (b.y - a.y) * u; o.yaw = a.yaw + aci(b.yaw - a.yaw) * u; o.h = b.h; o.n = b.n; return true;
  }

  // ---------- Saat: gönderenin zamanını, gelişteki düzensizliği yutacak kadar geriden izler ----------
  const saat = () => ({ L: [], fark: null, gec: 150, hedef: 150, son: null, an: -1e15 });
  function geldi(s, t, simdi) {
    const f = simdi - t; if (s.fark === null || abs(f - s.fark) > 4000) { s.L.length = 0; s.fark = f; s.gec = s.hedef = 150; s.son = null; s.an = -1e15; }
    s.L.push(f); if (s.L.length > 50) s.L.shift(); let m = f; for (const q of s.L) if (q < m) m = q; s.fark += (m - s.fark) * 0.15;
    const g = min(1300, max(110, f - m + (s.son === null ? 100 : t - s.son) + 14)); s.hedef = g > s.hedef ? g : s.hedef + (g - s.hedef) * 0.012; s.son = t;
  }
  function an(s, simdi, dt) {      // şimdi gösterilecek an (gönderenin saatiyle)
    if (s.fark === null) return 0; s.gec += max(-0.05 * dt, min(0.10 * dt, s.hedef - s.gec)); let t = simdi - s.fark - s.gec;
    if (s.son !== null && t > s.son + UZAT) { s.gec += t - s.son - UZAT; t = s.son + UZAT; } if (t < s.an) t = s.an; s.an = t; return t;
  }
  return { ekle, bak, saat, geldi, an };
})();
if (typeof module !== 'undefined') module.exports = Akis;
