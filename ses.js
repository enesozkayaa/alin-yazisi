// =============================================================
// Alın Yazısı - oyun sesleri (hepsi kodla üretilir, dosya yok)
// Çoğu fonksiyon bir "k" (0..1 ses gücü) alır: uzaktaki ses daha kısık duyulur.
// =============================================================

const Ses = (() => {
  let ctx = null, ana = null, acik = true;
  try { acik = localStorage.getItem('ay.ses') !== '0'; } catch (e) { }
  const SEVIYE = 0.55;
  function baslat() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ana = ctx.createGain(); ana.gain.value = acik ? SEVIYE : 0; ana.connect(ctx.destination); } catch (e) { return; }
      ambiyans();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function degistir() { acik = !acik; if (ana) ana.gain.value = acik ? SEVIYE : 0; try { localStorage.setItem('ay.ses', acik ? '1' : '0'); } catch (e) { } return acik; }
  function ton(f, sure, tip = 'sine', ses = 0.3, f2 = null, gecikme = 0) {
    if (!ctx || !acik || ses < 0.003) return;
    const t = ctx.currentTime + gecikme, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + sure);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(ses, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + sure);
    o.connect(g).connect(ana); o.start(t); o.stop(t + sure + 0.02);
  }
  let gB = null;
  function gurultuB() { if (!gB) { gB = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = gB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return gB; }
  function gurultu(sure, ses = 0.3, fGecis = 1200, tip = 'bandpass', gecikme = 0, q = 1, f2 = null, atak = 0) {
    if (!ctx || !acik || ses < 0.003) return;
    const t = ctx.currentTime + gecikme, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = gurultuB(); f.type = tip; f.frequency.setValueAtTime(fGecis, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + sure); f.Q.value = q;
    if (atak) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(ses, t + atak); } else g.gain.setValueAtTime(ses, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + sure);
    s.connect(f).connect(g).connect(ana); s.start(t, Math.random()); s.stop(t + sure + 0.02);
  }
  // okul koridorunun hafif uğultusu
  function ambiyans() {
    if (!ctx) return;
    const s = ctx.createBufferSource(); s.buffer = gurultuB(); s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.value = 0.025;
    s.connect(f).connect(g).connect(ana); s.start();
  }
  // sersemleyince kulak çınlaması
  let cinlama = null;
  function cinla(sure) {
    if (!ctx || !acik) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 3400; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.08, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + sure);
    o.connect(g).connect(ana); o.start(t); o.stop(t + sure + 0.05); cinlama = o;
  }

  return {
    baslat, degistir, get acik() { return acik; }, cinla,
    adim(k = 1, kos) { gurultu(0.06, (kos ? 0.12 : 0.07) * k, 700 + Math.random() * 500, 'bandpass', 0, 1.5); },
    zipla(k = 1) { gurultu(0.1, 0.06 * k, 1600, 'bandpass', 0, 1); },
    indi(guc = 8, k = 1) { gurultu(0.16, Math.min(0.22, guc * 0.02) * k, 500, 'lowpass'); },
    tus() { ton(1500 + Math.random() * 300, 0.03, 'square', 0.05); gurultu(0.02, 0.05, 4000, 'highpass'); },
    sil() { ton(700, 0.04, 'square', 0.05); },
    dogru() { [880, 1175, 1568].forEach((f, i) => ton(f, 0.18, 'triangle', 0.18, null, i * 0.07)); gurultu(0.3, 0.1, 5000, 'highpass', 0.05); },
    yanlis() { ton(160, 0.35, 'sawtooth', 0.16, 110); ton(150, 0.35, 'square', 0.08, 100, 0.02); },
    takim() { ton(520, 0.12, 'triangle', 0.14); ton(390, 0.2, 'triangle', 0.14, null, 0.12); },
    elendin() { ton(600, 0.9, 'sawtooth', 0.12, 90); gurultu(0.5, 0.2, 800, 'lowpass', 0, 1, 200); },
    olum(k = 1) { ton(420, 0.5, 'triangle', 0.12 * k, 140); gurultu(0.25, 0.15 * k, 600, 'lowpass'); },
    numaraDegisti() { gurultu(0.4, 0.12, 600, 'bandpass', 0, 2, 3000, 0.05); ton(660, 0.12, 'sine', 0.1, null, 0.25); ton(990, 0.18, 'sine', 0.1, null, 0.35); },
    firlat(k = 1) { gurultu(0.22, 0.12 * k, 900, 'bandpass', 0, 1, 2600, 0.04); },
    tikirti(k = 1) { for (let i = 0; i < 3; i++) gurultu(0.04, 0.1 * k, 2500, 'bandpass', i * 0.12, 6); },
    sis(k = 1) { gurultu(2.2, 0.3 * k, 1800, 'bandpass', 0, 0.6, 500, 0.05); gurultu(0.15, 0.25 * k, 600, 'lowpass'); },
    flas(k = 1) { gurultu(0.12, 0.7 * k, 3000, 'lowpass', 0, 0.7); gurultu(0.5, 0.3 * k, 400, 'lowpass', 0.01, 1, 120); ton(80, 0.3, 'sine', 0.3 * k, 40); },
    sersem(k = 1) { gurultu(0.2, 0.5 * k, 1200, 'lowpass'); for (let i = 0; i < 6; i++) ton(1800 + i * 300, 0.25, 'triangle', 0.06 * k, null, i * 0.05); },
    yavas(k = 1) { gurultu(0.5, 0.25 * k, 300, 'lowpass', 0, 1, 100); for (let i = 0; i < 5; i++) ton(200 + Math.random() * 200, 0.12, 'sine', 0.06 * k, 80, 0.1 + i * 0.12); },
    saatCal(k = 1, sure = 8) {
      for (let t = 0; t < sure; t += 0.12) { ton(t % 0.5 < 0.25 ? 2200 : 2400, 0.08, 'square', 0.07 * k, null, t); }
    },
    tuzakKapan(k = 1) { gurultu(0.06, 0.5 * k, 2800, 'bandpass', 0, 3); ton(300, 0.15, 'square', 0.12 * k, 120); },
    dondun() { ton(1600, 0.6, 'sine', 0.1, 400); gurultu(0.5, 0.15, 6000, 'highpass'); },
    deklansor(k = 1) { gurultu(0.03, 0.3 * k, 3000, 'bandpass', 0, 2); gurultu(0.05, 0.25 * k, 1500, 'bandpass', 0.08, 2); },
    kutuAl() { [660, 880, 1320].forEach((f, i) => ton(f, 0.12, 'triangle', 0.14, null, i * 0.05)); },
    uyari() { ton(980, 0.08, 'square', 0.07); },
    bayrak() { [523, 784, 1046].forEach((f, i) => ton(f, 0.2, 'square', 0.1, null, i * 0.08)); },
    sayi() { [523, 659, 784, 1046, 1318].forEach((f, i) => ton(f, 0.25, 'triangle', 0.16, null, i * 0.08)); },
    geriSayim() { ton(660, 0.15, 'square', 0.12); },
    basla() { ton(880, 0.12, 'square', 0.12); ton(1320, 0.4, 'square', 0.12, null, 0.1); },
    zil() { for (let i = 0; i < 10; i++) ton(1250, 0.07, 'square', 0.08, null, i * 0.09); },
    kazandi() { [523, 659, 784, 1046, 1318].forEach((f, i) => ton(f, 0.35, 'triangle', 0.16, null, i * 0.11)); },
    kaybetti() { [392, 330, 262, 196].forEach((f, i) => ton(f, 0.4, 'triangle', 0.14, null, i * 0.16)); },
    tik() { ton(1000, 0.04, 'square', 0.05); },
  };
})();
