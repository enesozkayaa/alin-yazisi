// =============================================================
// Alın Yazısı - SESLER (sürüm 3): hepsi kodla hesaplanır, ses dosyası yok
// Sesler bir kez örnek olarak hesaplanır (titreşen metal, cam, tahta + süzülmüş gürültü), sonra çalınır; bina içinde yankılanır.
// Hesap ayrı bir iş parçacığında (Worker) yapılır: oyun hiç takılmaz. Worker açılamazsa aralara serpilerek burada yapılır.
//
// KURAL: hiçbir ses oyuncunun yerini eskisinden fazla ele vermez:
//  · yön (sağ/sol) duyurulmaz, · adım sesi dinleyenin bastığı zemine göredir (karşıdakinin zeminini söylemez),
//  · uzaktan duyulan her sesin yüksekliği eski sürümünkini geçmez (araclar/deneme-efekt.js → sesOlc() ile ölçülür, KAZ tablosu),
//  · eskiden duyulmayacak kadar uzak olan ses yine duyulmaz (ESIK tablosu).
// Çoğu fonksiyon bir "k" (0..1 ses gücü) alır: uzaktaki ses daha kısık duyulur.
// =============================================================
const Ses = (() => {
  // ================= 1) SENTEZ: kendi başına yeten fonksiyon (işçiye metin olarak gönderilir, dışarıdan hiçbir şey kullanmaz) =================
  function sentez(F) {
    const { PI, sin, cos, exp, min, max, abs, pow, tanh, floor, sqrt } = Math, TAU = 2 * PI, rs = (a, b) => a + Math.random() * (b - a), rn = a => (Math.random() * 2 - 1) * a, yeni = s => new Float32Array(floor(s * F));

    // ---- yapı taşları (d: örnek dizisi) ----
    // sönen titreşimler: K = [[frekans, güç, sönme süresi (sn)], …]
    function cin(d, t0, K, g = 1, sap = 0) {
      const n0 = floor(t0 * F); for (const [f0, a, s] of K) { const w = TAU * f0 * (1 + rn(sap)) / F; if (w > 2.7) continue; const r = exp(-6.9078 / (s * F)), c = 2 * r * cos(w), r2 = r * r, n = min(d.length, n0 + floor(s * 1.15 * F)); let x = a * g * sin(w), y1 = 0, y2 = 0; for (let i = n0; i < n; i++) { const y = x + c * y1 - r2 * y2; x = 0; y2 = y1; y1 = y; d[i] += y; } }
    }
    // süzülmüş gürültü: f → f2 (Hz). o: q, tip (bant · alt · ust), at (yükselme sn), us (sönme hızı), titre: [Hz, derinlik]
    function fis(d, t0, sur, g, f, o = {}) {
      const n0 = floor(t0 * F), n = min(d.length - n0, floor(sur * F)), q0 = min(1.75, 1 / (o.q || 1)), f2 = o.f2 || f, at = (o.at || 0.0008) * F, us = o.us ?? 5, tip = o.tip || 'bant', ti = o.titre; let l = 0, b = 0, k = 0, q = q0, tr = 1;
      for (let i = 0; i < n; i++) { const t = i / n; if ((i & 15) === 0) { k = 2 * sin(PI * min(f * pow(f2 / f, t), F * 0.16) / F); q = min(q0, 2 / k - k / 2 - 0.1); if (ti) tr = 1 - ti[1] * (0.5 + 0.5 * sin(TAU * ti[0] * i / F)); } const x = Math.random() * 2 - 1; l += k * b; const h = x - l - q * b; b += k * h; d[n0 + i] += (tip === 'bant' ? b * q : tip === 'alt' ? l : h) * min(1, i / at) * exp(-us * t) * min(1, (1 - t) * 12) * g * tr; }
    }
    // üst sesli dalga tablosu (tek tek sinüs toplamaktan ~8 kat hızlı): U = [[kat, güç], …]
    const TN = 2048, tablolar = new Map(); function tablo(U) { const ad = U.join(); let t = tablolar.get(ad); if (!t) { t = new Float32Array(TN + 1); for (const [k, a] of U) for (let i = 0; i <= TN; i++) t[i] += a * sin(TAU * k * i / TN); tablolar.set(ad, t); } return t; }
    const oku = (t, p) => { const q = (p - floor(p)) * TN, i = q | 0; return t[i] + (t[i + 1] - t[i]) * (q - i); };
    // kayan nota: f1 → f2; uf: üst sesler
    function kay(d, t0, sur, g, f1, f2, o = {}) { const n0 = floor(t0 * F), n = min(d.length - n0, floor(sur * F)), W = tablo(o.uf || [[1, 1]]), at = (o.at || 0.004) * F, us = o.us ?? 5; let p = 0, f = f1; for (let i = 0; i < n; i++) { const t = i / n; if ((i & 7) === 0) f = f1 * pow(f2 / f1, o.eg ? pow(t, o.eg) : t); p += f / F; let y = oku(W, p); if (o.sert) y = tanh(y * o.sert); d[n0 + i] += y * g * min(1, i / at) * exp(-us * t) * min(1, (1 - t) * 14); } }
    const cam = (d, t, f, g = 1, s = 1) => cin(d, t, [[f, 1, 1.1 * s], [f * 2.756, 0.42, 0.55 * s], [f * 5.404, 0.18, 0.22 * s], [f * 1.003, 0.35, 0.9 * s]], g);      // çelik çubuk (metalofon)
    const tahta = (d, t, f, g = 1) => { cin(d, t, [[f, 1, 0.42], [f * 3.93, 0.28, 0.11], [f * 9.2, 0.07, 0.04]], g); fis(d, t, 0.006, 0.25 * g, 1800); };      // marimba
    // nefesli: atakta parlak, sonra yumuşak (iki tablo arası geçiş)
    function boru(d, t0, sur, g, f, par = 1) {
      const n0 = floor(t0 * F), n = min(d.length - n0, floor(sur * F)), H = b => { const U = []; let a = 1; for (let h = 1; h < 14 && f * h < 9500; h++) { U.push([h, +a.toFixed(4)]); a *= b; } return tablo(U); }, W1 = H(0.46), W2 = H(0.42 + 0.40 * min(1, par)); let p = Math.random();
      for (let i = 0; i < n; i++) { const t = i / F, z = min(1, t / 0.022) * min(1, (sur - t) / 0.06), pa = min(1, (0.42 + 0.58 * exp(-t * 9)) * z); p += f * (1 - 0.03 * exp(-t * 60) + 0.0035 * sin(TAU * 5.4 * t) * min(1, t * 4)) / F; const a = oku(W1, p), b = oku(W2, p); d[n0 + i] += (a + (b - a) * pa) * g * z * (0.8 + 0.2 * exp(-t * 8)) * 0.42; }
    }
    const kirpi = (d, t0, sur, adet, f1, f2, g, s = 0.02) => { for (let i = 0; i < adet; i++) { const f = rs(f1, f2); cin(d, t0 + pow(Math.random(), 1.6) * sur, [[f, 1, s * rs(0.5, 1.6)], [f * rs(1.4, 1.9), 0.6, s * rs(0.3, 1)]], g * rs(0.25, 1)); } };      // cam kırığı, çıtırtı
    const kagit = (d, t0, sur, adet, g) => { for (let i = 0; i < adet; i++) fis(d, t0 + Math.random() * sur, rs(0.008, 0.035), g * rs(0.3, 1), rs(2200, 6800), { q: 0.9, at: 0.002 }); };
    function duduk(d, t0, sur, g) { const n0 = floor(t0 * F), n = min(d.length - n0, floor(sur * F)); let p = 0, p2 = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / F, z = min(1, t / 0.012) * min(1, (sur - t) / 0.03), v = sin(TAU * 37 * t); p += TAU * (2720 + 90 * v) / F; p2 += TAU * (2895 + 70 * v) / F; l += 0.45 * ((Math.random() * 2 - 1) - l); d[n0 + i] += (sin(p) * 0.6 + sin(p2) * 0.45 + 0.10 * sin(p * 2) + l * 0.16) * (0.72 + 0.28 * v) * z * g; } }
    // uzaktan sevinç: birkaç "aaa" sesi
    function tezahurat(d, t0, sur, g) { for (let v = 0; v < 9; v++) { const f0 = rs(210, 420), a = rs(0.4, 1), gec = rs(0, 0.12), n0 = floor((t0 + gec) * F), n = min(d.length - n0, floor((sur - gec) * F)), f1 = rs(750, 950), f2 = rs(1250, 1600), r1 = exp(-PI * 90 / F), r2 = exp(-PI * 120 / F), c1 = 2 * r1 * cos(TAU * f1 / F), c2 = 2 * r2 * cos(TAU * f2 / F); let p = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0, df = 0, z = 0; for (let i = 0; i < n; i++) { if ((i & 31) === 0) { const t = i / n; df = f0 * (1 + 0.10 * sin(PI * min(1, t * 1.4)) + 0.012 * sin(TAU * 5.5 * i / F + v)) / F; z = 0.045 * a * g * sin(PI * pow(t, 0.55)); } p += df; let x = rn(0.05); if (p >= 1) { p -= 1; x += 1; } const y = x + c1 * a1 - r1 * r1 * a2; a2 = a1; a1 = y; const q = x + c2 * b1 - r2 * r2 * b2; b2 = b1; b1 = q; d[n0 + i] += (y + q) * z; } } }

    // ---- tarifler: ad → [süre (sn), kaç değişik örnek, yap] ----
    const T = {
      // adımlar
      mozaik: [0.24, 5, d => { cin(d, 0, [[92, 0.55, 0.06], [176, 0.40, 0.045], [415, 0.18, 0.03], [1260, 0.13, 0.016], [2350, 0.08, 0.010]], 1, 0.07); fis(d, 0, 0.016, 0.75, rs(1900, 2500), { q: 0.8 }); const t = rs(0.050, 0.070); fis(d, t, 0.026, 0.34, rs(1300, 1700), { q: 0.8 }); cin(d, t, [[150, 0.24, 0.04], [880, 0.08, 0.018]], 1, 0.08); fis(d, 0.015, 0.10, 0.10, 3600, { q: 0.7, at: 0.02 }); }],
      parke: [0.26, 5, d => { cin(d, 0, [[86, 0.62, 0.10], [140, 0.55, 0.12], [233, 0.34, 0.09], [392, 0.20, 0.055], [735, 0.10, 0.03]], 1, 0.07); fis(d, 0, 0.014, 0.40, rs(1300, 1700), { q: 0.8 }); const t = rs(0.055, 0.075); cin(d, t, [[128, 0.25, 0.08], [260, 0.16, 0.06]], 1, 0.08); fis(d, t, 0.02, 0.18, 1500, { q: 0.8 }); }],
      asfalt: [0.22, 5, d => { cin(d, 0, [[78, 0.55, 0.05], [130, 0.30, 0.04]], 1, 0.08); fis(d, 0, 0.045, 0.70, rs(1200, 1700), { q: 0.6 }); for (let i = 0; i < 16; i++) fis(d, rs(0, 0.09), rs(0.002, 0.006), rs(0.1, 0.45), rs(2600, 6200), { q: 1.6 }); fis(d, 0.055, 0.05, 0.25, 1900, { q: 0.6, at: 0.006 }); }],
      cim: [0.26, 5, d => { cin(d, 0, [[68, 0.40, 0.05]], 1, 0.1); fis(d, 0, 0.15, 0.60, rs(900, 1200), { f2: 2300, q: 0.6, at: 0.025, us: 4 }); fis(d, 0.02, 0.12, 0.42, rs(3800, 5000), { q: 0.7, at: 0.02, us: 4 }); for (let i = 0; i < 7; i++) fis(d, rs(0.01, 0.14), 0.005, rs(0.1, 0.3), rs(3000, 7000), { q: 2 }); }],
      zipla: [0.22, 2, d => { fis(d, 0, 0.13, 0.7, 900, { f2: 2700, q: 0.6, at: 0.02, us: 4 }); cin(d, 0, [[105, 0.35, 0.05], [230, 0.16, 0.04]]); fis(d, 0, 0.02, 0.35, 1800); }],
      indi: [0.40, 3, d => { for (const [t, g] of [[0, 1], [rs(0.016, 0.030), 0.72]]) { cin(d, t, [[58, 1, 0.14], [104, 0.65, 0.10], [186, 0.35, 0.06], [420, 0.14, 0.03]], g, 0.06); fis(d, t, 0.022, 0.5 * g, 1500, { q: 0.7 }); } fis(d, 0.02, 0.16, 0.16, 2600, { q: 0.65, at: 0.02 }); }],
      // hesap makinesi
      tus: [0.12, 4, d => { cin(d, 0, [[3150, 0.40, 0.006], [1870, 0.42, 0.009], [640, 0.34, 0.013]], 1, 0.05); fis(d, 0, 0.005, 0.35, 3400); cin(d, rs(0.050, 0.062), [[2500, 0.20, 0.006], [1300, 0.18, 0.008]], 1, 0.06); kay(d, 0.004, 0.040, 0.16, 2050, 2050, { us: 1 }); }],
      sil: [0.13, 2, d => { cin(d, 0, [[2700, 0.36, 0.006], [1500, 0.42, 0.010], [560, 0.34, 0.014]], 1, 0.05); kay(d, 0.004, 0.050, 0.18, 1240, 1240, { us: 1 }); }],
      // sayı sonucu
      dogru: [1.5, 1, d => { [880, 1174.7, 1568].forEach((f, i) => cam(d, i * 0.07, f, 0.55)); cam(d, 0.21, 2349.3, 0.20); fis(d, 0.04, 0.26, 0.10, 5200, { at: 0.03 }); }],
      yanlis: [0.45, 1, d => { const U = [1, 2, 3, 4, 5, 6, 7].map(k => [k, 0.8 / k]); kay(d, 0, 0.36, 0.42, 160, 112, { uf: U, us: 1.6 }); kay(d, 0.01, 0.36, 0.30, 151, 103, { uf: U, us: 1.6 }); cin(d, 0, [[92, 0.7, 0.14]]); fis(d, 0, 0.02, 0.25, 900); }],
      takim: [0.75, 1, d => { tahta(d, 0, 523.3, 0.7); tahta(d, 0.12, 392, 0.7); cam(d, 0.12, 784, 0.12, 0.6); }],
      elendin: [1.7, 1, d => { fis(d, 0, 0.75, 0.55, 1900, { f2: 190, q: 0.8, at: 0.02, us: 3 }); kay(d, 0, 0.85, 0.34, 600, 92, { uf: [[1, 1], [2, 0.35], [3, 0.16]], us: 2.2, eg: 0.8 }); kagit(d, 0.02, 0.85, 34, 0.28); cin(d, 0, [[52, 0.9, 0.55], [84, 0.5, 0.35]]); }],
      olum: [1.0, 2, d => { kagit(d, 0, 0.45, 24, 0.45); kay(d, 0, 0.46, 0.40, 420, 142, { uf: [[1, 1], [2, 0.3], [3, 0.12]], us: 3 }); cin(d, 0, [[88, 0.7, 0.16], [150, 0.4, 0.1]]); fis(d, 0, 0.22, 0.35, 620, { tip: 'alt' }); }],
      numara: [1.3, 1, d => { for (let i = 0; i < 6; i++) { const t = i * 0.045 + i * i * 0.0012; fis(d, t, 0.022, 0.42 - i * 0.03, rs(1800, 2600), { q: 0.9 }); cin(d, t, [[540, 0.18, 0.02], [1240, 0.12, 0.012]], 1, 0.08); } cam(d, 0.27, 659.3, 0.40, 0.8); cam(d, 0.37, 987.8, 0.42, 0.9); }],
      // eşyalar
      firlat: [0.34, 3, d => { fis(d, 0, 0.28, 1.0, 620, { f2: 2500, q: 1.3, at: 0.10, us: 2.6 }); fis(d, 0, 0.13, 0.22, 3500, { at: 0.03, q: 0.7 }); cin(d, 0.012, [[4180, 0.10, 0.05], [6120, 0.05, 0.035]]); }],
      tikirti: [0.60, 1, d => { [0, 0.12, 0.24].forEach((t, i) => { cin(d, t, [[1910, 0.5, 0.030], [3360, 0.42, 0.020], [765, 0.36, 0.040], [5230, 0.22, 0.014]], 0.8 + i * 0.1, 0.04); fis(d, t, 0.005, 0.5, 3200); }); cin(d, 0.25, [[418, 0.42, 0.16], [1135, 0.30, 0.13], [2290, 0.16, 0.08]]); }],
      sis: [3.0, 1, d => { fis(d, 0, 0.06, 0.95, 620, { tip: 'alt' }); cin(d, 0, [[138, 0.6, 0.09], [890, 0.18, 0.12], [2310, 0.10, 0.09]]); fis(d, 0.02, 2.85, 0.80, 3900, { f2: 2100, q: 0.6, at: 0.05, us: 3.4, titre: [17, 0.16] }); fis(d, 0.04, 2.2, 0.55, 720, { f2: 420, q: 0.6, at: 0.12, us: 3.2 }); }],
      flas: [1.9, 1, d => { fis(d, 0, 0.012, 1.1, 5200, { tip: 'ust' }); fis(d, 0, 0.15, 1.5, 2600, { tip: 'alt', us: 7 }); cin(d, 0, [[47, 0.9, 0.55], [82, 0.75, 0.38], [131, 0.45, 0.24]]); fis(d, 0.02, 1.4, 0.75, 430, { tip: 'alt', f2: 105, us: 5 }); kirpi(d, 0.10, 0.65, 11, 2400, 6800, 0.055, 0.09); }],
      sersem: [1.2, 1, d => { fis(d, 0, 0.18, 0.95, 1300, { tip: 'alt', us: 7 }); cin(d, 0, [[72, 0.7, 0.2], [118, 0.4, 0.14]]); for (let i = 0; i < 34; i++) { const t = pow(Math.random(), 1.4) * 0.60; fis(d, t, rs(0.004, 0.018), rs(0.2, 0.7) * (1 - t), rs(2800, 7200), { q: 1.2 }); } kay(d, 0, 0.62, 0.24, 100, 96, { uf: [[1, 0.5], [3, 0.6], [5, 0.6], [7, 0.5], [9, 0.45], [13, 0.35], [17, 0.3]], us: 2.4, sert: 1.6 }); for (let i = 0; i < 6; i++) cam(d, 0.04 + i * 0.05, 1800 + i * 300, 0.10, 0.4); }],
      yavas: [1.5, 1, d => { fis(d, 0, 0.02, 0.9, 4200, { q: 0.7 }); kirpi(d, 0, 0.24, 26, 2100, 8600, 0.20, 0.10); fis(d, 0.02, 0.26, 1.5, 460, { tip: 'alt', f2: 130, us: 5, at: 0.006 }); cin(d, 0.02, [[84, 0.8, 0.12]]); for (let i = 0; i < 9; i++) { const t = 0.12 + i * 0.105 + rn(0.03), f = rs(150, 270); kay(d, t, rs(0.05, 0.10), rs(0.2, 0.42) * (1 - i * 0.06), f, f * rs(1.7, 2.5), { us: 3, at: 0.008 }); fis(d, t, 0.03, 0.10, 900, { q: 2 }); } }],
      tuzak: [1.1, 1, d => { const C = [[308, 0.55, 0.40], [526, 0.60, 0.46], [819, 0.55, 0.34], [1292, 0.50, 0.30], [1985, 0.42, 0.24], [2872, 0.32, 0.17], [4110, 0.22, 0.10]]; fis(d, 0, 0.009, 1.1, 3400, { q: 0.7 }); cin(d, 0, C, 0.62); cin(d, 0.024, C, 0.30, 0.01); cin(d, 0, [[78, 0.8, 0.12], [142, 0.5, 0.09]]); for (let i = 0; i < 9; i++) cin(d, 0.07 + i * 0.038 + rn(0.012), [[rs(2300, 3200), 0.5, 0.03], [rs(4100, 5600), 0.35, 0.02]], 0.20 * (1 - i * 0.08)); }],
      dondun: [1.5, 1, d => { fis(d, 0, 0.30, 0.55, 520, { tip: 'alt', f2: 160 }); for (let i = 0; i < 46; i++) { const t = pow(Math.random(), 1.2) * 0.95; cin(d, t, [[rs(1900, 7000), 1, rs(0.006, 0.035)]], rs(0.06, 0.26) * (1 - t * 0.6)); fis(d, t, 0.004, rs(0.05, 0.22), rs(3000, 7000), { q: 1.4 }); } [1567, 2093, 2637, 3322].forEach((f, i) => kay(d, 0.03 * i, 1.25, 0.075, f * 1.012, f, { us: 2.2, at: 0.10 + i * 0.03 })); }],
      deklansor: [0.22, 2, d => { cin(d, 0, [[830, 0.55, 0.022], [1660, 0.45, 0.015], [3420, 0.34, 0.009]], 1, 0.03); fis(d, 0, 0.010, 0.75, 2800, { q: 0.8 }); cin(d, 0.075, [[640, 0.50, 0.026], [1380, 0.38, 0.016], [2750, 0.22, 0.010]], 1, 0.03); fis(d, 0.075, 0.012, 0.55, 1700, { q: 0.8 }); fis(d, 0.012, 0.06, 0.10, 5200, { q: 0.8 }); }],
      motor: [0.75, 1, d => { fis(d, 0, 0.62, 0.45, 1900, { q: 0.9, us: 0.6, at: 0.02, titre: [92, 0.75] }); kay(d, 0, 0.62, 0.22, 288, 318, { uf: [[1, 0.6], [2, 0.5], [3, 0.4], [5, 0.25]], us: 0.5, at: 0.02 }); fis(d, 0.05, 0.55, 0.16, 5200, { us: 0.8, at: 0.06 }); cin(d, 0.62, [[900, 0.35, 0.02], [2100, 0.2, 0.012]]); }],
      kutu: [1.0, 1, d => { cin(d, 0, [[1180, 0.32, 0.018], [2450, 0.24, 0.012], [480, 0.30, 0.03]]); fis(d, 0.01, 0.11, 0.26, 2400, { f2: 5200, at: 0.04, q: 0.8 }); [659.3, 880, 1318.5].forEach((f, i) => cam(d, 0.03 + i * 0.05, f, 0.42, 0.65)); }],
      // kalp atışı: duvara dönük kalınca (sırayla "lap" ve "dap")
      lap: [0.26, 1, d => { kay(d, 0, 0.17, 0.9, 84, 47, { sert: 2.2, us: 4.2, at: 0.010 }); fis(d, 0, 0.05, 0.30, 210, { tip: 'alt', at: 0.008 }); }],
      dap: [0.22, 1, d => { kay(d, 0, 0.12, 0.62, 104, 62, { sert: 2.0, us: 4.6, at: 0.008 }); fis(d, 0, 0.04, 0.22, 260, { tip: 'alt', at: 0.006 }); }],
      // zil, düdük, müzikler
      zil: [2.7, 1, d => { const Z = [[742, 0.42, 1.25], [1262, 0.60, 1.05], [1986, 0.46, 0.75], [2714, 0.36, 0.52], [3892, 0.26, 0.32], [5230, 0.15, 0.18]]; for (let i = 0; i < 24; i++) { const t = i * 0.0585 + rn(0.0012); cin(d, t, Z, 0.30 + 0.10 * min(1, i / 5), 0.0008); fis(d, t, 0.004, 0.10, 3600); } }],
      duduk: [0.70, 1, d => { duduk(d, 0, 0.12, 0.8); duduk(d, 0.17, 0.42, 0.85); }],
      sayim: [0.50, 1, d => { tahta(d, 0, 659.3, 0.8); cam(d, 0, 1318.5, 0.14, 0.5); fis(d, 0, 0.010, 0.30, 2400); }],
      bayrak: [0.75, 1, d => { [523.3, 784, 1046.5].forEach((f, i) => boru(d, i * 0.09, i === 2 ? 0.42 : 0.10, 0.62, f)); }],
      sayi: [1.5, 1, d => { [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => { boru(d, i * 0.085, i === 4 ? 0.62 : 0.10, 0.50, f); cam(d, i * 0.085, f * 2, 0.10, 0.6); }); tezahurat(d, 0.30, 1.1, 0.16); }],
      kazandi: [2.3, 1, d => { const N = [523.3, 659.3, 784, 1046.5, 1318.5]; N.forEach((f, i) => { boru(d, i * 0.115, i === 4 ? 1.05 : 0.13, 0.46, f); cam(d, i * 0.115, f * 2, 0.12, 0.8); }); [523.3, 659.3, 784].forEach(f => boru(d, 0.46, 1.05, 0.22, f, 0.7)); cin(d, 0.46, [[65.4, 0.5, 0.7], [98, 0.3, 0.5]]); tezahurat(d, 0.45, 1.7, 0.24); }],
      kaybetti: [1.5, 1, d => { [392, 329.6, 261.6].forEach((f, i) => { boru(d, i * 0.17, 0.16, 0.42, f, 0.45); tahta(d, i * 0.17, f, 0.32); }); kay(d, 0.51, 0.75, 0.40, 201, 178, { uf: [1, 2, 3, 4, 5].map(k => [k, 0.75 / k]), us: 1.6, at: 0.02 }); tahta(d, 0.51, 196, 0.5); }],
      tik: [0.06, 3, d => { cin(d, 0, [[1650, 0.5, 0.014], [3300, 0.26, 0.008], [820, 0.34, 0.018]], 1, 0.04); fis(d, 0, 0.004, 0.25, 3000); }],
    };
    // tepeyi 1'e getir, kaymayı (DC) ve sondaki basamağı al
    function bitir(d) { let e = 0, o = 0; for (let i = 0; i < d.length; i++) o += d[i]; o /= d.length; for (let i = 0; i < d.length; i++) { d[i] -= o * min(1, i / 64); if (!(abs(d[i]) < 1e6)) d[i] = 0; if (abs(d[i]) > e) e = abs(d[i]); } const k = e > 0 ? 1 / e : 0, s = min(256, d.length); for (let i = 0; i < d.length; i++) d[i] *= k; for (let i = 0; i < s; i++) d[d.length - 1 - i] *= i / s; return d; }
    // çalar saat: iki çana sırayla vuran tokmak, bir saniyelik döngü
    function saat() { const d = yeni(1.6); for (let i = 0; i < 24; i++) { const f = i % 2 ? 2489 : 2093, t = i / 24 + (i % 2) * 0.004; cin(d, t, [[f, 0.8, 0.26], [f * 1.53, 0.45, 0.18], [f * 2.34, 0.30, 0.12], [f * 2.93, 0.15, 0.07]], 1, 0.001); fis(d, t, 0.004, 0.22, 3400); } const n = floor(F), b = new Float32Array(n); for (let i = 0; i < d.length; i++) b[i % n] += d[i]; let e = 0; for (let i = 0; i < n; i++) e = max(e, abs(b[i])); for (let i = 0; i < n; i++) b[i] /= e; return b; }
    // koridor yankısı: ilk yansımalar + 1,1 sn'de sönen, gittikçe boğuklaşan kuyruk
    function yanki() { const n = floor(1.25 * F), d = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { const t = i / F, k = 0.55 * exp(-t * 3.2) + 0.06; y += k * ((Math.random() * 2 - 1) - y); d[i] = y * exp(-t * 6.2) * min(1, t * 90) * 0.115; } for (const [t, g] of [[0.0091, 0.42], [0.0137, -0.33], [0.0213, 0.28], [0.0296, 0.22], [0.0418, -0.17], [0.0587, 0.13]]) d[floor(t * F)] += g * 0.55; return d; }

    // ---- çevre sesleri: ek yeri duyulmayan döngüler (rms 0,125) ----
    function dongu(R, sur, yap) { const n = floor(R * sur), e = floor(R * 0.6), d = new Float32Array(n + e); yap(d, R); const b = new Float32Array(n); for (let i = 0; i < n; i++) { const k = i < e ? sqrt(i / e) : 1; b[i] = d[i] * k + (i < e ? d[n + i] * sqrt(1 - i / e) : 0); } let r = 0; for (let i = 0; i < n; i++) r += b[i] * b[i]; r = sqrt(r / n) || 1; for (let i = 0; i < n; i++) b[i] /= r * 8; return b; }
    function ugultu(d, R) {      // uzak sınıflardan gelen konuşma uğultusu: anlaşılmaz heceler + hava
      for (let v = 0; v < 12; v++) { let f0 = rs(120, 290), i = floor(rs(0, 1.5) * R); while (i < d.length) { const cumle = floor(rs(0.8, 2.6) * R), son = min(d.length, i + cumle); while (i < son) { const n = min(son - i, floor(rs(0.10, 0.24) * R)), a = rs(0.3, 1), F1 = rs(320, 780), F2 = rs(950, 1900), r1 = exp(-PI * 90 / R), r2 = exp(-PI * 140 / R), c1 = 2 * r1 * cos(TAU * F1 / R), c2 = 2 * r2 * cos(TAU * F2 / R), f = f0 * rs(0.88, 1.16); let p = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0; for (let j = 0; j < n; j++) { p += f / R; let x = 0; if (p >= 1) { p -= 1; x = 1; } const y = x + c1 * a1 - r1 * r1 * a2; a2 = a1; a1 = y; const z = x + c2 * b1 - r2 * r2 * b2; b2 = b1; b1 = z; d[i + j] += (y * 0.10 + z * 0.045) * a * sin(PI * j / n); } i += n; } i += floor(rs(0.4, 2.4) * R); } }
      let l = 0, l2 = 0; for (let i = 0; i < d.length; i++) { l += 0.22 * (d[i] - l); l2 += 0.30 * (l - l2); d[i] = l2; } let h = 0, h2 = 0; for (let i = 0; i < d.length; i++) { h += 0.10 * (rn(1) - h); h2 += 0.12 * (h - h2); d[i] += h2 * 0.55 + 0.0035 * (sin(TAU * 100 * i / R) + 0.5 * sin(TAU * 200 * i / R) + 0.35 * sin(TAU * 300 * i / R)); }
    }
    function bahce(d, R) {      // yaprak hışırtısı, çok uzak şehir, serçeler
      let l = 0, h = 0, u = 0; for (let i = 0; i < d.length; i++) { const t = i / R, x = rn(1), es = 0.55 + 0.30 * sin(TAU * t / 6.4) + 0.15 * sin(TAU * t / 2.6 + 1); l += 0.36 * (x - l); h += 0.05 * (l - h); u += 0.012 * (x - u); d[i] = (l - h) * 0.055 * es * es + u * 0.55; }
      for (let k = 0; k < 15; k++) { let t = rs(0.2, d.length / R - 1.6); const n = floor(rs(1, 6)), f = rs(3300, 4900), g = pow(Math.random(), 2) * 0.10 + 0.012, tur = Math.random(); for (let j = 0; j < n; j++) { const s = rs(0.035, 0.085), i0 = floor(t * R), m = floor(s * R); let p = 0; for (let i = 0; i < m && i0 + i < d.length; i++) { const q = i / m, fr = f * (tur < 0.5 ? 1 + 0.28 * sin(PI * q) : 1.25 - 0.42 * q) * (1 + 0.02 * sin(TAU * 60 * i / R)); p += TAU * fr / R; d[i0 + i] += (sin(p) + 0.18 * sin(2 * p)) * g * sin(PI * q); } t += s + rs(0.05, 0.16); } }
    }
    const HIZ = { ugultu: 16000, bahce: 24000 }, OZEL = { saat, yanki, ugultu: () => dongu(HIZ.ugultu, 13, ugultu), bahce: () => dongu(HIZ.bahce, 17, bahce) };
    return { T, HIZ, yap(ad) { if (OZEL[ad]) return OZEL[ad](); const [sur, , f] = T[ad], d = yeni(sur); f(d); return bitir(d); } };
  }

  // ================= 2) Kuruluş =================
  const { abs, tanh, min, random, floor } = Math, rn = a => (random() * 2 - 1) * a, SEVIYE = 0.55;
  let ctx = null, S = null, ana = null, kuru = null, yan = null, yanG = null, icG = null, disG = null, disF = null, acik = true, F = 48000, zemin = 'mozaik', ortamAcik = true;
  try { acik = localStorage.getItem('ay.ses') !== '0'; } catch (e) { }
  const deneme = () => typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;      // ölçüm sayfası
  function baslat() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)(); F = ctx.sampleRate; S = sentez(F); ana = ctx.createGain(); ana.gain.value = acik ? SEVIYE : 0; ana.connect(ctx.destination);
        // yumuşak sınırlayıcı: üst üste gelen sesler hiçbir zaman çatlamaz (en çok ~0,85)
        const s = ctx.createWaveShaper(), n = 2049, c = new Float32Array(n), on = ctx.createGain(); for (let i = 0; i < n; i++) { const r = (i / (n - 1) * 2 - 1) * 3, a = abs(r); c[i] = Math.sign(r) * (a < 1 ? a : 1 + 0.52 * tanh((a - 1) / 0.52)); } s.curve = c; on.gain.value = 1 / 3; on.connect(s).connect(ana);
        kuru = ctx.createGain(); kuru.connect(on); yan = ctx.createConvolver(); yan.normalize = false; yan.buffer = tampon(S.yap('yanki'), F); yanG = ctx.createGain(); yanG.gain.value = 0.20; yan.connect(yanG).connect(on);
        icG = ctx.createGain(); disG = ctx.createGain(); disF = ctx.createBiquadFilter(); disF.type = 'lowpass'; disF.frequency.value = 900; icG.gain.value = 0; disG.gain.value = 0; icG.connect(on); disG.connect(disF).connect(on);
        if (!deneme()) { isin(); yerBak(); setInterval(yerBak, 300); }
      } catch (e) { if (!kuru) { ctx = null; return; } }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => { });
  }
  function degistir() { acik = !acik; if (ana) ana.gain.value = acik ? SEVIYE : 0; try { localStorage.setItem('ay.ses', acik ? '1' : '0'); } catch (e) { } return acik; }
  const tampon = (d, R) => { const b = ctx.createBuffer(1, d.length, R); b.copyToChannel(d, 0); return b; };

  // Bütün örnekler önceden hazırlansın: ilk çalışta takılma olmasın
  const depo = {}, sonK = {};
  function isin() {
    const L = []; for (const ad in S.T) L.push(ad); for (const ad in S.T) for (let i = 1; i < S.T[ad][1]; i++) L.push(ad); L.push('saat', 'ugultu', 'bahce'); let k = 0, w = null;
    const gelen = (ad, d) => { const q = (depo[ad] ||= []), n = S.T[ad]?.[1] || 1; if (q.length < n) q.push(tampon(d, S.HIZ[ad] || F)); if (ad === 'ugultu' || ad === 'bahce') { const s = ctx.createBufferSource(); s.buffer = q[0]; s.loop = true; s.connect(ad === 'ugultu' ? icG : disG); s.start(); } };
    const elle = () => { if (k >= L.length) return; const ad = L[k++]; try { gelen(ad, S.yap(ad)); } catch (e) { } setTimeout(elle, 30); };
    try { w = new Worker(URL.createObjectURL(new Blob([`const S=(${sentez})(${F});onmessage=e=>{const d=S.yap(e.data);postMessage(d,[d.buffer]);};`], { type: 'text/javascript' }))); } catch (e) { setTimeout(elle, 400); return; }
    w.onmessage = e => { gelen(L[k], e.data); if (++k < L.length) w.postMessage(L[k]); else w.terminate(); }; w.onerror = e => { e.preventDefault?.(); w.terminate(); setTimeout(elle, 100); }; w.postMessage(L[0]);
  }

  // ================= 3) Çalma =================
  // Kazançlar: tepesi 1 olan örneğin çarpanı. Duyulan yükseklik (sesOlc) eski sürümün düzeyine ayarlandı.
  const KAZ = { mozaik: 0.048, parke: 0.047, asfalt: 0.0335, cim: 0.0091, zipla: 0.0359, indi: 0.1006, tus: 0.163, sil: 0.112, dogru: 0.2, yanlis: 0.25, takim: 0.111, elendin: 0.3, olum: 0.165, numara: 0.11, firlat: 0.0289, tikirti: 0.0179, sis: 0.146, flas: 0.913, sersem: 0.32, yavas: 0.0586, tuzak: 0.1907, dondun: 0.26, deklansor: 0.1055, motor: 0.034, kutu: 0.14, lap: 0.4, dap: 0.4, zil: 0.089, duduk: 0.134, sayim: 0.121, bayrak: 0.12, sayi: 0.139, kazandi: 0.23, kaybetti: 0.152, tik: 0.194, saat: 0.069 };
  // Eski sürümde bundan kısık olan ses hiç çalınmıyordu (ses < 0,003): aynı uzaklıkta yine duyulmaz
  const ESIK = { mozaik: 0.043, parke: 0.043, asfalt: 0.043, cim: 0.043, zipla: 0.05, indi: 0.019, olum: 0.02, firlat: 0.025, tikirti: 0.03, sis: 0.01, flas: 0.005, sersem: 0.006, yavas: 0.012, tuzak: 0.006, deklansor: 0.01, saat: 0.043 };
  function ornek(ad) { const L = (depo[ad] ||= []); if (!L.length) L.push(tampon(S.yap(ad), F)); let i = floor(random() * L.length); if (L.length > 1 && i === sonK[ad]) i = (i + 1) % L.length; sonK[ad] = i; return L[i]; }
  // g: ses gücü · o.sap: çalma hızı sapması · o.yanki (0..1) · o.gec: gecikme (sn) · o.sur: bu süre boyunca döngü
  function cal(ad, g = 1, o = {}) {
    if (!ctx || !acik || !(g >= (ESIK[ad] || 0.004))) return; const s = ctx.createBufferSource(), v = ctx.createGain(), t = ctx.currentTime + (o.gec || 0), y = o.yanki ?? 1; s.buffer = ornek(ad); s.playbackRate.value = 1 + rn(o.sap ?? 0.03); v.gain.value = g * KAZ[ad]; s.connect(v); v.connect(kuru); if (y > 0) { const w = ctx.createGain(); w.gain.value = y; v.connect(w).connect(yan); }
    s.start(t); if (o.sur) { s.loop = true; v.gain.setValueAtTime(g * KAZ[ad], t + o.sur - 0.12); v.gain.linearRampToValueAtTime(0, t + o.sur); s.stop(t + o.sur + 0.02); }
  }

  // ================= 4) Dinleyen nerede: yankı, çevre sesi ve (herkes için ortak) adım zemini buna göre =================
  const ORTAM = { ic: 0.019, icDis: 0.006, dis: 0.018, disIc: 0.009 };      // içeride: uğultu + camdan bahçe · dışarıda: bahçe + okuldan uğultu
  function yerBak() {
    let ic = 1, y = 0.13, z = 'mozaik';
    try {
      const p = typeof Sahne !== 'undefined' && Sahne.camera ? Sahne.camera.position : null; if (p && typeof Okul !== 'undefined') {
        const B = Okul.BINA; ic = p.x > B.x1 && p.x < B.x2 && p.z > B.z1 && p.z < B.z2 && p.y < 7.2 ? 1 : 0;
        if (ic) { const ad = Okul.odaAdi(p.x, p.y, p.z) || ''; y = /Koridor|Hol|Merdiven/.test(ad) ? 0.24 : 0.13; if (/Kütüphane|Müzik|Müdür|Öğretmen/.test(ad)) z = 'parke'; } else { y = 0.035; z = (abs(p.x) < 26.3 && p.z > -14 && p.z < 13) || (p.x > -15 && p.x < 16 && p.z >= 13) ? 'asfalt' : 'cim'; }
      }
    } catch (e) { }
    zemin = z; if (!ctx || !icG) return; const t = ctx.currentTime, a = ortamAcik && !(typeof document !== 'undefined' && document.hidden) ? 1 : 0;
    yanG.gain.setTargetAtTime(y, t, 0.25); icG.gain.setTargetAtTime(a * (ic ? ORTAM.ic : ORTAM.disIc), t, 0.5); disG.gain.setTargetAtTime(a * (ic ? ORTAM.icDis : ORTAM.dis), t, 0.5); disF.frequency.setTargetAtTime(ic ? 900 : 9000, t, 0.4);
  }

  // sersemleyince kulak çınlaması
  function cinla(sure) {
    if (!ctx || !acik) return; const t = ctx.currentTime; for (const [f, g0] of [[3400, 0.068], [3401.7, 0.022], [5180, 0.012]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0008, t + sure); o.connect(g).connect(kuru); o.start(t); o.stop(t + sure + 0.05); }
  }
  let kalp = 0;

  return {
    baslat, degistir, get acik() { return acik; }, cinla,
    adim(k = 1, kos) { cal(zemin, (kos ? 1.71 : 1) * k, { sap: 0.06 }); },
    zipla(k = 1) { cal('zipla', k); },
    indi(guc = 8, k = 1) { cal('indi', min(0.22, guc * 0.02) / 0.16 * k); },
    tus() { cal('tus', 1, { yanki: 0.2, sap: 0.05 }); },
    sil() { cal('sil', 1, { yanki: 0.2 }); },
    dogru() { cal('dogru', 1, { sap: 0, yanki: 0.6 }); },
    yanlis() { cal('yanlis', 1, { sap: 0, yanki: 0.4 }); },
    takim() { cal('takim', 1, { sap: 0, yanki: 0.6 }); },
    elendin() { cal('elendin', 1, { sap: 0 }); },
    olum(k = 1) { cal('olum', k); },
    numaraDegisti() { cal('numara', 1, { sap: 0, yanki: 0.6 }); },
    firlat(k = 1) { cal('firlat', k, { sap: 0.06 }); },
    tikirti(k = 1) { cal('tikirti', k); },
    sis(k = 1) { cal('sis', k); },
    flas(k = 1) { cal('flas', k); },
    sersem(k = 1) { cal('sersem', k); },
    yavas(k = 1) { cal('yavas', k); },
    saatCal(k = 1, sure = 8) { cal('saat', k, { sur: sure, sap: 0.01 }); },
    tuzakKapan(k = 1) { cal('tuzak', k); },
    dondun() { cal('dondun', 1, { yanki: 0.6 }); },
    deklansor(k) { cal('deklansor', k ?? 1); if (k === undefined) cal('motor', 1, { gec: 0.16, yanki: 0.4 }); },      // kartın çıkışını yalnız çeken duyar
    kutuAl() { cal('kutu', 1, { sap: 0, yanki: 0.5 }); },
    uyari() { cal(kalp++ % 2 ? 'dap' : 'lap', 1, { sap: 0.015, yanki: 0 }); },      // kalp atışı: sıklığını oyun belirler
    bayrak() { cal('bayrak', 1, { sap: 0 }); },
    sayi() { cal('sayi', 1, { sap: 0 }); },
    geriSayim() { cal('sayim', 1, { sap: 0 }); },
    basla() { cal('duduk', 1, { sap: 0 }); },
    zil() { cal('zil', 1, { sap: 0 }); },
    kazandi() { cal('kazandi', 1, { sap: 0 }); },
    kaybetti() { cal('kaybetti', 1, { sap: 0 }); },
    tik() { cal('tik', 1, { yanki: 0.15, sap: 0.05 }); },
    ortam(a) { ortamAcik = !!a; yerBak(); },      // çevre seslerini aç/kapa (isteğe bağlı)
    _sinama: { KAZ, ESIK, ORTAM, sentez, depo, SEVIYE, zeminSec(z) { zemin = z; }, yankiSec(g) { yanG.gain.value = g; }, get zemin() { return zemin; } },
  };
})();
