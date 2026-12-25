// =============================================================
// Alın Yazısı - EFEKTLER (sürüm 3)
// Sis (içinde gezilen gerçek hacim), flaş, çalar saat, sersemletici elektrik, yapışkan balçık, kapan, buz, eleme,
// ayak tozu, pencere önünde uçuşan tozlar + eşyaların gerçek modelleri (elde, havada, yerde aynı model).
//
// KURALLAR (değiştirirken bozma):
//  · Sis hiçbir görüntü kalitesinde daha ince ya da daha küçük olmaz. Ölçü: 4,6 m / 13 sn (araclar/deneme-efekt-ay.js → sisOlc()).
//  · Balçığın görünen kenarı 4,2 m'dir (yavaşlatma alanı), kapan 26 cm yarıçapındadır, buzun içindeki alın sayısı okunur.
//  · Hiçbir efekt duvar arkasındaki oyuncunun yerini ele vermez.
// =============================================================

const Efekt = (() => {
  const T = THREE, PI = Math.PI, rs = (a = 1, b = 0) => b + Math.random() * (a - b), rn = a => (Math.random() - 0.5) * 2 * a, kis = (v, a, b) => v < a ? a : v > b ? b : v, yum = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let ek = null, ana = null, hazir = false, saat = 0, simdi = 0, isinma = 0; const kamP = new T.Vector3();
  const O = () => Gorsel.ORTAK, PC = () => Gorsel.A.parcacik, dusuk = () => !Gorsel.A.post;
  const yer = (x, y, z) => { const v = Okul.zeminY(x, z, y); return v > -50 ? v : 0; };
  const iceride = (x, y, z) => { const B = Okul.BINA; return x > B.x1 - 0.1 && x < B.x2 + 0.1 && z > B.z1 - 0.1 && z < B.z2 + 0.1 && y < 6.9; };

  // ================= 0) Rüzgâr: başkası yönetmiyorsa biz yürütürüz =================
  const ruzgar = { x: 0.8, z: 0.6, guc: 1 }; let sonW = null;
  function ruzgarGuncelle(dt) {
    const r = O().zRuzgar.value; if (sonW !== null && Math.abs(r.w - sonW) > 1e-6) { ruzgar.x = r.x; ruzgar.z = r.y; ruzgar.guc = r.z; sonW = r.w; return; }
    const a = 0.64 + 0.5 * Math.sin(saat * 0.021) + 0.22 * Math.sin(saat * 0.083 + 1.3), es = Math.max(0, Math.sin(saat * 0.19 + Math.sin(saat * 0.047) * 2.2));
    ruzgar.x = Math.cos(a); ruzgar.z = Math.sin(a); ruzgar.guc = 0.4 + 0.18 * Math.sin(saat * 0.31 + 0.7) + es * es * es * 0.7; r.x = ruzgar.x; r.y = ruzgar.z; r.z = ruzgar.guc; r.w = (r.w + dt * ruzgar.guc) % 6283.185; sonW = r.w;
  }

  // ================= 1) Ortak gölgelendirici parçaları =================
  const V4 = n => ({ value: Array.from({ length: n }, () => new T.Vector4(0, -99, 0, 0)) });
  const ISIK2 = V4(2), ISIKR = { value: [new T.Vector3(), new T.Vector3()] };
  const U = { zGunesD: { value: new T.Vector3(0, 1, 0) }, zGunesR: { value: new T.Color() }, zCevreR: { value: new T.Color(0.4, 0.4, 0.4) }, tGolge: { value: null }, zGolgeM: { value: new T.Matrix4() }, zGolgeVar: { value: 0 }, zIsikP: ISIK2, zIsikR: ISIKR, zSisE: { value: 0.004 }, zSisR: { value: new T.Color() }, zSisGR: { value: new T.Color() }, zPerK: V4(4), zDuz: { value: new T.Vector3(1, 1, 1) } };
  // Düşük kalite doğrudan ekrana, ACES ile çizilir: beyazı kırpar, yeşili parlatır. Duman, toz ve balçık orada kısılır (güneş payı, çevre payı, balçık)
  const DUZ = new T.Vector3(1.2, 1.0, 0.68), BIR = new T.Vector3(1, 1, 1);
  const zPik = { value: 0.001 };
  // Işık haritası gorsel.js ile aynı yerleşim: 96 × 96 m, merkez z = 8, kat ayrımı 3,4 m, kanallar karekök (orada değişirse burada da değiştir)
  function isikKod() {
    const uv = '( w.xz - vec2( 0.0, 8.0 ) ) / 96.0 + 0.5', kat = 'smoothstep( 3.36, 3.50, w.y )';
    return /* glsl */`
uniform vec3 zGunesD, zGunesR, zCevreR, zSisR, zSisGR, zLamba, zGokOrt; uniform sampler2D tGolge, zIsikH; uniform mat4 zGolgeM; uniform float zGolgeVar, zZaman, zSisE; uniform vec4 zIsikP[ 2 ], zPerK[ 4 ]; uniform vec3 zIsikR[ 2 ];
#include <packing>
float gunesTek( vec3 w ) { if ( zGolgeVar < 0.5 ) return 1.0; vec3 s = ( zGolgeM * vec4( w, 1.0 ) ).xyz; if ( s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0 ) return 1.0; return step( s.z - 0.003, unpackRGBAToDepth( texture2D( tGolge, s.xy ) ) ); }
float gunesVar( vec3 w, float b ) { return ( gunesTek( w ) + gunesTek( w + vec3( b, b * 0.6, 0.0 ) ) + gunesTek( w + vec3( - b * 0.5, b, b ) ) ) * 0.3333; }
vec4 harita( vec3 w ) { vec4 h = texture2D( zIsikH, ${uv} ); return h * h; }
float ustKat( vec3 w ) { return ${kat}; }
vec3 cevreIsik( vec3 w, float acik ) {
	vec4 h = harita( w ); float u = ustKat( w ), g = mix( h.r, mix( h.g, 1.0, acik ), u ), l = mix( mix( h.b, h.a, u ), h.b * exp( - max( 0.0, w.y - 2.6 ) * 0.75 ), acik );
	float ic = step( abs( w.x ), 24.05 ) * step( abs( w.z ), 10.05 ) * step( w.y, 7.0 ); vec3 t = mix( zCevreR, zGokOrt * 0.318, ic ) * mix( 1.0, g, max( ic, 1.0 - acik ) ) + zLamba * l * 0.318;
	for ( int i = 0; i < 2; i ++ ) { vec3 d = zIsikP[ i ].xyz - w; float m = max( zIsikP[ i ].w, 0.1 ), k = clamp( 1.0 - dot( d, d ) / ( m * m ), 0.0, 1.0 ); t += zIsikR[ i ] * 0.22 * k * k / ( dot( d, d ) + 0.6 ); }
	return t;
}
vec4 sisle( vec3 w ) { vec3 d = w - cameraPosition; float L = length( d ), od = L * zSisE; return vec4( mix( zSisR, zSisGR, pow( max( dot( d / max( L, 0.01 ), zGunesD ), 0.0 ), 6.0 ) ), exp( - od * 0.55 - od * od * 0.75 ) ); }
// kamera ile nokta arasındaki sis bombası bulutları taneciği de örter
float perde( vec3 w ) {
	vec3 d = w - cameraPosition; float L = length( d ), t = 0.0; d /= max( L, 1e-4 );
	for ( int i = 0; i < 4; i ++ ) { if ( zPerK[ i ].w <= 0.0 ) continue; vec3 o = cameraPosition - zPerK[ i ].xyz, e = d; o.y *= 1.6; e.y *= 1.6; float a = dot( e, e ), b = dot( o, e ), c = dot( o, o ) - zPerK[ i ].w * zPerK[ i ].w, D = b * b - a * c; if ( D > 0.0 ) { D = sqrt( D ); t += max( 0.0, min( ( D - b ) / a, L ) - max( ( - b - D ) / a, 0.0 ) ); } }
	return exp( - t * 1.5 );
}`;
  }
  const YUMUSAK = /* glsl */`
uniform sampler2D tDerin; uniform mat4 zTersProj; uniform vec2 zEkran; uniform float zYumusak;
float yuzeyZ() { vec2 u = gl_FragCoord.xy / zEkran; vec4 p = zTersProj * vec4( u * 2.0 - 1.0, texture2D( tDerin, u ).r * 2.0 - 1.0, 1.0 ); return - p.z / p.w; }
float yumusat( float derin, float kalin ) { if ( zYumusak < 0.5 ) return 1.0; return clamp( ( yuzeyZ() - derin ) / kalin, 0.0, 1.0 ); }`;
  const SON = '\n\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n';
  const derinU = () => ({ tDerin: Gorsel.KARE.derin, zTersProj: Gorsel.KARE.tersProj, zEkran: Gorsel.KARE.ekran, zYumusak: Gorsel.KARE.yumusak });
  const ortakU = () => { const o = O(); return { zGurultu: o.zGurultu, zZaman: o.zZaman, zRuzgar: o.zRuzgar, zIsikH: o.zIsikH, zLamba: o.zLamba, zGokOrt: o.zGokOrt || { value: new T.Color(2.3, 2.45, 2.7) } }; };
  const KARISIM = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide };

  // ================= 2) Uçuşan tanecikler (hepsi tek çizim) =================
  const EN = 2400; let say = 0, gn = 0;
  const X = new Float32Array(EN * 3), V = new Float32Array(EN * 3), C = new Float32Array(EN * 4), B = new Float32Array(EN * 4), Y = new Float32Array(EN * 4), F = new Float32Array(EN * 4), G = new Float32Array(EN), A = new Uint8Array(EN);
  // B: boy ilk, son · dönüş, dönüş hızı   Y: yaş, ömür, tür, tohum   F: hava direnci, yerçekimi, uzama (toz ve dumanda: belirme süresi), rüzgâr   G: altındaki yer   A: bayraklar
  const TOZ = 0, DUMAN = 1, KIVILCIM = 3, DAMLA = 4, PARILTI = 5, KAGIT = 6, KIYMIK = 7, SIMSEK = 8, TEL = 9, SISP = 10, PATLAK = 11, YILDIZ = 12, ACIK = 1, GECICI = 8;
  let dP, dR, dT, dV, geo, ag;
  function tanecikKur(kod) {
    geo = new T.InstancedBufferGeometry(); const q = new T.PlaneGeometry(1, 1); geo.index = q.index; geo.setAttribute('position', q.attributes.position);
    const yeni = () => { const a = new T.InstancedBufferAttribute(new Float32Array(EN * 4), 4); a.setUsage(T.DynamicDrawUsage); return a; };
    geo.setAttribute('iP', dP = yeni()); geo.setAttribute('iR', dR = yeni()); geo.setAttribute('iT', dT = yeni()); geo.setAttribute('iV', dV = yeni()); geo.instanceCount = 0;
    const mat = new T.ShaderMaterial({ ...KARISIM, uniforms: { ...ortakU(), ...derinU(), ...U },
      vertexShader: kod + /* glsl */`
attribute vec4 iP, iR, iT, iV; uniform vec3 zDuz; varying vec2 vK; varying vec4 vRenk, vT, vSis; varying float vDerin, vBoy, vPer; varying vec3 vG, vA, vGY;
void main() {
	float tam = iT.y + 0.01, tur = floor( tam ), acik = step( 0.2, tam - tur ); vec3 w = iP.xyz; vec4 mv = viewMatrix * vec4( w, 1.0 ); vec2 k = position.xy; vK = k * 2.0; vT = vec4( iT.x, tur, iT.z, iT.w ); vRenk = iR; vBoy = iP.w;
	if ( tur > 7.5 && tur < 9.5 ) {      // iki nokta arası çizgi: elektrik arkı, balçık ipi
		vec3 a = mv.xyz, b = ( viewMatrix * vec4( w + iV.xyz * iV.w, 1.0 ) ).xyz, m = mix( a, b, k.y + 0.5 ), yan = cross( b - a, m ); yan /= max( length( yan ), 1e-5 );
		mv.xyz = m + yan * k.x * max( iP.w * ( tur > 8.5 ? 0.35 + 0.65 * vK.y * vK.y : 1.0 ), - m.z * 0.0016 );
	} else if ( iV.w > 0.0 ) {           // hızına doğru uzayan (kıvılcım, damla)
		vec3 vv = ( viewMatrix * vec4( iV.xyz, 0.0 ) ).xyz; float L = length( vv.xy ); vec2 d = L > 1e-4 ? vv.xy / L : vec2( 0.0, 1.0 ); float en = max( iP.w, - mv.z * 0.0011 );
		mv.xy += d * k.y * ( en + L * iV.w ) + vec2( d.y, - d.x ) * k.x * en;
	} else {
		float s = sin( iT.x ), c = cos( iT.x ); vec2 kk = k; if ( tur > 5.5 && tur < 7.5 ) { float f = cos( iT.x * 2.3 + iT.w * 40.0 ); kk.x *= f * 0.85 + 0.15 * sign( f ); }
		vec2 o2 = vec2( c * kk.x - s * kk.y, s * kk.x + c * kk.y ); mv.xy += o2 * iP.w;
		if ( tur > 9.5 && tur < 10.5 ) { float z0 = max( - mv.z, 0.05 ); mv.xyz *= 1.0 + min( 0.28 * iP.w, 0.35 * z0 ) * 2.0 * dot( o2, vec2( cos( iT.w * 6.28319 ), sin( iT.w * 6.28319 ) ) ) / z0; }      // sis topağı ekranda aynı yerde durur ama derinlikte hafif yan yatar: içindeki oyuncuyu düz bir çizgiyle kesmez
	}
	vDerin = - mv.z; gl_Position = projectionMatrix * mv; vSis = sisle( w ); vPer = tur > 9.5 && tur < 10.5 ? 1.0 : perde( w );
	float on = max( dot( normalize( w - cameraPosition ), zGunesD ), 0.0 ); vGY = ( viewMatrix * vec4( zGunesD, 0.0 ) ).xyz;
	vG = zGunesR * 0.32 * gunesVar( w, min( iP.w * 0.3, 0.6 ) ) * ( 1.0 + 1.6 * on * on * on * on ) * zDuz.x; vA = cevreIsik( w, acik ) * zDuz.y;
}`,
      fragmentShader: YUMUSAK + /* glsl */`
uniform sampler2D zGurultu; uniform float zZaman; varying vec2 vK; varying vec4 vRenk, vT, vSis; varying float vDerin, vBoy, vPer; varying vec3 vG, vA, vGY;
void main() {
	float r = length( vK ), tur = vT.y, yas = vT.z; vec4 c = vec4( 0.0 );
	if ( tur < 2.5 || ( tur > 9.5 && tur < 10.5 ) ) {
		if ( r > 1.0 ) discard;
		vec2 nu = vK * ( tur > 0.5 ? 0.21 : 0.15 ) + vec2( vT.w, fract( vT.w * 7.31 ) );
		vec4 a = texture2D( zGurultu, nu + vec2( 0.0, yas * 0.05 ) ), b = texture2D( zGurultu, nu * 2.7 - vec2( yas * 0.08, 0.3 ) );
		vec3 nn = normalize( vec3( vK * 0.85 + ( vec2( a.g, b.r ) - 0.5 ) * 2.2, sqrt( max( 0.0, 1.0 - r * r ) ) + 0.2 ) ); float g = clamp( ( dot( nn, vGY ) + 0.55 ) / 1.55, 0.0, 1.0 ), al, n = a.r * 0.62 + b.g * 0.38;
		if ( tur > 9.5 ) {           // sis bombası (düşük kalite): eski bulutun örtme eğrisi, kenarı lifli
			float rr = clamp( r + ( n - 0.5 ) * 0.75 * smoothstep( 0.15, 0.7, r ), 0.0, 1.0 ); al = ( rr < 0.6 ? mix( 1.0, 0.86, rr / 0.6 ) : 0.86 * ( 1.0 - ( rr - 0.6 ) / 0.4 ) ) * smoothstep( 1.0, 0.9, r ) * vRenk.a;
			c = vec4( vRenk.rgb * ( vG * ( 0.35 + 0.65 * g ) + vA * ( 0.92 + 0.42 * nn.y + ( n - 0.5 ) * 0.9 ) ) * al, al );
		} else {
			float ken = ( 1.0 - smoothstep( 0.08, 0.98, r + ( a.g - 0.5 ) * 0.62 + ( b.b - 0.5 ) * 0.34 ) ) * smoothstep( 1.0, 0.78, r ), d = smoothstep( 0.05, tur < 0.5 ? 0.95 : 0.72, ken * ( 0.35 + n * 1.35 ) - yas * 0.16 );
			if ( tur > 0.5 ) { float ky = texture2D( zGurultu, nu * 5.3 + vec2( yas * 0.06, 0.61 ) ).r; d *= smoothstep( 0.36, 0.94, n * 0.80 + ky * 0.50 + ken * 0.36 - yas * 0.16 ); }
			g = tur > 0.5 ? 0.42 + 0.58 * g : 0.24 + 0.76 * g; al = d * vRenk.a * yumusat( vDerin, max( 0.05, vBoy * 0.45 ) ) * smoothstep( 0.35, 1.6, vDerin );
			c = vec4( vRenk.rgb * ( vG * g + vA * ( tur > 0.5 ? 1.15 + 0.30 * nn.y : 0.90 + 0.35 * nn.y ) ) * al, al );
		}
	} else if ( tur < 3.5 ) {
		float x = 1.0 - abs( vK.x ), y = 1.0 - abs( vK.y ), s = x * x * smoothstep( 0.0, 0.7, y ) * yumusat( vDerin, 0.03 ); c = vec4( vRenk.rgb * vRenk.a * s * ( 1.0 - yas * yas ), 0.0 );
	} else if ( tur < 4.5 ) {
		float d = 1.0 - smoothstep( 0.70, 1.0, r ); if ( d <= 0.0 ) discard; vec3 nn = vec3( vK, sqrt( max( 0.0, 1.0 - r * r ) ) );
		float al = d * vRenk.a * yumusat( vDerin, 0.02 ), par = pow( max( dot( normalize( vGY + vec3( 0.0, 0.0, 1.0 ) ), nn ), 0.0 ), 60.0 ), tp = pow( max( dot( normalize( vec3( 0.25, 0.8, 0.6 ) ), nn ), 0.0 ), 40.0 );
		c = vec4( vRenk.rgb * ( vG * ( 0.35 + 0.65 * max( dot( nn, vGY ), 0.0 ) ) + vA * ( 0.7 + 0.5 * nn.y ) ) * al + ( vG * 5.0 * par + vA * ( 0.30 * pow( r, 4.0 ) + 1.4 * tp ) ) * al, al );
	} else if ( tur < 5.5 ) {
		float ku = max( 0.0, 1.0 - r * r ), s = exp( - r * r * 4.2 ) * ku * ku; c = vec4( vRenk.rgb * vRenk.a * s * sin( 3.14159265 * clamp( yas, 0.0, 1.0 ) ) * yumusat( vDerin, max( 0.05, vBoy * 0.5 ) ), 0.0 );
	} else if ( tur < 6.5 ) {      // kâğıt parçası: çizgili defter yaprağı, kenarı yırtık
		vec2 q = vK; q.y += 0.16 * q.x * q.x; float n = texture2D( zGurultu, vec2( q.x * 0.31 + vT.w, vT.w * 5.0 ) ).r - 0.5, d = step( abs( q.x ), 0.70 ) * step( abs( q.y + n * 0.16 ), 0.86 ); if ( d < 0.5 ) discard;
		float cz = smoothstep( 0.10, 0.0, abs( fract( q.y * 5.0 + 0.5 ) - 0.5 ) ) * 0.45, ke = smoothstep( 0.03, 0.0, abs( q.x + 0.48 ) ), al = vRenk.a * yumusat( vDerin, 0.015 ); vec3 re = mix( vRenk.rgb, vRenk.rgb * vec3( 0.50, 0.66, 0.92 ), cz ); re = mix( re, vRenk.rgb * vec3( 0.95, 0.42, 0.40 ), ke * 0.7 );
		c = vec4( re * ( 0.88 + 0.22 * q.y ) * ( vG * ( 0.45 + 0.45 * abs( vGY.z ) ) + vA ) * al, al );
	} else if ( tur < 7.5 ) {      // çöp: ot, kıymık
		vec2 q = vK; float en = ( 0.045 + 0.075 * vT.w ) * ( 1.0 - 0.6 * smoothstep( 0.2, 1.0, abs( q.y ) ) ), d = ( 1.0 - smoothstep( en, en + 0.05, abs( q.x + 0.12 * q.y * q.y * ( vT.w - 0.5 ) ) ) ) * step( abs( q.y ), 0.97 );
		if ( d <= 0.02 ) discard; float al = d * vRenk.a * yumusat( vDerin, 0.015 ); c = vec4( vRenk.rgb * ( 0.80 + 0.28 * q.y ) * ( vG * ( 0.45 + 0.45 * abs( vGY.z ) ) + vA ) * al, al );
	} else if ( tur < 8.5 ) {      // elektrik arkı: ince beyaz çekirdek, mor-mavi hale
		float x = abs( vK.x ); c = vec4( ( vRenk.rgb * exp( - x * x * 7.0 ) * ( 1.0 - x ) * 0.55 + vec3( 1.0, 1.0, 1.1 ) * smoothstep( 0.16, 0.03, x ) * 3.2 ) * vRenk.a * yumusat( vDerin, 0.03 ), 0.0 );
	} else if ( tur < 9.5 ) {      // balçık ipi: ince, ıslak, ışığı yandan yakalar
		float x = vK.x, d = 1.0 - smoothstep( 0.78, 1.0, abs( x ) ); if ( d <= 0.0 ) discard; float al = d * vRenk.a * yumusat( vDerin, 0.01 ), p = exp( - pow( ( x + 0.35 ) / 0.16, 2.0 ) );
		c = vec4( vRenk.rgb * ( vG * 0.8 + vA * ( 1.2 - 0.6 * x * x ) ) * al + ( vG + vA ) * p * 0.75 * al, al );
	} else if ( tur < 11.5 ) {     // patlama: düzensiz dikenli yıldız
		float ac = atan( vK.y, vK.x ) * 0.1591549, n = texture2D( zGurultu, vec2( ac * 2.0 + vT.w * 5.0, vT.w * 3.0 ) ).g, n2 = texture2D( zGurultu, vec2( ac * 5.0 - vT.w * 3.0, r * 0.12 ) ).b, kk = 0.20 + 1.05 * n * n + 0.22 * ( n2 - 0.5 ), s = clamp( 1.0 - smoothstep( 0.0, kk, r ), 0.0, 1.0 );
		s *= smoothstep( 1.0, 0.8, r ); c = vec4( vRenk.rgb * vRenk.a * ( s * s * 2.2 + smoothstep( 0.45, 1.0, s ) * 6.0 ) * ( 1.0 - yas * yas ) * yumusat( vDerin, 0.25 ), 0.0 );
	} else {                       // baş döndüren yıldız: altın varak gibi beş köşe
		float ac = atan( vK.x, vK.y ), kol = cos( ac * 5.0 ), f = 0.50 + 0.24 * kol + 0.06 * cos( ac * 10.0 ), d = 1.0 - smoothstep( f - 0.05, f, r ), yz = 0.55 + 0.45 * sign( sin( ac * 5.0 ) ) * smoothstep( 0.0, 0.5, r ), h = exp( - r * r * 5.0 ) * ( 1.0 - r );
		c = vec4( ( vRenk.rgb * ( 0.35 + ( vG + vA ) * 1.1 ) * yz * d + vRenk.rgb * h * 0.55 * step( r, 1.0 ) ) * vRenk.a, d * vRenk.a ) * yumusat( vDerin, 0.04 );
	}
	// Ton eğrisi gerçek renge uygulanır, örtmeyle sonra çarpılır: yoksa düşük kalitede (doğrudan ekrana çizerken) dumanın ince kenarı ortasından parlak çıkar
	float ona = c.a > 0.002 && ( tur < 2.5 || ( tur > 9.5 && tur < 10.5 ) ) ? c.a : 1.0; gl_FragColor = vec4( ( c.rgb * vSis.a + vSis.rgb * c.a * ( 1.0 - vSis.a ) ) / ona, c.a );` + SON + '\tgl_FragColor = vec4( gl_FragColor.rgb * ona, gl_FragColor.a ) * vPer;\n}' });
    ag = new T.Mesh(geo, mat); ag.frustumCulled = false; ag.renderOrder = 10; ek.add(ag);
  }
  // Bir tanecik ekle. o: { renk, a, b0, b1 boy, omur, dir hava direnci, g yerçekimi, uz, gir, ruz, don, dh, acik, yer }
  function ekle(tur, x, y, z, vx, vy, vz, o) {
    let i = say; if (say >= EN - 400) i = Math.random() * say | 0; else say++;
    const a = i * 3, b = i * 4, r = o.renk; X[a] = x; X[a + 1] = y; X[a + 2] = z; V[a] = vx; V[a + 1] = vy; V[a + 2] = vz;
    C[b] = r[0]; C[b + 1] = r[1]; C[b + 2] = r[2]; C[b + 3] = o.a ?? 1; B[b] = o.b0; B[b + 1] = o.b1 ?? o.b0; B[b + 2] = o.don ?? rs(6.28); B[b + 3] = o.dh ?? rn(0.7);
    Y[b] = 0; Y[b + 1] = o.omur; Y[b + 2] = tur; Y[b + 3] = Math.random(); F[b] = o.dir ?? 1.5; F[b + 1] = o.g ?? 0; F[b + 2] = tur < 2 ? o.gir ?? 0.08 : o.uz ?? 0; F[b + 3] = o.ruz ?? 0;
    A[i] = o.acik === false ? 0 : ACIK; G[i] = o.yer ?? (yereDuser(tur) ? yer(x, y + 0.3, z) : 0);
  }
  const yereDuser = t => t === KIVILCIM || t === DAMLA || t === KAGIT || t === KIYMIK || t === YILDIZ;
  // Yalnız bu karede görünen tanecik (ark, ip, sis topağı): dizinin sonuna yazılır, sıralamaya girer
  function gecici(tur, x, y, z, vx, vy, vz, r, g, bl, al, boy, don = 0, t = 0, tohum = 0.5, uz = 0, acik = true) {
    const i = say + gn; if (i >= EN) return; gn++; const a = i * 3, b = i * 4; X[a] = x; X[a + 1] = y; X[a + 2] = z; V[a] = vx; V[a + 1] = vy; V[a + 2] = vz; C[b] = r; C[b + 1] = g; C[b + 2] = bl; C[b + 3] = al; B[b] = B[b + 1] = boy; B[b + 2] = don; Y[b] = t; Y[b + 1] = 1; Y[b + 2] = tur; Y[b + 3] = tohum; F[b + 2] = uz; A[i] = GECICI | (acik ? ACIK : 0);
  }
  function tasi(a, b) { if (a === b) return; X.copyWithin(a * 3, b * 3, b * 3 + 3); V.copyWithin(a * 3, b * 3, b * 3 + 3); a *= 4; b *= 4; C.copyWithin(a, b, b + 4); B.copyWithin(a, b, b + 4); Y.copyWithin(a, b, b + 4); F.copyWithin(a, b, b + 4); a /= 4; b /= 4; G[a] = G[b]; A[a] = A[b]; }
  function tanecikYurut(dt) {
    const wx = ruzgar.x * ruzgar.guc * 1.4, wz = ruzgar.z * ruzgar.guc * 1.4;
    for (let i = 0; i < say; i++) {
      const b = i * 4, a = i * 3; Y[b] += dt; if (Y[b] >= Y[b + 1]) { say--; tasi(i, say); i--; continue; }
      const tur = Y[b + 2]; B[b + 2] += B[b + 3] * dt; if (tur === PATLAK) continue;
      const k = Math.exp(-F[b] * dt), w = A[i] & ACIK ? F[b + 3] * (1 - k) : 0; V[a] = V[a] * k + wx * w; V[a + 1] = V[a + 1] * k - 9.81 * F[b + 1] * dt; V[a + 2] = V[a + 2] * k + wz * w;
      if ((tur === KAGIT || tur === KIYMIK) && F[b + 1] > 0) { V[a] += Math.sin(saat * 3 + i) * dt * 1.4; V[a + 2] += Math.cos(saat * 2.6 + i * 1.7) * dt * 1.4; }
      X[a] += V[a] * dt; X[a + 1] += V[a + 1] * dt; X[a + 2] += V[a + 2] * dt;
      if (yereDuser(tur)) {
        const y0 = G[i] + 0.012; if (X[a + 1] >= y0) continue;
        if (tur === KIVILCIM || tur === YILDIZ) { X[a + 1] = y0; if (V[a + 1] < -0.6) { V[a + 1] *= -0.44; V[a] *= 0.76; V[a + 2] *= 0.76; } else V[a + 1] = 0; }
        else if (tur === DAMLA) { say--; tasi(i, say); i--; }
        else { X[a + 1] = y0 + 0.003 * (i % 3); V[a] = V[a + 1] = V[a + 2] = 0; B[b + 3] = 0; F[b + 1] = 0; F[b + 3] = 0; }
      }
    }
  }
  const kova = new Uint16Array(130), sirala = new Uint16Array(EN), anahtar = new Uint8Array(EN);
  function tanecikYaz(kam) {      // uzaktan yakına sırala, ekran kartına yolla
    const m = kam.matrixWorldInverse.elements, n = say + gn; kova.fill(0);
    for (let i = 0; i < n; i++) { const a = i * 3, z = -(m[2] * X[a] + m[6] * X[a + 1] + m[10] * X[a + 2] + m[14]), k = z <= 0 ? 127 : Math.max(0, 127 - Math.min(127, Math.log2(1 + z) * 21) | 0); anahtar[i] = k; kova[k + 1]++; }
    for (let k = 1; k < 130; k++) kova[k] += kova[k - 1]; for (let i = 0; i < n; i++) sirala[kova[anahtar[i]]++] = i;
    const P1 = dP.array, R1 = dR.array, T1 = dT.array, V1 = dV.array;
    for (let j = 0; j < n; j++) {
      const i = sirala[j], a = i * 3, b = i * 4, q = j * 4, yas = Y[b], t = yas / Y[b + 1], tur = Y[b + 2], ge = A[i] & GECICI; P1[q] = X[a]; P1[q + 1] = X[a + 1]; P1[q + 2] = X[a + 2]; P1[q + 3] = B[b] + (B[b + 1] - B[b]) * (tur < 2 ? Math.sqrt(t) : t);
      const s = ge ? 1 : tur < 2 ? Math.min(1, yas / F[b + 2]) * (1 - t) * (1 - t * 0.35) : tur === KAGIT || tur === KIYMIK || tur === YILDIZ ? Math.min(1, (1 - t) * 5) : tur === DAMLA ? Math.min(1, (1 - t) * 5, t * 9 + 0.3) : 1;
      R1[q] = C[b]; R1[q + 1] = C[b + 1]; R1[q + 2] = C[b + 2]; R1[q + 3] = C[b + 3] * s; T1[q] = B[b + 2]; T1[q + 1] = tur + (A[i] & ACIK ? 0.4 : 0); T1[q + 2] = t; T1[q + 3] = Y[b + 3]; V1[q] = V[a]; V1[q + 1] = V[a + 1]; V1[q + 2] = V[a + 2]; V1[q + 3] = tur < 2 ? 0 : F[b + 2];
    }
    geo.instanceCount = n; for (const d of [dP, dR, dT, dV]) { d.clearUpdateRanges(); d.addUpdateRange(0, n * 4); d.needsUpdate = true; } ag.visible = n > 0 || isinma > 0; gn = 0;
  }

  // Düşük kalitenin sis topakları (x, y, z, boy, tohum). Eski oyunda 34 topak rastgele dağılırdı: aynı yerdeki oyuncu bir bulutta görünür, ötekinde görünmezdi.
  // Bu sabit dizilim, 1200 rastgele bulutun ORTALAMA örtmesine her yönden ve her derinlikte en yakın olandır (hesapla ayarlandı; elle değiştirme)
  const TOPAK = [[0.77, 1.91, 1.04, 2.61, 0.000], [2.75, 0.47, -0.34, 2.84, 0.618], [-2.58, 2.12, 0, 3.85, 0.236], [-1.83, 2.69, -1.79, 3.01, 0.854], [-1.23, 1.33, -0.75, 3.7, 0.472], [2.06, 2.89, -0.82, 3.3, 0.090], [-1.2, 2.35, 2.1, 3.77, 0.708], [-0.1, 1.4, 0.77, 3.55, 0.326], [2.26, 2.9, -0.4, 3.58, 0.944], [2.82, 2.9, -2.32, 4, 0.562], [1.95, 1.49, 1.51, 3.46, 0.180], [-2.17, 2.6, -2.64, 2.61, 0.798], [-2.91, 2.9, -1.33, 3.19, 0.416], [-0.1, 2.07, -2.74, 4, 0.034], [0.78, 2.9, 3.6, 3.99, 0.652], [1.21, 2.86, 2.65, 2.94, 0.271], [-2.44, 2.77, 2.1, 3.01, 0.889], [-2.19, 0.48, 1.58, 2.59, 0.507], [3.05, 2.73, 0.38, 2.89, 0.125], [2.07, 2.75, -0.26, 3.1, 0.743], [2.32, 2.8, 1.86, 3.07, 0.361], [2.88, 2.9, 1.17, 3.38, 0.979], [-1.3, 2.85, 3.21, 4, 0.597], [0.66, 1.52, -1.6, 3.97, 0.215], [-1.14, 2.9, -3.13, 3.34, 0.833], [-0.22, 2.65, -3.24, 2.55, 0.451], [-1.22, 2.64, -2.71, 2.66, 0.069], [1.28, 2.79, -2.07, 2.87, 0.687], [-1.99, 2.9, 1.97, 3.36, 0.305], [-2.25, 0.62, -1.77, 2.56, 0.923], [-3.18, 2.54, 0.42, 2.59, 0.541], [-0.15, 0.69, 3.05, 2.4, 0.159], [-1.81, 2.86, 1.17, 3.14, 0.777], [-0.23, 1.56, -0.89, 3.5, 0.395]];

  // ================= 3) Sis bombası: ışın yürüterek çizilen gerçek hacim =================
  // Karnabahar gibi kabaran topakların 3B gürültüsü (48³, bir kez hesaplanır)
  let n3 = null;
  function gurultu3() {
    if (n3) return n3; const N = 48, M = N * N * N, W = [4, 8, 16].map(f => {      // Worley: en yakın noktaya uzaklık
      const h = new Float32Array(f * f * f * 3), r = Sekil.rastgele(f * 7 + 3), d = new Float32Array(M); for (let i = 0; i < h.length; i++) h[i] = r();
      let q = 0; for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X0 = x / N * f, Y0 = y / N * f, Z0 = z / N * f, cx = X0 | 0, cy = Y0 | 0, cz = Z0 | 0; let e = 9;
        for (let k = cz - 1; k <= cz + 1; k++) for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const p = (((i + f) % f) + f * (((j + f) % f) + f * ((k + f) % f))) * 3, a = i + h[p] - X0, b = j + h[p + 1] - Y0, c = k + h[p + 2] - Z0, u = a * a + b * b + c * c; if (u < e) e = u; }
        d[q++] = 1 - Math.sqrt(e);
      } return d;
    });
    const D = new Uint8Array(M * 2), kur2 = (f, k) => { const t = new Float32Array(M); let o = 0, s = 0; for (let i = 0; i < M; i++) { t[i] = f(i); o += t[i]; } o /= M; for (let i = 0; i < M; i++) s += (t[i] - o) ** 2; s = Math.sqrt(s / M); for (let i = 0; i < M; i++) D[i * 2 + k] = kis(127.5 + (t[i] - o) / s * 0.19 * 255, 0, 255); };      // ortalaması 0,5, sapması 0,19
    kur2(i => W[0][i] * 0.64 + W[1][i] * 0.28 + W[2][i] * 0.10, 0); kur2(i => W[1][i] * 0.58 + W[2][i] * 0.42, 1);
    n3 = new T.Data3DTexture(D, N, N, N); n3.format = T.RGFormat; n3.type = T.UnsignedByteType; n3.minFilter = n3.magFilter = T.LinearFilter; n3.wrapS = n3.wrapT = n3.wrapR = T.RepeatWrapping; n3.unpackAlignment = 1; n3.needsUpdate = true; return n3;
  }
  const SISN = 6, sisler = []; const zA = { value: new T.Vector4(3.46, 0.315, 1.15, 0.50) }, zB = { value: new T.Vector4(5.5, 0.73, 4.68, 1.075) }, zBas = { value: 1.47 }, zV = { value: new T.Vector3(0.101, 3.541, 4.388) };      // A: yoğunluk (1/m), eşik, büyük ve küçük topak genliği · B: yarıçap dış, iç, yükseklik dış, iç · Bas: bakış yönünde incelme (eski bulut düz topaklardı: yandan geniş, önden sığ örterdi) · V: ince tül (yoğunluk, tam olduğu ve bittiği yarıçap). Hepsi sisUydur() ile 40 eski bulutun ortalamasına uyduruldu (fark 0,084)
  function sisKur(kod) {
    if (!Gorsel.ren.capabilities.isWebGL2) return; const g = new T.SphereGeometry(1, 24, 14), n = { dusuk: 1, orta: 26, yuksek: 40, ultra: 56 }[Gorsel.kalite] || 40;
    const mat = () => new T.ShaderMaterial({ ...KARISIM, side: T.BackSide, depthTest: false, defines: { ADIM: n, SIK: n < 30 ? '0.20' : '0.13', SEYREK: n < 30 ? '0.42' : '0.30' }, uniforms: { ...ortakU(), ...derinU(), ...U, zN3: { value: gurultu3() }, zM: { value: new T.Vector4() }, zP: { value: new T.Vector4() }, zYon: { value: new T.Vector3(0, 1, 0) }, zAcik: { value: 0 }, zA, zB, zBas, zV },
      vertexShader: 'uniform vec4 zM; varying vec3 vW; void main() { float hy = 0.25 + 0.75 * zM.w; vec3 w = zM.xyz + vec3( 0.0, 1.55 * hy, 0.0 ) + position * vec3( 6.9 * zM.w, 3.9 * hy, 6.9 * zM.w ); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); gl_Position.z = min( gl_Position.z, gl_Position.w * 0.9999 ); }',
      fragmentShader: 'precision highp sampler3D;\n' + kod + YUMUSAK + /* glsl */`
uniform sampler3D zN3; uniform vec4 zM, zP, zA, zB; uniform vec3 zYon, zV; uniform float zAcik, zBas; varying vec3 vW; vec2 zDy = vec2( 0.0 );
float yog( vec3 p ) {
	vec3 q = ( p - zM.xyz ) / vec3( zM.w, 0.25 + 0.75 * zM.w, zM.w ); float r = length( q.xz ), by = smoothstep( zB.z, zB.w, q.y ), b = smoothstep( zB.x, zB.y, length( q.xz + zDy * dot( q.xz, zDy ) * ( zBas - 1.0 ) ) ) * by, v = zV.x * smoothstep( zV.z, zV.y, r ) * by; if ( max( b, v ) <= 0.002 ) return 0.0;
	float a = zP.w * 0.06 * ( 1.0 + 1.3 * exp( - r * r * 0.22 ) ), c = cos( a ), s = sin( a ); vec3 u = vec3( c * q.x - s * q.z, q.y, s * q.x + c * q.z ) + zP.z;
	float n = texture( zN3, u * 0.145 + vec3( 0.0, - zP.w * 0.011, 0.0 ) ).r, m = texture( zN3, u * 0.50 + vec3( zP.w * 0.012, - zP.w * 0.040, 0.0 ) ).g;
	return smoothstep( 0.0, 0.40, b * 1.5 - zA.y + ( n - 0.5 ) * zA.z + ( m - 0.5 ) * zA.w - zP.y ) * ( 0.35 + 0.65 * b ) + v * ( 0.4 + 1.2 * n );
}
void main() {
	vec3 d = normalize( vW - cameraPosition ), kk = vec3( 1.0 / ( 5.9 * zM.w ), 1.0 / ( 3.4 * ( 0.25 + 0.75 * zM.w ) ), 1.0 / ( 5.9 * zM.w ) ); zDy = d.xz / max( length( d.xz ), 1e-3 ) * smoothstep( 0.05, 0.4, length( d.xz ) ); vec3 o = ( cameraPosition - zM.xyz - vec3( 0.0, 1.55 * ( 0.25 + 0.75 * zM.w ), 0.0 ) ) * kk, e = d * kk; float A = dot( e, e ), B = dot( o, e ), D = B * B - A * ( dot( o, o ) - 1.0 ); if ( D <= 0.0 ) discard; D = sqrt( D );
	float t0 = max( ( - B - D ) / A, 0.0 ), t1 = ( D - B ) / A; if ( zYumusak > 0.5 ) t1 = min( t1, yuzeyZ() / max( - dot( d, vec3( viewMatrix[ 0 ].z, viewMatrix[ 1 ].z, viewMatrix[ 2 ].z ) ), 0.05 ) ); if ( t1 <= t0 ) discard;
	float gr = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), t = t0 + gr * SIK, Tr = 1.0, on = max( dot( d, zGunesD ), 0.0 ), faz = 0.75 + 1.3 * on * on * on * on, il = -1.0; vec3 R = vec3( 0.0 ), cev = vec3( 0.0 ), gunB = mix( zGunesR, vec3( dot( zGunesR, vec3( 0.30, 0.55, 0.15 ) ) ), 0.40 ) * 0.42;
	for ( int i = 0; i < ADIM; i ++ ) {
		if ( t >= t1 || Tr < 0.012 ) break; vec3 p = cameraPosition + d * t; float s = yog( p );
		if ( s < 0.006 ) { t += SEYREK * zM.w; continue; }
		if ( il < 0.0 ) { il = t; cev = cevreIsik( p, zAcik ); }
		float ds = min( SIK * ( 0.3 + 0.7 * zM.w ) * ( 1.0 + ( t - il ) * 0.35 ), t1 - t + 0.01 ), y1 = yog( p + zYon * 0.26 ), y2 = yog( p + zYon * 0.72 ), od = ( y1 * 0.36 + y2 * 0.62 ) * zA.x * 0.55, gk = exp( - od ) * 0.62 + exp( - od * 0.20 ) * 0.38, gg = exp( - od ) * 0.56 + exp( - od * 0.16 ) * 0.54, em = exp( - s * zA.x * zP.x * ds );
		R += Tr * ( 1.0 - em ) * ( gunB * gunesTek( p ) * gg * faz + cev * ( 0.40 + 0.85 * gk ) ); Tr *= em; t += ds;
	}
	if ( il < 0.0 ) discard; float al = 1.0 - Tr; al = min( 1.0, al * 1.013 ); vec4 si = sisle( cameraPosition + d * il ); R *= vec3( 0.80, 0.805, 0.82 );
	gl_FragColor = vec4( R * si.a + si.rgb * al * ( 1.0 - si.a ), al );` + SON + '}' });
    for (let i = 0; i < SISN; i++) { const m = new T.Mesh(g, mat()); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; m.userData.bos = true; ek.add(m); sisler.push(m); }
  }

  // ================= 4) Yüzeyleri yalayarak genişleyen dalga (saat, sersemletici) =================
  const DN = 12, dalgalar = []; let wA, wB, wC, wMesh;
  function dalgaKur(kod) {
    const g = new T.InstancedBufferGeometry(), q = new T.BoxGeometry(2, 2, 2), yeni = () => { const a = new T.InstancedBufferAttribute(new Float32Array(DN * 4), 4); a.setUsage(T.DynamicDrawUsage); return a; }; g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('iA', wA = yeni()); g.setAttribute('iB', wB = yeni()); g.setAttribute('iC', wC = yeni()); g.instanceCount = 0;
    const m = new T.ShaderMaterial({ ...KARISIM, side: T.BackSide, depthTest: false, uniforms: { ...ortakU(), ...derinU(), ...U }, vertexShader: kod + /* glsl */`
attribute vec4 iA, iB, iC; uniform float zYumusak; varying vec3 vW, vM, vR; varying vec4 vB; varying float vPer;
void main() { float R = iC.x + iC.y * 2.5; vec3 w = iA.xyz + position * vec3( R, zYumusak > 0.5 ? min( R, iC.w ) : 0.03, R ); vW = w; vM = iA.xyz; vR = iB.rgb; vB = vec4( iC.x, iC.y, iB.a, iC.z ); vPer = perde( iA.xyz + vec3( 0.0, 0.3, 0.0 ) ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); gl_Position.z = min( gl_Position.z, gl_Position.w * 0.9999 ); }`,
    fragmentShader: YUMUSAK + /* glsl */`
uniform sampler2D zGurultu; uniform float zZaman; varying vec3 vW, vM, vR; varying vec4 vB; varying float vPer;
void main() {
	vec3 w = vW, d0 = normalize( vW - cameraPosition ); if ( zYumusak > 0.5 ) w = cameraPosition + d0 * yuzeyZ() / max( - dot( d0, vec3( viewMatrix[ 0 ].z, viewMatrix[ 1 ].z, viewMatrix[ 2 ].z ) ), 0.05 );
	vec3 q = w - vM; q.y *= 0.85; float r = length( q ), n = texture2D( zGurultu, vec2( atan( q.z, q.x ) * 0.6366, r * 0.10 ) + zZaman * 0.02 * vB.w ).r - 0.5, x = ( r - vB.x + n * vB.y * 1.6 * vB.w ) / vB.y;
	float s = x > 0.0 ? exp( - x * x * 5.0 ) : exp( - x * x * 0.55 ) * ( 0.55 + 0.45 * smoothstep( - 0.4, 0.0, x ) ); s *= smoothstep( 0.02, 0.25, r ); if ( s * vB.z < 0.002 ) discard;
	gl_FragColor = vec4( vR * s * vB.z * vPer, 0.0 );` + SON + '}' });
    wMesh = new T.Mesh(g, m); wMesh.frustumCulled = false; wMesh.renderOrder = 7; ek.add(wMesh);
  }
  // o: { r0, r1, sure, en, renk, a, puruz (0 pürüzsüz · 1 titrek), boy: en çok yükseklik, gec: gecikme }
  function dalga(x, y, z, o) { if (dalgalar.length >= DN) dalgalar.shift(); dalgalar.push({ x, y, z, t: -(o.gec || 0), ...o }); }
  function dalgaYurut(dt) {
    let n = 0; for (let i = dalgalar.length - 1; i >= 0; i--) { const d = dalgalar[i]; d.t += dt; if (d.t >= d.sure) { dalgalar.splice(i, 1); continue; } if (d.t < 0) continue; const k = d.t / d.sure, R = d.r0 + (d.r1 - d.r0) * (1 - (1 - k) ** (d.us || 1.5)), j = n++ * 4, A = wA.array, B2 = wB.array, C2 = wC.array; A[j] = d.x; A[j + 1] = d.y; A[j + 2] = d.z; B2[j] = d.renk[0]; B2[j + 1] = d.renk[1]; B2[j + 2] = d.renk[2]; B2[j + 3] = d.a * (1 - k) * Math.min(1, k * 14); C2[j] = R; C2[j + 1] = d.en * (0.6 + 0.8 * k); C2[j + 2] = d.puruz || 0; C2[j + 3] = d.boy ?? 1.2; }
    wMesh.geometry.instanceCount = n; wMesh.visible = n > 0 || isinma > 0; if (n) wA.needsUpdate = wB.needsUpdate = wC.needsUpdate = true;
  }

  // ================= 5) Kırıntılar: metal, cam, buz parçası =================
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color(), _r = new T.Quaternion();
  class Kirinti {
    constructor(n, mat, keskin) {
      this.n = n; this.X = new Float32Array(n * 3); this.V = new Float32Array(n * 3); this.W = new Float32Array(n * 3); this.Q = new Float32Array(n * 4); this.S = new Float32Array(n * 3); this.Y = new Float32Array(n * 3); this.son = 0; this.var = 0;      // Y: yaş, ömür (0 boş), yer yüksekliği (yerde: -99)
      const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position, h = new Map(); for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2); if (!h.has(k)) h.set(k, rs(1.2, keskin ? 0.35 : 0.6)); const f = h.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals();
      const m = this.mesh = new T.InstancedMesh(g, mat, n); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < n; i++) { m.setMatrixAt(i, _m.makeScale(0, 0, 0)); m.setColorAt(i, _c.setRGB(1, 1, 1)); } m.instanceColor.setUsage(T.DynamicDrawUsage); ana.add(m);
    }
    // o: { renk, boy, hiz, nx,ny,nz yön, uzun, yassi, omur, sac: saçılma (m) }
    at(x, y, z, n, o) {
      n = Math.max(1, Math.round(n * (0.55 + 0.45 * Math.min(1, PC())))); const r = o.renk, hz = o.hiz ?? 3, nx = o.nx || 0, ny = o.ny ?? 1, nz = o.nz || 0, sa = o.sac ?? 0.02, { X, V, W, Q, S, Y } = this;
      for (let j = 0; j < n; j++) {
        const i = this.son, a = i * 3, q = i * 4, v = hz * rs(1.1, 0.35), t = rs(1.15, 0.8), b = (o.boy || 0.02) * rs(1.5, 0.4), u = o.uzun ? rs(3, 1.4) : 1; this.son = (i + 1) % this.n;
        X[a] = x + rn(sa); X[a + 1] = y + rn(o.sacY ?? sa); X[a + 2] = z + rn(sa); const L = Math.hypot(X[a] - x, X[a + 2] - z) || 1, d = o.disa ? hz * rs(0.9, 0.2) : 0; V[a] = nx * v + rn(hz * 0.5) + (X[a] - x) / L * d; V[a + 1] = ny * v + rs(0.75, -0.25) * hz; V[a + 2] = nz * v + rn(hz * 0.5) + (X[a + 2] - z) / L * d; W[a] = rn(20); W[a + 1] = rn(20); W[a + 2] = rn(20); _q.set(rn(1), rn(1), rn(1), rn(1)).normalize().toArray(Q, q);
        S[a] = b * rs(1.2, 0.6); S[a + 1] = b * (o.yassi || 1) * rs(1, 0.5); S[a + 2] = b * u; Y[a] = 0; Y[a + 1] = (o.omur || 6) * rs(1.2, 0.7); Y[a + 2] = yer(X[a], X[a + 1] + 0.1, X[a + 2]); this.mesh.setColorAt(i, _c.setRGB(r[0] * t, r[1] * t, r[2] * t));
      }
      this.mesh.instanceColor.needsUpdate = true; this.var = 1;
    }
    yurut(dt) {
      this.mesh.visible = !!this.var || isinma > 0; if (!this.var) return; let v = 0; const { X, V, W, Q, S, Y, mesh } = this;
      for (let i = 0; i < this.n; i++) {
        const a = i * 3, q = i * 4; if (!Y[a + 1]) continue; v = 1; Y[a] += dt; const kal = Y[a + 1] - Y[a]; if (kal <= 0) { Y[a + 1] = 0; mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; } if (Y[a + 2] < -50 && kal > 0.7) continue;
        if (Y[a + 2] > -50) {
          V[a + 1] -= 9.81 * dt; const s = 1 - 0.5 * dt; V[a] *= s; V[a + 2] *= s; X[a] += V[a] * dt; X[a + 1] += V[a + 1] * dt; X[a + 2] += V[a + 2] * dt; const w = Math.hypot(W[a], W[a + 1], W[a + 2]); _q.fromArray(Q, q); if (w > 0.01) { _r.setFromAxisAngle(_p.set(W[a] / w, W[a + 1] / w, W[a + 2] / w), w * dt); _q.premultiply(_r); _q.toArray(Q, q); }
          const y0 = Y[a + 2] + S[a + 1] * 0.6; if (X[a + 1] < y0) { X[a + 1] = y0; if (V[a + 1] < -0.9) { V[a + 1] *= -0.3; V[a] *= 0.6; V[a + 2] *= 0.6; W[a] *= 0.5; W[a + 1] *= 0.5; W[a + 2] *= 0.5; } else { Y[a + 2] = -99; _q.setFromAxisAngle(_p.set(0, 1, 0), X[a] * 40).toArray(Q, q); } }
        }
        _q.fromArray(Q, q); const f = Math.min(1, kal * 1.5); mesh.setMatrixAt(i, _m.compose(_p.fromArray(X, a), _q, _s.set(S[a] * f, S[a + 1] * f, S[a + 2] * f)));
      }
      mesh.instanceMatrix.needsUpdate = true; this.var = v;
    }
    temizle() { for (let i = 0; i < this.n; i++) { this.Y[i * 3 + 1] = 0; this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); } this.mesh.instanceMatrix.needsUpdate = true; this.var = 0; }
  }
  let kir = null, kirBuz = null;

  // ================= 6) Pencere önünde uçuşan tozlar (yalnız güneş huzmesinde parlar; işlemciye yükü yok) =================
  function huzmeTozuKur(kod) {
    const n = 2000, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), d = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) d[i] = Math.random(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('tP', new T.InstancedBufferAttribute(d, 4)); g.instanceCount = Math.round(n * kis(PC(), 0.4, 1));
    const m = new T.ShaderMaterial({ ...KARISIM, uniforms: { ...ortakU(), ...derinU(), ...U, zPik }, vertexShader: kod + /* glsl */`
attribute vec4 tP; uniform vec4 zRuzgar; uniform float zPik; varying vec2 vK; varying vec3 vI; varying float vDerin;
void main() {
	vec3 ku = vec3( 6.4, 3.4, 6.4 ), p = tP.xyz * ku, k = cameraPosition - ku * 0.5; float t = zZaman, f = tP.w * 6.283; p += vec3( t * 0.021 + sin( t * 0.31 + f ) * 0.26, sin( t * 0.23 + f * 2.0 ) * 0.20 - t * 0.010, - t * 0.016 + cos( t * 0.27 + f * 3.0 ) * 0.26 ); p = mod( p - k, ku ) + k;
	vec4 mv = viewMatrix * vec4( p, 1.0 ); float z = - mv.z, gb = 0.0021 + 0.0052 * tP.w * tP.w * tP.w, en = max( gb, z * zPik * 2.1 ); vK = position.xy * 2.0; mv.xy += position.xy * en; vDerin = z; gl_Position = projectionMatrix * mv;
	float ic = step( abs( p.x ), 23.9 ) * step( abs( p.z ), 9.9 ) * step( p.y, 7.0 ), on = max( dot( normalize( p - cameraPosition ), zGunesD ), 0.0 ), u = length( p - cameraPosition );
	vI = zGunesR * 0.62 * gunesVar( p, 0.02 ) * ( 0.45 + 2.4 * on * on * on ) * mix( 0.06, 1.0, ic ) * min( 1.0, gb * gb / ( en * en ) * 3.0 ) * smoothstep( 0.35, 1.0, z ) * ( 1.0 - smoothstep( 2.3, 3.2, u ) ) * ( 0.55 + 0.45 * sin( t * 1.7 + f * 9.0 ) );
	if ( dot( vI, vec3( 1.0 ) ) < 0.004 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); else vI *= perde( p );
}`, fragmentShader: YUMUSAK + /* glsl */`
varying vec2 vK; varying vec3 vI; varying float vDerin; void main() { float r = 1.0 - length( vK ); if ( r <= 0.0 ) discard; gl_FragColor = vec4( vI * vec3( 1.0, 0.94, 0.84 ) * smoothstep( 0.0, 0.6, r ) * yumusat( vDerin, 0.02 ), 0.0 );` + SON + '}' });
    const t = new T.Mesh(g, m); t.frustumCulled = false; t.renderOrder = 8; ek.add(t);
  }

  // ================= 7) Kısa ışık çakmaları (sahnedeki ışık sayısı hiç değişmez) =================
  const lamba = [], cak = [{ t: 9, sure: 1 }, { t: 9, sure: 1 }]; let cakSon = 0;
  function isikKur() { for (let i = 0; i < (Gorsel.kalite === 'yuksek' || Gorsel.kalite === 'ultra' ? 2 : 1); i++) { const l = new T.PointLight(0xffffff, 0, 12, 2); l.position.set(0, -90, 0); ana.add(l); lamba.push(l); } }
  // us: sönme biçimi (3 hızlı) · tit: titreme (elektrik)
  function cakma(x, y, z, r, g, b, guc, sure, menzil = 9, us = 3, tit = 0) { const n = Math.max(1, lamba.length), c = cak[cakSon % n]; cakSon++; Object.assign(c, { x, y, z, r, g, b, guc, sure, m: menzil, t: 0, us, tit }); }
  function isikYurut(dt) {
    for (let i = 0; i < lamba.length; i++) { const l = lamba[i], c = cak[i], q = ISIK2.value[i], r = ISIKR.value[i]; if (c.t >= c.sure) { if (l.intensity) { l.intensity = 0; l.position.y = -90; r.set(0, 0, 0); q.set(0, -99, 0, 0); } continue; } const g = c.guc * (1 - c.t / c.sure) ** c.us * (c.tit ? 1 - c.tit * Math.random() : 1); c.t += dt; l.position.set(c.x, c.y, c.z); l.color.setRGB(c.r, c.g, c.b); l.intensity = g; l.distance = c.m; q.set(c.x, c.y, c.z, c.m); r.set(c.r * g, c.g * g, c.b * g); }
  }

  // ================= 8) EŞYA MODELLERİ: her eşya tek örgü, hepsi tek malzeme =================
  // aMal: metal, pürüz, eskime (0 yeni · 1 çizik, kirli), ışıma (0..1) ; ışıma -1: hesap makinesi ekranı
  let esyaM = null; const zRakam = { value: new T.Vector4(-1, -1, -1, -1) };
  const AT = 1024, ETIKET = { kadran: [0, 0, 512, 512], sis: [512, 0, 512, 256], flas: [512, 256, 256, 128], sersem: [512, 384, 512, 96], kavanoz: [512, 480, 320, 224], tus: [0, 512, 320, 400], kam: [832, 480, 192, 96], durbun: [768, 256, 256, 64], beyaz: [1000, 1000, 16, 16] };
  function etiketCiz() {
    const c = document.createElement('canvas'); c.width = c.height = AT; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, AT, AT); const yaz = (s, a, b, f, r = '#1c1c1c', w) => { x.font = f; x.fillStyle = r; x.fillText(s, a, b, w); }; x.textAlign = 'center'; x.textBaseline = 'middle';
    const lekele = (X0, Y0, W, H, n, al) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${70 + Math.random() * 50 | 0},${50 + Math.random() * 40 | 0},30,${Math.random() * al})`; x.beginPath(); x.ellipse(X0 + Math.random() * W, Y0 + Math.random() * H, Math.random() * 9 + 1, Math.random() * 4 + 1, Math.random() * 3, 0, 7); x.fill(); } };
    // saat kadranı
    x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 512, 512); const gr = x.createRadialGradient(256, 256, 60, 256, 256, 256); gr.addColorStop(0, 'rgba(255,250,232,.8)'); gr.addColorStop(1, 'rgba(176,150,104,.55)'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2, b = i % 5 === 0; x.strokeStyle = '#231d16'; x.lineWidth = b ? 7 : 2.5; x.beginPath(); x.moveTo(256 + Math.sin(a) * (b ? 214 : 222), 256 - Math.cos(a) * (b ? 214 : 222)); x.lineTo(256 + Math.sin(a) * 238, 256 - Math.cos(a) * 238); x.stroke(); }
    for (let i = 1; i <= 12; i++) { const a = i / 12 * PI * 2; yaz(i, 256 + Math.sin(a) * 180, 258 - Math.cos(a) * 180, '700 54px Georgia,serif', '#1d1812'); } yaz('ÇALAR SAAT', 256, 176, '600 22px Georgia,serif', '#5b2a1c'); yaz('TÜRK MALI', 256, 352, '500 17px Georgia,serif', '#4b4034'); x.strokeStyle = '#6a5a44'; x.lineWidth = 2; x.beginPath(); x.arc(256, 256, 243, 0, 7); x.stroke();
    // sis kutusu etiketi
    x.fillStyle = '#c9c8bd'; x.fillRect(512, 0, 512, 256); x.fillStyle = '#e8c02c'; x.fillRect(512, 0, 512, 40); x.fillStyle = '#23241f'; x.fillRect(512, 40, 512, 5); yaz('SİS', 768, 122, '900 112px Arial Black,Arial,sans-serif', '#22231d'); yaz('BEYAZ DUMAN · 13 SN', 768, 196, '700 30px Arial,sans-serif', '#33352c'); yaz('PİMİ ÇEK · FIRLAT · UZAKLAŞ', 768, 232, '600 21px Arial,sans-serif', '#55574a'); lekele(512, 0, 512, 256, 60, 0.35);
    // flaş
    x.fillStyle = '#d9d9d4'; x.fillRect(512, 256, 256, 128); yaz('FLAŞ', 640, 306, '900 66px Arial Black,Arial,sans-serif', '#1c1d1d'); x.fillStyle = '#c33520'; x.fillRect(512, 346, 256, 12); yaz('GÖZÜNÜ KAPA', 640, 371, '700 19px Arial,sans-serif', '#a32a18'); lekele(512, 256, 256, 128, 24, 0.3);
    // sersemletici: sarı-siyah şerit
    x.save(); x.beginPath(); x.rect(512, 384, 512, 96); x.clip(); x.fillStyle = '#e6b514'; x.fillRect(512, 384, 512, 96); x.fillStyle = '#17171a'; for (let i = -2; i < 14; i++) { x.beginPath(); x.moveTo(512 + i * 48, 480); x.lineTo(536 + i * 48, 480); x.lineTo(584 + i * 48, 384); x.lineTo(560 + i * 48, 384); x.fill(); } x.fillStyle = '#e6b514'; x.fillRect(620, 396, 296, 72); yaz('YÜKSEK GERİLİM', 768, 434, '900 32px Arial,sans-serif', '#17171a', 280); x.restore(); lekele(512, 384, 512, 96, 40, 0.4);
    // balçık kavanozu: el yazısı etiket
    x.fillStyle = '#efe9d8'; x.fillRect(512, 480, 320, 224); x.strokeStyle = '#b5402e'; x.lineWidth = 6; x.strokeRect(524, 492, 296, 200); x.lineWidth = 2; x.strokeRect(534, 502, 276, 180); yaz('Yapışkan', 672, 560, 'italic 700 58px "Segoe Print","Comic Sans MS",cursive', '#27406e'); yaz('BALÇIK', 672, 622, '900 46px Arial Black,Arial,sans-serif', '#2b6a24'); yaz('fen deneyi · dokunma!', 672, 664, 'italic 500 21px "Segoe Print","Comic Sans MS",cursive', '#6b5f4c'); lekele(512, 480, 320, 224, 40, 0.28);
    // hesap makinesi tuşları (4 x 5)
    const TUS = ['C', '√', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '±', '=']; TUS.forEach((s, i) => { const a = i % 4 * 80, b = 512 + (i / 4 | 0) * 80; x.fillStyle = i === 0 ? '#c94a35' : i % 4 === 3 ? '#8d9299' : '#eceae4'; x.fillRect(a, b, 80, 80); yaz(s, a + 40, b + 43, '700 46px Arial,sans-serif', i === 0 || i % 4 === 3 ? '#fff' : '#26272a'); });
    x.fillStyle = '#26272a'; x.fillRect(832, 480, 192, 96); yaz('ANLIK 600', 928, 528, '700 34px Arial,sans-serif', '#e9e6dd', 170); x.fillStyle = '#1b1b1c'; x.fillRect(768, 256, 256, 64); yaz('10×50', 896, 289, '700 40px Arial,sans-serif', '#d9d4c6');
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const uvE = (ad, s, t) => { const [x, y, w, h] = ETIKET[ad]; return [(x + s * w) / AT, 1 - (y + (1 - t) * h) / AT]; }, BEYAZ = uvE('beyaz', 0.5, 0.5);
  function esyaMat() {
    if (esyaM) return esyaM; const m = esyaM = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, map: etiketCiz(), roughness: 1, metalness: 1 }), gu = O().zGurultu;
    m.onBeforeCompile = s => {
      Gorsel.ortakEkle(s); s.uniforms.zGurE = gu; s.uniforms.zRakam = zRakam;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMal; varying vec4 vMal; varying vec3 vOb, vObN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvMal = aMal; vOb = position; vObN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
uniform sampler2D zGurE; uniform vec4 zRakam; varying vec4 vMal; varying vec3 vOb, vObN; float zIsi = 0.0;
vec4 zUc( vec3 p, vec3 w ) { return texture2D( zGurE, p.yz ) * w.x + texture2D( zGurE, p.xz + 0.37 ) * w.y + texture2D( zGurE, p.xy + 0.71 ) * w.z; }
float zYedi( vec2 p, float n ) {      // yedi parçalı rakam, p: 0..1
	if ( n < - 0.5 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 ) return 0.0; p.x -= ( p.y - 0.5 ) * 0.10; vec2 q = abs( p - vec2( 0.5 ) ); float yat = step( q.x, 0.24 ), y = 0.0, ust = step( 0.5, p.y ), sag = step( 0.5, p.x ); int k = int( n + 0.5 );
	float a = yat * step( abs( p.y - 0.90 ), 0.055 ), g = yat * step( abs( p.y - 0.5 ), 0.055 ), d = yat * step( abs( p.y - 0.10 ), 0.055 ), di = step( abs( q.x - 0.33 ), 0.075 ) * step( abs( q.y - 0.21 ), 0.15 );
	float f = di * ust * ( 1.0 - sag ), b = di * ust * sag, e = di * ( 1.0 - ust ) * ( 1.0 - sag ), c = di * ( 1.0 - ust ) * sag;
	if ( k != 1 && k != 4 ) y += a; if ( k != 0 && k != 1 && k != 7 ) y += g; if ( k != 1 && k != 4 && k != 7 ) y += d; if ( k != 1 && k != 2 && k != 3 && k != 7 ) y += f; if ( k != 5 && k != 6 ) y += b; if ( k == 0 || k == 2 || k == 6 || k == 8 ) y += e; if ( k != 2 ) y += c; return min( y, 1.0 );
}`).replace('#include <metalnessmap_fragment>', /* glsl */`#include <metalnessmap_fragment>
	{
		vec3 zw = pow( abs( normalize( vObN ) ), vec3( 4.0 ) ); zw /= zw.x + zw.y + zw.z; vec4 g1 = zUc( vOb * 5.3, zw ), g2 = zUc( vOb * 31.0, zw ); float es = vMal.z, ciz = smoothstep( 0.61, 0.69, zUc( vOb * vec3( 15.0, 62.0, 15.0 ) + 0.2, zw ).g * 0.62 + g2.r * 0.46 ) * smoothstep( 0.44, 0.62, g1.g ) * es;
		metalnessFactor = vMal.x; roughnessFactor = clamp( vMal.y * ( 1.0 + ( g1.r - 0.5 ) * ( 0.35 + 0.8 * es ) + ( g2.g - 0.5 ) * 0.35 ), 0.03, 1.0 );
		diffuseColor.rgb *= 1.0 - es * 0.42 * smoothstep( 0.42, 0.72, g1.b * 0.7 + g2.b * 0.3 ) + ( g2.r - 0.5 ) * 0.16;
		if ( vMal.x < 0.5 ) { diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb * 1.5 + 0.012, vec3( 0.42, 0.41, 0.40 ), smoothstep( 0.3, 0.9, es ) ), min( 1.0, ciz * 0.9 ) ); metalnessFactor = mix( metalnessFactor, 0.8, ciz * 0.62 * smoothstep( 0.3, 0.9, es ) ); roughnessFactor = mix( roughnessFactor, 0.40, ciz * 0.62 ); }
		else { float pa = smoothstep( 0.56, 0.72, g1.r * 0.6 + g2.g * 0.42 ) * es; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.20, 0.085, 0.035 ) * ( 0.6 + g2.r ), pa * 0.85 ); metalnessFactor = mix( metalnessFactor, 0.15, pa * 0.85 ); roughnessFactor = mix( roughnessFactor, 0.88, pa ); }
		if ( vMal.w < - 0.5 ) { vec2 q = vOb.xy; q = vec2( ( q.x + 0.027 ) / 0.054, ( q.y - 0.0375 ) / 0.017 ); float s = 0.0; vec2 h = vec2( q.x * 4.0, q.y * 1.35 - 0.17 ); float i = floor( h.x ); float n = i < 0.5 ? zRakam.x : i < 1.5 ? zRakam.y : i < 2.5 ? zRakam.z : zRakam.w; s = zYedi( vec2( ( fract( h.x ) - 0.16 ) / 0.68, h.y ), n ); diffuseColor.rgb = mix( vec3( 0.36, 0.42, 0.33 ), vec3( 0.035, 0.045, 0.04 ), s ); }
		zIsi = max( vMal.w, 0.0 );
	}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * zIsi * 4.0;');
    };
    return m;
  }
  const R3 = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
  const yeniY = () => { const y = new Sekil.Yapi({ ek: 'aMal', ekBoy: 4 }); y.k = (g, m4, renk, mal, uvf) => { y.ekle(g, m4, Array.isArray(renk) || typeof renk === 'function' ? renk : R3(renk), { ek: mal, uvf: uvf || (() => BEYAZ) }); return y; }; return y; };
  // silindire sarılı etiket: aci genişlik, yön +z
  const etiketG = (y, ad, r, y0, y1, aci, mal, bas = -aci / 2, m4) => y.k(Sekil.torna([[r, y0], [r, y1]], 24, { bas, tur: aci }), m4 || null, [1, 1, 1], mal, (a, b, c) => { let t = Math.atan2(a, c) - bas; if (t < -0.01) t += PI * 2; return uvE(ad, kis(t / aci, 0, 1), (b - y0) / (y1 - y0)); });
  // yassı şerit (mandal, yay): yol [z,y] noktaları, x boyunca genişlik
  function serit(yol, gen, kal, pah = 0.0002) {
    const E = new T.SplineCurve(yol.map(p => new T.Vector2(p[0], p[1]))).getPoints(yol.length * 5), D = [], I = []; E.forEach((p, i) => { const a = E[Math.max(0, i - 1)], b = E[Math.min(E.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; D.push([p.x - dy / L * kal / 2, p.y + dx / L * kal / 2]); I.push([p.x + dy / L * kal / 2, p.y - dx / L * kal / 2]); });
    return Sekil.uzat([...I, ...D.reverse()], gen, pah, { keskin: 30 }).applyMatrix4(new T.Matrix4().makeRotationY(-PI / 2));
  }
  const S = () => Sekil, yr = (...a) => Sekil.yer(...a);
  const CELIK = [0.62, 0.62, 0.63], CINKO = [0.44, 0.45, 0.46], KROM = [0.86, 0.86, 0.87], SIYAH = [0.018, 0.018, 0.02], PIRINC = [0.80, 0.55, 0.23];
  // fünye: boyun, kafa, emniyet mandalı, pim ve halkası. y0: omuz yüksekliği, r: gövde yarıçapı
  function fitil(y, y0, r, alt) {
    y.k(Sekil.torna([[0.0125, y0 - 0.002], [0.0125, y0 + 0.004], [0.0105, y0 + 0.005], [0.0105, y0 + 0.0115], [0.0088, y0 + 0.013], [0.0088, y0 + 0.018], [0, y0 + 0.018]], 22), null, PIRINC, [1, 0.34, 0.5, 0]);
    y.k(Sekil.kutu(0.0150, 0.0130, 0.0215, 0.0022), yr(0, y0 + 0.0205, 0), CINKO, [1, 0.42, 0.6, 0]); y.k(Sekil.silindir(0.0026, 0.0026, 0.0165, 10, 0.0004), yr(-0.00825, y0 + 0.0232, -0.0068, 0, 0, -PI / 2), CELIK, [1, 0.3, 0.3, 0]);
    y.k(serit([[-0.0120, y0 + 0.0262], [-0.002, y0 + 0.0282], [0.0085, y0 + 0.0276], [0.0180, y0 + 0.0215], [r - 0.002, y0 + 0.0085], [r + 0.0034, y0 - 0.010], [r + 0.0042, y0 - 0.035], [r + 0.0040, alt + 0.018], [r + 0.0062, alt]], 0.0112, 0.0012), null, CINKO, [1, 0.38, 0.45, 0]); y.k(serit([[r + 0.0046, y0 - 0.014], [r + 0.0053, y0 - 0.030], [r + 0.0050, alt + 0.022]], 0.0040, 0.0014), null, CELIK, [1, 0.32, 0.3, 0]);
    y.k(Sekil.silindir(0.00095, 0.00095, 0.0235, 8), yr(0.0125, y0 + 0.0180, 0.0040, 0, 0, PI / 2), KROM, [1, 0.2, 0.2, 0]); y.k(Sekil.halka(0.0122, 0.0011, 30, 8), yr(0.0228, y0 + 0.0128, 0.0052, PI / 2 - 0.25, 0.35, 0), KROM, [1, 0.2, 0.25, 0]);
  }
  const altigen = (R, h, pah) => Sekil.uzat(Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * PI * 2) * R, Math.sin(i / 6 * PI * 2) * R]), h, pah, { keskin: 20 }).applyMatrix4(new T.Matrix4().makeRotationX(-PI / 2));
  const MODEL = {
    sis() {      // askerî tip sis kutusu
      const y = yeniY(), Z = [0.105, 0.118, 0.080]; y.k(Sekil.torna([[0, -0.0615], [0.0280, -0.0615], [0.0296, -0.0604], [0.0306, -0.0588], [0.0306, -0.0545], [0.0296, -0.0534], [0.0296, 0.0440], [0.0306, 0.0452], [0.0306, 0.0496], [0.0296, 0.0515], [0.0280, 0.0528], [0.0128, 0.0548], [0, 0.0548]], 44), null, Z, [0, 0.52, 1, 0]);
      y.k(Sekil.torna([[0.02985, 0.0330], [0.02985, 0.0420]], 44), null, [0.72, 0.52, 0.05], [0, 0.5, 0.8, 0]); etiketG(y, 'sis', 0.02990, -0.034, 0.026, 2.45, [0, 0.62, 0.35, 0], -1.225 + PI);
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + 0.78; y.k(Sekil.silindir(0.0030, 0.0030, 0.0006, 12), yr(Math.sin(a) * 0.0215, 0.0531, Math.cos(a) * 0.0215), SIYAH, [0, 0.9, 0, 0]); y.k(Sekil.halka(0.0032, 0.0005, 14, 5), yr(Math.sin(a) * 0.0215, 0.0538, Math.cos(a) * 0.0215), Z, [0, 0.5, 0.4, 0]); }
      fitil(y, 0.0555, 0.0306, -0.020); return y.bitir();
    },
    flas() {      // delikli gövdeli flaş bombası
      const y = yeniY(), G0 = [0.085, 0.088, 0.092]; y.k(Sekil.torna([[0.0192, -0.046], [0.0192, 0.040]], 36), null, [0.30, 0.31, 0.32], [1, 0.36, 0.5, 0]);
      for (let s = 0; s < 6; s++) for (let i = 0; i < 5; i++) { const a = s / 6 * PI * 2 + 0.52, h = -0.0365 + i * 0.0165; y.k(Sekil.torna([[0.0062, 0.0001], [0.0054, 0.0011], [0.0046, 0.0010], [0.0043, 0.0001], [0, 0.0001]], 14), yr(Math.sin(a) * 0.01915, h, Math.cos(a) * 0.01915, PI / 2, a, 0), (a0, b0, c0, lx, ly, lz) => Math.hypot(lx, lz) < 0.0045 ? [0.004, 0.004, 0.005] : [0.42, 0.43, 0.44], (lx, ly, lz) => Math.hypot(lx, lz) < 0.0045 ? [0, 0.95, 0, 0] : [1, 0.28, 0.3, 0]); }
      for (const h of [-0.0525, 0.0465]) y.k(altigen(0.0252, 0.0135, 0.0016), yr(0, h, 0), G0, [0.9, 0.44, 0.45, 0]); y.k(Sekil.torna([[0, -0.0605], [0.0150, -0.0605], [0.0170, -0.0590], [0.0170, -0.058]], 24), null, G0, [0.9, 0.4, 0.4, 0]);
      etiketG(y, 'flas', 0.01945, -0.0150, 0.0105, 1.35, [0, 0.55, 0.3, 0], PI - 0.675); fitil(y, 0.0545, 0.0235, -0.016); return y.bitir();
    },
    sersem() {      // bakır bobinli sersemletici
      const y = yeniY(); y.k(Sekil.torna([[0, -0.052], [0.0225, -0.052], [0.0225, 0.046], [0, 0.046]], 36), null, [0.03, 0.03, 0.033], [0, 0.45, 0.2, 0]);
      const P = []; for (let i = 0; i <= 11 * 14; i++) { const a = i / 14 * PI * 2; P.push([Math.sin(a) * 0.0252, -0.0262 + 0.0480 * i / (11 * 14), Math.cos(a) * 0.0252]); } y.k(Sekil.boru(P, 0.00205, { adim: 11 * 20, seg: 7 }), null, [0.93, 0.47, 0.25], [1, 0.24, 0.25, 0]);
      for (const [a, b] of [[-0.0555, -0.0300], [0.0255, 0.0475]]) { y.k(Sekil.torna([[0, a], [0.0265, a], [0.0288, a + 0.0018], [0.0288, b - 0.0018], [0.0265, b], [0.020, b]], 40), null, [0.045, 0.046, 0.05], [0, 0.62, 0.25, 0]); etiketG(y, 'sersem', 0.02905, a + 0.0045, b - 0.0045, PI * 2, [0, 0.42, 0.45, 0], 0); }
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + 0.78, X0 = Math.sin(a) * 0.0205, Z0 = Math.cos(a) * 0.0205; y.k(Sekil.torna([[0.0030, 0.0470], [0.0026, 0.0535], [0.0014, 0.0560], [0, 0.0563]], 10), yr(X0, 0, Z0), PIRINC, [1, 0.25, 0.2, 0]); } y.k(Sekil.kure(0.0022, 10, 8), yr(0.0150, 0.0482, -0.0150), [0.25, 0.55, 1.0], [0, 0.2, 0, 1]);
      fitil(y, 0.0480, 0.0288, -0.022); return y.bitir();
    },
    dikkat() {      // iki çanlı eski çalar saat (yüzü +z)
      const y = yeniY(), KIR = [0.42, 0.030, 0.024], don = yr(0, 0, 0, PI / 2); y.k(Sekil.torna([[0, -0.0235], [0.040, -0.0235], [0.0475, -0.0205], [0.0512, -0.0130], [0.0520, 0], [0.0512, 0.0150], [0.0490, 0.0195]], 56), don, KIR, [0, 0.20, 0.55, 0]);
      y.k(Sekil.torna([[0.0500, 0.0170], [0.0520, 0.0190], [0.0520, 0.0220], [0.0498, 0.0245], [0.0470, 0.0245], [0.0452, 0.0220], [0.0448, 0.0190]], 56), don, KROM, [1, 0.14, 0.25, 0]);
      y.k(Sekil.torna([[0.0452, 0.0192], [0, 0.0192]], 48), don, [1, 1, 1], [0, 0.30, 0.1, 0], (a, b, c) => uvE('kadran', 0.5 + a / 0.0946, 0.5 - c / 0.0946));
      const ibre = (uz, en, ac, z, r) => y.k(Sekil.uzat([[-en, -0.007], [en, -0.007], [en * 0.8, uz * 0.7], [0, uz], [-en * 0.8, uz * 0.7]], 0.0008, 0.0002), yr(0, 0, z, 0, 0, -ac), r, [0.6, 0.35, 0, 0]); ibre(0.0230, 0.0019, (8 + 20 / 60) / 12 * PI * 2, 0.0204, SIYAH); ibre(0.0345, 0.0013, 20 / 60 * PI * 2, 0.0214, SIYAH); ibre(0.0180, 0.0007, 8.5 / 12 * PI * 2, 0.0198, [0.62, 0.05, 0.03]); y.k(Sekil.torna([[0.0030, 0.0192], [0.0030, 0.0225], [0, 0.0232]], 14), don, PIRINC, [1, 0.25, 0.1, 0]);
      for (const s of [-1, 1]) {
        const a = s * 0.62, can = yr(Math.sin(a) * 0.0640, Math.cos(a) * 0.0640, 0, 0, 0, -a); y.k(Sekil.torna([[0.0262, 0], [0.0270, 0.0010], [0.0262, 0.0060], [0.0230, 0.0125], [0.0165, 0.0175], [0.0080, 0.0200], [0, 0.0204]], 36), can, KROM, [1, 0.13, 0.3, 0]); y.k(Sekil.torna([[0, 0.0100], [0.0215, 0.0085], [0.0262, 0.0002]], 30), can, [0.35, 0.34, 0.33], [1, 0.4, 0.3, 0]); y.k(Sekil.torna([[0.0040, 0.0195], [0.0045, 0.0215], [0.0030, 0.0240], [0, 0.0245]], 14), can, PIRINC, [1, 0.25, 0.2, 0]); y.k(Sekil.silindir(0.0030, 0.0036, 0.016, 10), yr(Math.sin(a) * 0.0500, Math.cos(a) * 0.0500, 0, 0, 0, -a), KROM, [1, 0.2, 0.3, 0]);
        const b = PI - s * 0.60; y.k(Sekil.torna([[0.0042, 0], [0.0050, 0.004], [0.0034, 0.013], [0.0042, 0.0165], [0.0052, 0.0190], [0.0036, 0.0225], [0, 0.0232]], 14), yr(Math.sin(b) * 0.0495, Math.cos(b) * 0.0495, 0, 0, 0, -b), KROM, [1, 0.2, 0.35, 0]);
      }
      y.k(Sekil.boru([[0, 0.050, -0.004], [0, 0.066, -0.004], [0, 0.077, 0]], 0.0013, { adim: 10, seg: 7 }), null, CELIK, [1, 0.3, 0.3, 0]); y.k(Sekil.silindir(0.0050, 0.0050, 0.0170, 14, 0.0012), yr(-0.0085, 0.0775, 0, 0, 0, -PI / 2), KROM, [1, 0.18, 0.2, 0]);
      y.k(Sekil.boru([[-0.0375, 0.0720, -0.010], [-0.0300, 0.0960, -0.010], [0, 0.1070, -0.010], [0.0300, 0.0960, -0.010], [0.0375, 0.0720, -0.010]], 0.0021, { adim: 34, seg: 8 }), null, KROM, [1, 0.16, 0.25, 0]);
      for (const [a, b] of [[-0.016, 0.008], [0.016, 0.008], [0, -0.018]]) { y.k(Sekil.silindir(0.0022, 0.0022, 0.009, 8), yr(a, b, -0.0228, -PI / 2), PIRINC, [1, 0.3, 0.3, 0]); y.k(Sekil.kutu(0.0145, 0.0062, 0.0016, 0.0006), yr(a, b, -0.0320, 0, 0, a * 40), PIRINC, [1, 0.28, 0.3, 0]); } return y.bitir();
    },
    yavas() {      // fen laboratuvarından balçık kavanozu
      const y = yeniY(), BAL = [0.052, 0.225, 0.026], cam = (a, h) => h > 0.0185 ? [0.30, 0.37, 0.33] : h > 0.0165 ? [0.12, 0.34, 0.07] : [BAL[0] * (0.85 + 0.4 * Sekil.fbm(a * 70, h * 60, 1.7, 2)), BAL[1] * (0.75 + 0.5 * Sekil.fbm(a * 60, h * 55, 4.7, 2)), BAL[2]];
      y.k(Sekil.torna([[0, -0.0425], [0.0290, -0.0425], [0.0322, -0.0405], [0.0338, -0.0370], [0.0342, -0.0320], [0.0342, 0.0180], [0.0334, 0.0235], [0.0305, 0.0278], [0.0288, 0.0300], [0.0288, 0.0350]], 44), null, (a, b, c) => cam(a + c, b), (a, b) => [0, b > 0.018 ? 0.10 : 0.06, 0.05, 0]);
      y.k(Sekil.torna([[0.0290, 0.0325], [0.0308, 0.0325], [0.0312, 0.0335], [0.0312, 0.0450], [0.0300, 0.0468], [0.0270, 0.0472], [0.0262, 0.0464], [0, 0.0464]], 44, { bicim: t => p => p[1] > 0.0332 && p[1] < 0.0452 && p[0] > 0.0305 ? 1 + 0.010 * Math.sin(t * 44) : 1 }), null, [0.78, 0.57, 0.22], [1, 0.30, 0.45, 0]);
      etiketG(y, 'kavanoz', 0.03445, -0.0300, 0.0100, 1.75, [0, 0.80, 0.25, 0], PI - 0.875); const r = Sekil.rastgele(5); for (let i = 0; i < 5; i++) { const a = r() * 6.28, L = 0.010 + r() * 0.026; y.k(Sekil.boru([[Math.sin(a) * 0.0313, 0.034, Math.cos(a) * 0.0313], [Math.sin(a) * 0.0330, 0.0275, Math.cos(a) * 0.0330], [Math.sin(a) * 0.0350, 0.0220 - L * 0.4, Math.cos(a) * 0.0350], [Math.sin(a) * 0.0350, 0.0220 - L, Math.cos(a) * 0.0350]], t => 0.0021 + 0.0016 * t * t, { adim: 14, seg: 8, kubbe: 0.8 }), null, [0.050, 0.235, 0.020], [0, 0.07, 0, 0]); }
      for (let i = 0; i < 16; i++) { const a = r() * 6.28, h = -0.036 + r() * 0.052; if (Math.abs(((a - PI + 9.42) % 6.28) - PI) < 0.95 && h < 0.012) continue; y.k(Sekil.kure(0.0010 + r() * 0.0018, 8, 6), yr(Math.sin(a) * 0.0336, h, Math.cos(a) * 0.0336), [0.16, 0.44, 0.09], [0, 0.05, 0, 0]); } return y.bitir();
    },
    durbun() {      // deri kaplı 10×50 (bakış yönü -z)
      const y = yeniY(), DERI = [0.020, 0.019, 0.019], MAT = [0.030, 0.030, 0.032], CAM = [0.22, 0.07, 0.34];
      for (const s of [-1, 1]) {
        const uz = yr(s * 0.0400, -0.0040, 0, -PI / 2), go = yr(s * 0.0325, 0.0040, 0, PI / 2);      // torna ekseni: +y → -z (uz) ya da +z (go)
        y.k(Sekil.torna([[0.0200, 0.010], [0.0215, 0.020], [0.0260, 0.055], [0.0280, 0.070], [0.0300, 0.072], [0.0300, 0.096], [0.0288, 0.098], [0.0270, 0.098], [0.0262, 0.090]], 40), uz, (a, b, c, lx, ly) => ly < 0.069 ? DERI : MAT, (lx, ly) => ly < 0.069 ? [0, 0.78, 0, 0] : [0.3, 0.45, 0.35, 0]); y.k(Sekil.torna([[0.0281, 0.0695], [0.0290, 0.0700], [0.0290, 0.0716], [0.0301, 0.0722]], 40), uz, PIRINC, [1, 0.35, 0.4, 0]);
        y.k(Sekil.torna([[0.0262, 0.0900], [0.0180, 0.0925], [0.0090, 0.0940], [0, 0.0945]], 32), uz, CAM, [0.92, 0.05, 0, 0]);
        y.k(Sekil.kutu(0.0480, 0.0430, 0.0400, 0.0085), yr(s * 0.0370, 0, -0.0010), DERI, [0, 0.78, 0, 0]); y.k(Sekil.kutu(0.0455, 0.0400, 0.0035, 0.0012), yr(s * 0.0365, 0, 0.0205), MAT, [0.4, 0.42, 0.45, 0]);
        y.k(Sekil.torna([[0.0125, 0.018], [0.0150, 0.022], [0.0150, 0.034], [0.0142, 0.035], [0.0142, 0.040]], 32), go, MAT, [0.4, 0.42, 0.45, 0]); y.k(Sekil.torna([[0.0155, 0.039], [0.0178, 0.041], [0.0182, 0.050], [0.0174, 0.056], [0.0150, 0.057], [0.0128, 0.052], [0.0120, 0.046]], 36), go, [0.012, 0.012, 0.012], [0, 0.85, 0, 0]); y.k(Sekil.torna([[0.0121, 0.0465], [0.0060, 0.0480], [0, 0.0483]], 24), go, CAM, [0.9, 0.05, 0, 0]);
        y.k(Sekil.boru([[s * 0.058, 0.012, 0.006], [s * 0.066, 0.010, 0.012], [s * 0.071, -0.010, 0.030], [s * 0.064, -0.046, 0.044], [s * 0.040, -0.078, 0.046], [0, -0.090, 0.046]], 0.0042, { adim: 40, seg: 8, yassi: [1, 0.28] }), null, [0.16, 0.070, 0.028], [0, 0.6, 0.3, 0]); y.k(Sekil.halka(0.0050, 0.0010, 16, 6), yr(s * 0.0610, 0.012, 0.004, 0, 0, PI / 2), KROM, [1, 0.25, 0.3, 0]);
      }
      y.k(Sekil.silindir(0.0070, 0.0070, 0.0620, 20, 0.0010), yr(0, 0.0030, 0.0360, -PI / 2), MAT, [0.4, 0.4, 0.4, 0]); y.k(Sekil.torna([[0, 0.012], [0.0105, 0.012], [0.0112, 0.013], [0.0112, 0.027], [0.0105, 0.028], [0, 0.028]], 40, { bicim: t => 1 + 0.045 * Math.sign(Math.sin(t * 20)) }), yr(0, 0.0050, 0, PI / 2), [0.02, 0.02, 0.02], [0, 0.7, 0, 0]); for (const z of [-0.012, 0.030]) y.k(Sekil.kutu(0.0420, 0.0070, 0.0110, 0.0018), yr(0, 0.0035, z), MAT, [0.4, 0.42, 0.4, 0]);
      y.k(Sekil.uzat([[-0.012, -0.003], [0.012, -0.003], [0.012, 0.003], [-0.012, 0.003]], 0.0004, 0), yr(-0.0365, 0.0110, 0.0225), [1, 1, 1], [0, 0.5, 0, 0], (a, b) => uvE('durbun', a / 0.024 + 0.5, b / 0.006 + 0.5)); return y.bitir();
    },
    kamera() {      // anında baskı yapan fotoğraf makinesi (bakış yönü -z, fotoğraf üstten çıkar)
      const y = yeniY(), KREM = [0.70, 0.66, 0.56], KOYU = [0.030, 0.030, 0.032]; y.k(Sekil.kutu(0.1180, 0.0800, 0.0480, 0.0090), yr(0, -0.004, 0.006), KREM, [0, 0.42, 0.30, 0]); y.k(Sekil.kutu(0.1190, 0.0180, 0.0490, 0.0040), yr(0, 0.0390, 0.006), KOYU, [0, 0.55, 0.3, 0]); y.k(Sekil.kutu(0.1100, 0.0700, 0.0060, 0.0020), yr(0, -0.005, 0.0305), KOYU, [0, 0.62, 0.35, 0]);
      const ob = yr(0, -0.006, 0, -PI / 2); y.k(Sekil.torna([[0.0340, 0.016], [0.0340, 0.024], [0.0325, 0.026], [0.0290, 0.026], [0.0290, 0.036], [0.0275, 0.038], [0.0200, 0.038], [0.0150, 0.030]], 44), ob, KOYU, [0.2, 0.42, 0.3, 0]); y.k(Sekil.torna([[0.0220, 0.0382], [0.0212, 0.0388], [0.0205, 0.0382]], 40), ob, KROM, [1, 0.2, 0.2, 0]); y.k(Sekil.torna([[0.0155, 0.0305], [0.0080, 0.0330], [0, 0.0338]], 28), ob, [0.10, 0.12, 0.34], [0.92, 0.05, 0, 0]);
      y.k(Sekil.kutu(0.0330, 0.0200, 0.0040, 0.0020), yr(0.0350, 0.0300, -0.0190), [0.86, 0.88, 0.90], [0.3, 0.12, 0, 0]); y.k(Sekil.kutu(0.0360, 0.0230, 0.0030, 0.0016), yr(0.0350, 0.0300, -0.0180), KOYU, [0.3, 0.4, 0.2, 0]); y.k(Sekil.kutu(0.0140, 0.0110, 0.0500, 0.0016), yr(-0.0300, 0.0535, 0.0060), KOYU, [0, 0.5, 0.3, 0]); y.k(Sekil.kutu(0.0100, 0.0075, 0.0010, 0.0003), yr(-0.0300, 0.0535, 0.0314), [0.06, 0.08, 0.10], [0.8, 0.06, 0, 0]);
      y.k(Sekil.silindir(0.0078, 0.0082, 0.0060, 22, 0.0014), yr(0.0440, 0.0470, 0.0060), [0.58, 0.030, 0.020], [0, 0.28, 0.1, 0]); y.k(Sekil.kutu(0.0720, 0.0016, 0.0060, 0.0005), yr(0.0060, 0.0485, 0.0130), [0.004, 0.004, 0.004], [0, 0.9, 0, 0]); y.k(Sekil.kutu(0.1184, 0.0050, 0.0484, 0.0010), yr(0, -0.0300, 0.006), [0.55, 0.045, 0.028], [0, 0.4, 0.2, 0]);
      y.k(Sekil.silindir(0.0088, 0.0088, 0.0030, 20, 0.0008), yr(-0.0380, 0.0060, 0.0332, PI / 2), [0.05, 0.05, 0.052], [0, 0.5, 0, 0]); y.k(Sekil.kure(0.0021, 10, 8), yr(0.0420, 0.0220, 0.0332), [1.0, 0.45, 0.06], [0, 0.2, 0, 0.7]); y.k(Sekil.uzat([[-0.016, -0.008], [0.016, -0.008], [0.016, 0.008], [-0.016, 0.008]], 0.0004, 0), yr(0.0240, -0.0240, 0.0337), [1, 1, 1], [0, 0.5, 0, 0], (a, b) => uvE('kam', a / 0.032 + 0.5, b / 0.016 + 0.5));
      y.k(Sekil.boru([[-0.0600, 0.020, 0.006], [-0.0690, 0.010, 0.008], [-0.0740, -0.030, 0.012], [-0.0680, -0.085, 0.020], [-0.0600, -0.110, 0.022]], 0.0040, { adim: 26, seg: 8, yassi: [1, 0.35] }), null, [0.03, 0.03, 0.03], [0, 0.7, 0, 0]); return y.bitir();
    },
    foto() {      // kameradan çıkan kart (henüz belirmemiş)
      const y = yeniY(); y.k(Sekil.kutu(0.0700, 0.0840, 0.0009, 0.0002), yr(0, 0, 0), [0.86, 0.85, 0.81], [0, 0.55, 0, 0]); for (const s of [1, -1]) y.k(Sekil.kutu(0.0600, 0.0580, 0.0004, 0.0001), yr(0, 0.0070, s * 0.0005), s > 0 ? [0.62, 0.61, 0.57] : [0.05, 0.065, 0.06], [0, 0.18, 0, 0]); return y.bitir();
    },
    hesap() {      // hesap makinesi: sayı yazarken elde tutulur (yüzü +z, üstü +y)
      const y = yeniY(), G0 = [0.040, 0.048, 0.062]; y.k(Sekil.kutu(0.0700, 0.1240, 0.0100, 0.0036), null, G0, [0, 0.5, 0.3, 0]); y.k(Sekil.kutu(0.0610, 0.0250, 0.0012, 0.0005), yr(0, 0.0455, 0.0052), SIYAH, [0, 0.25, 0, 0]); y.k(Sekil.kutu(0.0560, 0.0190, 0.0006, 0.0001), yr(0, 0.0455, 0.0058), [1, 1, 1], [0, 0.22, 0, -1]); y.k(Sekil.kutu(0.0280, 0.0060, 0.0008, 0.0003), yr(0.0150, 0.0275, 0.0052), [0.045, 0.022, 0.018], [0.4, 0.12, 0, 0]);
      for (let i = 0; i < 20; i++) { const a = i % 4, b = i / 4 | 0; y.k(Sekil.kutu(0.0122, 0.0112, 0.0034, 0.0012), yr(-0.0231 + a * 0.0154, 0.0140 - b * 0.0158, 0.0058), [1, 1, 1], [0, 0.42, 0.12, 0], (p, q) => uvE('tus', (a + 0.5 + kis(p / 0.0125, -0.45, 0.45)) / 4, 1 - (b + 0.5 - kis(q / 0.0115, -0.45, 0.45)) / 5)); } return y.bitir();
    },
  };
  // ---- Kapan: taban ve iki çene ayrı (kapanırken döner); yerde duran hâli tek örgü ----
  const PAS = (x, y, z) => { const n = Sekil.fbm(x * 26 + 3, y * 26, z * 26, 3); return n > 0.55 ? [0.20, 0.115, 0.065] : [0.15, 0.145, 0.14]; }, DEMIR = [0.85, 0.46, 0.9, 0];
  function kapanTaban(y, m = new T.Matrix4()) {
    const k = (g, a) => y.k(g, m.clone().multiply(a || new T.Matrix4()), PAS, DEMIR); k(Sekil.kutu(0.500, 0.0070, 0.0300, 0.0020), yr(0, 0.0060, 0)); k(Sekil.kutu(0.0260, 0.0070, 0.300, 0.0020), yr(0, 0.0090, 0)); y.k(Sekil.torna([[0, 0.0275], [0.0740, 0.0275], [0.0760, 0.0290], [0.0740, 0.0315], [0.0580, 0.0322], [0.0560, 0.0300], [0, 0.0300]], 32), m, (a, b, c) => { const q = PAS(a, b, c); return q.map(v => v * 1.5); }, [0.85, 0.40, 0.7, 0]); k(Sekil.silindir(0.0090, 0.0110, 0.0220, 12), yr(0, 0.0080, 0)); k(Sekil.kutu(0.0140, 0.0060, 0.1700, 0.0015), yr(0.0200, 0.0330, 0.0850, 0.05));
    for (const s of [-1, 1]) { k(Sekil.boru([[s * 0.230, 0.014, 0.020], [s * 0.300, 0.040, 0.012], [s * 0.365, 0.046, 0], [s * 0.390, 0.030, 0], [s * 0.365, 0.012, 0], [s * 0.300, 0.010, 0.008], [s * 0.230, 0.008, -0.020]], 0.0170, { adim: 36, seg: 8, yassi: [1, 0.20], ust: [0, 1, 0] })); k(Sekil.halka(0.0290, 0.0060, 22, 8), yr(s * 0.238, 0.030, 0)); k(Sekil.kutu(0.0110, 0.0620, 0.0320, 0.0020), yr(s * 0.2500, 0.0330, 0)); k(Sekil.silindir(0.0050, 0.0050, 0.0300, 10, 0.001), yr(s * 0.2650 - 0.015, 0.0480, 0, 0, 0, -PI / 2)); }
    for (let i = 0; i < 7; i++) k(Sekil.halka(0.0105, 0.0026, 14, 6), yr(0.402 + i * 0.0165, 0.006, 0.004 * Math.sin(i * 2), i % 2 ? PI / 2 : 0.15, 0, 0));
  }
  function kapanCene(y, yon, m = new T.Matrix4()) {      // menteşe ekseni x (y = 0.048); açıkken yere yatık, dişler yukarı
    const k = (g, a) => y.k(g, m.clone().multiply(a || new T.Matrix4()), PAS, DEMIR), P = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI; P.push([-Math.cos(a) * 0.242, 0, yon * Math.sin(a) ** 0.85 * 0.236]); } k(Sekil.boru(P, 0.0115, { adim: 44, seg: 8, yassi: [0.75, 1], ust: [0, 1, 0] }));
    for (let i = 0; i < 9; i++) { const a = (i + 0.5 + (yon > 0 ? 0 : 0.42)) / 9.5 * PI, x = -Math.cos(a) * 0.240, z = yon * Math.sin(a) ** 0.85 * 0.234; y.k(Sekil.torna([[0.0135, 0], [0.0120, 0.008], [0.0062, 0.036], [0, 0.056]], 4, { keskin: 20 }), m.clone().multiply(yr(x, 0.004, z, 0, Math.atan2(x, z) + PI / 4, 0, [1, 1, 0.6])), (p, q, r, lx, ly) => { const c = PAS(p, q, r), u = kis(ly / 0.05, 0, 1); return c.map(v => v + (0.34 - v) * u * u); }, [0.9, 0.36, 0.45, 0]); }
  }
  const MENTESE = 0.048, ACIKLIK = 0.17;
  MODEL.tuzak = () => { const y = yeniY(); kapanTaban(y); for (const s of [-1, 1]) kapanCene(y, s, yr(0, MENTESE, 0, s * ACIKLIK)); return y.bitir(); };      // çeneler yere değecek kadar açık
  MODEL.kapanTaban = () => { const y = yeniY(); kapanTaban(y); return y.bitir(); }; MODEL.kapanA = () => { const y = yeniY(); kapanCene(y, -1); return y.bitir(); }; MODEL.kapanB = () => { const y = yeniY(); kapanCene(y, 1); return y.bitir(); };
  const geoDepo = {}; const esyaGeo = ad => geoDepo[ad] ||= MODEL[ad]();
  // Havada ve yerdeki eşya, elde tutulandan biraz iridir: eskisi gibi uzaktan seçilsin
  const IRI = { sis: 1.55, flas: 1.6, sersem: 1.6, yavas: 1.7, dikkat: 1.95 };
  function esyaYap(ad, olcek = 1) { const m = new T.Mesh(esyaGeo(ad), esyaMat()); m.scale.setScalar(olcek); m.castShadow = m.receiveShadow = true; return m; }

  // ---- Fırlatılanlar: yeri motor söyler; dönüş, yuvarlanma ve yatış burada ----
  const atilan = new Map(), _y = new T.Vector3(0, 1, 0), _v = new T.Vector3(), _w = new T.Vector3();
  function atilanYap(id, tur) { if (!hazir) return; atilanSil(id); if (!IRI[tur]) tur = 'sis'; const m = esyaYap(tur, IRI[tur]); m.quaternion.setFromEuler(new T.Euler(rn(1), rs(6.28), rn(1))); m.visible = false; ana.add(m); atilan.set(id, { m, tur, t: null, eks: new T.Vector3(1, 0, 0) }); }
  function atilanKonum(id, x, y, z, t) {
    const a = atilan.get(id); if (!a) return; const p = a.m.position; if (a.t === null) { a.t = t; p.set(x, y, z); a.m.visible = true; return; } const dt = kis(t - a.t, 0, 0.1); if (dt <= 0) { p.set(x, y, z); return; } a.t = t;
    _v.set(x - p.x, y - p.y, z - p.z).divideScalar(dt); p.set(x, y, z); const h = Math.hypot(_v.x, _v.z), yy = yer(x, y + 0.1, z), yerde = y - yy < 0.17 && Math.abs(_v.y) < 1.2;
    if (h > 0.15) a.eks.set(_v.z / h, 0, -_v.x / h); const s = yerde ? h / 0.055 : 7 + h * 0.35; if (s > 0.05) { _q.setFromAxisAngle(a.eks, Math.min(s, 26) * dt); a.m.quaternion.premultiply(_q); }
    const R = a.tur === 'dikkat' ? 0.1 : 0.055; if (yerde) {      // yere yat: kutu yan döner, saat ayaklarının üstüne kalkar
      p.y = y - 0.12 + R; _w.copy(_y).applyQuaternion(a.m.quaternion); if (a.tur === 'dikkat') _v.copy(_y); else { _v.set(_w.x, 0, _w.z); if (_v.lengthSq() < 0.02) _v.set(a.eks.x, 0, a.eks.z); _v.normalize(); } _q.setFromUnitVectors(_w, _v); _r.identity().slerp(_q, 1 - Math.exp(-dt * 11)); a.m.quaternion.premultiply(_r);
    }
  }
  function atilanSil(id) { const a = atilan.get(id); if (a) { ana.remove(a.m); atilan.delete(id); } }

  // ---- Kapanlar ----
  const tuzak = new Map(), kapanan = []; let halkaG = null, halkaM = null;
  function tuzakYap(id, x, y, z, benim) {
    if (!hazir) return; const e = tuzak.get(id); if (e) ana.remove(e); const g = new T.Group(); g.position.set(x, y, z); const m = esyaYap('tuzak'); m.rotation.y = (x * 7.3 + z * 3.1) % 6.28; m.position.y = 0.004; g.add(m);
    if (benim) { halkaG ||= new T.RingGeometry(0.33, 0.39, 48).rotateX(-PI / 2); halkaM ||= new T.MeshBasicMaterial({ color: new T.Color(0.05, 1.0, 0.24), transparent: true, opacity: 0.7, depthWrite: false, fog: true }); const h = new T.Mesh(halkaG, halkaM); h.position.y = 0.022; g.add(h); } ana.add(g); tuzak.set(id, g);
  }
  function tuzakSil(id, sessiz) {
    const g = tuzak.get(id); if (!g) return; tuzak.delete(id); ana.remove(g); if (sessiz) return; const p = g.position, k = new T.Group(), a = esyaYap('kapanA'), b = esyaYap('kapanB'); k.position.copy(p); k.rotation.y = g.children[0].rotation.y; k.add(esyaYap('kapanTaban')); a.position.y = b.position.y = MENTESE; k.add(a, b); ana.add(k); kapanan.push({ k, a, b, t: 0 });
    const ac = !iceride(p.x, p.y, p.z); for (let i = 0; i < 16 * PC(); i++) { const f = rs(6.28); ekle(TOZ, p.x + Math.cos(f) * 0.2, p.y + 0.05, p.z + Math.sin(f) * 0.2, Math.cos(f) * rs(1.8, 0.6), rs(0.9, 0.2), Math.sin(f) * rs(1.8, 0.6), { renk: ac ? [0.42, 0.36, 0.28] : [0.55, 0.53, 0.50], a: 0.34, b0: 0.12, b1: rs(0.8, 0.45), omur: rs(1.5, 0.8), dir: 3.2, g: 0.015, acik: ac }); }
    for (let i = 0; i < 14; i++) { const f = rs(6.28); ekle(KIVILCIM, p.x + rn(0.1), p.y + 0.24, p.z + rn(0.1), Math.cos(f) * rs(2.6, 0.6), rs(2.8, 0.4), Math.sin(f) * rs(2.6, 0.6), { renk: [6, 3.4, 1.3], b0: 0.006, omur: rs(0.5, 0.2), dir: 0.8, g: 1, uz: 0.02, acik: ac }); }
  }
  function kapanYurut(dt) {
    for (let i = kapanan.length - 1; i >= 0; i--) { const q = kapanan[i]; q.t += dt; const u = Math.min(1, q.t / 0.075), s = u * u, tit = Math.exp(-q.t * 9) * Math.sin(q.t * 95) * 0.05 * (q.t > 0.075 ? 1 : 0), ac = ACIKLIK + (-1.52 - ACIKLIK) * s + tit; q.a.rotation.x = -ac; q.b.rotation.x = ac; q.k.position.y += 0; const z = kis((q.t - 3.6) / 0.4, 0, 1); q.k.scale.setScalar(Math.max(0.001, 1 - z * z)); if (q.t > 4) { ana.remove(q.k); kapanan.splice(i, 1); } }
  }

  // ================= 9) Balçık gölü =================
  const BR = 15, BS = 56; let balU = null, balM = null; const golDepo = [];
  function balcikMat() {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, envMapIntensity: 1.25 }), u = m.userData.u = { zDuz: U.zDuz, zGurE: O().zGurultu, zSaat: O().zZaman, zGol: { value: new T.Vector4(0, 1, 0, 0) } };      // cephe yarıçapı, sönme, tohum
    m.onBeforeCompile = s => {
      Gorsel.ortakEkle(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aVar; varying vec3 vGol;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGol = vec3( position.xz, aVar );');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
uniform sampler2D zGurE; uniform float zSaat; uniform vec3 zDuz; uniform vec4 zGol; varying vec3 vGol; float zKa, zKb;
float kalin( vec2 p ) { float r = length( p ), n = texture2D( zGurE, p * 0.095 + zGol.z ).r, m = texture2D( zGurE, p * 0.33 - zGol.z + zSaat * 0.0025 ).g, s = ( zGol.x - r ) + ( n - 0.5 ) * 0.85 * smoothstep( 0.2, 1.2, zGol.x ) + ( m - 0.5 ) * 0.30 - ( 1.0 - zGol.y ) * 1.1; return s; }
float kabart( vec2 p ) { float s = kalin( p ), k = clamp( s / 0.30, 0.0, 1.0 ), h = sqrt( k * ( 2.0 - k ) ) * 0.020, n = texture2D( zGurE, p * 0.21 + vec2( zSaat * 0.004, zGol.z ) ).b, m = texture2D( zGurE, p * 0.62 - vec2( 0.0, zSaat * 0.006 ) ).r; return h + ( n - 0.5 ) * 0.045 * k + ( m - 0.5 ) * 0.012 * k; }
float hs( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
// kabarcıklar: şişer, parlar, patlar. dönüş: xy eğim, z örtme, w kenar parlaklığı
vec4 kabar( vec2 p, float ol, float hz ) { vec2 g = p / ol, i = floor( g ), c = vec2( hs( i + 3.1 ), hs( i + 7.7 ) ) * 0.5 + 0.25; float t = zSaat * hz * ( 0.6 + 0.8 * hs( i + 1.3 ) ) + hs( i ) * 9.0, tur = floor( t ), y = fract( t ); if ( hs( i + tur * 0.37 ) < 0.42 ) return vec4( 0.0 ); float R = ol * ( 0.10 + 0.15 * hs( i + 11.0 ) ) * smoothstep( 0.0, 0.75, y ); vec2 d = p - ( i + c ) * ol; float r = length( d ) / max( R, 1e-4 ); if ( y > 0.94 ) { float hr = ( y - 0.94 ) / 0.06, q = exp( - pow( ( r - 1.0 - hr * 0.7 ) / 0.20, 2.0 ) ) * ( 1.0 - hr ); return vec4( - d / max( length( d ), 1e-4 ) * q * 0.6, 0.0, q * 0.5 ); } if ( r > 1.0 ) return vec4( 0.0 ); return vec4( d / max( R, 1e-4 ) * 1.5 * r, 1.0, smoothstep( 0.72, 0.97, r ) ); }`)
        .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
	{
		vec2 p = vGol.xy; zKa = kalin( p ); if ( zKa < 0.0 || vGol.z < 0.5 ) discard; float e = 0.014, h0 = kabart( p ); vec2 eg = vec2( kabart( p + vec2( e, 0.0 ) ) - h0, kabart( p + vec2( 0.0, e ) ) - h0 ) / e; vec4 k1 = kabar( p, 0.46, 0.22 ), k2 = kabar( p * 1.0 + 5.3, 0.17, 0.31 ); float ic = smoothstep( 0.10, 0.40, zKa ); k1 *= ic; k2 *= ic;
		normal = normalize( normal - ( viewMatrix * vec4( eg.x - k1.x - k2.x * 0.8, 0.0, eg.y - k1.y - k2.y * 0.8, 0.0 ) ).xyz ); float ka = smoothstep( 0.0, 0.34, zKa ), kb = max( k1.z, k2.z ), kp = max( k1.w, k2.w );
		vec3 ince = vec3( 0.120, 0.375, 0.045 ), derin = vec3( 0.026, 0.165, 0.016 ); float dm = texture2D( zGurE, p * 0.16 + zGol.z * 1.7 + zSaat * 0.003 ).g; diffuseColor.rgb = mix( ince, derin, clamp( ka * 0.75 + ( dm - 0.5 ) * 0.9, 0.0, 1.0 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.27, 0.56, 0.15 ), kb * 0.30 + kp * 0.45 ); diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), diffuseColor.rgb, 0.70 + 0.30 * zDuz.z ) * zDuz.z;
		diffuseColor.a = smoothstep( 0.0, 0.045, zKa ) * mix( 0.70, 0.94, ka ) * smoothstep( 0.0, 0.35, zGol.y ); roughnessFactor = 0.055 + 0.10 * dm * ( 1.0 - ka );
	}`);
    }; return m;
  }
  function golAl() { let g = golDepo.find(q => !q.kul); if (!g) { const N = 1 + BR * BS, ge = new T.BufferGeometry(), I = []; ge.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); ge.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * 3), 3)); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(N * 2), 2)); ge.setAttribute('aVar', new T.BufferAttribute(new Float32Array(N), 1)); for (let j = 0; j < BS; j++) { const j2 = (j + 1) % BS; I.push(0, 1 + j2, 1 + j); for (let i = 0; i < BR - 1; i++) { const a = 1 + i * BS + j, b = 1 + i * BS + j2; I.push(a, b, a + BS, b, b + BS, a + BS); } } ge.setIndex(I); const m = new T.Mesh(ge, balcikMat()); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; m.renderOrder = 1; ana.add(m); golDepo.push(g = { m, kul: false }); } g.kul = true; g.m.visible = true; return g; }
  function golSer(m, x, y, z, R) {      // yüzeyi zemine ser (basamak, eşik)
    const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, A1 = m.geometry.attributes.aVar, y0 = yer(x, y + 0.5, z); m.position.set(x, y0, z); m.rotation.y = 0;
    const koy = (i, a, b) => { const h = Okul.zeminY(x + a, z + b, y + 0.5), v = h > y0 - 0.9 && h < y0 + 0.7; P.setXYZ(i, a, (v ? h - y0 : 0) + 0.012, b); N.setXYZ(i, 0, 1, 0); A1.setX(i, v ? 1 : 0); }; koy(0, 0, 0); for (let i = 0; i < BR; i++) for (let j = 0; j < BS; j++) { const r = R * 1.12 * (i + 1) / BR, a = j / BS * PI * 2; koy(1 + i * BS + j, Math.cos(a) * r, Math.sin(a) * r); } P.needsUpdate = N.needsUpdate = A1.needsUpdate = true;
  }

  // ================= 10) Buz: donan oyuncuyu saran kalıp =================
  const buzlar = new Map(); let buzG = null, buzM = null;
  function buzGeo() {
    if (buzG) return buzG; const r = Sekil.rastgele(77), D = []; for (let i = 0; i < 64; i++) { const u = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - u * u) || 0.01, n = [Math.cos(a) * s, u * 0.75, Math.sin(a) * s], L = Math.hypot(...n); n.forEach((_, k) => { n[k] /= L; }); D.push([n, Math.abs(n[0]) * 0.36 + Math.abs(n[1]) * 0.90 + Math.abs(n[2]) * 0.36 + 0.055 - 0.10 * Math.hypot(n[0], n[2]) * Math.abs(n[0] * n[2]) * 2 + r() * 0.045]); }
    const g = new T.BoxGeometry(2, 2, 2, 16, 30, 16).toNonIndexed(), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const y0 = v.y; v.set(v.x, v.y * 2.4, v.z).normalize(); let t = 9; for (const [n, d] of D) { const c = v.x * n[0] + v.y * n[1] + v.z * n[2]; if (c > 0.02) t = Math.min(t, d / c); } v.multiplyScalar(t); v.y = Math.max(-0.97, v.y); const al = 1 + 0.16 * yum(-0.45, -0.97, v.y); p.setXYZ(i, v.x * al, v.y, v.z * al); void y0; } g.computeVertexNormals();
    const y = new Sekil.Yapi(); y.ekle(g, yr(0, 0.97, 0), [1, 1, 1]); for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + r() * 0.3, d = 0.36 + r() * 0.16, h = 0.10 + r() * 0.26; y.ekle(Sekil.torna([[0.030 + r() * 0.035, 0], [0.026 + r() * 0.02, h * 0.45], [0, h]], 5, { keskin: 10 }), yr(Math.sin(a) * d, -0.01, Math.cos(a) * d, 0.55 * Math.cos(a), 0, -0.55 * Math.sin(a)), [1, 1, 1]); } return buzG = y.bitir();
  }
  function buzMat() {
    if (buzM) return buzM; const m = buzM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1.5 }), gu = O().zGurultu; m.userData.golge = false;
    m.onBeforeCompile = s => { Gorsel.ortakEkle(s); s.uniforms.zGurE = gu; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb, vObN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvOb = position; vObN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D zGurE; varying vec3 vOb, vObN;').replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
	{
		vec3 zw = pow( abs( normalize( vObN ) ), vec3( 3.0 ) ); zw /= zw.x + zw.y + zw.z; vec4 a = texture2D( zGurE, vOb.yz * 0.55 ) * zw.x + texture2D( zGurE, vOb.xz * 0.55 + 0.3 ) * zw.y + texture2D( zGurE, vOb.xy * 0.55 + 0.6 ) * zw.z, b = texture2D( zGurE, vOb.yz * 2.6 + 0.2 ) * zw.x + texture2D( zGurE, vOb.xz * 2.6 ) * zw.y + texture2D( zGurE, vOb.xy * 2.6 + 0.5 ) * zw.z;
		normal = normalize( normal + ( vec3( a.g, a.b, b.r ) - 0.5 ) * 0.34 ); float f = pow( 1.0 - abs( dot( normal, normalize( vViewPosition ) ) ), 2.2 ), alin = smoothstep( 1.32, 1.46, vOb.y ) * smoothstep( 1.90, 1.80, vOb.y ), ca = smoothstep( 0.020, 0.004, abs( a.r - 0.5 + ( b.g - 0.5 ) * 0.14 ) ) * smoothstep( 0.45, 0.60, a.b ), kar = smoothstep( 0.52, 0.86, b.b * 0.55 + a.g * 0.40 + ( 0.55 - vOb.y ) * 0.42 ), ki = smoothstep( 0.72, 0.80, b.r ) * 0.35;
		diffuseColor.rgb = mix( vec3( 0.34, 0.62, 0.76 ), vec3( 0.86, 0.93, 0.97 ), clamp( kar + ca * 0.8 + f * 0.35, 0.0, 1.0 ) ); float al = 0.24 + 0.62 * f + kar * 0.42 + ca * 0.45 + ki * 0.3; al = mix( al, min( al, 0.22 + 0.45 * f ), alin ); diffuseColor.a = clamp( al, 0.0, 0.92 ); roughnessFactor = mix( 0.05, 0.55, kar );
	}`); }; return m;
  }
  // Donan oyuncu: her kare Efekt.buz(id, {x,y,z,yaw,egik}); çözülünce Efekt.buz(id, null) → kalıp kırılır
  function buz(id, p) {
    if (!hazir) return; let b = buzlar.get(id); if (!p) { if (b) { buzlar.delete(id); ana.remove(b.m); buzKir(b.m.position.x, b.m.position.y, b.m.position.z, b.m.scale.y); } return; }
    if (!b) { const m = new T.Mesh(buzGeo(), buzMat()); m.castShadow = false; m.receiveShadow = true; m.renderOrder = 3; ana.add(m); buzlar.set(id, b = { m, t: 0 }); const ac = !iceride(p.x, p.y, p.z); for (let i = 0; i < 20 * PC(); i++) { const a = rs(6.28); ekle(DUMAN, p.x + Math.cos(a) * 0.4, p.y + rs(1.6, 0.1), p.z + Math.sin(a) * 0.4, Math.cos(a) * rs(0.7, 0.2), rs(0.1, -0.35), Math.sin(a) * rs(0.7, 0.2), { renk: [0.80, 0.90, 0.96], a: 0.30, b0: 0.15, b1: rs(0.9, 0.5), omur: rs(1.6, 0.8), dir: 2, acik: ac }); } }
    b.m.position.set(p.x, p.y, p.z); b.m.rotation.y = PI / 2 - (p.yaw || 0); b.eg = p.egik ? 0.72 : 1;
  }
  function buzKir(x, y, z, boy = 1) {
    const ac = !iceride(x, y, z); kirBuz.at(x, y + 0.95 * boy, z, 80, { renk: [0.70, 0.86, 0.95], boy: 0.042, hiz: 1.7, sac: 0.34, sacY: 0.85 * boy, disa: true, omur: 3.2, ny: 0.3 });
    for (let i = 0; i < 26 * PC(); i++) { const a = rs(6.28); ekle(DUMAN, x + Math.cos(a) * 0.3, y + rs(1.7, 0.1) * boy, z + Math.sin(a) * 0.3, Math.cos(a) * rs(1.3, 0.3), rs(0.5, -0.3), Math.sin(a) * rs(1.3, 0.3), { renk: [0.82, 0.91, 0.97], a: 0.34, b0: 0.18, b1: rs(1.0, 0.6), omur: rs(1.4, 0.7), dir: 2.6, g: 0.01, acik: ac }); } for (let i = 0; i < 24 * PC(); i++) { const a = rs(6.28); ekle(PARILTI, x + Math.cos(a) * rs(0.7), y + rs(1.7, 0.1) * boy, z + Math.sin(a) * rs(0.7), Math.cos(a) * rs(1), rs(0.8), Math.sin(a) * rs(1), { renk: [0.7, 0.95, 1.2], a: 0.9, b0: rs(0.05, 0.02), omur: rs(1.1, 0.4), dir: 1.5, g: 0.12, acik: ac }); }
  }

  // ================= 11) Etkiler: başla ve her kare yürüt =================
  const etkiler = [];
  const ac3 = e => !iceride(e.x, e.y, e.z);
  function basla(e, t) {
    if (!hazir) return; simdi = t; const E = { ...e, bas: t, bit: t + (e.sure || 1), tur: e.tur, ac: ac3(e) }, { x, y, z, ac } = E; let y0 = yer(x, y + 0.3, z); if (y - y0 > 3) y0 = y - 0.12;
    if (E.tur === 'sis') {
      E.r = e.r || 4.6; E.p = TOPAK;
      E.v = sisler.find(m => m.userData.bos) || null; if (E.v) { E.v.userData.bos = false; const g = U.zGunesD.value, u = E.v.material.uniforms, gun = Okul.isinKes(x, y + 1.6, z, x + g.x * 40, y + 1.6 + g.y * 40, z + g.z * 40, true) >= 0.999; u.zYon.value.copy(g).multiplyScalar(gun ? 1 : 0).add(_v.set(0, gun ? 0.35 : 1, 0)).normalize(); u.zAcik.value = ac ? 1 : 0; u.zP.value.z = rs(17); }
      E.m = esyaYap('sis', IRI.sis); E.m.position.set(x, y0 + 0.048, z); E.m.rotation.set(0, rs(6.28), PI / 2); ana.add(E.m); for (let i = 0; i < 10; i++) { const a = rs(6.28); ekle(KIVILCIM, x, y0 + 0.1, z, Math.cos(a) * rs(2, 0.4), rs(3, 1), Math.sin(a) * rs(2, 0.4), { renk: [6, 3, 1], b0: 0.007, omur: rs(0.6, 0.2), dir: 0.8, g: 1, uz: 0.02, acik: ac }); }
    } else if (E.tur === 'flas') {
      cakma(x, y + 0.35, z, 1, 0.985, 0.95, 260, 0.55, 11, 2.6); ekle(PATLAK, x, y + 0.3, z, 0, 0, 0, { renk: [3.2, 3.1, 2.9], b0: 3.2, b1: 4.6, omur: 0.30 }); ekle(PARILTI, x, y + 0.3, z, 0, 0, 0, { renk: [16, 15.5, 14.5], b0: 6, b1: 7, omur: 0.6, dir: 0 }); E.par = say - 1;
      for (let i = 0; i < 46 * PC(); i++) { const a = rs(6.28), u = rs(1, -0.15), h = rs(9, 2.5); ekle(KIVILCIM, x, y + 0.25, z, Math.cos(a) * h * (1 - u * 0.5), u * h * 0.8, Math.sin(a) * h * (1 - u * 0.5), { renk: [9, 8.2, 6.6], b0: rs(0.012, 0.005), omur: rs(1.1, 0.35), dir: 2.2, g: 0.9, uz: 0.016, acik: ac }); }
      for (let i = 0; i < 26 * PC(); i++) { const a = rs(6.28), h = rs(1.6, 0.3); ekle(PARILTI, x + Math.cos(a) * h, y + rs(1.7, 0.1), z + Math.sin(a) * h, Math.cos(a) * rs(0.5), rs(0.5, 0.05), Math.sin(a) * rs(0.5), { renk: [2.4, 1.9, 1.1], b0: rs(0.045, 0.018), omur: rs(2.2, 0.9), dir: 0.9, g: 0.01, ruz: 0.5, acik: ac }); }
      for (let i = 0; i < 12 * PC(); i++) { const a = rs(6.28); ekle(DUMAN, x, y + 0.15, z, Math.cos(a) * rs(2.4, 0.8), rs(1.4, 0.2), Math.sin(a) * rs(2.4, 0.8), { renk: [0.62, 0.61, 0.60], a: 0.30, b0: 0.3, b1: rs(1.6, 0.9), omur: rs(2.4, 1.2), dir: 2.6, g: -0.01, ruz: 0.5, acik: ac }); }
    } else if (E.tur === 'foto') {
      cakma(x, y, z, 1, 0.98, 0.94, 34, 0.22, 8, 2); ekle(PARILTI, x, y, z, 0, 0, 0, { renk: [13, 12.6, 12], b0: 1.6, omur: 0.25, dir: 0 }); ekle(PATLAK, x, y, z, 0, 0, 0, { renk: [2, 1.95, 1.9], b0: 0.8, b1: 1.1, omur: 0.14 });
    } else if (E.tur === 'sersem') {
      cakma(x, y + 0.5, z, 0.45, 0.62, 1, 85, 0.7, 9, 1.3, 0.7); ekle(PATLAK, x, y + 0.3, z, 0, 0, 0, { renk: [0.9, 1.3, 2.8], b0: 1.3, b1: 2.0, omur: 0.18 }); dalga(x, y0, z, { r0: 0.2, r1: 5.4, sure: 0.62, en: 0.30, renk: [0.40, 0.62, 1.5], a: 1.5, puruz: 1, boy: 2.6, us: 1.7 }); dalga(x, y0, z, { r0: 0.1, r1: 4.6, sure: 0.75, en: 0.16, renk: [1.4, 1.05, 0.30], a: 0.6, puruz: 0.4, boy: 1.4, gec: 0.07 });
      for (let i = 0; i < 18; i++) { const a = Math.random() * PI * 2; ekle(YILDIZ, x, y + 0.5, z, Math.cos(a) * 4, 2 + Math.random() * 3, Math.sin(a) * 4, { renk: [1.5, 1.0, 0.24], b0: 0.24, b1: 0.20, omur: 1.25, dir: 0.05, g: 0.61, dh: rn(7), acik: ac }); }
      for (let i = 0; i < 30 * PC(); i++) { const a = rs(6.28), h = rs(6, 1.5); ekle(KIVILCIM, x, y + 0.2, z, Math.cos(a) * h, rs(4, 0.5), Math.sin(a) * h, { renk: [2.2, 3.6, 8], b0: rs(0.010, 0.005), omur: rs(0.7, 0.25), dir: 1.6, g: 0.9, uz: 0.018, acik: ac }); } for (let i = 0; i < 9 * PC(); i++) { const a = rs(6.28); ekle(DUMAN, x, y0 + 0.1, z, Math.cos(a) * rs(3, 1), rs(0.5, 0.1), Math.sin(a) * rs(3, 1), { renk: [0.55, 0.56, 0.60], a: 0.24, b0: 0.25, b1: rs(1.3, 0.8), omur: rs(1.5, 0.8), dir: 2.6, acik: ac }); } E.ark = new Float32Array(6 * 10 * 3); E.arkT = 0;
    } else if (E.tur === 'yavas') {
      E.r = e.r || 4.2; E.g = golAl(); golSer(E.g.m, x, y, z, E.r); E.g.m.material.userData.u.zGol.value.set(0, 1, rs(9), 0); E.b = []; for (let i = 0; i < 13; i++) { const a = rs(6.28), h = rs(3.4, 1.2); E.b.push({ x, y: y0 + 0.12, z, vx: Math.cos(a) * h, vy: rs(4.2, 2), vz: Math.sin(a) * h, ax: x + Math.cos(a) * 0.15, az: z + Math.sin(a) * 0.15, r: rs(0.085, 0.035), kop: rs(0.75, 0.3), y0: yer(x + Math.cos(a) * h * 0.5, y + 0.4, z + Math.sin(a) * h * 0.5), t: Math.random() }); }
      for (let i = 0; i < 60 * PC(); i++) { const a = rs(6.28), h = rs(4.5, 0.6); ekle(DAMLA, x, y + 0.1, z, Math.cos(a) * h, rs(4.4, 1), Math.sin(a) * h, { renk: [0.075, 0.33, 0.034], a: 0.95, b0: rs(0.055, 0.014), omur: 2, dir: 0.4, g: 1.1, uz: 0.03, acik: ac }); } kir.at(x, y + 0.1, z, 14, { renk: [0.55, 0.70, 0.62], boy: 0.016, hiz: 2.6, yassi: 0.25, omur: 9 });
    } else if (E.tur === 'dikkat') {
      E.m = esyaYap('dikkat', IRI.dikkat); E.y0 = y0; E.m.position.set(x, y0 + 0.13, z); E.yon = rs(6.28); E.m.rotation.y = E.yon; ana.add(E.m); E.son = -1;
    } else if (E.tur === 'eleme') eleme(E, y0);
    etkiler.push(E);
  }
  // Eleme: oyuncu defter yapraklarına ve tebeşir tozuna dönüşüp dağılır (kan yok)
  function eleme(E, y0) {
    const { x, z, ac } = E, r = E.renk ? R3(E.renk) : [1, 0.86, 0.55]; E.sure = 1.4; E.bit = E.bas + 1.4; cakma(x, y0 + 1.1, z, r[0], r[1], r[2], 10, 0.5, 5, 2); dalga(x, y0, z, { r0: 0.15, r1: 1.7, sure: 0.7, en: 0.16, renk: [r[0] * 0.9, r[1] * 0.9, r[2] * 0.9], a: 0.5, boy: 0.5 });
    for (let i = 0; i < 34; i++) { const a = rs(6.28), h = rs(1.7, 0.15), d = rs(0.28); ekle(KAGIT, x + Math.cos(a) * d, y0 + h, z + Math.sin(a) * d, Math.cos(a) * rs(1.9, 0.5), rs(2.4, 0.5), Math.sin(a) * rs(1.9, 0.5), { renk: [0.83, 0.82, 0.77], b0: rs(0.17, 0.08), omur: rs(4.2, 2.4), dir: 2.1, g: 0.30, ruz: 0.7, dh: rn(5), acik: ac }); }
    for (let i = 0; i < 44 * PC(); i++) { const a = rs(6.28), h = rs(1.8, 0.05), d = rs(0.34); ekle(TOZ, x + Math.cos(a) * d, y0 + h, z + Math.sin(a) * d, Math.cos(a) * rs(0.9, 0.1), rs(0.55, -0.1), Math.sin(a) * rs(0.9, 0.1), { renk: [0.90, 0.89, 0.86], a: 0.42, b0: 0.20, b1: rs(1.0, 0.5), omur: rs(1.9, 0.8), dir: 2.0, g: 0.008, ruz: 0.5, acik: ac }); }
    for (let i = 0; i < 40 * PC(); i++) { const a = rs(6.28), d = rs(0.36, 0.05); ekle(PARILTI, x + Math.cos(a) * d, y0 + rs(1.8, 0.05), z + Math.sin(a) * d, Math.cos(a) * rs(0.5), rs(1.5, 0.3), Math.sin(a) * rs(0.5), { renk: [r[0] * 2.6, r[1] * 2.6, r[2] * 2.6], b0: rs(0.055, 0.02), omur: rs(1.7, 0.6), dir: 1.1, acik: ac }); }
  }
  function etkiYurut(dt) {
    let pn = 0; const per = U.zPerK.value;
    for (let i = etkiler.length - 1; i >= 0; i--) {
      const E = etkiler[i], k = Math.max(0, simdi - E.bas), kalan = E.bit - simdi, { x, y, z } = E; if (kalan <= 0) { etkiBitir(E); etkiler.splice(i, 1); continue; }
      if (E.tur === 'sis') {
        const bu = Math.max(0.02, Math.min(1, k / 1.2)), sol = Math.min(1, kalan / 2.5), o = E.r / 4.6; if (pn < 4) per[pn++].set(x, y + 1.3 * bu, z, sol > 0.35 ? 3.9 * o * bu : 0);
        if (E.v && !dusuk()) { const u = E.v.material.uniforms; E.v.visible = true; u.zM.value.set(x, y, z, bu * o); u.zP.value.x = -Math.log(1 - 0.86 * sol) / 1.966 / bu; u.zP.value.y = (1 - sol) * 0.30; u.zP.value.w = k; }
        else { if (E.v) E.v.visible = false; for (let j = 0; j < 34; j++) { const p = E.p[j]; gecici(SISP, x + p[0] * bu * o + Math.sin(simdi * 0.3 + j) * 0.2, y + p[1] * (0.4 + bu * 0.6), z + p[2] * bu * o, 0, 0, 0, 0.80, 0.805, 0.82, 0.95 * sol, p[3] * bu * o, p[4] * 6 + simdi * 0.05 * (j % 2 ? 1 : -1), k * 0.6, p[4], 0, E.ac); } }
        if (k < 11.5 && Math.random() < dt * 14 * PC()) ekle(DUMAN, x, y + 0.02, z, rn(0.5), rs(1.6, 0.6), rn(0.5), { renk: [0.80, 0.80, 0.82], a: 0.5, b0: 0.1, b1: 1.1, omur: 1.2, dir: 1.8, acik: E.ac });
      } else if (E.tur === 'yavas') {
        const u = E.g.m.material.userData.u.zGol.value; u.x = E.r * (1 - (1 - Math.min(1, k / 0.6)) ** 1.6); u.y = Math.min(1, kalan / 1.5);
        for (const b of E.b) { if (b.bit) continue; b.vy -= 12 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < b.y0 + 0.02 && b.vy < 0) { b.bit = true; for (let j = 0; j < 4; j++) ekle(DAMLA, b.x, b.y0 + 0.04, b.z, rn(0.8), rs(1.4, 0.4), rn(0.8), { renk: [0.075, 0.33, 0.034], a: 0.95, b0: rs(0.035, 0.012), omur: 1, dir: 0.4, g: 1.1, uz: 0.02, acik: E.ac }); continue; }
          gecici(DAMLA, b.x, b.y, b.z, b.vx, b.vy, b.vz, 0.068, 0.30, 0.030, 0.96, b.r * 1.6, 0, 0.5, b.t, 0.016, E.ac); if (k < b.kop) gecici(TEL, b.ax, yer(b.ax, y + 0.3, b.az) + 0.02, b.az, b.x - b.ax, b.y - b.y0, b.z - b.az, 0.075, 0.34, 0.036, 0.92, Math.max(0.006, 0.036 * (1 - k / b.kop)), 0, k, b.t, 1, E.ac); }
      } else if (E.tur === 'dikkat') {
        const s = Math.sin(simdi * 60), h = Math.abs(Math.sin(simdi * 30)); E.m.rotation.set(0, E.yon + Math.sin(simdi * 47) * 0.05, s * 0.15); E.m.position.set(x, E.y0 + 0.13 + h * 0.04, z); const n = Math.floor(k * 1.5); if (n !== E.son) { E.son = n; dalga(x, E.y0, z, { r0: 0.35, r1: 4.9, sure: 0.95, en: 0.10, renk: [1.15, 0.20, 0.12], a: 0.42, boy: 0.7, us: 1.15 }); }
      } else if (E.tur === 'sersem') {
        if (k < 0.62) { E.arkT -= dt; if (E.arkT <= 0) { E.arkT = 0.042; for (let j = 0; j < 6; j++) arkUret(E, j < 4 ? rs(3.4, 1.2) : rs(1.2, 0.5), j < 4, j); } const g = (1 - k / 0.62) ** 0.7 * rs(1.1, 0.7); const A = E.ark; for (let a = 0; a < 6; a++) for (let j = 0; j < 9; j++) { const p = (a * 10 + j) * 3; gecici(SIMSEK, A[p], A[p + 1], A[p + 2], A[p + 3] - A[p], A[p + 4] - A[p + 1], A[p + 5] - A[p + 2], 0.75, 1.25, 4.2, g, (j < 3 ? 0.13 : 0.085), 0, 0, 0.5, 1.02, E.ac); } }
      }
      if (E.m) E.m.updateMatrixWorld();
    }
    for (; pn < 4; pn++) per[pn].w = 0;
  }
  function arkUret(E, R, yere, no) {      // kırık çizgi: iki uç arası sapmalı
    const a = rs(6.28), A = E.ark, n = 9, x1 = E.x + Math.cos(a) * R, z1 = E.z + Math.sin(a) * R, y0 = E.y + 0.12, y1 = yere ? yer(x1, E.y + 0.4, z1) + 0.02 : E.y + rs(1.5, 0.5); let sx = 0, sy = 0, sz = 0; for (let i = 0; i <= n; i++) { const t = i / n, g = Math.sin(t * PI); sx += rn(0.16) * R / 2.4; sy += rn(0.13); sz += rn(0.16) * R / 2.4; const j = (no * 10 + i) * 3; A[j] = E.x + (x1 - E.x) * t + sx * g; A[j + 1] = Math.max(E.y - 0.05, y0 + (y1 - y0) * t + (yere ? 0.45 * g : 0) + sy * g); A[j + 2] = E.z + (z1 - E.z) * t + sz * g; }
  }
  function etkiBitir(E) { if (E.v) { E.v.visible = false; E.v.userData.bos = true; } if (E.m) ana.remove(E.m); if (E.g) { E.g.kul = false; E.g.m.visible = false; } }

  // ---- Küçük şeyler: ayak tozu, basit toz ----
  // Bahçede adım: yalnız görünen oyuncu için çağrılır, iz bırakmaz (iz yer belli ederdi)
  function adimTozu(x, y, z, kos) {
    if (!hazir || iceride(x, y, z)) return; const yol = (Math.abs(x) < 26.3 && z > -14 && z < 13) || (x > -15 && x < 16 && z >= 13), n = Math.round((kos ? 5 : 2) * PC()); for (let i = 0; i < n; i++) { const a = rs(6.28); ekle(TOZ, x + rn(0.1), y + 0.03, z + rn(0.1), Math.cos(a) * rs(0.6, 0.1), rs(0.35, 0.05), Math.sin(a) * rs(0.6, 0.1), { renk: yol ? [0.46, 0.44, 0.41] : [0.42, 0.36, 0.25], a: kos ? 0.20 : 0.11, b0: 0.07, b1: rs(0.42, 0.22), omur: rs(1.0, 0.5), dir: 2.8, g: 0.01, ruz: 0.8 }); }
    if (!yol && kos) for (let i = 0; i < 3 * PC(); i++) ekle(KIYMIK, x + rn(0.1), y + 0.05, z + rn(0.1), rn(0.9), rs(1.5, 0.5), rn(0.9), { renk: [0.13, 0.25, 0.05], b0: rs(0.05, 0.025), omur: rs(1.6, 0.8), dir: 2.4, g: 0.6, ruz: 0.5, dh: rn(12) });
  }
  function toz(x, y, z, n = 8, guc = 1) { if (!hazir) return; const ac = !iceride(x, y, z); for (let i = 0; i < n * PC(); i++) { const a = rs(6.28); ekle(TOZ, x, y + 0.04, z, Math.cos(a) * rs(1.2, 0.3) * guc, rs(0.6, 0.1) * guc, Math.sin(a) * rs(1.2, 0.3) * guc, { renk: ac ? [0.44, 0.38, 0.28] : [0.56, 0.54, 0.51], a: 0.26, b0: 0.1, b1: rs(0.7, 0.35) * guc, omur: rs(1.4, 0.7), dir: 3, g: 0.012, ruz: 0.6, acik: ac }); } }

  // ================= 12) Kuruluş ve her kare =================
  let isinG = null;
  function kur(scene) {
    if (hazir) return; ana = scene; ek = Gorsel.ekSahne || (Gorsel.ekSahne = new T.Scene()); ek.matrixWorldAutoUpdate = true; if (!O().zGurultu.value && typeof Doku !== 'undefined') Doku.gurultuKur?.(); const kod = isikKod();
    tanecikKur(kod); sisKur(kod); dalgaKur(kod); huzmeTozuKur(kod); isikKur(); kir = new Kirinti(90, new T.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 })); kirBuz = new Kirinti(150, new T.MeshStandardMaterial({ roughness: 0.08, metalness: 0, transparent: true, opacity: 0.62, envMapIntensity: 1.6 }), true);
    // ilk karelerde bütün gölgelendiriciler derlensin (ilk bombada takılma olmasın)
    isinG = new T.Group(); isinG.position.y = -60; for (const m of [new T.Mesh(esyaGeo('sis'), esyaMat()), new T.Mesh(buzGeo(), buzMat())]) { m.frustumCulled = false; m.receiveShadow = true; isinG.add(m); } const g = golAl(); golSer(g.m, 0, -60, 0, 0.1); g.m.position.y = -60; isinma = 3; ana.add(isinG); for (const m of sisler) { m.material.uniforms.zM.value.set(0, -90, 0, 0.001); } if (sisler[0]) sisler[0].visible = true; hazir = true;
  }
  function ortamYaz(kam) {
    const g = Gorsel.golgeUzak, i = Gorsel.gunesIsik, R = Gorsel.ORT; U.zGunesD.value.copy(Gorsel.gunes); if (i) U.zGunesR.value.copy(i.color).multiplyScalar(i.intensity); U.zCevreR.value.copy(R.sisRenk).multiplyScalar(0.92); U.zDuz.value.copy(dusuk() ? DUZ : BIR);
    U.tGolge.value = g ? g.harita : null; U.zGolgeVar.value = g ? 1 : 0; if (g) U.zGolgeM.value.copy(g.matris); U.zSisE.value = R.sis; U.zSisR.value.copy(R.sisRenk); U.zSisGR.value.copy(R.sisGunes); const h = Gorsel.KARE.ekran.value.y || innerHeight; zPik.value = 2 * Math.tan((kam.fov || 60) * PI / 360) / h;
  }
  function guncelle(dt, kam, t) {
    if (!hazir) return; dt = Math.min(dt || 0, 0.1); saat += dt; simdi = t ?? simdi + dt; kam.updateMatrixWorld(); kamP.setFromMatrixPosition(kam.matrixWorld); kam.matrixWorldInverse.copy(kam.matrixWorld).invert(); ruzgarGuncelle(dt); ortamYaz(kam);
    if (isinma > 0 && --isinma === 0) { ana.remove(isinG); golDepo[0].kul = false; golDepo[0].m.visible = false; sisler.forEach(m => { if (m.userData.bos) m.visible = false; }); }
    for (const b of buzlar.values()) { b.t += dt; const u = 1 - (1 - Math.min(1, b.t / 0.16)) ** 3; b.m.scale.set(0.8 + 0.2 * u, (0.35 + 0.65 * u) * (b.eg || 1), 0.8 + 0.2 * u); }
    etkiYurut(dt); kapanYurut(dt); tanecikYurut(dt); tanecikYaz(kam); dalgaYurut(dt); kir.yurut(dt); kirBuz.yurut(dt); isikYurut(dt);
  }
  function temizle() {
    if (!hazir) return; etkiler.forEach(etkiBitir); etkiler.length = 0; for (const id of [...atilan.keys()]) atilanSil(id); for (const id of [...tuzak.keys()]) tuzakSil(id, true); kapanan.forEach(q => ana.remove(q.k)); kapanan.length = 0; for (const b of buzlar.values()) ana.remove(b.m); buzlar.clear(); say = gn = 0; dalgalar.length = 0; kir.temizle(); kirBuz.temizle(); cak.forEach(c => { c.t = 9; }); U.zPerK.value.forEach(v => { v.w = 0; });
  }

  return { get sahne() { return ana; }, kur, guncelle, temizle, basla, atilanYap, atilanKonum, atilanSil, tuzakYap, tuzakSil, buz, buzKir, adimTozu, toz, cakma, esyaGeo, esyaMat, zRakam, ruzgar, IRI, get sayi() { return say; }, get etkiler() { return etkiler; }, _sinama: { DUZ, zA, zB, zBas, zV, sisler, zPer: U.zPerK, get ek() { return ek; } } };
})();
