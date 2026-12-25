// =============================================================
// Alın Yazısı - ÖĞRENCİ MODELLERİ
// insan-veri.js içindeki sıkıştırılmış öğrencileri açar; dokularını (kumaş, örgü, deri, saç, ten, yün) tek pakette toplar
// ve hepsinin paylaştığı gölgelendiriciyi kurar. Aynı tipteki bütün öğrenciler aynı ağı kullanır;
// süveter/hırka rengi ile kravat/çanta rengi kişiye özeldir (kemik dokusunun son satırından okunur).
// =============================================================
const Model = (() => {
  const T = THREE, V = InsanVeri, KN = Object.fromEntries(V.kemik.map((k, i) => [k, i]));

  // ---------- Küçük bir "inflate" (deflate açıcı): her tarayıcıda çalışır ----------
  const UB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], UE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const MB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], ME = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], SR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  // kod uzunluklarından tek adımlık arama tablosu
  function tablo(uz) {
    let en = 0; for (const u of uz) if (u > en) en = u; const say = new Uint16Array(16), son = new Uint16Array(16), T = new Uint32Array(1 << en); for (const u of uz) say[u]++; say[0] = 0; let k = 0; for (let b = 1; b < 16; b++) { k = (k + say[b - 1]) << 1; son[b] = k; }
    for (let s = 0; s < uz.length; s++) { const u = uz[s]; if (!u) continue; let kod = son[u]++, t = 0; for (let i = 0; i < u; i++) { t = (t << 1) | (kod & 1); kod >>= 1; } for (; t < T.length; t += 1 << u) T[t] = (s << 4) | u; }
    return { T, m: (1 << en) - 1 };
  }
  let sabit = null;
  function sis(a, p, boy) {
    const C = new Uint8Array(boy); let c = 0, bit = 0, say = 0, bitti = 0;
    const al = n => { while (say < n) { bit |= a[p++] << say; say += 8; } const v = bit & ((1 << n) - 1); bit >>>= n; say -= n; return v; };
    const oku = t => { while (say < 15) { bit |= (a[p++] || 0) << say; say += 8; } const e = t.T[bit & t.m], u = e & 15; bit >>>= u; say -= u; return e >> 4; };
    while (!bitti) {
      bitti = al(1); const tur = al(2);
      if (tur === 0) { bit = 0; say = 0; const n = a[p] | (a[p + 1] << 8); p += 4; C.set(a.subarray(p, p + n), c); p += n; c += n; continue; }
      let H, M;
      if (tur === 1) { if (!sabit) { const u = new Uint8Array(288); u.fill(8, 0, 144); u.fill(9, 144, 256); u.fill(7, 256, 280); u.fill(8, 280); sabit = [tablo(u), tablo(new Uint8Array(30).fill(5))]; } [H, M] = sabit; }
      else {
        const nh = al(5) + 257, nm = al(5) + 1, nk = al(4) + 4, ku = new Uint8Array(19); for (let i = 0; i < nk; i++) ku[SR[i]] = al(3); const K = tablo(ku), uz = new Uint8Array(nh + nm); let i = 0;
        while (i < nh + nm) { const s = oku(K); if (s < 16) uz[i++] = s; else { let v = 0, t; if (s === 16) { v = uz[i - 1]; t = 3 + al(2); } else if (s === 17) t = 3 + al(3); else t = 11 + al(7); while (t--) uz[i++] = v; } }
        H = tablo(uz.subarray(0, nh)); M = tablo(uz.subarray(nh));
      }
      for (;;) { const s = oku(H); if (s < 256) C[c++] = s; else if (s === 256) break; else { let n = UB[s - 257] + (UE[s - 257] ? al(UE[s - 257]) : 0); const m = oku(M), d = MB[m] + (ME[m] ? al(ME[m]) : 0); while (n--) { C[c] = C[c - d]; c++; } } }
    }
    return C;
  }


  // ================= Parçayı aç =================
  function ac(k) {
    const s = atob(V.v[k.v]), H = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) H[i] = s.charCodeAt(i); V.v[k.v] = null;
    const D = sis(H, 0, k.ham), n = k.n, isk = !!k.J; let o = 0;
    const fark = f => { let v = 0; const a = o, b = o + n; o += 2 * n; for (let i = 0; i < n; i++) { const z = D[a + i] | (D[b + i] << 8); v += (z >>> 1) ^ -(z & 1); f(i, v); } };
    const P = new Float32Array(n * 3), N = new Int16Array(n * 4), U = new Float32Array(n * 2), R = new Uint8Array(n * 4), M = new Uint8Array(n * 4), X = new Uint8Array(n * 4), K = isk ? new Uint8Array(n * 4) : null, W = isk ? new Uint8Array(n * 4) : null;
    for (let e = 0; e < 3; e++) fark((i, v) => { P[i * 3 + e] = k.lo[e] + v * k.q; });
    const ox = new Int16Array(n); fark((i, v) => { ox[i] = v; });
    fark((i, v) => { let x = ox[i] / 255, y = v / 255; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; } const L = 32767 / Math.hypot(x, y, z); N[i * 4] = x * L; N[i * 4 + 1] = y * L; N[i * 4 + 2] = z * L; });
    if (isk) { for (let e = 0; e < 4; e++) { for (let i = 0; i < n; i++) K[i * 4 + e] = D[o + i]; o += n; } for (let i = 0; i < n; i++) W[i * 4] = 255; for (let e = 1; e < 4; e++) { for (let i = 0; i < n; i++) { const w = Math.round(D[o + i] * 5.1); W[i * 4 + e] = w; W[i * 4] -= w; } o += n; } }
    for (let i = 0; i < n; i++) R[i * 4 + 3] = Math.min(255, D[o + i] * 4 + 3); o += n;
    for (let e = 0; e < 3; e++) { for (let i = 0; i < n; i++) M[i * 4 + e] = D[o + i]; o += n; } for (let i = 0; i < n; i++) M[i * 4 + 3] = D[o + i]; o += n;      // 4. bayt: kumaş kenarına uzaklık (0.5 mm adım)
    for (let e = 0; e < 2; e++) fark((i, v) => { U[i * 2 + e] = v / 1500; });
    const t = k.l.reduce((a, b) => a + b, 0) * 3, I = new (n > 65535 ? Uint32Array : Uint16Array)(t); let ust = 0; for (let i = 0; i < t; i++) { const c = D[o + i] | (D[o + t + i] << 8); I[i] = ust - c; if (!c) ust++; }
    let i = 0; for (const [say, mi] of k.b) { const [r, d, s, p, kat] = k.mt[mi]; for (let e = i + say; i < e; i++) { R[i * 4] = r >> 16; R[i * 4 + 1] = (r >> 8) & 255; R[i * 4 + 2] = r & 255; X[i * 4] = d; X[i * 4 + 1] = s; X[i * 4 + 2] = kat; X[i * 4 + 3] = p; } }
    const g = new T.BufferGeometry(), at = (ad, a, b, norm) => g.setAttribute(ad, new T.BufferAttribute(a, b, !!norm)); at('position', P, 3); at('normal', N, 4, true); at('uv', U, 2); at('zR', R, 4, true); at('zM', M, 4, true); at('zX', X, 4); if (isk) { at('skinIndex', K, 4); at('skinWeight', W, 4, true); }
    g.setIndex(new T.BufferAttribute(I, 1)); const b = []; let y = 0; for (const l of k.l) { b.push([y, l * 3]); y += l * 3; } g.userData.aralik = b; g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.35); g.boundingBox = new T.Box3(new T.Vector3(-1, -0.2, -1), new T.Vector3(1, 2.1, 1)); return g;
  }
  const depo = {}, esyaDepo = {};
  // uzun etekte kumaşın altında kalan uyluk ve diz çizilmez: merdivende diz kalkınca eteğin arasından görünmesin
  function uylukSil(g) {
    const I = g.index.array, K = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, P = g.attributes.position.array, B = ['uylukL', 'uylukR', 'baldirL', 'baldirR'].map(a => KN[a]);
    const ic = i => { let w = 0; for (let e = 0; e < 4; e++) if (B.includes(K[i * 4 + e])) w += W[i * 4 + e]; return w > 150 && P[i * 3 + 1] > 0.34; }; let say = 0;
    for (let t = 0; t < I.length; t += 3) if (ic(I[t]) && ic(I[t + 1]) && ic(I[t + 2])) { I[t + 1] = I[t + 2] = I[t]; say++; } g.userData.silinen = say; return g;
  }
  const geo = no => (depo[no] ??= (V.tip[no].hal?.[0]?.[1] < 0.30 ? uylukSil : g => g)(ac(V.tip[no]))), esya = ad => (esyaDepo[ad] ??= ac(V.esya[ad]));

  // ================= Doku paketi: bütün kumaşlar tek dizi dokuda =================
  const KATMAN = ['kumas', 'orgu', 'deri', 'sac', 'ten', 'in_yun'], NK = KATMAN.length;
  const U = { zDokR: { value: null }, zDokN: { value: null }, zOlc: { value: new Float32Array(NK).fill(0.2) }, zOrt: { value: Array.from({ length: NK }, () => new T.Vector3(1, 1, 1)) } };
  let bn = 0, RB = null, NB = null;
  function dokuBasla() { if (RB) return; bn = Gorsel.A.doku >= 1024 ? 512 : 256; RB = new Uint8Array(bn * bn * 4 * NK); NB = new Uint8Array(bn * bn * 4 * NK); }
  // tek katmanı pişir ve pakete kopyala
  function dokuKatman(i) {
    const s = Doku.pisir(KATMAN[i]), n = bn, ren = Gorsel.ren, eski = ren.getRenderTarget(), kop = Gorsel.gecis('varying vec2 vUv; uniform sampler2D t; void main() { gl_FragColor = texture2D( t, vUv ); }', { t: { value: null } }), top = n * n * 4;
    for (const [tx, B, renk] of [[s.map, RB, 1], [s.normalMap, NB, 0]]) { const h = new T.WebGLRenderTarget(n, n, { depthBuffer: false, type: T.UnsignedByteType, colorSpace: renk ? T.SRGBColorSpace : T.NoColorSpace, generateMipmaps: false, minFilter: T.LinearFilter }); kop.uniforms.t.value = tx; Gorsel.gec(kop, h); ren.readRenderTargetPixels(h, 0, 0, n, n, B.subarray(i * top, (i + 1) * top)); h.dispose(); }
    ren.setRenderTarget(eski); kop.dispose(); const o = [0, 0, 0]; let say = 0; for (let q = i * top; q < (i + 1) * top; q += 52) { for (let e = 0; e < 3; e++) o[e] += (RB[q + e] / 255) ** 2.2; say++; } U.zOrt.value[i].set(Math.max(0.03, o[0] / say), Math.max(0.03, o[1] / say), Math.max(0.03, o[2] / say)); U.zOlc.value[i] = s.olcek;
  }
  function dokuBitir() { const an = Math.min(Gorsel.dokun ? 2 : 6, Gorsel.ren.capabilities.getMaxAnisotropy()), yap = (B, renk) => { const t = new T.DataArrayTexture(B, bn, bn, NK); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = renk ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; }; U.zDokR.value = yap(RB, 1); U.zDokN.value = yap(NB, 0); }

  // ================= Gölgelendirici =================
  const ON_V = /* glsl */`
attribute vec4 zR, zM, zX; varying vec4 vR, vM; varying vec3 vB; varying vec2 vU; flat varying vec4 vX;
#ifdef ZISK
vec4 zKisi( int i ) { return texelFetch( boneTexture, ivec2( i & 15, i >> 4 ), 0 ); }
#endif`;
  const GOV_V = /* glsl */`#include <begin_vertex>
	vR = vec4( pow( zR.rgb, vec3( 2.2 ) ), zR.a ); vM = zM; vX = zX; vX.z = 0.0;
	#ifdef ZISK
	if ( zR.r > 0.99 && zR.g < 0.01 && zR.b > 0.4 ) { vR.rgb = zKisi( zR.b > 0.9 ? 245 : 246 ).rgb; vX.z = 1.0; }      // kişinin kendi rengi
	#endif
	vU = uv; vB = position;
	#ifdef ZISK
	{ vec4 zo = zKisi( 243 ); vB = vec3( position.x, position.y - zo.y, position.z ) * zo.x; if ( zX.y > 9.5 && zX.y < 11.5 && vB.y > 1.4 ) vB = ( vB - vec3( 0.0, 1.590, -0.004 ) ) / zo.z + vec3( 0.0, 1.590, -0.004 ); }
	#endif`;
  // üst katman derinlikte biraz öne alınır: alttaki kumaş arasından görünmez
  const KAT_V = /* glsl */`#include <project_vertex>
	{ vec4 zkq = projectionMatrix * vec4( mvPosition.xyz * ( 1.0 - zX.z * 0.0011 / max( length( mvPosition.xyz ), 0.2 ) ), 1.0 ); gl_Position.z = zkq.z / zkq.w * gl_Position.w; }`;
  const ON_F = /* glsl */`
precision highp sampler2DArray;
varying vec4 vR, vM; varying vec3 vB; varying vec2 vU; flat varying vec4 vX;
uniform sampler2DArray zDokR, zDokN; uniform float zOlc[ ${NK} ]; uniform vec3 zOrt[ ${NK} ]; uniform sampler2D zGurultu;
#ifdef ZISK
uniform highp sampler2D boneTexture;
vec4 zKisi( int i ) { return texelFetch( boneTexture, ivec2( i & 15, i >> 4 ), 0 ); }
#else
vec4 zKisi( int i ) { return vec4( 0.0 ); }
#endif
float zCz( float d, float w ) { float a = fwidth( d ) + 1e-5; return ( 1.0 - smoothstep( w - a, w + a, abs( d ) ) ) * min( 1.0, w / a * 1.4 ); }
float zIc( float d ) { float a = fwidth( d ) + 1e-5; return smoothstep( a, - a, d ); }
float zDk( float d, float s ) { float f = fwidth( s ) / 0.0040, k = smoothstep( 0.72, 0.60, abs( fract( s / 0.0040 ) * 2.0 - 1.0 ) ); return zCz( d, 0.00055 ) * mix( k, 0.7, clamp( f * 2.0, 0.0, 1.0 ) ); }
float zKutu( vec2 p, vec2 b ) { vec2 q = abs( p ) - b; return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ); }
float zRas( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float zO = 1.0;
// düğme: p merkeze göre, r yarıçap → kapsama; e: eğim
float zDug( vec2 p, float r, inout vec2 e ) { float d = length( p ), k = zIc( d - r ); e += k * p / r * smoothstep( 0.55, 1.0, d / r ) * 0.7; return k; }
`;
  const GOV_F = /* glsl */`
	int zD = int( vX.x + 0.5 ), zS = int( vX.y + 0.5 ); float zPz = vX.w / 100.0; float zsk = 1.0 / zOlc[ zD ]; if ( zD == 0 ) zsk *= zS == 35 ? 6.0 : 3.0; if ( zD == 5 ) zsk *= 2.2; if ( zD == 1 ) zsk *= zS == 32 ? 5.0 : zS == 35 ? 6.0 : 2.3;
	vec2 zuv = vU, zu1 = dFdx( vU ), zu2 = dFdy( vU ); vec4 zk0 = zKisi( 240 ); float zyz = abs( vB.x ), zkol = 0.0, zevi = 9.0;
	// gömlek, süveter, hırka: ilmekler gövdede dikey, kolda kol boyunca akar (köşe uv'si yerine yerden hesaplanır)
	if ( zS == 1 || zS == 29 || zS == 38 ) {
		vec3 zv = vec3( zyz, vB.yz ), zv1 = dFdx( vB ), zv2 = dFdy( vB ); float zsg = vB.x < 0.0 ? -1.0 : 1.0; zv1.x *= zsg; zv2.x *= zsg; if ( zS != 29 ) { zevi = zyz - zk0.w - mix( 0.020, -0.010, smoothstep( 1.34, 1.46, vB.y ) ) - 0.45 * max( 0.0, 1.36 - vB.y ); zkol = step( 0.0, zevi ) * step( 0.86, vB.y ); }
		if ( zkol > 0.5 ) {
			vec3 zek = vec3( 0.6691, -0.7431, 0.0 ), zyr = zv - vec3( zk0.w, 1.450, -0.022 ); float zt = dot( zyr, zek ); if ( zt > 0.285 ) { zyr -= zek * 0.285; zek = vec3( 0.6408, -0.7413, 0.1995 ); zt = 0.285 + dot( zyr, zek ); }
			vec3 ze1 = normalize( vec3( 0.0, 0.0, 1.0 ) - zek * zek.z ), ze2 = cross( zek, ze1 ); float zpp = dot( zyr, ze2 ), zqq = dot( zyr, ze1 ), zrr = 0.052 / ( zpp * zpp + zqq * zqq + 1e-6 );
			zuv = vec2( atan( zpp, zqq ) * 0.052, - zt ); zu1 = vec2( ( zqq * dot( zv1, ze2 ) - zpp * dot( zv1, ze1 ) ) * zrr, - dot( zv1, zek ) ); zu2 = vec2( ( zqq * dot( zv2, ze2 ) - zpp * dot( zv2, ze1 ) ) * zrr, - dot( zv2, zek ) );
		} else {
			// çevre boyu tam sayıda ilmek takımı: arka ortada ek yeri görünmez
			float zR0 = max( 1.0, floor( 1.0053 * zsk + 0.5 ) ) / zsk * 0.159155, zpp = zyz * 0.13, zqq = ( vB.z + 0.012 ) * 0.19, zrr = zR0 / ( zpp * zpp + zqq * zqq + 1e-6 ), zdz = smoothstep( 1.33, 1.45, vB.y ), zon1 = vB.z > -0.012 ? 1.0 : -1.0;
			float zua = atan( zpp, zqq ) * zR0, zud = zon1 > 0.0 ? zyz * 0.84 : 3.14159 * zR0 - zyz * 0.84; zuv = vec2( mix( zua, zud, zdz ) * zsg, vB.y - 0.55 * zdz * ( abs( vB.z + 0.012 ) - 0.102 ) );
			zu1 = vec2( mix( ( zqq * zv1.x * 0.13 - zpp * zv1.z * 0.19 ) * zrr, zon1 * zv1.x * 0.84, zdz ) * zsg, zv1.y - 0.55 * zdz * zon1 * zv1.z ); zu2 = vec2( mix( ( zqq * zv2.x * 0.13 - zpp * zv2.z * 0.19 ) * zrr, zon1 * zv2.x * 0.84, zdz ) * zsg, zv2.y - 0.55 * zdz * zon1 * zv2.z );
		}
	}
	// saç: teller bandın altında aşağı sarkar, üstünde tepeden dışa akar (üçgen üçgen yön değiştirmez)
	if ( zS == 9 ) {
		vec3 zv1 = dFdx( vB ), zv2 = dFdy( vB ), zfn = abs( cross( zv1, zv2 ) );
		if ( vB.y > 1.7625 ) {
			float zR0 = max( 1.0, floor( 0.47124 * zsk + 0.5 ) ) / zsk * 0.159155, zpp = vB.x, zqq = vB.z + 0.030, zr2 = zpp * zpp + zqq * zqq + 1e-5, zrr = sqrt( zr2 );
			zuv = vec2( atan( zpp, zqq ) * zR0, zrr - vB.y ); zu1 = vec2( ( zqq * zv1.x - zpp * zv1.z ) / zr2 * zR0, ( zpp * zv1.x + zqq * zv1.z ) / zrr - zv1.y ); zu2 = vec2( ( zqq * zv2.x - zpp * zv2.z ) / zr2 * zR0, ( zpp * zv2.x + zqq * zv2.z ) / zrr - zv2.y );
		} else { bool zyn = zfn.x > zfn.z; zuv = vec2( zyn ? vB.z : vB.x, - vB.y ); zu1 = vec2( zyn ? zv1.z : zv1.x, - zv1.y ); zu2 = vec2( zyn ? zv2.z : zv2.x, - zv2.y ); }
		zuv.x += 0.0016 * sin( zuv.y * 52.0 + zyz * 35.0 );
	}
	vec2 zq = zuv * zsk; vec4 zA = textureGrad( zDokR, vec3( zq, vX.x ), zu1 * zsk, zu2 * zsk ), zN = textureGrad( zDokN, vec3( zq, vX.x ), zu1 * zsk, zu2 * zsk );
	vec3 zc = vR.rgb, zd = zA.rgb / zOrt[ zD ]; zd = mix( vec3( dot( zd, vec3( 0.3333 ) ) ), zd, 0.45 ); float zp = zA.a, zm = 0.0, zNg = zD == 0 ? 0.26 : zD == 5 ? 0.36 : 1.0; vec2 ze = vec2( 0.0 );
	zO = mix( 0.22, 1.0, vR.a ) * mix( 1.0, zN.b, 0.8 ); float zDD = vM.w * 0.1275; vec4 zL1 = texture2D( zGurultu, vB.xy * 1.6 + vB.z * vec2( 1.3, 0.9 ) ), zL2 = texture2D( zGurultu, vB.zy * 6.0 + vB.x * vec2( 5.0, 3.0 ) ); 
	if ( zS == 10 || zS == 11 ) {
		// ---------- ten ve göz ----------
		vec4 zk1 = zKisi( 241 ), zk2 = zKisi( 242 ), zk3 = zKisi( 243 ), zk4 = zKisi( 244 ); zd = mix( vec3( 1.0 ), zd, 0.5 ); zp *= 0.98; zNg = 0.30; zO = mix( 0.30, 1.0, vR.a ) * mix( 1.0, zN.b, 0.30 );
		if ( zS == 11 ) {
			vec3 zg = normalize( vec3( zyz, vB.yz ) - vec3( 0.0318, 1.6955, 0.0705 ) ); float zgr = length( zg.xy - vec2( zk0.y * sign( vB.x ), zk0.z ) - vec2( -0.03, -0.02 ) );
			vec3 zak = mix( vec3( 0.70, 0.66, 0.62 ), vec3( 0.60, 0.34, 0.28 ), smoothstep( 0.45, 0.95, abs( zg.x ) ) * 0.55 + zk3.w * 0.12 ); float zcz = texture2D( zGurultu, vec2( atan( zg.y - zk0.z, zg.x ) * 1.9, zgr * 0.35 ) ).b;
			vec3 zir = zk2.rgb * ( 0.45 + 1.25 * zcz ) * ( 0.75 + 0.7 * smoothstep( 0.20, 0.42, zgr ) ); zir = mix( zir, zir * 0.22, smoothstep( 0.38, 0.47, zgr ) ); zir = mix( vec3( 0.004 ), zir, smoothstep( 0.165, 0.195, zgr ) );
			vec3 zgz = mix( zir, zak, smoothstep( 0.45, 0.50, zgr ) ); float zust2 = mix( 0.36 - 0.10 * zk3.w, -0.54, zk0.x ) - 0.30 * zg.x * zg.x + 0.05 * zg.x, zalt2 = -0.50 + 0.16 * zg.x * zg.x;
			zgz *= 1.0 - 0.70 * smoothstep( zust2 - 0.42, zust2, zg.y ); float zkp = max( smoothstep( zust2 - 0.015, zust2 + 0.015, zg.y ), smoothstep( zalt2 + 0.015, zalt2 - 0.015, zg.y ) ), zkr = smoothstep( 0.10 + 0.05 * zk4.y, 0.0, abs( zg.y - zust2 - 0.03 ) );
			zc = mix( zgz, zk4.xzw * vec3( 0.80, 0.62, 0.56 ) * ( 1.0 - 0.86 * zkr ), zkp ); zp = mix( 0.06, 0.62, zkp ); zd = vec3( 1.0 ); zNg = 0.0; zO = 1.0;
		} else {
			float zyas = zk3.w, zkad = zk4.y; zc *= mix( vec3( 1.0 ), vec3( 0.88, 0.76, 0.73 ), smoothstep( 0.35, 0.72, zL1.g ) * ( 0.40 + 0.35 * zyas ) ); zc = mix( zc, zc * vec3( 1.08, 0.66, 0.60 ), vM.z * ( 0.72 - 0.2 * zkad ) + 0.16 * smoothstep( 0.55, 0.8, zL2.r ) );
			if ( vB.y > 1.42 && zyz < 0.12 ) {
				float zsac = vM.x, zskl = vM.y * smoothstep( 1.535, 1.555, vB.y );
				// kaş
				float zkx = ( zyz - 0.0300 ) / 0.0200, zky = vB.y - ( 1.7150 + 0.0010 * zkad + ( 0.0034 + 0.0016 * zkad ) * ( 1.0 - ( zkx - 0.35 ) * ( zkx - 0.35 ) * 1.3 ) ), zkw = mix( 0.0050, 0.0030, zkad ) * ( 1.0 - 0.45 * smoothstep( 0.1, 1.0, zkx ) ), ztl = texture2D( zGurultu, vec2( zyz * 22.0 - vB.y * 9.0, vB.y * 40.0 + zyz * 16.0 ) ).b;
				float zkas = smoothstep( 1.05, 0.70, abs( zkx ) ) * smoothstep( zkw, zkw * 0.35, abs( zky ) + ( ztl - 0.5 ) * 0.0036 ) * step( 0.03, vB.z ); zc = mix( zc, zk1.rgb * 0.60, zkas * 0.88 );
				// göz çukuru, kapak çizgisi, kirpik dibi
				vec2 zgk = ( vec2( zyz, vB.y ) - vec2( 0.0318, 1.6950 ) ) / vec2( 0.0155, 0.0072 ); float zgd = length( zgk ); zc *= mix( vec3( 1.0 ), vec3( 0.52, 0.38, 0.35 ), smoothstep( 1.32, 0.85, zgd ) * step( 0.045, vB.z ) * 0.36 );
				zc *= 1.0 - ( 0.04 + 0.20 * zyas ) * exp( - pow( ( vB.y - 1.6830 ) / 0.0045, 2.0 ) - pow( ( zyz - 0.031 ) / 0.013, 2.0 ) ) * step( 0.045, vB.z );
				// dudak
				float zdx = zyz / 0.0286, zust = 1.6430 - 0.0014 * smoothstep( 0.20, 0.0, zdx ) - 0.0096 * zdx * zdx, zalt = 1.6206 + 0.0106 * zdx * zdx, zdd = smoothstep( 0.0, 0.0022, zust - vB.y ) * smoothstep( 0.0, 0.0026, vB.y - zalt ) * smoothstep( 1.0, 0.86, zdx ) * step( 0.055, vB.z );
				zc = mix( zc, zc * mix( vec3( 0.90, 0.68, 0.64 ), vec3( 0.93, 0.59, 0.57 ), zkad * ( 1.0 - zyas ) ), zdd * 0.88 ); zp -= zdd * 0.20; zc *= 1.0 - 0.55 * zdd * smoothstep( 0.0016, 0.0, abs( vB.y - 1.6322 ) );
				// yanak pembesi, yaş lekeleri, kır sakal ve saç dibi
				zc = mix( zc, zc * vec3( 1.06, 0.72, 0.68 ), zkad * 0.55 * exp( - pow( ( zyz - 0.045 ) / 0.018, 2.0 ) - pow( ( vB.y - 1.665 ) / 0.016, 2.0 ) ) ); zc *= 1.0 - 0.30 * zyas * smoothstep( 0.66, 0.80, zL2.g );
				float zkt = texture2D( zGurultu, vU * 26.0 ).b * 0.5 + texture2D( zGurultu, vU * 61.0 ).b * 0.5; zc = mix( zc, mix( zc, zk1.rgb, 0.80 ), zk2.w * zsac * smoothstep( 0.05, 0.60, zkt + zsac * 0.42 ) );
				zc = mix( zc, mix( zc * vec3( 0.80, 0.84, 0.90 ), zk1.rgb, 0.42 ), zk1.w * zskl * smoothstep( 0.15, 0.80, zkt + zskl * 0.28 ) * ( 1.0 - zdd ) );
				zp -= 0.20 * smoothstep( 0.028, 0.0, zyz ) * step( 1.66, vB.y ) * ( 1.0 - zsac ); zO *= 1.0;
			} else { float zu = 0.0; zc *= 0.97; }
			zp -= 0.12 * smoothstep( 0.45, 0.72, zL1.r );
		}
	} else if ( zS == 9 ) {
		// ---------- saç ----------
		float zka = vM.x * 1.30 - ( 1.0 - zN.a ) * 0.95; if ( zka < 0.0 ) discard; zd = pow( zd, vec3( 0.85 ) ); zp = mix( 0.42, 0.62, 1.0 - zN.a ) + 0.05; zNg = 1.25; zO *= mix( 0.55, 1.0, zN.a ); zc *= 0.82 + 0.36 * zRas( floor( zuv.xx * 900.0 ) );
	} else {
		// ---------- giysiler ----------
		float zon = step( 0.0, vB.z ) * ( 1.0 - zkol ), zk = 1.0 - abs( dot( normal, normalize( vViewPosition ) ) );
		if ( zD == 1 || zD == 5 ) zc *= 1.0 + zk * zk * zk * 0.6; zO *= 1.0 - 0.45 * zCz( zevi, 0.0013 ) * step( 1.28, vB.y );
		if ( zS == 1 ) {
			float zpl = zon * step( zyz, 0.05 ); zO *= 1.0 - 0.45 * zpl * zCz( vB.x + 0.0175, 0.0012 ); zc *= 1.0 - 0.35 * zpl * ( zDk( vB.x - 0.0145, vB.y ) + zDk( vB.x + 0.0145, vB.y ) );
			float zby = mod( vB.y - 1.004, 0.082 ) - 0.041; float zbd = zpl * zDug( vec2( vB.x, zby ), 0.0056, ze ); zc = mix( zc, vec3( 0.62, 0.57, 0.48 ) * ( 0.75 + 0.35 * smoothstep( 0.002, 0.004, length( vec2( vB.x, zby ) ) ) ), zbd ); zp = mix( zp, 0.35, zbd );
			vec2 zcp = vec2( zyz - 0.092, vB.y - 1.315 ); float zcd = zKutu( zcp, vec2( 0.052, 0.058 ) ), zcv = zon * step( zyz, 0.17 ); zO *= 1.0 - 0.40 * zcv * zCz( zcd, 0.0010 ); zc *= 1.0 - 0.30 * zcv * zDk( zcd + 0.0030, zcp.x + zcp.y );
			float zro = vB.y - mix( 1.405, 1.438 - 0.25 * max( 0.0, zyz - 0.08 ), step( 0.0, vB.z ) ); zO *= 1.0 - 0.35 * ( 1.0 - zkol ) * step( 0.06, zyz + step( vB.z, 0.0 ) ) * zCz( zro, 0.0012 );
			zO *= 1.0 - 0.45 * zkol * zCz( zDD - 0.036, 0.0014 ); zc *= 1.0 - 0.30 * zDk( zDD - 0.0060, zuv.x + zuv.y );
		} else if ( zS == 7 || zS == 37 ) {
			// deri ayakkabı / spor ayakkabı: dikiş, burun kırışığı
			float zy2 = smoothstep( 0.35, 0.75, zL2.g ); zc *= zS == 7 ? 0.85 + 0.35 * zy2 : 0.93 + 0.10 * zy2; zO *= 1.0 - 0.40 * zCz( zDD - 0.0040, 0.0010 ); zc *= 1.0 - 0.25 * zDk( zDD - 0.0062, vU.x + vU.y ); zp = zA.a * mix( 0.90, 1.12, zy2 ); zNg = zS == 37 ? 0.14 : 0.32; zd = mix( vec3( 1.0 ), zd, zS == 37 ? 0.15 : 0.45 ); zO = mix( 0.22, 1.0, vR.a ) * mix( 1.0, zN.b, 0.25 );
			float zbu = zyz - 0.139, zz = vB.z - 0.118 + zbu * zbu * 5.0; zO *= 1.0 - ( zS == 37 ? 0.45 : 0.0 ) * zCz( zz, 0.0011 ) * step( 0.022, vB.y ); if ( zS == 37 ) zc *= 1.0 - 0.18 * zDk( zz + 0.0032, vB.x );
		} else if ( zS == 29 || zS == 38 ) {
			// örgü süveter / hırka: kenarlar lastik örgü, V yakada ve etek ucunda ince iki açık çizgi
			float zust = step( 1.05, vB.y ), zDk2 = zS == 29 ? min( zDD, vM.y * 0.1275 ) : zDD, zla = 1.0 - smoothstep( zS == 29 ? 0.0200 : 0.0330, zS == 29 ? 0.0215 : 0.0345, zDk2 ); if ( zS == 38 && zust > 0.5 && zkol < 0.5 ) zla = 0.0;
			float zrk = ( zust > 0.5 && zkol < 0.5 ? vB.y + vB.z * 0.6 : zuv.x ) / 0.0068, zrs = 0.5 + 0.5 * cos( zrk * 6.2832 ), zru = 1.0 - clamp( fwidth( zrk ) * 1.6 - 0.2, 0.0, 1.0 ); zO *= 1.0 - zla * 0.45 * mix( 0.5, 1.0 - zrs, zru ); zNg = mix( zNg, 0.45, zla );
			zO *= 1.0 - 0.30 * zCz( zDk2 - ( zS == 29 ? 0.0208 : 0.0338 ), 0.0010 ) * step( 0.5, zla + step( zS == 29 ? 0.019 : 0.032, zDk2 ) );
			float zya = zS == 29 ? 1.0 : 0.0, zc1 = zCz( zDD - 0.0262, 0.0019 ); zc = mix( zc, vec3( 0.80, 0.80, 0.78 ), zya * zc1 * 0.92 );
			zp = 0.94; zc *= 0.94 + 0.12 * zL2.r;
		} else if ( zS == 30 ) {
			// kravat: verev ince çizgiler, ipeksi
			float zf = fract( ( vU.x + vU.y ) / 0.030 ), zw = fwidth( ( vU.x + vU.y ) / 0.030 ) + 0.004, zt = smoothstep( 0.0, zw, zf ) - smoothstep( 0.16, 0.16 + zw, zf ), zt2 = smoothstep( 0.24, 0.24 + zw, zf ) - smoothstep( 0.29, 0.29 + zw, zf ); zc = mix( zc, vec3( 0.78, 0.78, 0.76 ), zt * 0.85 ); zc = mix( zc, zc * 0.35, zt2 ); zp = 0.46 + 0.12 * zA.a; zd = mix( vec3( 1.0 ), zd, 0.5 ); zNg = 0.3;
		} else if ( zS == 31 ) {
			// pileli etek: ekose
			vec2 zg = vec2( vU.x / 0.0623, vU.y / 0.0700 ), zf = fract( zg ), zw = fwidth( zg ) + 0.003; vec2 zb = smoothstep( vec2( 0.0 ), zw, zf - 0.18 ) - smoothstep( vec2( 0.0 ), zw, zf - 0.62 ), zi = smoothstep( vec2( 0.0 ), zw, zf - 0.76 ) - smoothstep( vec2( 0.0 ), zw, zf - 0.80 ), zi2 = smoothstep( vec2( 0.0 ), zw, zf - 0.385 ) - smoothstep( vec2( 0.0 ), zw, zf - 0.415 );
			zc *= mix( 1.0, 0.52, zb.x ) * mix( 1.0, 0.52, zb.y ) * 1.25; zc = mix( zc, vec3( 0.55, 0.56, 0.58 ), 0.55 * max( zi.x, zi.y ) ); zc = mix( zc, vR.rgb * 0.18 + vec3( 0.10, 0.012, 0.016 ), 0.75 * max( zi2.x, zi2.y ) ); zc *= 1.0 - 0.25 * zDk( zDD - 0.0220, vU.x );
		} else if ( zS == 32 ) { zc *= 0.92 + 1.1 * zk * zk; zNg = 0.35; zp = 0.80; }
		else if ( zS == 33 ) {
			// başörtüsü: ince dokulu, kenarı açık renk çift su
			zp = 0.62 + 0.16 * zA.a; zd = mix( vec3( 1.0 ), zd, 0.55 ); zNg = 0.22; float zc1 = max( zCz( zDD - 0.0110, 0.0011 ), zCz( zDD - 0.0150, 0.0006 ) ) * step( vB.y, 1.56 ); zc = mix( zc, vec3( 0.52, 0.56, 0.66 ), 0.60 * zc1 ); zc *= 1.0 - 0.25 * zDk( zDD - 0.0040, vU.x + vU.y ); zc *= 1.0 + 0.5 * zk * zk;
		} else if ( zS == 34 ) {
			// okul çantası: gövde dikişi, fermuarlar, ön cep
			float zar = step( vB.z, -0.15 ), zf1 = vB.z + 0.216, zx = max( abs( vB.x ) - 0.0, 0.0 ), zcep = zKutu( vec2( vB.x, vB.y - 1.165 ), vec2( 0.092, 0.072 ) ) - 0.012, zfy = vB.y - 1.226 - 0.012 * cos( vB.x * 14.0 ), zcu = step( vB.z, -0.270 );
			zO *= 1.0 - 0.55 * zar * zCz( zf1, 0.0030 ); zc = mix( zc, vec3( 0.020 ), zar * zCz( zf1, 0.0042 ) * 0.9 ); zc = mix( zc, vec3( 0.42, 0.42, 0.43 ), zar * zCz( zf1, 0.0011 ) * step( 0.45, fract( ( vB.x + vB.y ) / 0.0040 ) ) );
			zc = mix( zc, vec3( 0.020 ), zcu * zCz( zfy, 0.0040 ) * step( zyz, 0.086 ) * 0.9 ); zc = mix( zc, vec3( 0.42, 0.42, 0.43 ), zcu * zCz( zfy, 0.0011 ) * step( zyz, 0.084 ) * step( 0.45, fract( vB.x / 0.0040 ) ) ); zO *= 1.0 - 0.35 * zcu * zCz( zcep, 0.0014 );
			if ( zar < 0.5 ) { zO *= 1.0 - 0.35 * zCz( zDD - 0.0050, 0.0010 ); zc *= 1.0 - 0.30 * zDk( zDD - 0.0066, vU.x + vU.y ); } zNg = 0.75; zp = 0.80;
		} else if ( zS == 35 ) { float zr = 0.5 + 0.5 * cos( vU.y / 0.0020 * 6.2832 ), zu = 1.0 - clamp( fwidth( vU.y / 0.0020 ) * 1.6 - 0.2, 0.0, 1.0 ), zr2 = 0.5 + 0.5 * cos( vU.x / 0.0014 * 6.2832 ), zu2b = 1.0 - clamp( fwidth( vU.x / 0.0014 ) * 1.6 - 0.2, 0.0, 1.0 ); zO *= 1.0 - 0.30 * mix( 0.5, zr, zu ) - 0.12 * mix( 0.5, zr2, zu2b ); zd = vec3( 1.0 ); zNg = 0.0; zp = 0.85; }
		else if ( zS == 36 ) {
			// okul pantolonu: ütü çizgisi, yan dikiş, yan cep, paça dikişi
			float zut = min( abs( vU.x ), abs( abs( vU.x ) - 0.2513 ) ), zut1 = abs( vU.x ) < 0.12 ? vU.x : ( abs( vU.x ) - 0.2513 ) * sign( vU.x ), za = smoothstep( 0.84, 0.66, vB.y ); ze.x -= za * sign( zut1 ) * exp( - zut * zut / 0.00004 ) * 0.55; zc *= 1.0 + 0.10 * za * zCz( zut, 0.0012 );
			float zds = abs( abs( vU.x ) - ( vB.y > 0.822 ? 0.2435 : 0.1257 ) ); zO *= 1.0 - 0.40 * zCz( zds, 0.0012 ); vec2 zcp = vec2( zyz - 0.158 + ( vB.y - 0.93 ) * 0.22, vB.y - 0.93 ); zO *= 1.0 - 0.6 * step( 0.0, vB.z ) * zCz( zcp.x, 0.0014 ) * step( abs( zcp.y + 0.05 ), 0.075 ); zc *= 1.0 - 0.20 * zCz( zDD - 0.0300, 0.0008 ) * step( vB.y, 0.2 );
		} else if ( zS == 39 ) { zd = vec3( 1.0 ); zNg = 0.0; zp = 0.72; zc *= 1.0 - 0.35 * zCz( vB.y - 0.0240, 0.0011 ); zc *= 0.80 + 0.20 * smoothstep( 0.0, 0.02, vB.y ); }
	}
	{ float zl = dot( zc, vec3( 0.2126, 0.7152, 0.0722 ) ); zc = mix( vec3( zl ), zc, zS == 10 ? 0.86 : zS == 11 || vX.z > 0.5 ? 1.0 : 0.80 ); }
	zc *= zd; if ( zNg > 0.0 ) { vec3 za1 = dFdx( - vViewPosition ), za2 = dFdy( - vViewPosition ); vec3 zq1 = cross( za2, normal ), zq0 = cross( normal, za1 ), zTn = zq1 * zu1.x + zq0 * zu2.x, zBn = zq1 * zu1.y + zq0 * zu2.y; float zdt = max( dot( zTn, zTn ), dot( zBn, zBn ) ); if ( zdt > 0.0 ) { float zis = inversesqrt( zdt ); vec2 zm2 = ( zN.xy * 2.0 - 1.0 ) * zNg * faceDirection; normal = normalize( normal + zTn * zis * zm2.x + zBn * zis * zm2.y ); if ( ze != vec2( 0.0 ) ) { vec3 zsg = normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz - normal * 0.0 ), zyu = cross( normal, zsg ); normal = normalize( normal - normalize( zTn * zis + 1e-4 ) * ze.x * 0.7 - normalize( zBn * zis + 1e-4 ) * ze.y * 0.7 ); } } }
	// donmuş öğrenci: kırağı
	{ float zfr = zKisi( 245 ).w; if ( zfr > 0.0 && zS != 11 ) { float zb = smoothstep( 0.42, 0.68, zL1.g * 0.55 + zL2.r * 0.45 + 0.10 * normal.y ); zc = mix( zc, vec3( 0.56, 0.76, 0.90 ), zfr * ( 0.34 + 0.46 * zb ) ); zp = mix( zp, 0.30, zfr * 0.7 ); } }
	diffuseColor.rgb = max( zc, vec3( 0.0012 ) ); roughnessFactor = clamp( zp * zPz, 0.05, 1.0 ); metalnessFactor = zm;
`;
  const AO_F = /* glsl */`#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= zO; reflectedLight.indirectSpecular *= zO * zO; reflectedLight.directDiffuse *= mix( 1.0, zO, 0.40 ); reflectedLight.directSpecular *= mix( 1.0, zO, 0.7 );`;
  const maller = {};
  // ad: 'giysi' (iskeletli) | 'ten' (iskeletli, yakında) | 'esya' (iskeletsiz)
  function mal(ad) {
    if (maller[ad]) return maller[ad]; const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, side: ad === 'ten' ? T.FrontSide : T.DoubleSide }); m.name = 'ogrenci-' + ad; m.defines = { ...m.defines }; if (ad !== 'esya') m.defines.ZISK = 1; if (ad === 'ten') m.defines.ZTEN = 1; m.userData.paylasimli = true;
    m.onBeforeCompile = sh => {
      Gorsel.ortakEkle(sh); Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + ON_V).replace('#include <begin_vertex>', GOV_V).replace('#include <project_vertex>', KAT_V);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + ON_F).replace('#include <lights_physical_fragment>', GOV_F + '\n#include <lights_physical_fragment>\n\tmaterial.specularF90 = zS == 9 ? 0.18 : zS == 10 ? 0.75 : zS == 11 ? 1.0 : zD == 2 ? 0.7 : 0.35;').replace('#include <aomap_fragment>', AO_F);
      // iki taraflı kumaş: yüzün sarımına değil köşe normaline bakılır (kat kenarlarında ışık sızmaz)
      if (ad !== 'ten') sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); float faceDirection = dot( normal, normalize( vViewPosition ) ) < -0.28 ? -1.0 : 1.0; normal *= faceDirection; vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'ogrenci5-' + ad; return (maller[ad] = m);
  }
  // gölge ağı biraz içeride durur: kumaşın üstünde kendi gölgesinden çizgiler oluşmaz
  let golgeM = null;
  function golgeMal() { if (golgeM) return golgeM; const m = golgeM = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.userData.paylasimli = true; m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position - normal * mix( 0.0085, 0.0230, smoothstep( 1.46, 1.53, position.y ) );'); }; m.customProgramCacheKey = () => 'ogrenci-golge3'; return m; }
  return { golgeMal, KN, KATMAN, veri: V, geo, esya, mal, dokuBasla, dokuKatman, dokuBitir, U, acik: no => !!depo[no] };
})();
