// =============================================================
// Alın Yazısı - MALZEMELER (mozaik zemin, yağlıboya duvar, asma tavan, parke, asfalt, kiremit, ahşap, metal, kumaş…)
// Hiç resim dosyası yok: her yüzey açılışta ekran kartında hesaplanır.
// Her malzeme iki dokudan oluşur:
//   map       = renk (rgb) + pürüzlülük (alfa)
//   normalMap = yüzey eğimi (rg) + oyuk karartması (b) + ek maske (a: pas, boşluk…)
// Parça geometrilerinde uv metre cinsindendir; olcek dokunun kaç metrede bir tekrarlandığıdır.
// =============================================================

const Doku = (() => {
  const T = THREE;

  const KUTUPHANE = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tY; uniform vec2 zPx; uniform float zGuc, zAO;
#define PI 3.14159265
float h12( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec2 h22( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }
float gur( vec2 p, vec2 n ) { vec2 i = floor( p ), f = fract( p ), u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
	return mix( mix( h12( mod( i, n ) ), h12( mod( i + vec2( 1, 0 ), n ) ), u.x ), mix( h12( mod( i + vec2( 0, 1 ), n ) ), h12( mod( i + 1.0, n ) ), u.x ), u.y ); }
float gk( vec2 uv, vec2 f, float t ) { return gur( uv * f + t * 7.31, f ); }
float fbm( vec2 uv, vec2 f, int o, float t ) { float s = 0.0, a = 0.5, w = 0.0; for ( int i = 0; i < 9; i ++ ) { if ( i >= o ) break; s += a * gk( uv, f, t + float( i ) * 3.7 ); w += a; f *= 2.0; a *= 0.5; } return s / w; }
float sirt( vec2 uv, vec2 f, int o, float t ) { float s = 0.0, a = 0.5, w = 0.0; for ( int i = 0; i < 9; i ++ ) { if ( i >= o ) break; float n = 1.0 - abs( gk( uv, f, t + float( i ) * 5.1 ) * 2.0 - 1.0 ); s += a * n * n; w += a; f *= 2.0; a *= 0.5; } return s / w; }
vec4 vor( vec2 uv, vec2 f, float t ) { vec2 p = uv * f, i = floor( p ), r = fract( p ); float d1 = 9.0, d2 = 9.0, id = 0.0, ac = 0.0;
	for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( x, y ), c = mod( i + g, f ) + t * 13.7, o = h22( c ), v = g + o - r; float d = length( v ); if ( d < d1 ) { d2 = d1; d1 = d; id = h12( c + 7.7 ); ac = atan( v.y, v.x ); } else if ( d < d2 ) d2 = d; }
	return vec4( d1, d2, id, ac ); }
vec3 R( float r, float g, float b ) { return pow( vec3( r, g, b ) / 255.0, vec3( 2.2 ) ); }
float sat( float x ) { return clamp( x, 0.0, 1.0 ); }
float cek( vec2 uv, vec2 f, float t ) { vec2 p = uv * f, i = floor( p ), r = fract( p ); float s = 0.0; for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( x, y ), v = g + h22( mod( i + g, f ) + t * 13.7 ) - r; s += exp( -7.0 * dot( v, v ) ); } return - log( s + 1e-4 ) / 7.0; }
`;

  // y(): yükseklik (metre) + 3 yardımcı maske.   b(): renk, pürüz, ek
  const TARIF = {
    // ================= OKUL =================
    // ----- Mozaik (terrazzo) karo: 40 cm, mermer pirinçli, cilalı -----
    mozaik: { olcek: 2.4, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 f = min( fract( u * 6.0 ), 1.0 - fract( u * 6.0 ) ); float derz = smoothstep( 0.0085, 0.0035, min( f.x, f.y ) );
	vec4 a = vor( u, vec2( 92.0 ), 1.0 ), b2 = vor( u + 0.31, vec2( 186.0 ), 2.0 ); float ta = step( 0.34, a.z ) * smoothstep( 0.03, 0.12, a.y - a.x ), tb = step( 0.40, b2.z ) * smoothstep( 0.04, 0.16, b2.y - b2.x ) * ( 1.0 - ta );
	return vec4( - derz * 0.0011 + fbm( u, vec2( 8.0 ), 4, 3.0 ) * 0.0004, max( ta, tb ), fract( ( ta > 0.5 ? a.z : b2.z ) * 37.0 ), derz ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 5.0 ), 5, 9.0 ), k = h12( mod( floor( u * 6.0 ), 6.0 ) + 3.0 ), l = fbm( u, vec2( 3.0 ), 5, 12.0 );
	vec3 t = h.z < 0.44 ? mix( R( 228.0, 222.0, 210.0 ), R( 206.0, 196.0, 178.0 ), fract( h.z * 9.0 ) ) : h.z < 0.70 ? R( 158.0, 150.0, 138.0 ) : h.z < 0.86 ? R( 104.0, 100.0, 96.0 ) : h.z < 0.95 ? R( 160.0, 116.0, 92.0 ) : R( 92.0, 104.0, 94.0 );
	c = mix( mix( R( 178.0, 172.0, 160.0 ), R( 198.0, 192.0, 180.0 ), n ), t, h.y * 0.82 ) * ( 0.92 + 0.10 * k ); c *= 1.0 - 0.13 * smoothstep( 0.48, 0.74, l ); c = mix( c, R( 96.0, 90.0, 82.0 ), h.w * 0.75 );
	p = 0.17 + 0.16 * n + 0.10 * smoothstep( 0.5, 0.7, l ) + 0.30 * h.w; e = h.y; }`, ao: 0 },
    // ----- Marley (vinil karo): 30 cm, damarları komşusuna dik; renk köşeden gelir -----
    marley: { olcek: 2.4, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 p = u * 8.0, i = mod( floor( p ), 8.0 ), f = fract( p ), d = min( f, 1.0 - f ); float derz = smoothstep( 0.012, 0.004, min( d.x, d.y ) ), yo = mod( i.x + i.y, 2.0 ); vec2 q = yo > 0.5 ? u.yx : u;
	float dam = fbm( q, vec2( 7.0, 58.0 ), 5, 2.0 ) * 0.6 + fbm( q, vec2( 22.0, 150.0 ), 4, 3.0 ) * 0.4; return vec4( - derz * 0.0006 + fbm( u, vec2( 7.0 ), 4, 5.0 ) * 0.0006, dam, h12( i + 5.0 ), derz ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0 ), 6, 9.0 ), cz = pow( gk( u, vec2( 6.0, 120.0 ), 5.0 ), 14.0 ) + pow( gk( u.yx, vec2( 5.0, 140.0 ), 6.0 ), 14.0 );
	c = vec3( 0.80 + 0.62 * ( h.y - 0.5 ) ) * ( 0.93 + 0.10 * h.z ) * ( 0.88 + 0.20 * n ); c *= 1.0 - 0.45 * h.w; c = mix( c, vec3( 0.95 ), sat( cz ) * 0.12 ); p = 0.30 + 0.28 * n + 0.3 * h.w; e = h.y; }`, ao: 0 },
    // ----- Seramik karo: 40 cm, derzli, sırlı -----
    seramik: { olcek: 2.4, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * 6.0, i = mod( floor( p ), 6.0 ), f = fract( p ), d = min( f, 1.0 - f ) * 0.4; float m = min( d.x, d.y ), derz = smoothstep( 0.0030, 0.0018, m ), pah = smoothstep( 0.002, 0.011, m );
	return vec4( pah * 0.0016 - derz * 0.0012 + fbm( u, vec2( 40.0 ), 3, 3.0 ) * 0.0002 + ( h12( i + 2.0 ) - 0.5 ) * 0.0006, derz, h12( i + 5.0 ), 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 9.0 ), 6, 9.0 ), k = fbm( u, vec2( 4.0 ), 5, 10.0 ), s = gk( u, vec2( 300.0 ), 11.0 ); c = vec3( 0.86 + 0.14 * n ) * ( 0.95 + 0.07 * h.z ) * ( 0.96 + 0.06 * s ); c = mix( c, vec3( 0.40, 0.38, 0.35 ) * ( 0.7 + 0.6 * k ), h.y ); p = mix( 0.13 + 0.14 * k, 0.85, h.y ); e = h.y; }`, ao: 2 },
    // ----- Linolyum: benekli, kaynak dikişli -----
    linolyum: { olcek: 1.6, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) { vec4 a = vor( u, vec2( 130.0 ), 1.0 ), b2 = vor( u + 0.4, vec2( 60.0 ), 2.0 ); return vec4( fbm( u, vec2( 6.0 ), 4, 3.0 ) * 0.0012, step( 0.55, a.z ) * smoothstep( 0.42, 0.25, a.x ), fract( a.z * 23.0 ), step( 0.80, b2.z ) * smoothstep( 0.30, 0.16, b2.x ) ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 4.0 ), 6, 9.0 ); c = vec3( 0.86 + 0.12 * n ); c *= mix( 1.0, h.z < 0.5 ? 0.72 : 1.18, h.y * 0.8 ); c *= 1.0 - 0.3 * h.w; p = 0.32 + 0.22 * n; e = h.y; }`, ao: 0 },
    // ----- Cilalı ahşap parke: 8 cm şeritler, şaşırtmalı -----
    parke: { olcek: 1.6, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	float sx = u.x * 20.0, si = mod( floor( sx ), 20.0 ), fx = fract( sx ), sy = u.y * 4.0 + h12( vec2( si, 3.0 ) ), sj = floor( sy ), fy = fract( sy ), r = h12( vec2( si, mod( sj, 4.0 ) ) + 9.0 );
	float ara = max( smoothstep( 0.022, 0.0, min( fx, 1.0 - fx ) ), smoothstep( 0.0045, 0.0, min( fy, 1.0 - fy ) ) ); vec2 q = u + vec2( r * 0.37, r * 0.71 ); float lif = fbm( q, vec2( 120.0, 5.0 ), 4, 3.0 ), hal = 0.5 + 0.5 * sin( u.x * 62.0 * PI + fbm( q, vec2( 3.0, 2.0 ), 3, 4.0 ) * 30.0 );
	return vec4( - ara * 0.0011 + lif * 0.0003 + ( r - 0.5 ) * 0.0003, r, ara, lif * 0.62 + hal * 0.38 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 4.0 ), 6, 9.0 ); c = mix( R( 142.0, 94.0, 54.0 ), R( 206.0, 158.0, 104.0 ), sat( h.y * 0.50 + h.w * 0.62 - 0.05 ) ) * ( 0.86 + 0.26 * n ); c *= 1.0 - 0.62 * h.z; p = 0.20 + 0.24 * n + 0.4 * h.z; e = h.z; }`, ao: 2 },
    // ----- Asma tavan: 60 × 60 taş yünü plaka, beyaz taşıyıcı -----
    tavankaro: { olcek: 1.2, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 p = u * 2.0, f = fract( p ), d = min( f, 1.0 - f ) * 0.6; float m = min( d.x, d.y ), iz = smoothstep( 0.0125, 0.0112, m ), pah = smoothstep( 0.011, 0.020, m );
	vec4 g = vor( u, vec2( 86.0 ), 1.0 ), g2 = vor( u + 0.3, vec2( 180.0 ), 2.0 ); float r = 0.10 + 0.20 * fract( g.z * 57.0 ), del = max( step( 0.35, g.z ) * smoothstep( r, r * 0.5, g.x ), step( 0.6, g2.z ) * smoothstep( 0.30, 0.12, g2.x ) * 0.6 ) * ( 1.0 - iz );
	return vec4( iz * 0.0035 + ( 1.0 - iz ) * ( pah * 0.0015 - del * 0.0028 ), iz, del, h12( mod( floor( p ), 2.0 ) + 4.0 ) ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 3.0 ), 6, 9.0 ); c = mix( vec3( 0.84, 0.835, 0.81 ) * ( 0.95 + 0.06 * h.w ), vec3( 0.93, 0.93, 0.92 ), h.y ) * ( 0.94 + 0.08 * n ); c *= 1.0 - 0.45 * h.z; p = mix( 0.95, 0.42, h.y ); e = h.y; }`, ao: 4 },
    // ----- Badana / yağlıboya duvar: rulo izi, dalga, kılcal çatlak; ek = dökülme gürültüsü -----
    badana: { olcek: 2.0, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	float ru = fbm( u, vec2( 128.0 ), 3, 1.0 ), dal = fbm( u, vec2( 5.0, 4.0 ), 4, 2.0 ), dok = fbm( u, vec2( 9.0 ), 6, 8.0 ); vec2 w = u + ( vec2( fbm( u, vec2( 12.0 ), 4, 5.0 ), fbm( u, vec2( 12.0 ), 4, 6.0 ) ) - 0.5 ) * 0.06; vec4 k = vor( w, vec2( 4.0 ), 4.0 );
	float cat = smoothstep( 0.0050, 0.0, k.y - k.x ) * smoothstep( 0.72, 0.88, fbm( u, vec2( 3.0 ), 4, 7.0 ) );
	return vec4( ru * 0.0010 + dal * 0.0028 + sirt( u + dal * 0.05, vec2( 7.0, 3.0 ), 3, 3.0 ) * 0.0006 - cat * 0.0008 - smoothstep( 0.68, 0.70, dok ) * 0.0011, dok, cat, ru ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 3.0 ), 6, 11.0 ); c = vec3( 0.93 + 0.07 * n ) * ( 0.97 + 0.04 * h.w ); c *= 1.0 - 0.11 * h.z; p = 0.9; e = h.y; }`, ao: 2 },
    // ----- Dış cephe sıvası: ince taneli, yağmur izli -----
    dissiva: { olcek: 2.6, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec4 g = vor( u, vec2( 200.0 ), 1.0 ); float t = smoothstep( 0.5, 0.1, g.x ) * g.z, d = fbm( u, vec2( 4.0 ), 5, 2.0 ); vec2 w = u + ( vec2( fbm( u, vec2( 9.0 ), 4, 5.0 ), fbm( u, vec2( 9.0 ), 4, 6.0 ) ) - 0.5 ) * 0.07; vec4 k = vor( w, vec2( 4.0 ), 4.0 );
	float cat = smoothstep( 0.007, 0.0, k.y - k.x ) * smoothstep( 0.66, 0.80, fbm( u, vec2( 3.0 ), 4, 7.0 ) ); return vec4( t * 0.0022 + d * 0.004 + fbm( u, vec2( 60.0 ), 4, 3.0 ) * 0.0015 - cat * 0.003, t, cat, d ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 3.0 ), 6, 11.0 ), s = fbm( u, vec2( 24.0, 2.0 ), 5, 12.0 ); c = vec3( 0.86 + 0.15 * n ) * ( 0.93 + 0.08 * h.y ); c *= 1.0 - 0.09 * smoothstep( 0.55, 0.78, s ) - 0.35 * h.z; p = 0.93; e = h.z; }`, ao: 3 },
    // ----- Marsilya kiremidi: v yönünde yukarı -----
    kiremit: { olcek: 2.0, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 q = u * vec2( 8.0, 5.0 ); float fy = fract( q.y ), fx = fract( q.x ); vec2 id = mod( floor( q ), vec2( 8.0, 5.0 ) ); float dal = 0.55 * ( 0.5 + 0.5 * cos( ( fx - 0.22 ) * 2.0 * PI ) ) + 0.45 * ( 0.5 + 0.5 * cos( ( fx - 0.5 ) * 4.0 * PI ) ), kil = smoothstep( 0.0, 0.05, abs( fx - 0.96 ) ), alt = smoothstep( 0.0, 0.035, fy );
	return vec4( dal * 0.024 + ( 1.0 - fy ) * 0.022 * alt + fbm( u, vec2( 40.0 ), 5, 3.0 ) * 0.003 - ( 1.0 - kil ) * 0.008, h12( id + 3.0 ), smoothstep( 0.58, 0.78, fbm( u, vec2( 5.0 ), 6, 8.0 ) ), ( 1.0 - alt ) * 0.85 + ( 1.0 - kil ) * 0.5 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 24.0 ), 5, 9.0 ), k = fbm( u, vec2( 3.0 ), 5, 10.0 ); c = mix( R( 138.0, 66.0, 44.0 ), R( 194.0, 110.0, 76.0 ), sat( h.y * 0.7 + n * 0.5 - 0.1 ) ) * ( 0.80 + 0.36 * k ); c = mix( c, R( 96.0, 92.0, 72.0 ), h.z * 0.55 ); c *= 1.0 - 0.6 * sat( h.w ); p = 0.9; e = 0.0; }`, ao: 5 },
    // ----- Asfalt: kırma taş, zift, çatlak, yama -----
    asfalt: { olcek: 4.0, boy: 1.5, y: /* glsl */`
vec4 y( vec2 u ) {
	vec4 a = vor( u, vec2( 250.0 ), 1.0 ), a2 = vor( u + 0.37, vec2( 140.0 ), 2.0 ); float t = smoothstep( 0.55, 0.15, a.x ) * a.z, t2 = step( 0.55, a2.z ) * smoothstep( 0.45, 0.18, a2.x );
	vec2 w = u + ( vec2( fbm( u, vec2( 8.0 ), 5, 5.0 ), fbm( u, vec2( 8.0 ), 5, 6.0 ) ) - 0.5 ) * 0.10; vec4 k = vor( w, vec2( 3.0 ), 4.0 ); float cat = smoothstep( 0.0065, 0.0, k.y - k.x ) * smoothstep( 0.60, 0.74, fbm( u, vec2( 3.0 ), 4, 7.0 ) );
	return vec4( max( t * 0.0030, t2 * 0.0042 ) + fbm( u, vec2( 6.0 ), 5, 3.0 ) * 0.012 - cat * 0.008, max( t * 0.7, t2 ), cat, fract( a2.z * 17.0 ) ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0 ), 6, 9.0 ), l = fbm( u, vec2( 5.0 ), 6, 12.0 ), s = gk( u, vec2( 400.0 ), 13.0 ); c = mix( R( 84.0, 83.0, 83.0 ), R( 122.0, 119.0, 114.0 ), n ); c = mix( c, mix( R( 112.0, 108.0, 104.0 ), R( 172.0, 165.0, 154.0 ), h.w ), h.y * 0.50 );
	c *= 0.90 + 0.18 * s; c *= 1.0 - 0.26 * smoothstep( 0.54, 0.76, l ) - 0.42 * h.z; p = 0.90 - 0.10 * smoothstep( 0.55, 0.75, l ); e = h.y; }`, ao: 4 },
    // ----- Kilit parke taşı: 20 × 10 cm, pahlı -----
    kilit: { olcek: 1.2, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) { vec2 q = u * vec2( 6.0, 12.0 ); float sr = floor( q.y ); q.x += mod( sr, 2.0 ) * 0.5; vec2 i = vec2( mod( floor( q.x ), 6.0 ), mod( sr, 12.0 ) ), f = fract( q ), d = min( f, 1.0 - f ) * vec2( 0.2, 0.1 ); float m = min( d.x, d.y ) + ( fbm( u, vec2( 40.0 ), 3, 1.0 ) - 0.5 ) * 0.003, t = smoothstep( 0.0015, 0.007, m );
	return vec4( t * 0.007 + ( h12( i + 2.0 ) - 0.5 ) * 0.003 * t + fbm( u, vec2( 90.0 ), 4, 3.0 ) * 0.0022, t, h12( i + 5.0 ), 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 4.0 ), 6, 9.0 ), s = gk( u, vec2( 260.0 ), 11.0 ); c = vec3( 0.62 + 0.24 * h.z ) * ( 0.80 + 0.34 * n ) * ( 0.88 + 0.22 * s ); c = mix( mix( R( 96.0, 88.0, 74.0 ), R( 92.0, 98.0, 62.0 ), smoothstep( 0.45, 0.65, n ) ), c, h.y ); p = 0.92; e = h.y; }`, ao: 5 },
    // ----- Çınar kabuğu: pul pul dökülen krem, zeytin ve boz lekeler -----
    cinar: { olcek: 1.1, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { float a = fbm( u, vec2( 4.0, 3.0 ), 5, 1.0 ), k = fbm( u, vec2( 9.0, 6.0 ), 5, 2.0 ), n = fbm( u, vec2( 60.0, 40.0 ), 4, 5.0 ); float p1 = smoothstep( 0.485, 0.535, a + ( k - 0.5 ) * 0.55 ), p2 = smoothstep( 0.555, 0.60, k + ( a - 0.5 ) * 0.35 );
	return vec4( p1 * 0.0020 + p2 * 0.0015 + n * 0.0014, p1, p2, n ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 14.0 ), 5, 5.0 ); c = mix( R( 194.0, 187.0, 163.0 ), R( 156.0, 151.0, 126.0 ), h.y ); c = mix( c, R( 124.0, 115.0, 97.0 ), h.z * 0.75 ); c *= ( 0.80 + 0.36 * n ) * ( 0.90 + 0.20 * h.w ); p = 0.86; e = 0.0; }`, ao: 2.5 },
    // ================= Kardeş oyundan gelen tarifler =================
    // ----- Sahte Haydut: eski boyalı tahta (boya yer yer kalkmış; ek = boya maskesi, 0 = çıplak tahta). Damar v yönünde -----
    boyali: { olcek: 1.3, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	float lif = fbm( u, vec2( 90.0, 4.0 ), 4, 3.0 ), ince = fbm( u, vec2( 190.0, 8.0 ), 3, 4.0 );
	float bol = fbm( u, vec2( 4.0, 3.0 ), 5, 21.0 ), kalk = smoothstep( 0.635, 0.70, bol * 0.55 + fbm( u, vec2( 60.0, 7.0 ), 4, 22.0 ) * 0.42 ) * 0.9;
	float cat = smoothstep( 0.016, 0.0, abs( gk( u, vec2( 26.0, 3.0 ), 5.0 ) - 0.5 ) ) * smoothstep( 0.45, 0.68, gk( u, vec2( 8.0, 4.0 ), 6.0 ) );
	float pul = smoothstep( 0.05, 0.0, abs( sirt( u, vec2( 30.0, 14.0 ), 3, 7.0 ) - 0.55 ) ) * ( 1.0 - kalk ) * smoothstep( 0.42, 0.6, bol );
	return vec4( lif * 0.0013 + ince * 0.0006 + ( 1.0 - kalk ) * 0.0011 - cat * 0.0030 - pul * 0.0006, kalk, max( cat, pul * 0.5 ), lif ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0, 2.0 ), 5, 9.0 );
	vec3 t = mix( R( 104.0, 88.0, 72.0 ), R( 164.0, 146.0, 122.0 ), h.w ) * ( 0.8 + 0.4 * n );
	vec3 bo = vec3( 0.82 + 0.16 * n ) * ( 0.90 + 0.14 * h.w );
	c = mix( bo, t, h.y ); c *= 1.0 - 0.6 * h.z; p = mix( 0.58 + 0.2 * n, 0.86, h.y ); e = 1.0 - h.y; }`, ao: 3 },
    // ----- Ağaç padavra (kiremit yerine yongalı çatı): sıralar v yönünde aşağı -----
    padavra: { olcek: 2.4, boy: 1.5, y: /* glsl */`
vec4 y( vec2 u ) {
	float sr = floor( u.y * 10.0 ), fy = fract( u.y * 10.0 ); float kay = h12( vec2( sr, 3.0 ) );
	float x = u.x * 16.0 + kay * 7.0; float ii = floor( x ), fx = fract( x ); float ky = h12( vec2( mod( ii, 16.0 ), sr + 11.0 ) ) * 0.34, k2 = h12( vec2( mod( ii + 1.0, 16.0 ), sr + 11.0 ) ) * 0.34;
	float id = fx < ky ? h12( vec2( mod( ii - 1.0, 16.0 ), sr ) ) : h12( vec2( mod( ii, 16.0 ), sr ) ); if ( fx > 1.0 + k2 ) id = h12( vec2( mod( ii + 1.0, 16.0 ), sr ) );
	float ara = smoothstep( 0.0, 0.05, abs( fx - ky ) ), al = 0.06 + 0.10 * id, ucu = smoothstep( al - 0.03, al + 0.02, fy );
	float lif = fbm( u, vec2( 150.0, 10.0 ), 4, 3.0 ), yos = smoothstep( 0.62, 0.8, fbm( u, vec2( 6.0 ), 5, 8.0 ) );
	return vec4( ( 1.0 - fy ) * 0.016 * ucu + id * 0.006 + lif * 0.0035 - ( 1.0 - ara ) * 0.012, id, lif, ( 1.0 - ara ) * 0.8 + ( 1.0 - ucu ) * 0.7 + yos * 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 5.0 ), 5, 9.0 );
	c = mix( R( 96.0, 80.0, 66.0 ), R( 166.0, 148.0, 126.0 ), h.y * 0.7 + h.z * 0.4 ); c = mix( c, R( 120.0, 84.0, 56.0 ), step( 0.86, h.y ) * 0.6 ); c *= 0.74 + 0.5 * n; c *= 1.0 - 0.62 * sat( h.w ); p = 0.92; e = 0.0; }`, ao: 6 },
    // ----- Oluklu / kenetli sac çatı: kenetler v yönünde; ek = pas maskesi -----
    sac_cati: { olcek: 2.0, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	float f = fract( u.x * 26.0 ), ol = 0.5 + 0.5 * cos( f * 2.0 * PI ); float ek = smoothstep( 0.012, 0.0, abs( fract( u.y * 2.0 + 0.11 ) - 0.5 ) * 0.5 );
	float n = fbm( u, vec2( 7.0, 3.0 ), 6, 2.0 ), ak = fbm( u, vec2( 40.0, 2.0 ), 4, 3.0 );
	return vec4( ol * 0.016 + n * 0.004 - ek * 0.004, n, ak, max( ek, 1.0 - ol ) ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float pas = sat( h.y * 0.9 + h.z * 0.6 - 0.30 + h.w * 0.18 ); c = mix( R( 150.0, 148.0, 142.0 ), R( 118.0, 114.0, 108.0 ), h.z ); c = mix( c, mix( R( 126.0, 66.0, 34.0 ), R( 90.0, 46.0, 28.0 ), h.z ), smoothstep( 0.42, 0.62, pas ) ); p = mix( 0.45, 0.9, smoothstep( 0.4, 0.6, pas ) ); e = 1.0 - smoothstep( 0.4, 0.6, pas ); }`, ao: 4 },
    // ----- Kerpiç sıva: elle sürülmüş, saman katkılı -----
    kerpic: { olcek: 3.0, boy: 1.5, y: /* glsl */`
vec4 y( vec2 u ) {
	float g = fbm( u, vec2( 5.0, 7.0 ), 5, 1.0 ), el = sirt( u + fbm( u, vec2( 4.0 ), 3, 2.0 ) * 0.06, vec2( 9.0, 14.0 ), 3, 3.0 ), cat = smoothstep( 0.018, 0.0, vor( u + fbm( u, vec2( 9.0 ), 4, 5.0 ) * 0.09, vec2( 5.0 ), 4.0 ).y - vor( u + fbm( u, vec2( 9.0 ), 4, 5.0 ) * 0.09, vec2( 5.0 ), 4.0 ).x ) * smoothstep( 0.54, 0.70, fbm( u, vec2( 3.0 ), 4, 6.0 ) );
	float sam = pow( gk( u + fbm( u, vec2( 12.0 ), 2, 7.0 ) * 0.08, vec2( 40.0, 190.0 ), 8.0 ), 14.0 );
	return vec4( g * 0.030 + el * 0.006 + fbm( u, vec2( 90.0 ), 4, 9.0 ) * 0.004 - cat * 0.010 + sam * 0.002, g, cat, sam ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 3.0 ), 6, 11.0 ); c = mix( R( 188.0, 160.0, 128.0 ), R( 228.0, 206.0, 174.0 ), n ); c *= 0.86 + 0.24 * gk( u, vec2( 260.0 ), 12.0 ); c = mix( c, R( 232.0, 208.0, 150.0 ), sat( h.w ) * 0.5 ); c *= 1.0 - 0.35 * h.z; p = 0.96; e = 0.0; }`, ao: 5 },
    // ----- Duvar kâğıdı: şam deseni (renk köşeden gelir) -----
    kagit: { olcek: 0.7, boy: 1, y: /* glsl */`
float yap( vec2 p, vec2 m, vec2 r ) { p = ( p - m ) / r; return 1.0 - dot( p, p ); }
vec4 y( vec2 u ) {
	vec2 q = u * vec2( 2.0, 1.0 ); float ka = mod( floor( q.x ), 2.0 ) * 0.5; vec2 f = vec2( abs( fract( q.x ) - 0.5 ) * 2.0, fract( q.y + ka ) );
	float d = -1.0; d = max( d, yap( f, vec2( 0.0, 0.5 ), vec2( 0.20, 0.30 ) ) ); d = max( d, yap( f, vec2( 0.34, 0.42 ), vec2( 0.20, 0.10 ) ) ); d = max( d, yap( f, vec2( 0.42, 0.62 ), vec2( 0.13, 0.13 ) ) ); d = max( d, yap( f, vec2( 0.22, 0.80 ), vec2( 0.12, 0.09 ) ) ); d = max( d, yap( f, vec2( 0.0, 0.92 ), vec2( 0.10, 0.12 ) ) ); d = max( d, yap( f, vec2( 0.62, 0.14 ), vec2( 0.16, 0.08 ) ) );
	d = max( d, 1.0 - abs( length( ( f - vec2( 0.0, 0.5 ) ) / vec2( 0.86, 0.47 ) ) - 1.0 ) * 14.0 ); float ic = smoothstep( 0.55, 0.75, yap( f, vec2( 0.0, 0.5 ), vec2( 0.20, 0.30 ) ) );
	float m = smoothstep( -0.02, 0.12, d ) * ( 1.0 - ic * 0.8 ); return vec4( m * 0.0003 + fbm( u, vec2( 120.0 ), 3, 1.0 ) * 0.0002, m, fbm( u, vec2( 4.0 ), 5, 2.0 ), 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( mix( 0.62, 1.0, h.y ) ) * ( 0.82 + 0.3 * h.z ); p = mix( 0.85, 0.55, h.y ); e = h.y; }`, ao: 0 },
    // ----- Asfalt: taş kırığı, zift, ince çatlaklar, yamalar -----
    beton: { olcek: 3.2, boy: 1.5, y: /* glsl */`
vec4 y( vec2 u ) {
	vec4 g = vor( u, vec2( 62.0 ), 1.0 ); float r = 0.10 + 0.22 * fract( g.z * 57.0 ), por = step( 0.80, g.z ) * smoothstep( r, r * 0.5, g.x );
	vec4 g2 = vor( u + 0.3, vec2( 170.0 ), 2.0 ); por = max( por, step( 0.88, g2.z ) * smoothstep( 0.30, 0.12, g2.x ) * 0.6 );
	vec2 p = u * 2.0, f = min( fract( p ), 1.0 - fract( p ) ); float ek = smoothstep( 0.0045, 0.0012, min( f.x, f.y ) );
	vec2 q = fract( u * 4.0 ) - 0.5; float del = smoothstep( 0.017, 0.013, length( q ) );
	float h = fbm( u, vec2( 6.0 ), 6, 3.0 ) * 0.007 + fbm( u, vec2( 90.0 ), 4, 4.0 ) * 0.0016 - por * 0.006 - ek * 0.003 - del * 0.010;
	float ct = abs( fbm( u, vec2( 3.0 ), 6, 7.0 ) - 0.5 ), cat = smoothstep( 0.0045, 0.0, ct ) * smoothstep( 0.55, 0.68, gk( u, vec2( 4.0 ), 8.0 ) );
	return vec4( h - cat * 0.004, max( por, del ), max( ek * 0.7, cat ), g.z ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0 ), 6, 11.0 ), k = fbm( u, vec2( 9.0, 3.0 ), 6, 12.0 ), s = fbm( u, vec2( 34.0, 2.0 ), 5, 13.0 );
	c = mix( R( 138.0, 134.0, 126.0 ), R( 186.0, 182.0, 172.0 ), sat( n * 1.1 - 0.05 ) );
	c = mix( c, R( 104.0, 100.0, 92.0 ), smoothstep( 0.52, 0.76, k ) * 0.45 ); c = mix( c, R( 92.0, 86.0, 76.0 ), smoothstep( 0.55, 0.78, s ) * 0.35 );
	c *= 0.90 + 0.20 * gk( u, vec2( 330.0 ), 14.0 ); c *= 1.0 - 0.5 * h.y - 0.45 * h.z; p = 0.90 - 0.08 * n; e = h.z; }`, ao: 6 },

    // ----- Çayır: öbek öbek ot, kuru yerler, minik çiçekler (10+ metreden görülür) -----
    cimen: { olcek: 3.6, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 13.0 ), 3, 1.0 ), fbm( u, vec2( 13.0 ), 3, 2.0 ) ) - 0.5 ) * 0.022; vec2 p = vec2( w.x + w.y, w.y - w.x );
	float a = gk( w, vec2( 330.0, 84.0 ), 3.0 ), b = gk( p, vec2( 236.0, 60.0 ), 4.0 ), c = gk( p.yx, vec2( 228.0, 64.0 ), 5.0 ), d = gk( w.yx, vec2( 310.0, 90.0 ), 6.0 ), s = max( max( a, b ), max( c, d ) ), t = smoothstep( 0.45, 0.95, s );
	float to = fbm( u, vec2( 26.0 ), 4, 7.0 ), yama = fbm( u, vec2( 5.0 ), 5, 8.0 );
	return vec4( t * 0.020 + to * 0.030, t, yama, to ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 7.0 ), 5, 11.0 ), g = gk( u, vec2( 420.0 ), 13.0 );
	c = mix( R( 66.0, 88.0, 34.0 ), R( 108.0, 130.0, 58.0 ), sat( h.y * 0.55 + ( h.w - 0.5 ) * 0.9 + 0.20 ) ); c = mix( c, R( 146.0, 138.0, 80.0 ), smoothstep( 0.52, 0.76, n ) * 0.40 * ( 0.4 + 0.6 * h.y ) ); c = mix( c, R( 104.0, 84.0, 58.0 ), smoothstep( 0.66, 0.78, h.z ) * 0.55 ); c *= 0.80 + 0.40 * g; p = 0.93; e = h.y; }`, ao: 1.2 },

    // ----- Toprak: çakıllı, kuru -----
    toprak: { olcek: 5.0, boy: 1.5, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 6.0 ), 4, 1.0 ), fbm( u, vec2( 6.0 ), 4, 2.0 ) ) - 0.5 ) * 0.05;
	vec4 t = vor( w, vec2( 46.0 ), 1.0 ), t2 = vor( w + 0.27, vec2( 120.0 ), 2.0 ); float r = 0.16 + 0.30 * fract( t.z * 57.0 ), ta = step( 0.72, t.z ) * smoothstep( r, r - 0.09, t.x ), t3 = step( 0.6, t2.z ) * smoothstep( 0.42, 0.2, t2.x );
	return vec4( fbm( u, vec2( 5.0 ), 6, 3.0 ) * 0.09 + ta * 0.028 + t3 * 0.008 + fbm( u, vec2( 60.0 ), 4, 4.0 ) * 0.014, ta, t3, t.z ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 5.0 ), 6, 11.0 ), k = fbm( u, vec2( 3.0 ), 5, 12.0 );
	c = mix( R( 124.0, 98.0, 68.0 ), R( 176.0, 148.0, 110.0 ), n ); c = mix( c, R( 96.0, 74.0, 50.0 ), smoothstep( 0.5, 0.75, k ) * 0.5 );
	c *= 0.82 + 0.36 * gk( u, vec2( 300.0 ), 13.0 ); c = mix( c, mix( R( 118.0, 110.0, 98.0 ), R( 188.0, 176.0, 158.0 ), fract( h.w * 91.0 ) ), max( h.y, h.z * 0.6 ) );
	p = 0.95; e = h.y; }`, ao: 3 },

    // ----- Kaya: katmanlı, çatlaklı -----
    kaya: { olcek: 9.0, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 4.0 ), 5, 1.0 ), fbm( u, vec2( 4.0 ), 5, 2.0 ) ) - 0.5 ) * 0.16;
	vec4 k = vor( w, vec2( 7.0, 13.0 ), 3.0 ), k2 = vor( w + 0.2, vec2( 19.0, 37.0 ), 4.0 ); float cat = smoothstep( 0.10, 0.0, k.y - k.x ), c2 = smoothstep( 0.10, 0.0, k2.y - k2.x );
	float kat = fbm( w, vec2( 2.0, 26.0 ), 4, 5.0 ), h = k.z * 0.34 + k2.z * 0.12 + kat * 0.26 + sirt( w, vec2( 6.0 ), 6, 6.0 ) * 0.24 - cat * 0.20 - c2 * 0.06 + fbm( u, vec2( 50.0 ), 5, 7.0 ) * 0.07;
	return vec4( h, cat, k.z, kat ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0 ), 6, 11.0 ), l = fbm( u, vec2( 9.0 ), 6, 12.0 );
	c = mix( R( 108.0, 104.0, 98.0 ), R( 178.0, 170.0, 156.0 ), sat( n * 0.6 + h.w * 0.6 - 0.05 + ( h.z - 0.5 ) * 0.25 ) );
	c = mix( c, R( 150.0, 122.0, 88.0 ), smoothstep( 0.52, 0.72, h.w ) * 0.35 ); c = mix( c, R( 96.0, 100.0, 70.0 ), smoothstep( 0.60, 0.76, l ) * 0.45 );
	c *= 0.84 + 0.32 * gk( u, vec2( 240.0 ), 13.0 ); c *= 1.0 - 0.55 * h.y; p = 0.93; e = h.y; }`, ao: 3 },

    // ----- Tüf: Kapadokya'nın yumuşak, rüzgârla oyulmuş kayası -----
    tuf: { olcek: 9.0, boy: 1.5, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 5.0 ), 5, 1.0 ), fbm( u, vec2( 5.0 ), 5, 2.0 ) ) - 0.5 ) * 0.10;
	float ol = sirt( w, vec2( 11.0, 2.0 ), 5, 3.0 ), kat = fbm( w, vec2( 2.0, 17.0 ), 5, 5.0 ); vec4 g = vor( w, vec2( 34.0 ), 6.0 ); float r = 0.12 + 0.22 * fract( g.z * 57.0 ), oy = step( 0.80, g.z ) * smoothstep( r, r * 0.4, g.x );
	float cat = smoothstep( 0.035, 0.0, abs( kat - 0.5 ) ) * smoothstep( 0.45, 0.62, fbm( u, vec2( 4.0 ), 4, 8.0 ) );
	return vec4( ol * 0.26 + kat * 0.20 + fbm( u, vec2( 24.0 ), 6, 7.0 ) * 0.09 - oy * 0.05 - cat * 0.05, oy, cat, kat ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 5.0 ), 6, 11.0 ), l = fbm( u, vec2( 9.0, 4.0 ), 6, 12.0 );
	c = mix( R( 150.0, 138.0, 122.0 ), R( 196.0, 184.0, 166.0 ), sat( n * 0.7 + h.w * 0.5 - 0.05 ) ); c = mix( c, R( 118.0, 104.0, 88.0 ), smoothstep( 0.55, 0.78, l ) * 0.45 );
	c *= 0.88 + 0.24 * gk( u, vec2( 260.0 ), 13.0 ); c *= 1.0 - 0.40 * h.y - 0.30 * h.z; p = 0.95; e = h.y; }`, ao: 3 },

    // ----- Ağaç kabuğu -----
    kabuk: { olcek: 1.2, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 w = u + ( vec2( fbm( u, vec2( 6.0, 3.0 ), 4, 1.0 ), fbm( u, vec2( 6.0, 3.0 ), 4, 2.0 ) ) - 0.5 ) * 0.10; vec4 k = vor( w, vec2( 16.0, 5.0 ), 1.0 ); float o = smoothstep( 0.0, 0.22, k.y - k.x ) * 0.6 + 0.4 * fbm( u, vec2( 30.0, 7.0 ), 4, 9.0 );
	return vec4( o * 0.020 + fbm( u, vec2( 40.0, 14.0 ), 5, 3.0 ) * 0.010, o, k.z, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 20.0, 8.0 ), 5, 5.0 ); c = mix( R( 58.0, 46.0, 36.0 ), mix( R( 98.0, 80.0, 64.0 ), R( 132.0, 114.0, 95.0 ), n ), h.y ); p = 0.95; e = 0.0; }`, ao: 6 },

    // ----- Buz: çatlaklı, hava kabarcıklı -----
    camur: { olcek: 4.0, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) { vec2 w = u + ( vec2( fbm( u, vec2( 4.0 ), 5, 1.0 ), fbm( u, vec2( 4.0 ), 5, 2.0 ) ) - 0.5 ) * 0.10; float iz = sirt( w, vec2( 2.0, 7.0 ), 3, 3.0 ), h = fbm( w, vec2( 7.0 ), 6, 4.0 ) * 0.10 + iz * 0.05 + fbm( u, vec2( 50.0 ), 4, 5.0 ) * 0.012; float su = smoothstep( 0.082, 0.066, h );
	return vec4( mix( h, 0.066, su ), su, iz, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 9.0 ), 6, 11.0 ); c = mix( R( 66.0, 46.0, 28.0 ), R( 124.0, 92.0, 60.0 ), n ); c = mix( c, R( 52.0, 38.0, 25.0 ), h.y ); p = mix( 0.48, 0.05, h.y ); e = h.y; }`, ao: 3 },

    // ----- Ahşap: damar v (y) yönünde -----
    // Mobilya kaplaması / kayın: ince damar, gözenek; rengi köşeden gelir (ortalaması ~0.88 açık)
    kaplama: { olcek: 1.1, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	float s = ( fbm( u, vec2( 2.0, 1.0 ), 4, 2.0 ) - 0.5 ) * 0.30, hal = 0.5 + 0.5 * sin( ( u.x + s ) * 2.0 * PI * 11.0 + fbm( u, vec2( 6.0, 2.0 ), 3, 5.0 ) * 5.0 );
	float lif = fbm( vec2( u.x + s * 0.25, u.y ), vec2( 130.0, 3.0 ), 4, 3.0 ), goz = smoothstep( 0.66, 0.86, gk( vec2( u.x + s * 0.25, u.y ), vec2( 330.0, 22.0 ), 4.0 ) );
	return vec4( lif * 0.0005 - goz * 0.0003, hal, goz, lif ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 3.0, 1.0 ), 5, 9.0 ), t = sat( 0.50 + ( h.y - 0.5 ) * 0.34 + ( h.w - 0.5 ) * 1.30 + ( n - 0.5 ) * 0.5 );
	c = mix( vec3( 0.80, 0.72, 0.62 ), vec3( 1.0, 0.99, 0.97 ), t ) * ( 1.0 - 0.16 * h.z ); p = 0.46 + 0.22 * ( 1.0 - t ) + 0.12 * h.z; e = t; }`, ao: 0.6 },
    ahsap: { olcek: 1.0, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec4 bk = vor( u, vec2( 3.0, 2.0 ), 1.0 ); float bud = exp( - bk.x * bk.x * 26.0 ) * step( 0.72, bk.z );
	float s = ( fbm( u, vec2( 3.0, 1.0 ), 4, 2.0 ) - 0.5 ) * 0.22 + bud * 0.10;
	float hal = 0.5 + 0.5 * sin( ( u.x + s ) * 2.0 * PI * 13.0 ); hal = pow( hal, 1.6 );
	float lif = fbm( vec2( u.x + s * 0.4, u.y ), vec2( 110.0, 4.0 ), 4, 3.0 ), ince = fbm( u, vec2( 220.0, 9.0 ), 3, 4.0 );
	float cat = smoothstep( 0.020, 0.0, abs( gk( vec2( u.x + s * 0.5, u.y ), vec2( 17.0, 2.0 ), 5.0 ) - 0.5 ) ) * smoothstep( 0.52, 0.70, gk( u, vec2( 6.0, 3.0 ), 6.0 ) );
	return vec4( hal * 0.0012 + lif * 0.0022 + ince * 0.0010 - cat * 0.0055, hal, max( cat, bud * 0.7 ), lif ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0, 2.0 ), 5, 9.0 );
	c = mix( R( 126.0, 86.0, 52.0 ), R( 188.0, 142.0, 94.0 ), sat( h.y * 0.5 + h.w * 0.75 - 0.15 ) );
	c *= 0.78 + 0.44 * n; c *= 0.86 + 0.28 * gk( u, vec2( 260.0, 14.0 ), 10.0 ); c *= 1.0 - 0.72 * h.z; p = 0.62 + 0.22 * h.w; e = h.z; }`, ao: 4 },
    // ----- Çelik: çizikli, lekeli; ek = pas maskesi -----
    metal: { olcek: 0.55, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	float cz = 0.0;
	for ( int i = 0; i < 5; i ++ ) { float t = float( i ); vec2 q = i < 3 ? u : u.yx; float a = gk( q + vec2( 0.0, sin( u.x * 2.0 * PI ) * 0.02 * t ), vec2( 5.0 + t, 130.0 + 40.0 * t ), 40.0 + t ); cz += pow( a, 14.0 ) * gk( u, vec2( 7.0 ), 50.0 + t ); }
	vec4 d = vor( u, vec2( 13.0 ), 1.0 ); float ez = smoothstep( 0.42, 0.0, d.x ) * step( 0.80, d.z );
	float ps = fbm( u, vec2( 6.0 ), 7, 2.0 ), pd = fbm( u, vec2( 40.0 ), 4, 3.0 );
	float pas = sat( ps * 1.5 - 0.42 + ( pd - 0.5 ) * 0.7 );
	return vec4( - cz * 0.00035 - ez * 0.0007 + fbm( u, vec2( 60.0 ), 3, 4.0 ) * 0.00012, sat( cz ), pas, ps ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 5.0 ), 6, 7.0 ), l = fbm( u, vec2( 3.0 ), 4, 8.0 );
	c = vec3( 0.80 + 0.20 * n ); c *= 1.0 - 0.22 * h.y;
	p = 0.30 + 0.34 * n + 0.22 * smoothstep( 0.45, 0.70, l ) - 0.10 * h.y + 0.05 * gk( u, vec2( 9.0, 300.0 ), 9.0 ); e = h.z; }`, ao: 0 },
    // ----- Dövme metal: çekiç izli (zırh, kap kacak) -----
    dovme: { olcek: 0.5, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec4 d = vor( u, vec2( 15.0 ), 1.0 ); float ps = sat( fbm( u, vec2( 5.0 ), 7, 2.0 ) * 1.5 - 0.42 + ( fbm( u, vec2( 40.0 ), 4, 3.0 ) - 0.5 ) * 0.7 );
	float cz = pow( gk( u, vec2( 6.0, 150.0 ), 5.0 ), 14.0 ) + pow( gk( u.yx, vec2( 8.0, 170.0 ), 6.0 ), 14.0 );
	return vec4( cek( u, vec2( 15.0 ), 1.0 ) * 0.0011 + cek( u + 0.37, vec2( 9.0 ), 3.0 ) * 0.0009 - cz * 0.0003, sat( cz ), ps, d.z ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 5.0 ), 6, 7.0 ); c = vec3( 0.78 + 0.22 * n ) * ( 0.94 + 0.10 * h.w ); p = 0.34 + 0.30 * n - 0.08 * h.y; e = h.z; }`, ao: 0 },
    // ----- Deri: ince damarlı, kırışık -----
    deri: { olcek: 0.34, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 8.0 ), 3, 1.0 ), fbm( u, vec2( 8.0 ), 3, 2.0 ) ) - 0.5 ) * 0.04;
	vec4 v = vor( w, vec2( 58.0 ), 1.0 ); float hu = smoothstep( 0.0, 0.34, v.y - v.x ); vec4 v2 = vor( w, vec2( 21.0 ), 4.0 ); float kr = smoothstep( 0.0, 0.12, v2.y - v2.x );
	float by = sirt( w, vec2( 4.0, 3.0 ), 4, 5.0 );
	return vec4( hu * 0.00065 + kr * 0.0006 - smoothstep( 0.72, 1.0, by ) * 0.0016 + fbm( u, vec2( 6.0 ), 4, 6.0 ) * 0.002, hu * kr, by, v.z ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 5.0 ), 6, 7.0 ), a = smoothstep( 0.55, 0.80, fbm( u, vec2( 7.0 ), 5, 8.0 ) );
	c = vec3( 0.62 + 0.42 * n ) * ( 0.72 + 0.28 * h.y ); c = mix( c, vec3( 1.0, 0.94, 0.86 ), a * 0.28 ); c *= 1.0 - 0.35 * smoothstep( 0.7, 1.0, h.z ); p = 0.50 + 0.26 * n + 0.10 * a; e = a; }`, ao: 3 },
    // ----- Dokuma kumaş (keten / pamuk) -----
    kumas: { olcek: 0.16, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( gk( u, vec2( 9.0 ), 1.0 ), gk( u, vec2( 9.0 ), 2.0 ) ) - 0.5 ) * 0.008, p = w * 48.0, i = floor( p ), f = fract( p ) - 0.5;
	float a = sqrt( max( 0.0, 1.0 - 3.6 * f.x * f.x ) ) * ( 0.55 + 0.45 * cos( PI * ( p.y + i.x ) ) ), b = sqrt( max( 0.0, 1.0 - 3.6 * f.y * f.y ) ) * ( 0.55 + 0.45 * cos( PI * ( p.x + i.y + 1.0 ) ) );
	float kal = 0.75 + 0.5 * h12( vec2( mod( i.x, 48.0 ), 7.0 ) );
	return vec4( max( a * kal, b ) * 0.0009 + fbm( u, vec2( 5.0 ), 4, 3.0 ) * 0.0012, max( a, b ), step( b, a ), 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 6.0 ), 5, 5.0 ); c = vec3( 0.80 + 0.22 * n ) * ( 0.70 + 0.32 * h.y ) * ( 0.96 + 0.06 * h.z ); p = 0.93; e = 0.0; }`, ao: 3 },
    // ----- Düz plastik / boya: hafif lekeli -----
    boya: { olcek: 0.8, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { float cz = pow( gk( u, vec2( 5.0, 160.0 ), 5.0 ), 16.0 ) + pow( gk( u.yx, vec2( 7.0, 180.0 ), 6.0 ), 16.0 ); return vec4( fbm( u, vec2( 30.0 ), 4, 1.0 ) * 0.0003 - cz * 0.0002, cz, 0.0, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 4.0 ), 6, 5.0 ); c = vec3( 0.90 + 0.12 * n ) * ( 1.0 - 0.12 * h.y ); p = 0.82 + 0.34 * n; e = 0.0; }`, ao: 0 },
    // (Zarena Savaşları tarifi)
    kum: { olcek: 3.2, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 5.0 ), 3, 1.0 ), fbm( u, vec2( 5.0 ), 3, 2.0 ) ) - 0.5 ) * 0.12;
	float h = fbm( u, vec2( 4.0 ), 4, 0.0 ) * 0.030;
	vec4 v = vor( w, vec2( 9.0, 12.0 ), 1.0 ); float cuk = smoothstep( 0.50, 0.12, v.x ) * step( 0.34, v.z );
	h -= cuk * 0.0085 * ( 0.4 + v.z ); h += smoothstep( 0.22, 0.40, v.x ) * smoothstep( 0.52, 0.42, v.x ) * step( 0.34, v.z ) * 0.0026;
	vec4 k = vor( w * 1.0 + 0.31, vec2( 21.0, 26.0 ), 2.0 ); h -= smoothstep( 0.46, 0.05, k.x ) * 0.0055 * step( 0.45, k.z );
	h += fbm( w, vec2( 17.0 ), 5, 3.0 ) * 0.016;
	h += sirt( w, vec2( 23.0, 9.0 ), 3, 6.0 ) * 0.0042 * smoothstep( 0.45, 0.65, gk( u, vec2( 4.0 ), 7.0 ) );
	h += fbm( u, vec2( 90.0 ), 4, 4.0 ) * 0.0042;
	vec4 c = vor( u, vec2( 58.0 ), 5.0 ); float cr = 0.10 + 0.26 * fract( c.z * 57.0 ); float cak = step( 0.905, c.z ) * smoothstep( cr, cr - 0.07, c.x );
	h += cak * sqrt( max( 0.0, 1.0 - pow( c.x / cr, 2.0 ) ) ) * cr * 0.030;
	return vec4( h, cak, cuk, fract( c.z * 131.0 ) ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 6.0 ), 5, 8.0 ), t = h12( floor( u / zPx ) ), t2 = gk( u, vec2( 420.0 ), 9.0 );
	c = mix( R( 176.0, 142.0, 98.0 ), R( 214.0, 184.0, 138.0 ), n );
	c *= 0.90 + 0.20 * t2; c *= mix( 1.0, 0.45 + 0.9 * t, 0.28 );
	c = mix( c, R( 120.0, 92.0, 62.0 ), smoothstep( 0.62, 0.95, gk( u, vec2( 300.0 ), 12.0 ) ) * 0.45 );
	c *= 1.0 - h.z * 0.10;
	vec3 tas = mix( R( 122.0, 112.0, 100.0 ), R( 196.0, 180.0, 158.0 ), h.w ); c = mix( c, tas * ( 0.8 + 0.4 * t2 ), h.y );
	p = mix( 0.97, 0.72, h.y ); e = h.y; }`, ao: 5 },

    // ----- Traverten / kireçtaşı: gözenekli, katmanlı -----,
    // (Zarena Savaşları tarifi)
    tas: { olcek: 2.2, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 4.0 ), 3, 1.0 ), fbm( u, vec2( 4.0 ), 3, 2.0 ) ) - 0.5 ) * 0.05;
	float h = fbm( u, vec2( 7.0 ), 6, 0.0 ) * 0.009 + fbm( u, vec2( 60.0 ), 4, 3.0 ) * 0.0022;
	float bant = smoothstep( 0.42, 0.66, fbm( w, vec2( 2.0, 14.0 ), 4, 4.0 ) );
	vec4 g = vor( w, vec2( 26.0, 74.0 ), 5.0 ); float del = smoothstep( 0.46, 0.14, g.x ) * step( 0.60, g.z ) * bant;
	vec4 g2 = vor( w, vec2( 60.0, 130.0 ), 6.0 ); del = max( del, smoothstep( 0.42, 0.12, g2.x ) * step( 0.72, g2.z ) * ( 0.35 + 0.65 * bant ) * 0.7 );
	h -= del * 0.0085;
	float ct = abs( fbm( u, vec2( 3.0 ), 6, 7.0 ) - 0.5 ); float cat = smoothstep( 0.012, 0.0, ct ) * smoothstep( 0.50, 0.62, gk( u, vec2( 4.0 ), 8.0 ) );
	h -= cat * 0.007;
	h += sirt( w, vec2( 5.0, 60.0 ), 2, 9.0 ) * 0.0012;
	return vec4( h, del, cat, bant ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 3.0 ), 6, 11.0 ), s = fbm( u + n * 0.05, vec2( 2.0, 22.0 ), 5, 12.0 ), k = fbm( u, vec2( 5.0 ), 6, 13.0 );
	c = mix( R( 168.0, 147.0, 116.0 ), R( 219.0, 204.0, 176.0 ), sat( n * 0.6 + s * 0.6 - 0.1 ) );
	c = mix( c, R( 190.0, 156.0, 112.0 ), smoothstep( 0.55, 0.75, s ) * 0.5 );
	c = mix( c, R( 112.0, 102.0, 88.0 ), smoothstep( 0.52, 0.76, k ) * 0.45 );
	c *= 0.88 + 0.24 * gk( u, vec2( 260.0 ), 14.0 );
	c *= 1.0 - 0.55 * h.y - 0.6 * h.z; p = mix( 0.86, 0.95, k ); e = h.y; }`, ao: 9 },

    // ----- Arena duvarının bir gözü (3.4 x 2.8 m): kemer taşları, kesme bloklar -----,
    // (Zarena Savaşları tarifi)
    duvar: { olcek: 1, egim: 3.1, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 p = vec2( ( u.x - 0.5 ) * 3.4, u.y * 2.8 ), q = p - vec2( 0.0, 1.18 ); float r = length( q ), id, d; const float ri = 0.75, ro = 1.11;
	if ( p.y < 0.42 ) { float k = p.x / 1.1333 + 0.5; id = mod( floor( k ), 3.0 ) + 200.0; d = min( min( fract( k ), 1.0 - fract( k ) ) * 1.1333, min( p.y + 0.02, 0.42 - p.y ) ); }
	else if ( ( q.y > 0.0 && r < ro ) || ( q.y <= 0.0 && abs( p.x ) < ro ) ) {
		if ( q.y > 0.0 ) { float k = atan( q.y, q.x ) / PI * 11.0, f = fract( k ); id = floor( k ) + 40.0; d = min( min( f, 1.0 - f ) / 11.0 * PI * r, min( r - ri + 0.01, ro - r ) ); }
		else { float k = ( 1.18 - p.y ) / 0.38, f = fract( k ); id = floor( k ) + 60.0 + step( 0.0, p.x ) * 10.0; d = min( min( f, 1.0 - f ) * 0.38, min( abs( p.x ) - ri + 0.01, ro - abs( p.x ) ) ); }
	} else {
		float k = ( p.y - 0.42 ) / 0.397, s = floor( k ), f = fract( k ), kx = p.x / 0.85 + mod( s, 2.0 ) * 0.5 + 0.25 + 0.10 * sin( s * 2.3 ), fx = fract( kx ); id = mod( floor( kx ), 4.0 ) + s * 7.0 + 100.0;
		d = min( min( f, 1.0 - f ) * 0.397, min( fx, 1.0 - fx ) * 0.85 ); d = min( d, q.y > 0.0 ? r - ro : abs( p.x ) - ro );
	}
	float n = fbm( u, vec2( 26.0, 22.0 ), 6, 1.0 ), n2 = fbm( u, vec2( 9.0, 7.0 ), 5, 2.0 ); d += ( n - 0.52 ) * 0.036 * smoothstep( 0.35, 0.75, n2 + 0.12 );
	float t = smoothstep( 0.002, 0.012, d ), yv = smoothstep( 0.0, 0.055, d );
	vec4 g = vor( u, vec2( 38.0, 74.0 ), 5.0 ); float del = smoothstep( 0.44, 0.12, g.x ) * step( 0.70, g.z ) * smoothstep( 0.42, 0.62, fbm( u, vec2( 3.0, 11.0 ), 4, 6.0 ) );
	float h = t * 0.020 + yv * 0.010 + ( h12( vec2( id, 3.0 ) ) - 0.5 ) * 0.012 * t + n * 0.010 + fbm( u, vec2( 90.0 ), 4, 3.0 ) * 0.003 - del * 0.007 * t;
	return vec4( h, t, h12( vec2( id, 9.0 ) ), del ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 5.0 ), 6, 11.0 ), s = fbm( u + n * 0.03, vec2( 3.0, 26.0 ), 5, 12.0 ), k = fbm( u, vec2( 7.0, 5.0 ), 6, 13.0 );
	c = mix( R( 160.0, 138.0, 106.0 ), R( 216.0, 199.0, 168.0 ), sat( n * 0.45 + s * 0.5 + ( h.z - 0.5 ) * 0.75 ) );
	c = mix( c, R( 186.0, 148.0, 102.0 ), step( 0.78, h.z ) * 0.45 ); c = mix( c, R( 108.0, 98.0, 84.0 ), smoothstep( 0.52, 0.74, k ) * 0.5 );
	c *= 0.86 + 0.28 * gk( u, vec2( 300.0, 260.0 ), 14.0 ); c *= mix( 0.42, 1.0, h.y ) * ( 1.0 - 0.5 * h.w ); p = 0.92; e = 0.0; }`, ao: 6 },

    // ----- Kesme taş blok örgüsü (düz duvar, basamak) -----,
    // (Zarena Savaşları tarifi)
    blok: { olcek: 2.8, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 p = u * 2.8; float k = p.y / 0.35, s = floor( k ), f = fract( k ), sm = mod( s, 8.0 ), kx = p.x / 0.9333 + h12( vec2( sm, 5.0 ) ), fx = fract( kx ), i = mod( floor( kx ), 3.0 ), id = i + sm * 3.0;
	float bol = 0.36 + 0.28 * h12( vec2( id, 8.0 ) ), iki = step( 0.55, h12( vec2( id, 4.0 ) ) ); float dx = min( fx, 1.0 - fx ); if ( iki > 0.5 ) { dx = min( dx, abs( fx - bol ) ); id += step( bol, fx ) * 50.0; }
	float d = min( min( f, 1.0 - f ) * 0.35, dx * 0.9333 ), n = fbm( u, vec2( 24.0 ), 6, 1.0 ), n2 = fbm( u, vec2( 8.0 ), 5, 2.0 ); d += ( n - 0.52 ) * 0.034 * smoothstep( 0.35, 0.75, n2 + 0.12 );
	float t = smoothstep( 0.002, 0.012, d ), yv = smoothstep( 0.0, 0.05, d ); vec4 g = vor( u, vec2( 32.0, 78.0 ), 5.0 ); float del = smoothstep( 0.44, 0.12, g.x ) * step( 0.68, g.z ) * smoothstep( 0.42, 0.62, fbm( u, vec2( 3.0, 12.0 ), 4, 6.0 ) );
	return vec4( t * 0.017 + yv * 0.009 + ( h12( vec2( id, 3.0 ) ) - 0.5 ) * 0.010 * t + n * 0.010 + fbm( u, vec2( 80.0 ), 4, 3.0 ) * 0.003 - del * 0.007 * t, t, h12( vec2( id, 9.0 ) ), del ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0 ), 6, 11.0 ), s = fbm( u + n * 0.03, vec2( 2.0, 22.0 ), 5, 12.0 ), k = fbm( u, vec2( 5.0 ), 6, 13.0 );
	c = mix( R( 166.0, 145.0, 114.0 ), R( 220.0, 205.0, 176.0 ), sat( n * 0.45 + s * 0.5 + ( h.z - 0.5 ) * 0.65 ) ); c = mix( c, R( 188.0, 152.0, 108.0 ), step( 0.80, h.z ) * 0.4 );
	c = mix( c, R( 112.0, 102.0, 88.0 ), smoothstep( 0.52, 0.76, k ) * 0.45 ); c *= 0.86 + 0.28 * gk( u, vec2( 260.0 ), 14.0 ); c *= mix( 0.45, 1.0, h.y ) * ( 1.0 - 0.5 * h.w ); p = 0.92; e = 0.0; }`, ao: 6 },

    // ----- Mermer: damarlı, hafif aşınmış -----,
    // (Zarena Savaşları tarifi)
    mermer: { olcek: 2.4, boy: 1, y: /* glsl */`
float damar( vec2 u, float t ) { vec2 w = u + ( vec2( fbm( u, vec2( 3.0 ), 5, t ), fbm( u, vec2( 3.0 ), 5, t + 1.0 ) ) - 0.5 ) * 0.36; return abs( fbm( w, vec2( 3.0 ), 5, t + 2.0 ) - 0.5 ) * 2.0; }
vec4 y( vec2 u ) {
	float d1 = smoothstep( 0.10, 0.0, damar( u, 1.0 ) ), d2 = smoothstep( 0.05, 0.0, damar( u, 9.0 ) );
	float asin = fbm( u, vec2( 9.0 ), 6, 20.0 ); vec4 g = vor( u, vec2( 70.0 ), 21.0 ); float ci = smoothstep( 0.30, 0.06, g.x ) * step( 0.93, g.z );
	return vec4( asin * 0.0035 - ci * 0.003 - d2 * 0.0006 + fbm( u, vec2( 120.0 ), 3, 22.0 ) * 0.0007, max( d1 * 0.7, d2 ), ci, asin ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0 ), 6, 30.0 );
	c = mix( R( 205.0, 196.0, 182.0 ), R( 236.0, 230.0, 220.0 ), n ); c = mix( c, R( 128.0, 122.0, 118.0 ), h.y * 0.62 * ( 0.4 + n ) );
	c = mix( c, R( 184.0, 158.0, 120.0 ), smoothstep( 0.58, 0.80, fbm( u, vec2( 5.0 ), 5, 31.0 ) ) * 0.45 ); c *= 1.0 - 0.5 * h.z;
	p = 0.38 + 0.42 * h.w; e = h.z; }`, ao: 4 },

    // ----- Tuğla: ince Roma tuğlası, kalın harç -----,
    // (Zarena Savaşları tarifi)
    tugla: { olcek: 1.92, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 q = u * vec2( 6.0, 32.0 ); float sr = floor( q.y ); q.x += mod( sr, 2.0 ) * 0.5 + h12( vec2( sr, 3.0 ) ) * 0.3; vec2 i = vec2( mod( floor( q.x ), 6.0 ), sr ), f = fract( q );
	float bz = ( fbm( u, vec2( 24.0 ), 4, 1.0 ) - 0.5 ) * 0.10;
	float kx = smoothstep( 0.02, 0.06, min( f.x, 1.0 - f.x ) + bz * 0.3 ), ky = smoothstep( 0.10, 0.26, min( f.y, 1.0 - f.y ) + bz ); float t = kx * ky, id = h12( i + 5.0 );
	float kir = step( 0.90, h12( i + 9.0 ) ) * smoothstep( 0.45, 0.6, fbm( u, vec2( 14.0 ), 4, 2.0 ) ); t *= 1.0 - kir * 0.7;
	return vec4( t * ( 0.010 + 0.004 * id ) + fbm( u, vec2( 40.0 ), 5, 3.0 ) * 0.0045, t, id, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 30.0 ), 5, 6.0 ), k = fbm( u, vec2( 3.0 ), 5, 7.0 );
	vec3 t = mix( R( 146.0, 84.0, 56.0 ), R( 196.0, 134.0, 92.0 ), h.z ); t = mix( t, R( 206.0, 172.0, 126.0 ), step( 0.82, fract( h.z * 7.0 ) ) * 0.6 ); t = mix( t, R( 104.0, 58.0, 44.0 ), step( 0.88, fract( h.z * 13.0 ) ) * 0.6 );
	c = mix( R( 178.0, 164.0, 140.0 ), t, h.y ) * ( 0.72 + 0.56 * n ); c = mix( c, R( 120.0, 106.0, 88.0 ), smoothstep( 0.5, 0.78, k ) * 0.4 ); p = 0.93; e = 0.0; }`, ao: 7 },

    // ----- Ahşap: damar v (y) yönünde -----,
    // (Zarena Savaşları tarifi)
    kot: { olcek: 0.12, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * 40.0; float d = fract( ( p.x + p.y ) * 0.5 ), h = sqrt( max( 0.0, 1.0 - pow( d * 2.0 - 1.0, 2.0 ) ) ); float ip = 0.5 + 0.5 * cos( p.x * 2.0 * PI ); return vec4( h * 0.0008 + ip * 0.0002 + fbm( u, vec2( 7.0 ), 4, 1.0 ) * 0.0010, h, ip, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 9.0 ), 5, 5.0 ); c = mix( vec3( 1.5, 1.42, 1.3 ), vec3( 0.72 ), smoothstep( 0.15, 0.75, h.y ) ) * ( 0.72 + 0.5 * n ); p = 0.92; e = 0.0; }`, ao: 3 },

    // ----- Örgü (yün) -----,
    // (Zarena Savaşları tarifi)
    orgu: { olcek: 0.20, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * vec2( 14.0, 18.0 ), f = fract( p ); float x = f.x - 0.5, ax = abs( x ) * 2.0; float yy = fract( f.y + ax * 0.72 - 0.1 );
	float d = length( vec2( ( ax - 0.48 ) * 1.15, ( yy - 0.5 ) * 1.25 ) ); float h = sqrt( max( 0.0, 1.0 - d * d * 3.0 ) ); float lif = gk( vec2( u.x, u.y ), vec2( 180.0, 60.0 ), 2.0 );
	return vec4( h * 0.0034 + lif * 0.0007, h, lif, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( 0.42 + 0.62 * h.y ) * ( 0.82 + 0.30 * h.z ); p = 0.96; e = 0.0; }`, ao: 5 },

    // ----- Zincir zırh: iç içe halkalar; ek = halka maskesi -----,
    // (Zarena Savaşları tarifi)
    havlu: { olcek: 0.12, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec4 v = vor( u, vec2( 44.0 ), 1.0 ); float h = sqrt( max( 0.0, 1.0 - v.x * v.x * 2.2 ) ); return vec4( h * 0.0026 + fbm( u, vec2( 8.0 ), 4, 2.0 ) * 0.002, h, v.z, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( 0.62 + 0.40 * h.y ) * ( 0.88 + 0.16 * h.z ); p = 0.97; e = 0.0; }`, ao: 5 },

    // ----- Saç: v yönünde uzanan ince teller; ek = telin öne çıkışı (seyrek kenar için) -----,
    // (Zarena Savaşları tarifi)
    sac: { olcek: 0.085, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 w = u; w.x += ( gk( u, vec2( 5.0, 2.0 ), 1.0 ) - 0.5 ) * 0.09 + ( gk( u, vec2( 13.0, 4.0 ), 2.0 ) - 0.5 ) * 0.035;
	float a = gk( w, vec2( 120.0, 4.0 ), 3.0 ), b2 = gk( w, vec2( 210.0, 6.0 ), 4.0 ), t = gk( w, vec2( 26.0, 2.0 ), 5.0 ), t2 = gk( w, vec2( 11.0, 2.0 ), 6.0 ); float h = a * 0.55 + b2 * 0.45;
	return vec4( h * 0.00042 + t * 0.0011 + t2 * 0.0016, h, t * 0.6 + t2 * 0.4, a ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( 0.30 + 0.95 * h.y ) * ( 0.55 + 0.75 * h.z ); p = 0.62 - 0.18 * h.y; e = sat( ( h.y * 0.75 + h.z * 0.35 - 0.28 ) * 1.75 ); }`, ao: 3 },

    // ----- Karton: oluklu, lekeli -----,
    // (Zarena Savaşları tarifi)
    karton: { olcek: 0.6, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { float o = 0.5 + 0.5 * sin( u.x * 2.0 * PI * 90.0 ); float k = sirt( u, vec2( 3.0 ), 4, 1.0 ); return vec4( o * 0.00025 + smoothstep( 0.80, 1.0, k ) * 0.0016 + fbm( u, vec2( 5.0 ), 5, 2.0 ) * 0.003, o, k, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 4.0 ), 6, 5.0 ), l = gk( u, vec2( 180.0 ), 6.0 ); c = vec3( 0.80 + 0.22 * n ) * ( 0.94 + 0.08 * h.y ) * ( 0.92 + 0.14 * l ); c *= 1.0 - 0.30 * smoothstep( 0.62, 0.80, fbm( u, vec2( 3.0 ), 5, 7.0 ) ); p = 0.88; e = 0.0; }`, ao: 2 },

    // ----- Ten: gözenek ve ince çizgiler (renk ayrı hesaplanır) -----,
    // (Zarena Savaşları tarifi)
    ten: { olcek: 0.11, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec4 v = vor( u, vec2( 46.0 ), 1.0 ), v2 = vor( u + 0.2, vec2( 88.0 ), 2.0 ); float c = smoothstep( 0.0, 0.18, v.y - v.x ), g = smoothstep( 0.26, 0.05, v2.x ); return vec4( c * 0.00016 - g * 0.00012 + fbm( u, vec2( 9.0 ), 5, 3.0 ) * 0.0007, c, g, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 5.0 ), 5, 5.0 ); c = vec3( 0.93 + 0.10 * n ) * ( 0.96 + 0.04 * h.y ); p = 0.88 + 0.16 * n; e = h.z; }`, ao: 0 },

    // ----- (C2 hayvan/tren) Kısa kürk: v yönünde yatan teller; ek = telin yüksekliği -----
    hy_kurk: { olcek: 0.30, boy: 1, y: /* glsl */`
float tel( vec2 u, vec2 n, float t ) { vec2 p = u * n; float s = mod( floor( p.x ), n.x ); p.y += h12( vec2( s, t ) ) * n.y; vec2 i = vec2( s, mod( floor( p.y ), n.y ) ); float v = fract( p.y ), x = abs( fract( p.x ) * 2.0 - 1.0 + ( h12( i + t ) - 0.5 ) * 0.5 );
	return ( 1.0 - smoothstep( 0.25, 1.0 - 0.55 * v, x ) ) * smoothstep( 0.0, 0.25, v ) * ( 0.55 + 0.45 * h12( i + t + 3.0 ) ) * ( 1.0 - 0.35 * v ); }
vec4 y( vec2 u ) { vec2 w = u; w.x += ( gk( u, vec2( 4.0, 3.0 ), 1.0 ) - 0.5 ) * 0.055 + ( gk( u, vec2( 11.0, 7.0 ), 2.0 ) - 0.5 ) * 0.018;
	float a = max( tel( w, vec2( 150.0, 15.0 ), 3.0 ), max( tel( w + vec2( 0.0033, 0.02 ), vec2( 190.0, 18.0 ), 5.0 ) * 0.92, tel( w + 0.013, vec2( 230.0, 20.0 ), 7.0 ) * 0.8 ) ), s = gk( w, vec2( 260.0, 8.0 ), 9.0 ), k = gk( w, vec2( 22.0, 6.0 ), 11.0 ); float h = a * 0.72 + s * 0.28;
	return vec4( h * 0.00055 + k * 0.0009, h, k, a ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( 0.55 + 0.55 * h.y ) * ( 0.85 + 0.25 * h.z ); p = 0.70; e = sat( h.y * 1.2 ); }`, ao: 3 },
    // ----- (C2) Kuş tüyü: v yönünde (başa yakın olan üstte) üst üste binen tüyler; ek = tüyün ucu -----
    hy_tuy: { olcek: 0.16, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 n = vec2( 7.0, 10.0 ), p = u * n; vec4 o = vec4( 0.0 ); float iyi = 1e3;
	for ( int j = 0; j < 3; j ++ ) for ( int i = -1; i < 2; i ++ ) { float r = floor( p.y ) - float( j ), kx = mod( r, 2.0 ) * 0.5, c = floor( p.x - kx ) + float( i ); vec2 id = vec2( mod( c, n.x ), mod( r, n.y ) );
		vec2 q = vec2( p.x - kx - c - 0.5 + ( h12( id + 1.0 ) - 0.5 ) * 0.22, p.y - r + ( h12( id + 5.0 ) - 0.5 ) * 0.25 ); float L = q.y / 1.95; if ( L < 0.0 || L > 1.0 ) continue; float g = 0.66 * sqrt( max( 0.0, 1.0 - pow( max( 0.0, L - 0.45 ) / 0.55, 2.2 ) ) ), ax = abs( q.x ); if ( ax > g ) continue; if ( r > iyi ) continue; iyi = r;
		float ken = smoothstep( 0.0, 0.10, g - ax ), kil = 0.5 + 0.5 * sin( ( q.y * 1.3 + ax * 1.8 ) * 70.0 ), sap = smoothstep( 0.035, 0.010, ax ); o = vec4( ( 1.0 - L * 0.55 ) * 0.0012 * ( 0.55 + 0.45 * ken ) - ax * ax * 0.0012 + kil * 0.00008 + sap * 0.00025, ken * ( 0.75 + 0.25 * kil ), h12( id + 9.0 ), L ); }
	return o; }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( 0.55 + 0.5 * h.y ) * ( 0.8 + 0.4 * h.z ); p = 0.62; e = h.w; }`, ao: 5 },
    // ----- (C2) Demiryolu balastı: kırma taş; ek = taşın kendisi -----
    tr_balast: { olcek: 1.2, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) { vec2 w = u + ( vec2( gk( u, vec2( 40.0 ), 1.0 ), gk( u, vec2( 40.0 ), 2.0 ) ) - 0.5 ) * 0.014; vec4 v = vor( w, vec2( 22.0 ), 3.0 ), v2 = vor( w + 0.37, vec2( 44.0 ), 4.0 ); float a = smoothstep( 0.02, 0.26, v.y - v.x ), a2 = smoothstep( 0.02, 0.26, v2.y - v2.x ) * step( 0.30, v2.z );
	float eg = dot( fract( w * 22.0 ) - 0.5, vec2( fract( v.z * 13.0 ) - 0.5, fract( v.z * 7.0 ) - 0.5 ) ), h = a * ( 0.016 + 0.022 * v.z + eg * 0.020 ), h2 = a2 * 0.014 * ( 0.5 + v2.z ); return vec4( max( h, h2 ) + fbm( u, vec2( 70.0 ), 3, 5.0 ) * 0.004, max( a, a2 * 0.8 ), h > h2 ? v.z : v2.z, a ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 5.0 ), 5, 8.0 ), t = gk( u, vec2( 300.0 ), 9.0 ); vec3 tas = mix( R( 104.0, 96.0, 88.0 ), R( 168.0, 154.0, 136.0 ), fract( h.z * 5.0 ) ); tas = mix( tas, R( 122.0, 92.0, 70.0 ), step( 0.78, fract( h.z * 11.0 ) ) * 0.7 );
	c = mix( R( 142.0, 114.0, 80.0 ) * 0.62, tas * ( 0.80 + 0.35 * t ), smoothstep( 0.25, 0.75, h.y ) ) * ( 0.78 + 0.44 * n ); p = 0.95; e = h.y; }`, ao: 5 },
    // ----- Düz plastik / boya: hafif lekeli -----,
    // ----- (A) Hasır: yan yana dikilmiş örme şeritler -----
    in_hasir: { olcek: 0.12, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * vec2( 26.0, 13.0 ); float r = floor( p.y ), f = fract( p.y ), yn = f * 2.0 - 1.0, k = p.x + abs( yn ) * 1.15 + mod( r, 2.0 ) * 0.5, id = floor( k ), q = fract( k ) - 0.5; float sap = sqrt( max( 0.0, 1.0 - 3.4 * q * q ) ), ken = sqrt( max( 0.0, 1.0 - pow( abs( yn ), 6.0 ) ) ), lif = gk( vec2( u.x + u.y * 0.4, u.y ), vec2( 90.0, 220.0 ), 2.0 );
	return vec4( sap * ken * 0.0011 + ( 1.0 - abs( yn ) ) * 0.0004 + lif * 0.00018, sap * ken, h12( vec2( mod( id, 26.0 ), mod( r, 13.0 ) ) ), lif ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = mix( vec3( 0.86, 0.76, 0.56 ), vec3( 1.0, 0.97, 0.86 ), h.z ) * ( 0.42 + 0.58 * h.y ) * ( 0.84 + 0.22 * h.w ); p = 0.66 + 0.18 * ( 1.0 - h.y ); e = 0.0; }`, ao: 5 },
    // ----- (A) Keçe: sık, tüylü yüzey (şapkalar) -----
    in_kece: { olcek: 0.15, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 w = u + ( vec2( gk( u, vec2( 18.0 ), 1.0 ), gk( u, vec2( 18.0 ), 2.0 ) ) - 0.5 ) * 0.05; float a = sirt( w, vec2( 60.0, 24.0 ), 3, 3.0 ), b2 = sirt( w.yx, vec2( 52.0, 28.0 ), 3, 5.0 ), t = gk( u, vec2( 240.0 ), 7.0 ); return vec4( max( a, b2 ) * 0.00045 + t * 0.00022 + fbm( u, vec2( 7.0 ), 4, 6.0 ) * 0.0012, max( a, b2 ), t, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 5.0 ), 5, 5.0 ); c = vec3( 0.74 + 0.30 * n ) * ( 0.80 + 0.22 * h.y ) * ( 0.93 + 0.12 * h.z ); p = 0.95; e = 0.0; }`, ao: 2 },
    // ----- (A) Yünlü takım kumaşı: ince çapraz dokuma -----
    in_yun: { olcek: 0.11, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * 44.0; float d = fract( ( p.x - p.y ) * 0.5 ), h = sqrt( max( 0.0, 1.0 - pow( d * 2.0 - 1.0, 2.0 ) ) ), ip = 0.5 + 0.5 * cos( ( p.x + p.y ) * PI * 2.0 ), t = gk( u, vec2( 200.0 ), 3.0 ); return vec4( h * 0.00042 + ip * 0.00014 + t * 0.0002 + fbm( u, vec2( 6.0 ), 4, 1.0 ) * 0.0010, h, t, ip ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 8.0 ), 5, 5.0 ), l = gk( u, vec2( 120.0, 30.0 ), 9.0 ); c = vec3( 0.72 + 0.26 * h.y ) * ( 0.86 + 0.24 * n ) * ( 0.90 + 0.18 * h.z ) * ( 0.94 + 0.12 * l ); p = 0.93; e = 0.0; }`, ao: 3 },
    // ----- (T) Vagon lambrisi: dikey geçme dar tahta (v yönünde uzun), yağlı boyalı; ek = boya maskesi (0 = çıplak tahta) -----
    tr_lambri: { olcek: 1.2, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	float bx = u.x * 12.0, id = mod( floor( bx ), 12.0 ), f = fract( bx ), d = min( f, 1.0 - f ) * 0.1, r1 = h12( vec2( id, 3.0 ) ), r2 = h12( vec2( id, 11.0 ) );
	vec2 q = vec2( u.x + r1 * 0.37, u.y + r2 ); float derz = smoothstep( 0.0012, 0.0070, d ), kordon = smoothstep( 0.0030, 0.0, abs( d - 0.0125 ) );
	float lif = fbm( q, vec2( 90.0, 4.0 ), 4, 3.0 ), ince = fbm( q, vec2( 190.0, 8.0 ), 3, 4.0 ), bol = fbm( q, vec2( 5.0, 3.0 ), 5, 21.0 );
	float kalk = smoothstep( 0.625, 0.685, bol * 0.53 + fbm( q, vec2( 64.0, 7.0 ), 4, 22.0 ) * 0.42 + ( 1.0 - derz ) * 0.045 + r1 * 0.035 ) * 0.92;
	float cat = smoothstep( 0.016, 0.0, abs( gk( q, vec2( 24.0, 3.0 ), 5.0 ) - 0.5 ) ) * smoothstep( 0.52, 0.72, gk( q, vec2( 8.0, 4.0 ), 6.0 ) );
	vec2 cv = vec2( ( f - 0.5 ) * 0.1, ( fract( u.y * 2.0 ) - 0.5 ) * 0.6 ); float civi = smoothstep( 0.0055, 0.0030, length( cv ) );
	return vec4( derz * 0.0044 - kordon * 0.0011 + r2 * 0.0012 + lif * 0.0009 + ince * 0.0005 + ( 1.0 - kalk ) * 0.0009 - cat * 0.0022 - civi * 0.0012, kalk, max( max( cat, civi * 0.7 ), 1.0 - derz ), fract( r1 * 7.0 ) * 0.5 + lif * 0.5 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0, 2.0 ), 5, 9.0 ); vec3 t = mix( R( 106.0, 88.0, 70.0 ), R( 168.0, 148.0, 122.0 ), h.w ) * ( 0.8 + 0.4 * n ), bo = vec3( 0.80 + 0.18 * n ) * ( 0.86 + 0.20 * h.w );
	c = mix( bo, t, h.y ) * ( 1.0 - 0.62 * h.z ); p = mix( 0.46 + 0.24 * n, 0.88, h.y ); e = 1.0 - h.y; }`, ao: 3 },
  };

  const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
  const depo = new Map();
  let taban = null, aniso = 1;
  function boyutBul(t) { taban ??= Gorsel.A.doku; return Math.max(128, Math.round(taban * t.boy)); }
  function gecisMat(frag, u) { return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }); }

  // Bir malzemenin dokularını üret
  function pisir(ad) {
    if (depo.has(ad)) return depo.get(ad);
    const t = TARIF[ad]; if (!t) throw new Error('Doku yok: ' + ad);
    const n = boyutBul(t), ren = Gorsel.ren;
    aniso = Math.min(Gorsel.dokun ? 2 : 8, ren.capabilities.getMaxAnisotropy());
    const ayar = { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping };
    const mipli = { ...ayar, type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: aniso };
    const rRenk = new T.WebGLRenderTarget(n, n, { ...mipli, colorSpace: T.SRGBColorSpace }), rNor = new T.WebGLRenderTarget(n, n, mipli);
    [rRenk, rNor].forEach(r => { r.texture.userData = { paylasimli: true }; r.texture.wrapS = r.texture.wrapT = T.RepeatWrapping; r.texture.name = ad; });
    const s = { map: rRenk.texture, normalMap: rNor.texture, olcek: t.olcek, rRenk, rNor };
    boya(ad, s); depo.set(ad, s); return s;
  }
  const programlar = t => [KUTUPHANE + t.y + '\nvoid main() { gl_FragColor = y( vUv ); }', KUTUPHANE + (`
float Y( vec2 o ) { return texture2D( tY, vUv + o * zPx ).r; }
` + t.b + `
void main() {
	vec3 nn = normalize( vec3( - ( Y( vec2( 1, 0 ) ) - Y( vec2( -1, 0 ) ) ) * 0.5 * zGuc, - ( Y( vec2( 0, 1 ) ) - Y( vec2( 0, -1 ) ) ) * 0.5 * zGuc, 1.0 ) );
	float o = Y( vec2( 0.0 ) ), k = 0.0;
	for ( int i = 0; i < 12; i ++ ) { float a = float( i ) * 2.39996, r = 1.5 + float( i ) * 1.15; k += max( 0.0, Y( vec2( cos( a ), sin( a ) ) * r ) - o ) / ( r * 0.6 + 1.0 ); }
	float ao = clamp( 1.0 - k / 12.0 * zGuc * zAO * 0.75, 0.12, 1.0 );
	vec3 c; float p, e; b( vUv, texture2D( tY, vUv ), c, p, e );
	gl_FragColor = vec4( nn.xy * 0.5 + 0.5, ao, clamp( e, 0.0, 1.0 ) );
}`), KUTUPHANE + t.b + '\nvoid main() { vec3 c; float p, e; b( vUv, texture2D( tY, vUv ), c, p, e ); gl_FragColor = vec4( clamp( c, 0.0, 1.0 ), clamp( p, 0.04, 1.0 ) ); }'];
  // Tarifi hedef dokulara çizer (ekran kartı bağlantısı koparsa aynı dokular yeniden boyanır)
  function boya(ad, { rRenk, rNor }) {
    const t = TARIF[ad], n = rRenk.width, px = new T.Vector2(1 / n, 1 / n), ren = Gorsel.ren;
    const yuk = new T.WebGLRenderTarget(n, n, { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
    const eskiH = ren.getRenderTarget(), U = { tY: { value: null }, zPx: { value: px }, zGuc: { value: 1 }, zAO: { value: t.ao } };
    const [f1, f2, f3] = programlar(t), m1 = gecisMat(f1, U);
    Gorsel.gec(m1, yuk);
    U.tY.value = yuk.texture; U.zGuc.value = n / (t.egim || t.olcek);     // yükseklik (m) → eğim
    const m2 = gecisMat(f2, U); Gorsel.gec(m2, rNor);
    const m3 = gecisMat(f3, U); Gorsel.gec(m3, rRenk);
    ren.setRenderTarget(eskiH);
    [m1, m2, m3].forEach(m => m.dispose()); yuk.dispose();
  }
  function yenile() { depo.forEach((s, ad) => boya(ad, s)); if (dizi) diziCiz(); gurultuKur(); }
  // Büyük leke gürültüsü (bütün duvarlar ve zemin kullanır)
  function gurultuKur() {
    const n = 256, r = new T.WebGLRenderTarget(n, n, { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true });
    const m = gecisMat(KUTUPHANE + 'void main() { gl_FragColor = vec4( fbm( vUv, vec2( 4.0 ), 6, 1.0 ), fbm( vUv, vec2( 6.0 ), 5, 20.0 ), fbm( vUv, vec2( 12.0 ), 4, 40.0 ), sirt( vUv, vec2( 5.0 ), 5, 60.0 ) ); }', { tY: { value: null }, zPx: { value: new T.Vector2(1 / n, 1 / n) }, zGuc: { value: 1 }, zAO: { value: 0 } });
    Gorsel.gec(m, r); Gorsel.ren.setRenderTarget(null); m.dispose();
    Gorsel.ORTAK.zGurultu.value = r.texture;
  }

  // ================= Malzeme =================
  // o: { renk, metal, puruz, normal, olcek (dokuyu büyüt), kir (duvar kiri), pas, gecir (ışık geçirgenliği), ruzgar, cift, toz }
  const GLSL_ORTAK = /* glsl */`
#ifdef ZHEPSI
uniform mediump sampler2DArray zDiziR, zDiziN; varying vec4 vMA, vMB;
#define ZKR vMB.x
#define ZGT( u, f ) texture2DLodEXT( zGurultu, u, max( 0.0, log2( length( vViewPosition ) * 0.41 * f ) ) )
#else
#define ZKR zKir
#define ZGT( u, f ) texture2D( zGurultu, u )
#endif
uniform sampler2D zGurultu; uniform float zPas, zKir, zTozMik; uniform vec3 zToz;
#ifdef ZPARLAK
uniform float zSSR; uniform vec3 zLambaP, zGokR;
` + Gorsel.GLSL_LAMBA + `
#endif
`;
  const GLSL_YUZEY = /* glsl */`
#if defined( ZKIR ) || defined( ZTOZLU )
	vec3 zdp = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
	vec3 zdn = inverseTransformDirection( normal, viewMatrix );
#endif
#ifdef ZPAS
	{ float zp = smoothstep( 1.0 - zPas, 1.25 - zPas, zEk + 0.12 );
	  vec3 zpr = mix( vec3( 0.20, 0.075, 0.028 ), vec3( 0.42, 0.18, 0.06 ), zPuruz );
	  diffuseColor.rgb = mix( diffuseColor.rgb, zpr, zp ); roughnessFactor = mix( roughnessFactor, 0.93, zp ); metalnessFactor *= 1.0 - zp * 0.92; }
#endif
#ifdef ZMASKE
	metalnessFactor *= zEk;
#endif
#if defined( ZKIR ) && ! defined( ZBASIT )
	#ifdef ZHEPSI
	if ( ZKR > 0.004 )
	#endif
	{ vec4 zg1 = ZGT( zdp.xz * 0.031 + zdp.y * vec2( 0.021, 0.017 ), 0.031 ), zg2 = ZGT( zdp.xz * 0.23 + zdp.y * vec2( 0.13, 0.19 ), 0.23 );
	  diffuseColor.rgb *= mix( 1.0, 0.66 + 0.66 * mix( zg1.r, zg2.g, 0.4 ), ZKR );
	  float zdik = 1.0 - abs( zdn.y ), zak = ZGT( vec2( dot( zdp.xz, vec2( 0.83, 0.61 ) ) * 0.42, zdp.y * 0.035 ), 0.42 ).b;
	  diffuseColor.rgb *= 1.0 - ZKR * zdik * 0.45 * smoothstep( 0.48, 0.74, zak );
	  float zus = smoothstep( 0.55, 0.95, zdn.y ) * smoothstep( 0.42, 0.62, zg2.g );
	  diffuseColor.rgb = mix( diffuseColor.rgb, zToz * 0.8, ZKR * zus * 0.35 ); }
#endif
#ifdef ZHEPSI
	if ( vMB.w > 1.5 ) diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.34, 0.56, 0.10 ) ) ) * vec3( 1.06, 1.0, 0.92 ), diffuseColor.rgb, 0.62 ) * 0.92;      // kiremit
	else if ( vMB.w > 0.5 ) { vec3 zv = max( vColor, vec3( 0.01 ) ); float zl = dot( diffuseColor.rgb / zv, vec3( 0.34, 0.56, 0.10 ) ) / 0.86; diffuseColor.rgb = zv * mix( 1.0, zl, 0.62 ); }      // sıva
	diffuseColor.rgb = mix( diffuseColor.rgb, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) * vec3( 1.07, 1.0, 0.90 ), vMB.y );      // ahşap
#endif
#ifdef ZTOZLU
	{ float ztg = texture2D( zGurultu, zdp.xz * 0.9 + zdp.y * vec2( 0.7, 0.4 ) ).g, zt = zTozMik * ( 0.35 + 0.65 * smoothstep( 0.2, 0.9, zdn.y ) ) * smoothstep( 0.42, 0.70, ztg );
	  diffuseColor.rgb = mix( diffuseColor.rgb, zToz, zt * 0.75 ); roughnessFactor = mix( roughnessFactor, 0.95, zt ); metalnessFactor *= 1.0 - zt * 0.75; }
#endif
#ifdef ZEKBOYA
	ZEKBOYA
#endif
`;
  const GLSL_RUZGAR = /* glsl */`
#ifdef ZRUZGAR
	{ vec3 zwp = ( modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz; float zf = dot( zwp.xz, vec2( 0.7, 1.3 ) ) + transformed.x * 1.6 + transformed.y * 1.1;
	  float zs = ZRUZGAR * zAgirlik * zRuzgar.z;
	  float zd = sin( zZaman * 2.3 + zf ) * 0.6 + sin( zZaman * 4.1 + zf * 2.1 ) * 0.28 + sin( zZaman * 7.7 + zf * 3.7 + transformed.y * 3.0 ) * 0.12 + 0.35;
	  transformed += normal * zd * zs; }
#endif
`;
  function derle(sh) {
    Gorsel.ortakEkle(sh);
    Object.assign(sh.uniforms, this.userData.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float zUvO;\n#ifdef ZHEPSI\nattribute float zM; uniform vec4 zMA[ ZHEPSI ], zMB[ ZHEPSI ]; varying vec4 vMA, vMB;\n#endif\n#ifdef ZRUZGAR\nattribute float zAgirlik; uniform float zZaman; uniform vec4 zRuzgar;\n#endif')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv *= zUvO;\n#endif\n#ifdef USE_NORMALMAP\n\tvNormalMapUv *= zUvO;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef ZHEPSI\n\tvMA = zMA[ int( zM + 0.5 ) ]; vMB = zMB[ int( zM + 0.5 ) ];\n#endif\n' + GLSL_RUZGAR);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + GLSL_ORTAK).replace('#include <lights_physical_fragment>', GLSL_YUZEY + '\n#include <lights_physical_fragment>')
      .replace('#include <opaque_fragment>', `
#ifdef ZPARLAK
	if ( zSSR < 0.5 ) { vec3 zpw = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz, zvd = normalize( zpw - cameraPosition ); float zfr = 0.045 + 0.955 * pow( 1.0 - max( - zvd.y, 0.0 ), 5.0 ); outgoingLight += lambaYans( zpw, reflect( zvd, vec3( 0.0, 1.0, 0.0 ) ) ) * min( zfr, 0.46 ) * ZPARLAK * ( 1.0 - 0.6 * roughnessFactor ); }
#endif
#include <opaque_fragment>`);
    this.userData.ekDerle?.(sh);
  }
  function mat(ad, o = {}) {
    const d = pisir(ad), M = o.fizik ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
    const m = new M({ map: d.map, normalMap: d.normalMap, color: o.renk ?? 0xffffff, metalness: o.metal ?? 0, roughness: o.puruz ?? 1, vertexColors: !!o.kose, side: o.cift ? T.DoubleSide : T.FrontSide, ...(o.ek || {}) });
    m.normalScale.setScalar(o.normal ?? 1);
    m.defines = { ...m.defines, ZPAKET: 1 };
    if (o.kir) m.defines.ZKIR = 1;
    if (o.pas !== undefined) m.defines.ZPAS = 1;
    if (o.maske) m.defines.ZMASKE = 1;
    if (o.toz) m.defines.ZTOZLU = 1;
    if (o.parlak) m.defines.ZPARLAK = Number(o.parlak).toFixed(2);      // cilalı zemin: lambalar ve pencereler yansır
    if (Gorsel.kalite === 'dusuk') m.defines.ZBASIT = 1; tum.push(m);
    if (o.gecir) m.defines.ZGECIR = Number(o.gecir).toFixed(2);
    if (o.ruzgar) m.defines.ZRUZGAR = Number(o.ruzgar).toFixed(3);
    if (o.boya) m.defines.ZEKBOYA = o.boya.replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ');                       // ek renk kodu (desen, çizgi…)
    m.userData.u = { zUvO: { value: 1 / (d.olcek * (o.olcek ?? 1)) }, zPas: { value: o.pas ?? 0 }, zKir: { value: o.kir ?? 0 }, zTozMik: { value: o.toz ?? 0 }, ...(o.u || {}) };
    if (o.ekDerle) m.userData.ekDerle = o.ekDerle;
    m.onBeforeCompile = derle;
    if (o.anahtar) m.customProgramCacheKey = () => 'zpaket' + o.anahtar;
    else m.customProgramCacheKey = () => 'zpaket';
    return m;
  }
  // ================= Tek pakette bütün sade boyalar =================
  // Dokular bir dizi dokunun katları olur, hangi köşenin hangi boya olduğu köşede yazar: bir odanın bütün eşyası tek çizim komutuyla çizilir.
  // T: [{ ad, doku (yoksa düz), puruz, metal, normal, kir, olcek, ahsap, yansi, tur: 1 sıva · 2 kiremit }]
  let dizi = null;
  function diziCiz() {
    const ren = Gorsel.ren, g = ren.getContext(), eski = ren.getRenderTarget(), U = { tK: { value: null }, zD: { value: new T.Vector4() } }, m = gecisMat('varying vec2 vUv; uniform sampler2D tK; uniform vec4 zD; void main() { gl_FragColor = zD.x < 0.0 ? texture2D( tK, vUv ) : zD; }', U);
    [[dizi.r, 'map', [1, 1, 1, 1]], [dizi.n, 'normalMap', [0.5, 0.5, 1, 0]]].forEach(([h, ad, duz]) => {
      dizi.katlar.forEach((d, i) => { if (d) { U.tK.value = pisir(d)[ad]; U.zD.value.set(-1, 0, 0, 0); } else U.zD.value.set(...duz); ren.setRenderTarget(h, i); Gorsel.tamCiz(m); });
      ren.setRenderTarget(null); ren.state.bindTexture(g.TEXTURE_2D_ARRAY, ren.properties.get(h.texture).__webglTexture); g.generateMipmap(g.TEXTURE_2D_ARRAY); ren.state.unbindTexture();
    });
    ren.setRenderTarget(eski); m.dispose();
  }
  function paketMat(L) {
    const katlar = [...new Set(L.map(q => q.doku || ''))], n = boyutBul({ boy: 1 });
    const yap = renk => { const h = new T.WebGLArrayRenderTarget(n, n, katlar.length), t = h.texture; h.depthBuffer = false; t.type = T.UnsignedByteType; t.format = T.RGBAFormat; t.colorSpace = renk ? T.SRGBColorSpace : T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = false; t.anisotropy = Math.min(dizi0, Gorsel.ren.capabilities.getMaxAnisotropy()); t.userData = { paylasimli: true }; return h; }, dizi0 = Gorsel.kalite === 'dusuk' ? 2 : 8;
    dizi = { r: yap(true), n: yap(false), katlar: katlar.map(d => d || null) }; diziCiz();
    const A = L.map(q => new T.Vector4(katlar.indexOf(q.doku || ''), q.puruz ?? 1, q.metal ?? 0, q.normal ?? 1)), B = L.map(q => new T.Vector4(q.kir ?? 0, q.ahsap ?? 0, q.yansi ?? 1, q.tur ?? 0));
    const m = mat(L[0].doku, { kose: true, kir: 1, metal: 1, puruz: 1, u: { zDiziR: { value: dizi.r.texture }, zDiziN: { value: dizi.n.texture }, zMA: { value: A }, zMB: { value: B } } }); m.userData.u.zUvO.value = 1; m.defines.ZHEPSI = L.length;
    m.userData.no = Object.fromEntries(L.map((q, i) => [q.ad, i])); m.userData.uv = L.map(q => (q.doku ? 1 / (pisir(q.doku).olcek * (q.olcek ?? 1)) : 1)); m.userData.cift = L.map(q => !!q.cift); return m;
  }
  // Zayıf cihazlarda kir lekeleri hesaplanmaz
  const tum = [];
  Gorsel.degisince(() => { const b = Gorsel.kalite === 'dusuk'; tum.forEach(m => { if (!!m.defines.ZBASIT !== b) { if (b) m.defines.ZBASIT = 1; else delete m.defines.ZBASIT; m.needsUpdate = true; } }); });
  // Çok sayıda dokuyu topluca üret: boyama programları ekran kartında yan yana derlenir, sonra tek tek çizilir
  async function topluPisir(adlar, ilerle = () => {}) {
    const ren = Gorsel.ren, sh = new T.Scene(), geo = new T.PlaneGeometry(2, 2), kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), h = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), L = adlar.filter(a => !depo.has(a) && TARIF[a]);
    const U = { tY: { value: null }, zPx: { value: new T.Vector2() }, zGuc: { value: 1 }, zAO: { value: 1 } }; L.forEach(a => programlar(TARIF[a]).forEach(f => sh.add(new T.Mesh(geo, gecisMat(f, U)))));
    ren.setRenderTarget(h); try { if (ren.compileAsync) await Promise.race([ren.compileAsync(sh, kam), new Promise(r => setTimeout(r, 12000))]); else ren.compile(sh, kam); } catch (e) { } ren.setRenderTarget(null);
    for (let i = 0; i < L.length; i++) { pisir(L[i]); ilerle((i + 1) / L.length); if (i % 3 === 2) await new Promise(r => setTimeout(r, 0)); }
    sh.children.forEach(m => m.material.dispose()); geo.dispose(); h.dispose();
  }
  // Aynı ayarlı malzemeyi bir kez üret (bütün oyuncular paylaşır)
  const matDepo = new Map();
  function ortakMat(ad, o = {}) {
    const k = ad + JSON.stringify(o, (kk, v) => (typeof v === 'function' ? String(v) : v));
    let m = matDepo.get(k); if (!m) { m = mat(ad, o); m.userData.paylasimli = true; matDepo.set(k, m); }
    return m;
  }

  return { paketMat, TARIF, pisir, topluPisir, yenile, gurultuKur, mat, ortak: ortakMat, get depo() { return depo; }, get matlar() { return matDepo; }, KUTUPHANE };
})();
