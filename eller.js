// =============================================================
// Alın Yazısı - ELLER (birinci şahıs): önkol, el ve elde seçili eşya
// Kullanım: const e = Eller.yap(kamera, sahne)  → her kare e.guncelle(dt, durum); olay: e.at(tur), e.foto(); e.gizle(true) (elenince), e.renk(hex) hırka rengi
// durum: { hiz (m/sn), kos, egik, yerde, esya: 'sis'|'flas'|'dikkat'|'sersem'|'yavas'|'tuzak'|'kamera'|null, donmus, yaziyor, yazi: '42' (yazılan haneler) }
//
// KURALLAR:
//  · Hiçbir şey ekranın ortasını örtmez: en yüksek nokta ekranın alt üçte birindedir (alın sayısı hep görünür).
//  · Bütün takım kameraya doğru 0,35 oranında küçültülür: görüntü aynıdır ama duvara girmez.
//  · Dar görüşte (dürbün, fotoğraf çekimi: fov < 48°) kendiliğinden çizilmez.
//  · Kavrama hesapla bulunur: parmaklar eşyaya değene kadar kapanır (coz), elle açı yazılmaz.
// =============================================================
const Eller = (() => {
  const T = THREE, PI = Math.PI, { sin, cos, min, max, abs, exp, hypot } = Math, kis = (v, a, b) => (v < a ? a : v > b ? b : v), yum = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const V3 = (a, b, c) => new T.Vector3(a, b, c), OLCEK = 0.35, yak = (dt, h) => 1 - exp(-dt / h);

  // ================= 1) Model =================
  const V = EllerVeri; let elG = null;
  const ac = (s, K) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new K(u.buffer); };
  function elGeo() {
    if (elG) return elG; const g = elG = new T.BufferGeometry(), P = ac(V.P, Int16Array), F = new Float32Array(P.length); for (let i = 0; i < P.length; i++) F[i] = P[i] / 32767 * V.ol;
    g.setAttribute('position', new T.BufferAttribute(F, 3)); g.setAttribute('normal', new T.BufferAttribute(ac(V.N, Int8Array), 3, true)); g.setAttribute('aEl', new T.BufferAttribute(ac(V.E, Uint8Array), 4, true)); g.setAttribute('aTr', new T.BufferAttribute(ac(V.T, Int8Array), 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(ac(V.KI, Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(ac(V.KW, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(ac(V.I, Uint16Array), 1)); return g;
  }
  // kemiklerin duruş eksenleri (el uzayında) ve bir öncekine göre dönüşleri
  const KQ = V.kemik.map(k => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(k[3], k[6], k[9], 0, k[4], k[7], k[10], 0, k[5], k[8], k[11], 0, 0, 0, 0, 1))), KP = V.kemik.map(k => V3(k[0], k[1], k[2])), GORE = KQ.map((q, i) => (i === 0 || i === 16 || (i - 1) % 3 === 0 ? q.clone() : KQ[i - 1].clone().invert().multiply(q)));

  // Kol: beyaz gömlek manşeti + lastikli, örgü hırka kolu (önkol kemiğinin uzayı: bilek 0, dirsek -Y)
  let kolG = null;
  function kolGeo() {
    if (kolG) return kolG; const N = 48, P = [], No = [], U = [], A = [], I = [], sur = (sat, tip, f) => {      // sat: [y, ax, bz, boy]
      const b0 = P.length / 3, nok = (i, a) => { const s = sat[i], d = f ? f(a, s[0], s[3]) : 0; return V3(sin(a) * (s[1] + d), s[0], cos(a) * (s[2] + d)); };
      for (let i = 0; i < sat.length; i++) for (let j = 0; j <= N; j++) { const a = j / N * 2 * PI, p = nok(i, a), u = nok(i, a + 0.02).sub(nok(i, a - 0.02)), v = nok(min(i + 1, sat.length - 1), a).sub(nok(max(i - 1, 0), a)), n = u.cross(v).normalize(); P.push(p.x, p.y, p.z); No.push(-n.x, -n.y, -n.z); U.push(j / N * 0.216, sat[i][3]); A.push(tip); }
      for (let i = 0; i < sat.length - 1; i++) for (let j = 0; j < N; j++) { const a = b0 + i * (N + 1) + j, b = a + N + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    };
    const boyla = L => { let u = 0; return L.map((s, i) => { if (i) u += hypot(s[0] - L[i - 1][0], s[1] - L[i - 1][1]); return [s[0], s[1], s[2], u]; }); };
    // gömlek manşeti: içi, yuvarlak ağzı, dışı
    sur(boyla([[-0.040, 0.0300, 0.0225], [-0.0200, 0.0303, 0.0229], [-0.0152, 0.0306, 0.0232], [-0.0142, 0.0312, 0.0238], [-0.0146, 0.0320, 0.0246], [-0.0160, 0.0324, 0.0250], [-0.0300, 0.0328, 0.0255], [-0.0520, 0.0330, 0.0258]]), 0, (a, y) => 0.0005 * sin(a * 3 + y * 90) + 0.0006 * yum(0.35, 0.0, abs(a - 2.2)));
    // hırka lastiği
    sur(boyla([[-0.0440, 0.0338, 0.0266], [-0.0300, 0.0342, 0.0271], [-0.0274, 0.0350, 0.0279], [-0.0268, 0.0362, 0.0291], [-0.0276, 0.0374, 0.0303], [-0.0300, 0.0381, 0.0310], [-0.0420, 0.0384, 0.0314], [-0.0560, 0.0385, 0.0318], [-0.0700, 0.0386, 0.0322], [-0.0790, 0.0392, 0.0330]]), 1, (a, y) => 0.0007 * sin(a * 2 + 1));
    // örgü kol: lastiğin üstünde bollaşır, kıvrılır
    const R = []; for (let i = 0; i <= 34; i++) { const t = i / 34, y = -0.0775 - t * 0.300, s = yum(0, 0.13, t); R.push([y, 0.0388 + s * 0.0100 + t * 0.0070, 0.0326 + s * 0.0110 + t * 0.0120]); }
    sur(boyla(R), 2, (a, y) => { const t = (-0.0775 - y) / 0.300, g = yum(0, 0.10, t); return g * (0.0034 * sin(y * 74 + 1.5 * sin(a + 0.7) + 0.6) * (0.55 + 0.45 * sin(a * 2 + y * 21)) + 0.0021 * sin(y * 141 - 2.1 * cos(a * 1.0 + 2.0)) * (0.5 + 0.5 * cos(a - 1.1)) + 0.0016 * sin(a * 3 + y * 30)); });
    kolG = new T.BufferGeometry(); kolG.setAttribute('position', new T.Float32BufferAttribute(P, 3)); kolG.setAttribute('normal', new T.Float32BufferAttribute(No, 3)); kolG.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); kolG.setAttribute('aTip', new T.Float32BufferAttribute(A, 1)); kolG.setIndex(I); return kolG;
  }

  // ================= 2) Malzemeler =================
  const zDon = { value: 0 }, zHirka = { value: new T.Color(0x263556) }, gurultuU = () => (typeof Gorsel !== 'undefined' ? Gorsel.ORTAK.zGurultu : { value: null });
  // yükseklikten eğim: h metre (küçültme payı burada verilir)
  const KABART = /* glsl */`
vec3 zKabart( vec3 p, vec3 n, float h ) { vec3 a = dFdx( p ), b = dFdy( p ), r1 = cross( b, n ), r2 = cross( n, a ); float d = dot( a, r1 ); vec3 g = sign( d ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) * ${OLCEK.toFixed(3)}; return normalize( abs( d ) * n - g ); }`;
  let tenM = null, kolM = null;
  function tenMat() {
    if (tenM) return tenM; const m = tenM = new T.MeshStandardMaterial({ color: new T.Color(0xcda995), roughness: 0.55, metalness: 0 }), gu = gurultuU();
    m.onBeforeCompile = s => {
      if (typeof Gorsel !== 'undefined') Gorsel.ortakEkle(s); s.uniforms.zGurE = gu; s.uniforms.zDon = zDon;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aEl; attribute vec2 aTr; varying vec4 vEl; varying vec2 vTr; varying vec3 vOb, vObN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvEl = aEl; vTr = aTr * 4.0; vOb = position; vObN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
uniform sampler2D zGurE; uniform float zDon; varying vec4 vEl; varying vec2 vTr; varying vec3 vOb, vObN; float zTr = 0.0, zYu = 0.0, zPal, zQ, zAvuc;
vec4 zUc( vec3 p, vec3 w ) { return texture2D( zGurE, p.yz ) * w.x + texture2D( zGurE, p.xz + 0.37 ) * w.y + texture2D( zGurE, p.xy + 0.71 ) * w.z; }
float zCan( float x, float g ) { x /= g; return exp( - x * x ); }${KABART}`)
        .replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
	{
		vec3 zw = pow( abs( normalize( vObN ) ), vec3( 4.0 ) ); zw /= zw.x + zw.y + zw.z; vec4 g1 = zUc( vOb * 7.0, zw ), g2 = zUc( vOb * 34.0, zw ), g3 = zUc( vOb * 120.0, zw );
		zQ = vEl.x * 3.4; zPal = smoothstep( 0.42, 0.66, vEl.y ); zAvuc = smoothstep( 0.90, 0.99, vEl.w ); float sirt = 1.0 - zPal, par = 1.0 - zAvuc, bas = step( 0.70, vEl.w ) * par; vec3 c = diffuseColor.rgb;
		// tırnak: a yan, b boy
		float e = pow( pow( abs( vTr.x ), 2.6 ) + pow( abs( vTr.y ), 2.8 ), 1.0 / 2.7 ), ust = smoothstep( 0.40, 0.28, vEl.y ) * par; zTr = smoothstep( 1.02, 0.95, e ) * ust; float hal = zCan( e - 1.05, 0.07 ) * ust * smoothstep( 1.15, 0.75, vTr.y );
		c *= 1.0 + ( g1.r - 0.5 ) * 0.26 + ( g2.g - 0.5 ) * 0.14; c = mix( c, c * vec3( 1.13, 1.06, 1.04 ), zPal * 0.75 );
		float kiz = 0.50 * zPal * ( 0.6 + 0.8 * g1.g ) + sirt * par * ( 0.62 * zCan( zQ - 1.0, 0.17 ) + 0.46 * zCan( zQ - 2.0, 0.17 ) ) + 0.55 * par * smoothstep( 2.35, 3.0, zQ ) + 0.35 * sirt * par * zCan( zQ - 0.02, 0.16 ) + sirt * zAvuc * 0.40 * smoothstep( 0.066, 0.086, vOb.y ); c = mix( c, c * vec3( 1.05, 0.80, 0.75 ), clamp( kiz, 0.0, 1.0 ) * 0.60 );
		float dm = texture2D( zGurE, vec2( vOb.x * 5.5 + vOb.y * 1.4, vOb.y * 1.9 + 0.13 ) ).r, da = zCan( dm - 0.50, 0.020 ) * sirt * zAvuc * smoothstep( 0.004, 0.022, vOb.y ) * smoothstep( 0.092, 0.066, vOb.y ); c = mix( c, c * vec3( 0.80, 0.93, 0.98 ), da * 0.40 );
		// kıvrım çizgileri
		float x = vOb.x * 1000.0, kir = 0.0, bk = ( g2.r - 0.5 );
		float e1 = zCan( zQ - 1.0, 0.150 ), e2 = zCan( zQ - 2.0, 0.120 ), di = pow( 0.5 + 0.5 * sin( ( zQ + bk * 0.07 ) * 88.0 + sin( x * 0.55 ) * 0.7 ), 2.5 ); kir += sirt * par * ( 1.0 - bas * zCan( zQ - 1.0, 0.4 ) ) * ( e1 * di * 0.00042 + e2 * pow( 0.5 + 0.5 * sin( ( zQ + bk * 0.06 ) * 120.0 ), 2.5 ) * 0.00026 );
		float ck = zPal * par * ( zCan( zQ - 1.02 + bk * 0.05, 0.022 ) + 0.7 * zCan( zQ - 0.95 + bk * 0.05, 0.016 ) + zCan( zQ - 2.0 + bk * 0.05, 0.026 ) + ( 1.0 - bas ) * zCan( zQ - 0.44 + bk * 0.04, 0.020 ) );
		vec2 p = vOb.xy; float t1 = clamp( ( p.x + 0.038 ) / 0.056, 0.0, 1.0 ), cz1 = zCan( p.y - 0.0600 - 0.0150 * t1 * t1 + bk * 0.004, 0.0009 ) * step( p.x, 0.016 ), t2 = clamp( ( 0.034 - p.x ) / 0.060, 0.0, 1.0 ), cz2 = zCan( p.y - 0.0590 + 0.0190 * t2 * t2 + bk * 0.004, 0.0009 ) * step( - 0.030, p.x ), cz3 = zCan( length( p - vec2( 0.0400, 0.0270 ) ) - 0.0330 + bk * 0.003, 0.0010 ) * step( p.x, 0.034 ) * step( 0.004, p.y ); float av = zPal * zAvuc * max( cz1, max( cz2, cz3 ) );
		kir += ck * 0.00050 + av * 0.00055; zYu = - kir + ( g3.r - 0.5 ) * 0.00016 * ( 1.0 - zTr ) + ( g2.b - 0.5 ) * 0.00030 * ( 1.0 - zTr ) - hal * 0.00030; c *= 1.0 - 0.34 * clamp( ck + av, 0.0, 1.0 ) - 0.16 * clamp( kir * 2400.0, 0.0, 1.0 ) * sirt;
		// tırnak rengi: yatak pembe, dipte ay, uçta beyaz
		vec3 ti = mix( c * vec3( 1.10, 0.93, 0.90 ) + 0.045, vec3( 0.80, 0.70, 0.62 ), smoothstep( 0.66, 0.78, vTr.y + 0.10 * vTr.x * vTr.x ) * 0.75 ); ti = mix( ti, ti * 1.10 + 0.035, smoothstep( 0.30, 0.0, length( vec2( vTr.x * 0.8, ( vTr.y + 1.02 ) * 1.4 ) ) - 0.35 ) * 0.7 ); c = mix( c, ti, zTr ); c *= 1.0 - 0.42 * hal;
		float ao = smoothstep( 0.05, 0.92, vEl.z ) * smoothstep( - 0.024, - 0.008, vOb.y ); c *= mix( vec3( 0.40, 0.24, 0.20 ), vec3( 1.0 ), ao );
		float bz = zDon * smoothstep( 0.25, 0.75, g1.b * 0.6 + g2.r * 0.5 + ( 1.0 - zDon ) * - 0.2 ); c = mix( c, vec3( 0.62, 0.80, 0.90 ) * ( 0.75 + 0.5 * g2.g ), bz * 0.78 + zDon * 0.14 ); diffuseColor.rgb = c;
	}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( mix( 0.50, 0.62, zPal ) + ( texture2D( zGurE, vOb.xy * 60.0 ).g - 0.5 ) * 0.16, 0.24, zTr ); roughnessFactor = mix( roughnessFactor, 0.22, zDon * 0.6 );')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tnormal = zKabart( - vViewPosition, normal, zYu );')
        // derinin altından geçen ışık: gölge sınırı kızarır
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\t{ float zf = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 ); reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * vec3( 0.16, 0.05, 0.03 ) * ( 0.35 + zf ); reflectedLight.directDiffuse *= vec3( 1.03, 0.99, 0.98 ); }');
    }; m.customProgramCacheKey = () => 'ay-ten'; return m;
  }
  function kolMat() {
    if (kolM) return kolM; const m = kolM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, side: T.DoubleSide }), gu = gurultuU();
    m.onBeforeCompile = s => {
      if (typeof Gorsel !== 'undefined') Gorsel.ortakEkle(s); s.uniforms.zGurE = gu; s.uniforms.zDon = zDon; s.uniforms.zHirka = zHirka;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTip; varying float vTip; varying vec2 vKu; varying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvTip = aTip; vKu = uv; vOb = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
uniform sampler2D zGurE; uniform float zDon; uniform vec3 zHirka; varying float vTip; varying vec2 vKu; varying vec3 vOb; float zYu = 0.0, zTuy = 0.0;${KABART}`)
        .replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
	{
		vec4 g1 = texture2D( zGurE, vKu * 9.0 + 0.21 ), g2 = texture2D( zGurE, vKu * vec2( 60.0, 46.0 ) ); vec3 c; float gor;
		if ( vTip < 0.5 ) {      // gömlek: sık dokuma, manşet dikişi
			vec2 u = vKu * 1500.0; gor = 1.0 - smoothstep( 0.5, 1.6, max( fwidth( u.x ), fwidth( u.y ) ) ); float d = sin( u.x * 3.14159 ) * sin( u.y * 3.14159 ), di = smoothstep( 0.00045, 0.0002, abs( vOb.y + 0.0192 ) ) * step( 0.35, fract( vKu.x * 420.0 ) ); c = vec3( 0.80, 0.81, 0.83 ) * ( 0.96 + 0.05 * g1.r ) * ( 1.0 - di * 0.20 ) * ( 1.0 + d * 0.04 * gor ); zYu = d * 0.00003 * gor - di * 0.0002; c *= mix( 0.42, 1.0, smoothstep( 0.0165, 0.0215, vKu.y ) ); c *= 1.0 - 0.45 * smoothstep( - 0.0225, - 0.0275, vOb.y );
		} else if ( vTip < 1.5 ) { // lastik: düz ilmek, ters ilmek sıraları
			vec2 u = vKu / vec2( 0.0054, 0.0028 ); float r = abs( fract( u.x ) - 0.5 ) * 2.0, k = pow( 1.0 - r, 0.55 ), v = abs( fract( u.y + abs( fract( u.x * 2.0 ) - 0.5 ) * 0.9 ) - 0.5 ) * 2.0; gor = 1.0 - smoothstep( 0.30, 1.1, max( fwidth( u.x ), fwidth( u.y ) ) ); zYu = mix( 0.6, k, gor ) * 0.0013 + ( 1.0 - v * v ) * 0.00035 * gor; c = zHirka * mix( 0.80, mix( 0.40, 1.06, k ) * ( 1.0 - 0.30 * v * v * v ), gor ); c *= mix( 0.35, 1.0, smoothstep( 0.0145, 0.0205, vKu.y ) );
		} else {                   // düz örgü: V biçimli ilmekler
			vec2 u = vKu / vec2( 0.0048, 0.0036 ); u.x += ( g1.g - 0.5 ) * 0.5; float x = fract( u.x ) - 0.5, ax = abs( x ), y = fract( u.y + ax * 1.35 ) - 0.5, a = 1.0 - pow( abs( ax - 0.25 ) / 0.25, 2.2 ), b = 1.0 - pow( abs( y ) * 2.0, 3.0 ), h = a * ( 0.35 + 0.65 * b ); gor = 1.0 - smoothstep( 0.35, 1.2, max( fwidth( u.x ), fwidth( u.y ) ) ); zYu = mix( 0.55, h, gor ) * 0.0011; c = zHirka * mix( 0.80, 0.34 + 0.74 * h, gor );
		}
		if ( vTip > 0.5 ) { c *= 0.90 + 0.34 * ( g1.b - 0.3 ) + 0.30 * ( g2.r - 0.5 ) * gor; zYu += ( g2.g - 0.5 ) * 0.0004 * gor; zTuy = 1.0; }
		float bz = zDon * smoothstep( 0.30, 0.75, g1.b * 0.7 + g2.r * 0.4 ); c = mix( c, vec3( 0.66, 0.82, 0.91 ), bz * 0.75 + zDon * 0.10 ); diffuseColor.rgb = c;
	}`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tnormal = zKabart( - vViewPosition, normal, zYu );')
        // yün tüyü: kenarda yumuşak parıltı
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\t{ float zf = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 ) * zTuy; reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * zf * 1.4; reflectedLight.directDiffuse += reflectedLight.directDiffuse * zf * 0.7; }');
    }; m.customProgramCacheKey = () => 'ay-kol'; return m;
  }

  // ================= 3) Kavrama: açılar eşyaya göre çözülür =================
  // açı dizisi: parmak başına [kök büküm, yana açılma, orta, uç] × 4, başparmak [kök büküm, yana, burulma, orta, uç] → 21 sayı
  const QX = new T.Quaternion(), QY = new T.Quaternion(), QZ = new T.Quaternion(), EX = V3(1, 0, 0), EY = V3(0, 1, 0), EZ = V3(0, 0, 1), qa = new T.Quaternion(), pv = V3(0, 0, 0), N4 = [V3(), V3(), V3(), V3()], pi = V3(0, 0, 0);
  function zincir(f, a) {      // N4: eklem noktaları
    const k = f * 3 + 1, L = V.boy[f]; N4[0].copy(KP[k]); if (f < 4) qa.copy(KQ[k]).multiply(QZ.setFromAxisAngle(EZ, a[1])).multiply(QX.setFromAxisAngle(EX, a[0])); else qa.copy(KQ[k]).multiply(QZ.setFromAxisAngle(EZ, a[1])).multiply(QY.setFromAxisAngle(EY, a[2])).multiply(QX.setFromAxisAngle(EX, a[0]));
    const b1 = f < 4 ? a[2] : a[3], b2 = f < 4 ? a[3] : a[4]; N4[1].copy(pv.set(0, L[0], 0).applyQuaternion(qa)).add(N4[0]); qa.multiply(GORE[k + 1]).multiply(QX.setFromAxisAngle(EX, b1)); N4[2].copy(pv.set(0, L[1], 0).applyQuaternion(qa)).add(N4[1]); qa.multiply(GORE[k + 2]).multiply(QX.setFromAxisAngle(EX, b2)); N4[3].copy(pv.set(0, L[2], 0).applyQuaternion(qa)).add(N4[2]);
  }
  const ORNEK = [[0, 0.35, 0.10], [0, 0.75, 0.35], [1, 0.25, 0.5], [1, 0.75, 0.8], [2, 0.35, 1.0], [2, 1, 1.6]], ORNEKB = [[0, 0.85, 0.05], [1, 0.4, 0.4], [1, 0.9, 0.7], [2, 0.5, 1.2], [2, 1, 1.4]], SINIR = [[-0.25, 1.6], [-0.20, 0.20], [-0.10, 1.9], [-0.08, 1.25]], SINIRB = [[-0.55, 0.95], [-1.0, 0.7], [-0.7, 1.2], [-0.15, 1.05], [-0.20, 1.25]];
  function maliyet(f, a, S, o) {
    zincir(f, a); const r = V.yari[f]; let c = 0; for (const [s, t, w] of f < 4 ? ORNEK : ORNEKB) { pi.lerpVectors(N4[s], N4[s + 1], t); const g = (S(pi) - (r[s] + (r[s + 1] - r[s]) * t) + (o.basinc ?? 0.0010)) * 1000; c += g < 0 ? g * g * 9 : min(g, o.uzak ?? 13) ** 2 * w; }
    if (f < 4) c += (a[1] / 0.10) ** 2 * 2 + ((a[3] - 0.55 * a[2]) / 0.30) ** 2 * 2.2 + (a[0] / 1.2) ** 2; else { c += (a[0] / 0.7) ** 2 + (a[1] / 0.7) ** 2 + (a[2] / 0.6) ** 2 * 2 + (a[3] / 0.8) ** 2 + ((a[4] - 0.3) / 0.7) ** 2; if (o.bas) c += N4[3].distanceToSquared(pi.set(...o.bas)) * 1e6 / 100 * (o.basG ?? 3); }
    return c;
  }
  function coz(f, S, o = {}) {
    const LI = f < 4 ? SINIR : SINIRB, n = LI.length, basla = o.ilk ? [o.ilk] : f < 4 ? [[0.1, 0, 0.3, 0.2], [0.6, 0, 0.9, 0.5], [1.1, 0, 1.3, 0.7], [0.2, 0, 1.4, 0.8]] : [[0, 0, 0, 0.2, 0.3], [0.4, -0.4, 0.4, 0.3, 0.3], [0.6, 0.2, 0.2, 0.4, 0.5], [0, -0.7, 0.6, 0.2, 0.2]]; let en = null, enC = 1e9;
    for (const b of basla) { const a = b.slice(); let c = maliyet(f, a, S, o); for (let h = 0.32; h > 0.012; h *= 0.5) for (let t = 0; t < 4; t++) { let iyi = false; for (let i = 0; i < n; i++) for (const y of [h, -h]) { const e = a[i]; a[i] = kis(e + y, LI[i][0], LI[i][1]); const c2 = maliyet(f, a, S, o); if (c2 < c - 1e-6) { c = c2; iyi = true; } else a[i] = e; } if (!iyi) break; } if (c < enC) { enC = c; en = a; } }
    return en;
  }
  // biçimler (eşyanın kendi uzayında)
  const sil = (r, a, b) => p => { const d = hypot(p.x, p.z) - r, h = max(a - p.y, p.y - b); return min(max(d, h), 0) + hypot(max(d, 0), max(h, 0)); };
  const disk = (r, a, b) => p => { const d = hypot(p.x, p.y) - r, h = max(a - p.z, p.z - b); return min(max(d, h), 0) + hypot(max(d, 0), max(h, 0)); };
  const kut = (cx, cy, cz, hx, hy, hz, r = 0.003) => p => { const x = abs(p.x - cx) - hx + r, y = abs(p.y - cy) - hy + r, z = abs(p.z - cz) - hz + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; };

  // ================= 4) Duruşlar (kamera uzayı: +x sağ, +y yukarı, -z ileri; metre) =================
  const eksen = (y, x) => { const Y = V3(...y).normalize(), X = V3(...x); X.addScaledVector(Y, -X.dot(Y)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, V3().crossVectors(X, Y))); };
  // C: eşyanın ortası · el: el eksenleri [parmak yönü, başparmak yanı] · F: bilekten dirseğe yön · h: eşya ortasının el uzayındaki yeri · ey, ez: eşyanın üstü ve yüzü (el uzayında; kam: kamera uzayında)
  const YUMRUK = { el: [[-0.42, 0.30, -0.86], [-0.10, 0.93, 0.30]], F: [0.30, -0.62, 0.72] }, kavra = (R, S, C, ek = {}) => ({ ...YUMRUK, C, h: [-0.004, 0.070, 0.0125 + R], ey: [0.968, 0.25, 0], ez: [-0.22, 0.88, -0.42], S, bas: [0.030, 0.088, 0.0125 + R * 2 + 0.004], ...ek });
  const DURUS = {
    sis: kavra(0.0310, sil(0.0310, -0.0615, 0.0555), [0.160, -0.222, -0.415]), flas: kavra(0.0232, sil(0.0232, -0.0605, 0.054), [0.158, -0.222, -0.412]), sersem: kavra(0.0288, sil(0.0288, -0.0560, 0.048), [0.160, -0.218, -0.415]), yavas: kavra(0.0344, sil(0.0344, -0.0425, 0.0472), [0.158, -0.222, -0.415], { ey: [0.975, 0.22, 0] }),
    dikkat: { el: [[-0.50, 0.84, -0.20], [0.82, 0.50, 0.25]], F: [0.28, -0.80, 0.50], C: [0.152, -0.226, -0.430], h: [-0.006, 0.114, 0.0385], kam: 1, ey: [-0.10, 0.985, 0.10], ez: [-0.20, 0.20, 0.96], S: disk(0.0520, -0.0260, 0.0245), bas: [0.018, 0.090, 0.072] },
    kamera: { el: [[-0.10, 0.06, -0.99], [0.05, 0.99, 0.08]], F: [0.34, -0.60, 0.70], C: [0.112, -0.212, -0.420], h: [-0.006, 0.078, 0.0720], kam: 1, ey: [0.02, 0.99, 0.10], ez: [-0.12, 0.10, 0.98], S: kut(0, -0.002, 0.006, 0.0590, 0.044, 0.0245, 0.006), bas: [0.030, 0.046, 0.046] },
    tuzak: { el: [[-0.90, 0.02, -0.42], [0.41, 0.14, -0.87]], F: [0.50, -0.58, 0.64], C: [0, -0.272, -0.455], h: null, ref: [0.300, 0.028, 0], hr: [0.004, 0.112, 0.0215], olcek: 0.42, kam: 1, ey: [0, 0.90, 0.43], ez: [0, -0.43, 0.90], S: kut(0.310, 0.028, 0, 0.082, 0.020, 0.019), bas: [0.030, 0.100, 0.034], iki: true },
    bos: { el: [[-0.20, 0.30, -0.93], [-0.42, 0.86, 0.28]], F: [0.24, -0.62, 0.75], C: [0.176, -0.268, -0.430], h: [-0.004, 0.066, 0.0290], ey: [0.985, 0.17, 0], ez: [0, 0, 1], S: sil(0.0125, -0.06, 0.06), bas: [0.018, 0.080, 0.0400], elBos: true },
    // sol el (ayna uzayı): hesap makinesi
    hesap: { el: null, F: [0.20, -0.72, 0.66], C: [0.118, -0.205, -0.400], h: [-0.018, 0.086, 0.0168], kam: 1, ey: [0.04, 0.93, -0.36], ez: [-0.24, 0.33, 0.91], don: 0.58, S: kut(0, 0, 0, 0.035, 0.062, 0.0052, 0.002), bas: [-0.012, 0.062, 0.0310] },
  };
  DURUS.durbun = { ...DURUS.kamera, h: [-0.006, 0.070, 0.0830], S: kut(0, 0, 0.006, 0.070, 0.026, 0.060, 0.02), C: [0.108, -0.205, -0.430] };
  const TUSLAR = { 7: [0, 1], 8: [1, 1], 9: [2, 1], 4: [0, 2], 5: [1, 2], 6: [2, 2], 1: [0, 3], 2: [1, 3], 3: [2, 3], 0: [0, 4] }, tusYeri = d => { const [a, b] = TUSLAR[d]; return V3(0.0231 - a * 0.0154, 0.0140 - b * 0.0158, 0.0078); };      // ayna uzayında x ters
  // Duruşu hazırla: el ve eşya dönüşleri + açılar (ilk kullanımda ~15 ms)
  function hazirla(ad) {
    const d = DURUS[ad]; if (d.hazir) return d; d.hazir = true;
    if (d.don) { const eq = eksen(d.ey, V3(...d.ey).cross(V3(...d.ez)).toArray()); d.q = eq.clone().multiply(new T.Quaternion().setFromAxisAngle(EZ, d.don)); } else d.q = eksen(...d.el);
    const Y = V3(...d.F).normalize().negate(), X = V3(1, 0, 0).applyQuaternion(d.q); d.fq = eksen(Y.toArray(), X.toArray()); d.fg = d.q.clone().invert().multiply(d.fq);      // önkolun ele göre dönüşü
    
    const eq = eksen(d.ey, V3(...d.ey).cross(V3(...d.ez)).toArray()), s = d.olcek || 1, qH = d.kam ? d.q.clone().invert().multiply(eq) : eq, C = V3(...d.C); d.w = C.clone();
    if (d.h) d.w.sub(V3(...d.h).applyQuaternion(d.q)); else d.w.add(V3(...d.ref).multiplyScalar(s).applyQuaternion(eq)).sub(V3(...d.hr).applyQuaternion(d.q));
    d.M = new T.Matrix4().compose(d.h ? V3(...d.h) : V3(...d.hr).sub(V3(...d.ref).multiplyScalar(s).applyQuaternion(qH)), qH, V3(s, s, s)); const T1 = d.M.clone().invert(), p = V3(), S = d.Sel = q => d.S(p.copy(q).applyMatrix4(T1)) * s;
    d.aci = []; for (let f = 0; f < 5; f++) d.aci.push(...coz(f, S, { bas: d.bas })); if (d.elBos) d.M = null; return d;
  }
  // hesap makinesinde her tuş için başparmak
  function tusHazirla() { const d = hazirla('hesap'); if (d.tus) return; d.tus = {}; for (const k in TUSLAR) { const y = tusYeri(k).applyMatrix4(d.M), z = V3(0, 0, 1).transformDirection(d.M); d.tus[k] = coz(4, d.Sel, { bas: y.addScaledVector(z, V.yari[4][3] * 0.80).toArray(), basG: 22, uzak: 4, basinc: -0.0006, ilk: d.aci.slice(16) }); } }

  // ================= 5) Bir el =================
  class El {
    constructor(ust, ayna) {
      this.ayna = ayna; const s = this.sar = new T.Group(); s.scale.x = ayna ? -1 : 1; const g = this.g = new T.Group(), m = this.m = new T.SkinnedMesh(elGeo(), tenMat()), B = this.B = [];
      for (let i = 0; i < 17; i++) { const b = new T.Bone(); B.push(b); if (i === 0) m.add(b); else if (i === 16 || (i - 1) % 3 === 0) { B[0].add(b); b.position.copy(i === 16 ? pv.set(0, 0, 0) : KP[i]); } else { B[i - 1].add(b); b.position.set(0, V.boy[(i - 1) / 3 | 0][(i - 2) % 3], 0); } b.quaternion.copy(GORE[i]); }
      m.updateMatrixWorld(true); m.bind(new T.Skeleton(B), new T.Matrix4()); m.boundingSphere = new T.Sphere(V3(0, 0.08, 0), 0.4); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.raycast = () => { };
      const k = this.k = new T.Mesh(kolGeo(), kolMat()); k.frustumCulled = false; k.receiveShadow = true; k.castShadow = false; k.raycast = () => { }; B[16].add(k); g.add(m); s.add(g); ust.add(s);
      this.w = V3(0, -0.5, -0.3); this.q = new T.Quaternion(); this.fq = new T.Quaternion(); this.a = new Float32Array(21); this.gec = 0; this.ad = null; this.esya = null; this.depo = {};
    }
    // eşyayı göster (null: boş el)
    esyaKoy(ad) {
      if (this.ad === ad) return; this.ad = ad; if (this.esya) { this.B[0].remove(this.esya); this.esya = null; } const d = hazirla(DURUS[ad] ? ad : 'bos'); this.w.copy(d.w); this.q.copy(d.q); this.fq.copy(d.fg); this.a.set(d.aci); if (!d.M) return;
      const m = this.depo[ad] ||= (() => { const m = new T.Mesh(Efekt.esyaGeo(ad), Efekt.esyaMat()); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.raycast = () => { }; m.matrixAutoUpdate = false; m.matrix.copy(d.M); if (this.ayna) m.matrix.scale(V3(-1, 1, 1)); return m; })(); m.visible = true; m.matrixWorldNeedsUpdate = true; this.B[0].add(this.esya = m);
    }
    // açıları kemiklere yaz (ek: eklenecek açılar)
    yaz() {
      const { a, B } = this; for (let f = 0; f < 4; f++) { const i = f * 4, k = f * 3 + 1; B[k].quaternion.copy(GORE[k]).multiply(QZ.setFromAxisAngle(EZ, a[i + 1])).multiply(QX.setFromAxisAngle(EX, a[i])); B[k + 1].quaternion.copy(GORE[k + 1]).multiply(QX.setFromAxisAngle(EX, a[i + 2])); B[k + 2].quaternion.copy(GORE[k + 2]).multiply(QX.setFromAxisAngle(EX, a[i + 3])); }
      B[13].quaternion.copy(GORE[13]).multiply(QZ.setFromAxisAngle(EZ, a[17])).multiply(QY.setFromAxisAngle(EY, a[18])).multiply(QX.setFromAxisAngle(EX, a[16])); B[14].quaternion.copy(GORE[14]).multiply(QX.setFromAxisAngle(EX, a[19])); B[15].quaternion.copy(GORE[15]).multiply(QX.setFromAxisAngle(EX, a[20]));
    }
  }
  const ACIK = [0.05, 0.05, 0.12, 0.08, 0.06, 0.0, 0.14, 0.08, 0.08, -0.03, 0.16, 0.10, 0.10, -0.08, 0.18, 0.10, -0.25, -0.25, 0, 0.05, 0.05];

  // ================= 6) Takım =================
  function yap(kamera, sahne) {
    const kok = new T.Group(), sal = new T.Group(); kok.name = 'eller'; kok.scale.setScalar(OLCEK); kok.add(sal); const R = new El(sal, false), L = new El(sal, true); kamera.add(kok); const ana = sahne || (typeof Efekt !== 'undefined' && Efekt.sahne) || null; if (!kamera.parent && ana) ana.add(kamera);
    let gizli = false, t = 0, faz = 0, yur = 0, kosu = 0, cmel = 0, hava = 0, inis = 0, inisV = 0, gx = 0, gy = 0, sonHava = false, donma = 0, fir = null, fo = null, sonYazi = '', bas = 9, basTus = null, yzKal = 0, isin = 0; const sonQ = new T.Quaternion(), dq = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), H = V3(), HQ = new T.Quaternion(), HE = new T.Euler(), FQ = new T.Quaternion(), kart = new T.Mesh(Efekt.esyaGeo('foto'), Efekt.esyaMat()); let ilk = true;
    kart.visible = false; kart.frustumCulled = false; kart.receiveShadow = true; kart.raycast = () => { };
    // dar görüşte (dürbün, fotoğraf) çizilmez: çizimden hemen önce kameraya bakılır
    kok.updateMatrixWorld = function (z) { this.visible = !gizli && kamera.projectionMatrix.elements[5] < 2.2; if (this.visible) T.Group.prototype.updateMatrixWorld.call(this, z); };
    const ISIN = ['sis', 'flas', 'sersem', 'yavas', 'dikkat', 'kamera', 'tuzak', 'hesap'];

    function guncelle(dt, d = {}) {
      dt = min(dt || 0, 0.05); if (isin < ISIN.length) { hazirla(ISIN[isin]); if (++isin === ISIN.length) tusHazirla(); }      // kavramalar kare kare hesaplanır
      const hiz = d.hiz || 0, don = !!d.donmus; donma += ((don ? 1 : 0) - donma) * yak(dt, don ? 0.10 : 0.35); zDon.value = donma; const c = 1 - donma, dc = dt * (don ? 0.05 : 1); t += dc;
      // yürüyüş: adım sesiyle aynı tempo
      const yerde = d.yerde !== false; yur += ((yerde && hiz > 0.4 ? min(1, hiz / 3.6) : 0) * c - yur) * yak(dt, 0.12); kosu += ((yerde && d.kos ? 1 : 0) * c - kosu) * yak(dt, 0.16); cmel += ((d.egik ? 1 : 0) - cmel) * yak(dt, 0.12); if (d.faz === undefined) faz += dc * 1.97 * min(hiz, 6.5); else { const q = d.faz * 2 * PI; faz += (((q - faz) % (2 * PI) + 3 * PI) % (2 * PI) - PI) * (1 - Math.exp(-dc / 0.03)); } hava += ((yerde ? 0 : 1) - hava) * yak(dt, 0.10); if (yerde && sonHava) inisV -= 0.55; sonHava = !yerde; inisV += (-inis * 240 - inisV * 20) * dt; inis += inisV * dt;
      // bakış dönünce eller biraz geriden gelir
      if (ilk) { sonQ.copy(kamera.quaternion); ilk = false; } dq.copy(sonQ).invert().multiply(kamera.quaternion); sonQ.copy(kamera.quaternion); eu.setFromQuaternion(dq); const hx = dt > 0 ? kis(eu.y / dt, -9, 9) : 0, hy = dt > 0 ? kis(eu.x / dt, -9, 9) : 0; gx += (hx * 0.0062 * c - gx) * yak(dt, 0.09); gy += (hy * 0.0062 * c - gy) * yak(dt, 0.09);
      const s1 = sin(faz), c1 = cos(faz), bx = s1 * (0.0065 * yur + 0.0100 * kosu), by = -abs(c1) * (0.0070 * yur + 0.0110 * kosu) + 0.0035 * yur, ne = sin(t * 1.55), tit = donma * 0.0011 * sin(performance.now() * 0.09);
      const en = kamera.projectionMatrix.elements, oran = en[5] / en[0], dar = kis(oran / 1.42, 0.40, 1);      // dik ekranda eller içeri gelir
      sal.position.set(bx + gx + sin(t * 0.9) * 0.0016 + tit, by + gy + ne * 0.0024 + inis * 0.42 - hava * 0.016 - cmel * 0.010, cmel * 0.016 + kosu * 0.014); { const u = (1 - dar) / 0.6; sal.position.z -= 0.150 * u; sal.position.y -= 0.016 * u; }      // dik telefonda eller biraz uzakta durur, görüşü kapatmaz
      sal.rotation.set(gy * 0.9 + inis * 0.5 + ne * 0.004, -gx * 0.9, -bx * 1.1 - gx * 0.8);

      // ---- sağ el: hangi eşya, hangi iş ----
      let ist = d.esya && DURUS[d.esya] ? d.esya : 'bos', acele = 0.075; if (fir) { fir.t += dt; if (fir.t < 0.36) ist = fir.tur; else { fir = null; R.esyaKoy(null); R.gec = 0; } } if (fo) { fo.t += dt; if (fo.t < 1.25) ist = 'kamera'; else { fo = null; kart.visible = false; } }
      if (R.ad === null || (R.ad !== ist && R.gec < 0.05)) R.esyaKoy(ist); R.gec += ((R.ad === ist ? 1 : 0) - R.gec) * yak(dt, R.ad === ist ? 0.085 : 0.050); const D = DURUS[R.ad], iki = !!D.iki;
      H.set(0.012, -0.21, 0.05).multiplyScalar(1 - R.gec); HE.set(0.5 * (1 - R.gec), 0, -0.25 * (1 - R.gec)); R.a.set(D.aci); let birak = 0;
      const pom = iki ? 0 : kosu; H.z += s1 * 0.040 * pom; H.y += (-0.018 + c1 * 0.012 * s1) * pom - (R.ad === 'bos' ? 0.170 * (1 - kosu) : 0) + (R.ad === 'bos' ? 0.050 * kosu : 0); HE.x += -s1 * 0.16 * pom + 0.10 * pom; HE.z += 0.10 * pom;
      if (fir && fir.t < 0.36) {      // savur ve bırak
        const u = fir.t; if (fir.tur === 'tuzak') { const k = yum(0, 0.14, u) * (1 - yum(0.22, 0.36, u)); H.y -= 0.10 * k + 0.20 * yum(0.20, 0.36, u); H.z -= 0.08 * k; HE.x -= 0.5 * k; birak = yum(0.10, 0.18, u); }
        else { const k = yum(0, 0.10, u), g = yum(0.13, 0.36, u); H.x += -0.055 * k + 0.02 * g; H.y += 0.040 * sin(min(1, u / 0.13) * PI) + 0.010 * k - 0.30 * g; H.z += -0.130 * k + 0.08 * g; HE.x += 0.30 * sin(min(1, u / 0.07) * PI) - 0.70 * k + 0.20 * g; HE.z += 0.20 * k; birak = yum(0.055, 0.10, u); }
        if (R.esya) R.esya.visible = u < 0.075; for (let i = 0; i < 21; i++) R.a[i] += (ACIK[i] - R.a[i]) * birak;
      }
      if (fo) {      // makineyi kaldır, bas, kart çıksın
        const u = fo.t, k = yum(0, 0.10, u) * (1 - yum(0.95, 1.22, u)), p = yum(0.05, 0.09, u) * (1 - yum(0.13, 0.22, u)); H.x -= 0.050 * k; H.y += 0.050 * k - 0.004 * p; H.z += 0.035 * k; HE.y += 0.06 * k; R.a[0] += 0.10 * p; R.a[2] += 0.18 * p;
        if (R.ad === 'kamera' && R.esya) { if (kart.parent !== R.esya) R.esya.add(kart); const c2 = yum(0.14, 0.62, u); kart.visible = u > 0.13; kart.position.set(0.006, -0.002 + 0.062 * c2, 0.0130); }
      }
      if (!iki && L.ad === 'hesap') H.y -= 0.16 * L.gec * (1 - yum(0.55, 0.85, dar));      // dik telefonda yazarken eşya aşağı iner, hesap makinesini örtmez
      yerlestir(R, D, H, HE, dt, iki ? 1 : dar);

      // ---- sol el: yazarken hesap makinesi, tuzakta öteki uç, koşarken sallanır ----
      const yz0 = !!d.yaziyor; yzKal = yz0 ? 0.55 : yzKal - dt; const yz = yz0 || yzKal > 0; let solIst = iki ? 'tuzak2' : yz ? 'hesap' : 'bos'; if (solIst === 'tuzak2') { if (L.ad !== 'tuzak2') { L.ad = 'tuzak2'; if (L.esya) { L.B[0].remove(L.esya); L.esya = null; } const q = hazirla('tuzak'); L.w.copy(q.w); L.q.copy(q.q); L.fq.copy(q.fg); } L.gec = R.gec; L.a.set(D.aci); if (birak) for (let i = 0; i < 21; i++) L.a[i] += (ACIK[i] - L.a[i]) * birak; yerlestir(L, D, H, HE, dt, 1); L.m.visible = L.k.visible = L.gec > 0.02; }
      else {
        if (L.ad === null || (L.ad !== solIst && L.gec < 0.05)) L.esyaKoy(solIst); L.gec += ((L.ad === solIst ? 1 : 0) - L.gec) * yak(dt, L.ad === solIst ? 0.080 : 0.055); const E = DURUS[L.ad] || DURUS.bos, bo = L.ad === 'bos'; L.a.set(E.aci || DURUS.bos.aci);
        H.set(0.02, -0.21, 0.03).multiplyScalar(1 - L.gec); HE.set(0.5 * (1 - L.gec), 0, 0); if (bo) { H.y -= 0.075 * (1 - kosu); H.z -= s1 * 0.045 * kosu; H.y += 0.045 * kosu; HE.x += s1 * 0.16 * kosu; }
        if (L.ad === 'hesap') { const y = yz0 ? String(d.yazi ?? '') : sonYazi.length > 3 ? sonYazi : ''; if (y !== sonYazi) { if (y.length > sonYazi.length) { bas = 0; basTus = y[y.length - 1]; } sonYazi = y; const z = Efekt.zRakam.value; z.set(...[0, 1, 2, 3].map(i => (y[i] >= '0' && y[i] <= '9' ? +y[i] : -1))); } bas += dt; const tu = E.tus?.[basTus]; if (tu) { const k = yum(0, 0.05, bas) * (1 - yum(0.45, 0.80, bas)), ba = bas < 0.13 ? sin(bas / 0.13 * PI) : 0; for (let i = 0; i < 5; i++) L.a[16 + i] += (tu[i] - L.a[16 + i]) * k; L.a[20] -= 0.10 * (1 - ba) * k; H.y -= 0.0022 * ba; HE.x -= 0.012 * ba; } } else { sonYazi = ''; bas = 9; }
        yerlestir(L, E, H, HE, dt, dar); const g = L.gec > 0.03 && (L.ad !== 'bos' || kosu > 0.04); L.m.visible = L.k.visible = g; if (L.esya) L.esya.visible = g;
      }
      const rg = R.ad !== 'bos' || kosu > 0.04;      // boş el dururken görünmez, yalnız koşarken sallanır R.m.visible = R.k.visible = rg;
    }
    function yerlestir(e, d, h, he, dt, dar) { const g = e.g; g.position.copy(e.w).add(h); g.position.x *= dar; HQ.setFromEuler(he); g.quaternion.copy(HQ).multiply(e.q); FQ.identity().slerp(HQ, 0.22).multiply(e.q).multiply(e.fq); e.B[16].quaternion.copy(g.quaternion).invert().multiply(FQ); e.yaz(); }

    return {
      grup: kok, guncelle,
      at(tur) { fir = { t: 0, tur: DURUS[tur] && tur !== 'bos' && tur !== 'hesap' ? tur : 'sis' }; if (R.ad !== fir.tur) { R.esyaKoy(fir.tur); R.gec = 1; } if (R.esya) R.esya.visible = true; },
      foto() { fo = { t: 0 }; if (R.ad !== 'kamera') { R.esyaKoy('kamera'); R.gec = 0.6; } },
      gizle(b) { gizli = !!b; }, renk(hex) { zHirka.value.set(hex).multiplyScalar(0.72); }, ten(hex) { tenMat().color.set(hex); }, _sinama: { R, L, DURUS, sal },
    };
  }
  return { yap, DURUS, hazirla };
})();
