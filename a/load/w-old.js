// Поток экрана загрузки. Одна и та же улица: день, закат, ночь с дождём, снег. Шаги загрузки двигают время суток и снежок на дорожке.
let gl, C, W = 1, H = 1, A, B, fbo, SW = 1, SH = 1, hudKey = '', drawn = -1, fps = 30, t0 = 0, last = 0, mx = 0, my = 0, tx = 0, ty = 0, sent = false;
const tex = {}, HW = 1600, HH = 200;
// имя, подпись на дорожке, что происходит, до какой доли, сколько секунд обычно длится
const S = [
  ['street', 'Улица', 'Раскатываем асфальт', .08, 1.4], ['hotels', 'Отели', 'Строим отели на Оушен-драйв', .2, 1.8], ['walls', 'Граффити', 'Рисуем граффити в переулке', .3, 1.6],
  ['people', 'Жители', 'Жители выходят на улицу', .45, 3], ['walk', 'Прохожие', 'Прохожие расходятся по делам', .6, 4], ['neon', 'Неон', 'Зажигаем неон', .76, 3], ['snow', 'Снег', 'Ждём снега', 1, 5],
];
let cur = 0, inAt = 0, sub = 0, p = 0, over = 0, full = false, scene = 0, swap = -1, sceneAt = 0;

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
const COMMON = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 R,M; uniform float t,w,dA,dB,lit,wet,snow,cap,ball,melt,rain,pr; uniform float sun; uniform vec4 on; uniform vec2 vA,vB,kk; uniform vec3 tint; uniform sampler2D bA,bB,hA,hB,T,HU,SC;
const vec2 I=vec2(1664.,928.);
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float fb(vec2 p){ const mat2 m=mat2(1.68,1.26,-1.26,1.68); vec2 a=m*p+7., b=m*a+3.; return ns(p)*.5+ns(a)*.28+ns(b)*.22; }
// улица: чем ближе к зрителю, тем быстрее плывёт навстречу; дорога бежит сама
vec3 street(sampler2D b,vec2 px,vec2 v,float d,float wt){
  vec2 q=(px-v)/928.; q+=M*.03*max(abs(q.x),abs(q.y));
  float m=max(abs(q.x),q.y>0.?q.y*1.5:-q.y*.55);
  vec2 g=q/(1.05+d*(m+.14));
  vec3 c=textureLod(b,(v+g*928.)/I,0.).rgb;
  float r=g.x/max(g.y,.001), road=smoothstep(.035,.12,g.y)*smoothstep(-2.3,-1.9,r)*smoothstep(.6,.42,r);
  if(road>0.){
    vec3 s=vec3(0.); float a=fract(t*.9),e=fract(a+.5),wa=abs(a*2.-1.);
    for(int i=0;i<5;i++){ float k=float(i)*.03;
      vec2 x=g/(1.+1.5*g.y*(a+k)), y=g/(1.+1.5*g.y*(e+k));
      s+=mix(textureLod(b,(v+x*928.)/I,0.).rgb,textureLod(b,(v+y*928.)/I,0.).rgb,wa); }
    c=mix(c,s/5.*(1.+wt*.55*(ns(vec2(r*40.,g.y*60.-t*5.))-.5)),road);      // мокрый асфальт мерцает, краска на нём не гнётся
  }
  return c;
}
// герой игры: 32 снимка одного круга толчков; k - насколько он ближе к зрителю
vec2 at(float x,float k,float ph){ return vec2(x+sin((t/1.6+ph)*6.2832)*13.*k-M.x*26.,468.+392.*k); }
vec4 cell(sampler2D f,vec2 u,float n){ n=mod(n,32.); return textureLod(f,(vec2(mod(n,8.),floor(n/8.))+u)/vec2(8.,4.),0.); }
vec4 fig(sampler2D f,vec2 px,float x,float k,float ph){
  vec2 u=(px-at(x,k,ph))/(k*vec2(441.,630.))+vec2(.5,.972);
  if(u.x<.004||u.y<.004||u.x>.996||u.y>.996) return vec4(0.);
  return cell(f,u,floor(fract(t/1.6+ph)*32.));
}
// тень: тёмное пятно под каждым коньком, который стоит на земле, и мягкая тень от солнца влево и к зрителю
float shade(sampler2D f,vec2 px,float x,float k,float ph){
  vec2 u=(px-at(x,k,ph))/(k*vec2(441.,630.))+vec2(.5,.972); float n=floor(fract(t/1.6+ph)*32.), h=(u.y-.955)/.2, y=(u.y-.966)/.013, a=0., s=0.;
  for(int i=-3;i<4;i++){ float j=float(i);
    float c=u.x+j*.011; if(abs(y)<3.&&c>0.&&c<1.) a+=cell(f,vec2(c,.945),n).a;
    vec2 g=vec2(u.x+h*1.25+j*(.004+.02*h),.955-h+.012*mod(j,2.)*h); if(h>0.&&g.y>.01&&g.x>0.&&g.x<1.) s+=cell(f,g,n).a; }
  return 1.-(1.-.8*min(1.,a/4.)*exp(-y*y))*(1.-sun*s/7.*smoothstep(0.,.04,h)*(1.-.6*clamp(h,0.,1.)));
}
float flakes(vec2 p,float z,float sp){
  p*=z; p.y-=t*sp; p.x+=sin(t*.6+floor(p.y)*1.7)*.25+t*.12*sp; vec2 i=floor(p),f=fract(p)-.5; float r=h1(i);
  vec2 c=(vec2(h1(i+3.1),h1(i+9.7))-.5)*.6; return smoothstep(.13*r+.03,.02*r,length(f-c))*step(.35,r);
}
`;
const SCENE = COMMON + `void main(){
  vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R; float as=R.x/R.y; vec2 p=vec2((s.x-.5)*as,s.y-.5);
  float zoom=max(1.,as/(I.x/I.y)); vec2 px=(p/zoom)*928.+I*.5; if(as<1.4) px.x-=30.;
  // время суток приходит из глубины улицы
  vec2 q=(px-mix(vA,vB,.5))/928.; float m=max(abs(q.x),abs(q.y)*1.15)+(fb(q*5.+t*.2)-.5)*.16, fr=w*1.35-.12, nw=w<=0.?0.:smoothstep(fr+.05,fr-.05,m);
  vec3 c=nw<1.?street(bA,px,vA,dA,kk.x):vec3(0.); if(nw>0.) c=mix(c,street(bB,px,vB,dB,kk.y),nw);
  float edge=w>0.?exp(-abs(m-fr)*16.)*(1.-w*.5):0.; c+=edge*mix(vec3(1.,.25,.55),vec3(.35,.9,1.),fb(q*4.-t))*.85;
  c=mix(c,c*c*(3.-2.*c),.35);
  c*=1.-.34*smoothstep(.34,-.5,p.y)*(1.-smoothstep(.0,.9,abs(p.x))*.5);
  if(rain>0.){ vec2 r=vec2(p.x*46.+p.y*5.,p.y*2.6-t*3.4); r.y+=h1(vec2(floor(r.x),2.))*9.; float dr=step(.8,h1(floor(r)))*smoothstep(.5,.0,abs(fract(r.x)-.5)*2.4)*smoothstep(0.,.6,fract(r.y)); c+=dr*.13*rain*vec3(.8,.9,1.); }
  if(snow>0.){ float n=flakes(p+M*.02,7.,1.1)*.9+flakes(p+2.,14.,1.3)*.6; c=mix(c,vec3(.97,.985,1.),clamp(n*snow,0.,1.)); }
  o=vec4(c,1.);
}`;
const FS = COMMON + `void main(){
  vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R; float as=R.x/R.y; vec2 p=vec2((s.x-.5)*as,s.y-.5);
  float zoom=max(1.,as/(I.x/I.y)); vec2 px=(p/zoom)*928.+I*.5; if(as<1.4) px.x-=30.;
  vec3 c=ball<1.?textureLod(SC,vec2(s.x,1.-s.y),0.).rgb:vec3(0.);
  if(ball<1.){
  // название
  float tw=min(.84,as*.6); vec2 tu=vec2(p.x/tw+.5+M.x*.012,(p.y+.485)/(tw*.5)+M.y*.012);
  vec3 ice=vec3(.62,.93,1.), pk=vec3(1.,.16,.5);
  float li=tu.x<.5?(tu.x<.29?on.x:on.y):(tu.x<.71?on.z:on.w);
  vec2 oc=vec2(li,smoothstep(lit+.01,lit-.03,tu.x))*(1.-.05*sin(t*31.)*sin(t*7.3));
  vec4 k=textureLod(T,tu,0.), g3=textureLod(T,tu,2.6), g5=textureLod(T,tu,4.6), g6=textureLod(T,tu,6.2);
  float bk=max(g3.r,g3.g); c*=1.-.5*clamp(g5.r+g5.g,0.,1.)-.25*bk;
  c+=(ice*(g3.r*.55+g5.r*.6)*oc.x+pk*(g3.g*.75+g5.g*.75)*oc.y)+(ice*g6.r*.35*dot(on,vec4(.25))+pk*g6.g*.55*min(lit,1.));
  c=mix(c,vec3(.32,.34,.38),k.r*(1.-oc.x)*.55); c=mix(c,vec3(.36,.2,.26),k.g*(1.-oc.y)*.55);
  c=mix(c,vec3(.93,.99,1.),k.r*oc.x); c=mix(c,vec3(1.,.78,.86),k.g*oc.y);
  if(cap>0.){ vec2 du=vec2(0.,.034*cap*(.55+.6*ns(vec2(tu.x*60.,1.)))); float cp=max(textureLod(T,tu+du,1.).b,textureLod(T,tu+du*.5,1.).b)*(1.-textureLod(T,tu,.6).b); c=mix(c,vec3(.93,.96,1.),smoothstep(.25,.6,cp)); }
  // отсвет названия в мокрой дороге: мягкие вертикальные полосы света, без букв
  float gy=(px.y-480.)/928.; if(gy>0.){ float rx=tu.x+(ns(vec2(p.x*9.,gy*14.-t*.8))-.5)*.02; vec4 rr=textureLod(T,vec2(rx,.24),6.)*.6+textureLod(T,vec2(rx,.2),5.)*.4; float rg=textureLod(T,vec2(rx,.8),5.6).g;
    c+=(ice*rr.r*.6*dot(on,vec4(.25))*smoothstep(.5,.12,gy)+pk*rg*1.1*min(lit,1.)*smoothstep(.34,.05,gy))*smoothstep(.0,.1,gy)*wet*(.7+.6*ns(vec2(p.x*34.,gy*9.-t*1.3))); }
  // герои: тень под роликами, свет часа, свет названия по краю
  for(int i=0;i<2;i++){ float x=i==0?965.:752., k=i==0?.67:.78, ph=i==0?.5:0.; c*=1.-(i==0?shade(hB,px,x,k,ph):shade(hA,px,x,k,ph));
    vec4 F=i==0?fig(hB,px,x,k,ph):fig(hA,px,x,k,ph); vec3 fc=F.rgb*tint; fc+=(pk*.5+ice*.5)*smoothstep(.62,.1,(px.y-250.)/670.)*(1.-F.a)*F.a*1.6*wet; c=c*(1.-F.a)+fc; }
  if(snow>0.){ float n=flakes(p+M*.04+5.,4.2,1.)*.85+flakes(p+M*.1+9.,1.9,.95)*.55; c=mix(c,vec3(.97,.985,1.),clamp(n*snow,0.,1.)); }
  c*=1.-.72*smoothstep(.29,.5,p.y); c*=1.-.25*dot(p*vec2(.6,1.),p*vec2(.6,1.))*2.;
  // ход: светящаяся линия, снежок катится по ней и растёт
  if(ball<=0.){
    float hk=max(R.x/1600.,.6*R.y/900.), fd=clamp((t-.15)*3.,0.,1.); vec2 h=vec2(s.x*1600.,200.-gl_FragCoord.y/hk);
    float x0=70., x1=1530., k=(h.x-x0)/(x1-x0), xp=x0+pr*(x1-x0), r=9.+pr*15.; vec2 e=vec2(max(max(x0-h.x,h.x-x1),0.),h.y-128.); float l0=length(e), l1=length(vec2(max(max(x0-h.x,h.x-xp),0.),e.y));
    c=mix(c,vec3(1.),smoothstep(2.4,.8,l0)*.24*fd);
    vec3 g=mix(vec3(1.,.69,.29),vec3(1.,.31,.48),smoothstep(0.,.35,k)); g=mix(g,vec3(.69,.36,1.),smoothstep(.35,.65,k)); g=mix(g,vec3(.31,.85,1.),smoothstep(.65,.85,k)); g=mix(g,vec3(.96,.99,1.),smoothstep(.85,1.,k));
    c+=g*exp(-l1*.16)*.55*fd; c=mix(c,g*1.05,smoothstep(3.6,1.9,l1)*fd);
    vec4 u=textureLod(HU,vec2(s.x,h.y/200.),0.)*fd*step(0.,h.y); c=c*(1.-u.a)+u.rgb;
    vec2 b=(h-vec2(xp,128.-r*.55))/r; float ro=(xp-x0)/14., cr=cos(ro), sr=sin(ro); vec2 b2=mat2(cr,-sr,sr,cr)*b; float lb=length(b)+(ns(b2*2.3+7.)-.5)*.16;
    c+=vec3(.5,.75,1.)*exp(-max(lb-1.,0.)*2.2)*.45*fd;
    vec3 sn=mix(vec3(.60,.72,.88),vec3(1.),clamp(.66-b.y*.5-b.x*.28+(fb(b2*3.5+3.)-.5)*.9,0.,1.)); c=mix(c,sn,smoothstep(1.+1.2/r,1.-1.2/r,lb)*fd);
  }
  }
  // снежок срывается с дорожки в экран
  float al=1.;
  if(ball>0.){
    float b=min(ball,1.), e=b*b; vec2 bc=mix(vec2(.44*as,.41),vec2(0.),smoothstep(0.,1.,b)); bc.y-=sin(b*3.1416)*.22; float br=mix(.02,1.25,e*e);
    vec2 d=(p-bc)/br; float l=length(d)+(fb(d*3.+b*4.)-.5)*.2;
    vec3 sn=mix(vec3(.5,.64,.84),vec3(1.),clamp(.6-d.y*.55-d.x*.25+(fb(d*5.+b*6.)-.5)*1.1+(ns(d*34.)-.5)*.35,0.,1.));
    c=mix(c,sn,smoothstep(1.,.93,l));
    if(ball>1.){ float f=fb(p*3.2)*.66+fb(p*21.)*.14+length(p*vec2(.55,1.))*-.35+.25; float a=melt*1.15-.12; al=smoothstep(a-.012,a+.05,f); c=mix(vec3(.66,.8,.95),mix(vec3(.88,.93,.98),vec3(1.),fb(p*9.)),smoothstep(a,a+.16,f)); }
  }
  o=vec4(c*al,al);
}`;

const mk = (id, u) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, tex[id]); };
function put(id, src, mip, pre) {
  tex[id] ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex[id]);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
}
const pic = async (n, a = 'none') => createImageBitmap(await (await fetch(n)).blob(), { premultiplyAlpha: a });

// ---------- название: неоновые трубки ----------
function title() {
  const c = new OffscreenCanvas(1600, 800), q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, 1600, 800);
  q.lineCap = q.lineJoin = 'round'; q.globalCompositeOperation = 'lighter';
  const L = ['M130 58Q130 0 68 0Q6 0 6 58V142Q6 200 68 200Q130 200 130 142', 'M6 0V200M130 0V200M6 100H130', 'M126 0H6V200H126M6 100H104', 'M126 0H6V200'];
  L.forEach((d, i) => {                                      // каждая буква: контур и жила внутри
    const b = new OffscreenCanvas(420, 520), g = b.getContext('2d'), P = new Path2D(d); g.translate(70, 60); g.scale(1.92, 1.92); g.lineCap = 'square'; g.lineJoin = 'miter';
    const line = (w, op, col) => { g.globalCompositeOperation = op; g.lineWidth = w; g.strokeStyle = col; g.stroke(P); };
    line(31, 'source-over', '#f00'); line(24, 'destination-out', '#000'); line(4.2, 'source-over', '#f00'); q.drawImage(b, 132 + i * 336, 8);
    line(31, 'source-over', '#00f'); q.drawImage(b, 132 + i * 336, 8);
  });
  // «в Майами» одной рукописной линией
  const P = new Path2D(), add = (d, x) => P.addPath(new Path2D(d), new DOMMatrix([1, 0, -.22, 1, x, 0]));
  add('M-6 78C22 60 52 -8 34 -26C16 -38 6 30 8 72C10 104 44 108 52 76C58 48 36 36 18 50', 0);
  add('M-34 88C-22 112 4 104 12 70L34 -52L74 62L128 -52L132 70C133 98 150 104 172 84', 130);
  const a = 'M58 22C40 -4 0 12 0 58C0 106 42 108 60 62L68 8L62 70C60 100 80 104 100 80', i = 'M0 80L14 8L6 66C2 104 34 108 58 56L68 8L60 68C56 102 78 104 98 80', m = 'M-6 90C10 108 18 84 30 10L54 78L92 10L88 68C86 102 106 104 126 80';
  add(a, 316); add(i, 414); add('M20 -34C26 -14 50 -14 58 -34', 414); add(a, 520); add(m, 624); add(i, 750);
  q.save(); q.translate(395, 610); q.scale(1.02, 1.02); q.lineWidth = 9.5; q.strokeStyle = '#0f0'; q.stroke(P); q.restore();
  return c;
}

// ---------- дорожка ----------
const F = '"Segoe UI",system-ui,sans-serif', hud = new OffscreenCanvas(HW, HH), q = hud.getContext('2d', { willReadFrequently: true });
const X = k => 70 + k * (HW - 140), LY = 128;
function track(t) {
  q.clearRect(0, 0, HW, HH); q.textBaseline = 'alphabetic';
  S.forEach((s, i) => {
    const sx = X(s[3]), ok = p >= s[3] - .002, now = i === cur; q.beginPath(); q.arc(sx, LY, ok ? 6 : 4.5, 0, 7); q.fillStyle = ok ? '#fff' : 'rgba(255,255,255,.45)'; q.fill();
    q.font = `${now ? 700 : 500} 21px ${F}`; q.textAlign = i === S.length - 1 ? 'right' : 'center'; q.fillStyle = ok || now ? '#fff' : 'rgba(255,255,255,.55)'; q.fillText(s[1], i === S.length - 1 ? sx + 14 : sx, LY + 42);
  });
  const s = S[cur], fresh = Math.min(1, (t - inAt) * 3.5); q.textAlign = 'left'; q.globalAlpha = fresh; q.fillStyle = '#fff'; q.font = `600 34px ${F}`;
  const line1 = p >= 1 ? 'Снег пошёл!' : s[2]; q.fillText(line1, X(0) - 4 - (1 - fresh) * 18, 78);
  q.globalAlpha = 1; q.textAlign = 'right'; q.fillStyle = '#fff'; q.font = `300 74px ${F}`; const T = Math.round(30 * (1 - p)); q.fillText((T ? '+' + T : '0') + '°', X(1) + 8, 84);
}

const VP = [[1148, 468], [1031, 495], [1098, 400], [985, 440]], WET = [.12, .22, .75, .4], TINT = [[1.12, 1.06, 1], [1.12, .84, .74], [.6, .56, .8], [.8, .86, 1]], ripple = [0, 0, 1, 0], SUN = [.6, .45, 0, .2];
const go = i => { if (i > cur) { cur = i; inAt = now(); sub = 0; } }, now = () => performance.now() / 1000 - t0;
function draw() {
  requestAnimationFrame(draw);
  const t = now(); if (t - drawn < 1 / fps - .005 && !full) return;      // пока игра строится, хватает 30 кадров: видеокарта нужна ей
  drawn = t; const dt = Math.min(.1, t - last); last = t;
  // ход: до следующей отметки плавно, дальше неё - только когда игра о ней сообщит
  if (cur < 3 && t - inAt > S[cur][4] && !over) go(Math.min(cur + 1, 2));
  const a = cur ? S[cur - 1][3] : 0, b = S[cur][3], creep = Math.max(sub, 1 - Math.exp(-(t - inAt) / S[cur][4] * 1.5)) * .96;
  const aim = over ? 1 : a + (b - a) * creep; p += (aim - p) * (1 - Math.exp(-dt * (over ? 14 : 3))); if (over && p > .995) p = 1;
  const want = p < .2 ? 0 : p < .5 ? 1 : p < .77 ? 2 : 3;
  if (swap < 0 && want > scene && tex['b' + (scene + 1)]) { swap = t; }
  let w = swap < 0 ? 0 : (t - swap) / (over ? .8 : 1.5); if (w >= 1) { scene++; sceneAt = swap; swap = -1; w = 0; }
  const n = Math.min(3, scene + 1), dolly = x => .16 + 1.7 * x / (x + 8), mixd = A => A[scene] * (1 - w) + A[n] * w;
  let ball = 0, melt = 0;
  if (over && !full) full = t;                                             // игра готова: снежок летит сразу, ждать красоты нельзя
  if (full) { ball = Math.max(0, (t - full) / .45); if (ball >= 1) { if (!sent) { sent = true; postMessage('full'); } melt = Math.max(0, (t - full - .55) / .7); if (melt >= 1) { postMessage('bye'); return; } } }
  tx += (mx - tx) * dt * 4; ty += (my - ty) * dt * 4;
  const fl = (s, d) => { const x = t - s; return x < 0 ? 0 : x < d ? (Math.sin(x * 67) * Math.sin(x * 23) > 0 ? 1 : .15) : 1; };
  const sn = scene === 3 ? 1 : n === 3 ? w : 0, V = {
    M: [tx, ty], t: [t], w: [w], dA: [dolly(t - sceneAt)], dB: [dolly(swap < 0 ? 0 : t - swap)], lit: [Math.max(0, (t - 1.05) / 1.3) * 1.1], on: [fl(.25, .35), fl(.45, .4), fl(.65, .35), fl(.85, .45)],
    wet: [mixd(WET)], sun: [mixd(SUN)], kk: [ripple[scene], ripple[n]], vA: VP[scene], vB: VP[n], snow: [sn], cap: [scene === 3 ? Math.min(1, (t - sceneAt) / 4) : 0], rain: [mixd([0, 0, 1, 0])], tint: [0, 1, 2].map(i => TINT[scene][i] * (1 - w) + TINT[n][i] * w), ball: [ball], melt: [melt], pr: [p] };
  const pass = (P, to, a, b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, a, b); gl.useProgram(P.p); gl.uniform2f(P.u.R, a, b); for (const k in V) if (P.u[k]) gl['uniform' + V[k].length + 'fv'](P.u[k], V[k]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  if (ball < 1) {
    const fresh = Math.min(1, (t - inAt) * 3.5), key = [cur, Math.round(30 * (1 - p)), fresh, p >= 1, S.filter(s => p >= s[3] - .002).length].join();
    if (key !== hudKey) { hudKey = key; track(t); put('hud', hud, false, true); }
    mk('b' + scene, 0); mk('b' + (tex['b' + n] ? n : scene), 1); mk('h1', 2); mk('h2', 3); mk('T', 4); mk('hud', 5);
    pass(A, fbo, SW, SH); mk('SC', 6);
  }
  pass(B, null, W, H);
}
async function init(d) {
  C = d.c; size(d); gl = C.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw Error('webgl2');
  const load = async i => put('b' + i, await pic(`b${i + 1}.webp`));
  await Promise.all([load(0), ...['h1', 'h2'].map(async k => put(k, await pic(k + '.webp', 'premultiply')))]);
  const NAMES = ['bA', 'bB', 'hA', 'hB', 'T', 'HU', 'SC'], make = fs => {
    const p = gl.createProgram(), u = {}; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(k); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    NAMES.forEach((k, i) => u[k] && gl.uniform1i(u[k], i)); return { p, u };
  };
  A = make(SCENE); B = make(FS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  half();
  put('T', title(), true); t0 = performance.now() / 1000; draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); t0 = performance.now() / 1000; last = inAt = 0; drawn = -1; postMessage('first');
  for (const i of [1, 2, 3]) { await new Promise(r => setTimeout(r, 250)); await load(i); }
}
// улица рисуется в холст поменьше: она и так в движении, а название, фигура и надписи - в полный
function half() {
  SW = Math.round(W * .55); SH = Math.round(H * .55); tex.SC ||= gl.createTexture(); fbo ||= gl.createFramebuffer(); mk('SC', 6); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SW, SH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.SC, 0);
}
function size(d) { W = C.width = Math.round(d.w * d.d); H = C.height = Math.round(d.h * d.d); if (fbo) half(); }
onmessage = ({ data: d }) => {
  if (d.k === 'init') init(d).catch(e => setTimeout(() => { throw e; }));
  else if (d.k === 'size') { if (C) size(d); }
  else if (d.k === 'move') { mx = d.x; my = d.y; }
  else if (d.n === 'done') { over = 1; cur = S.length - 1; }
  else { const i = S.findIndex(s => s[0] === d.n); go(i); if (i === cur) sub = Math.max(sub, d.v); }
};
