// Поток экрана загрузки: название, полоса хода и снежок на прозрачном холсте, под ним знак студии и видео (load.js).
let gl, C, W = 1, H = 1, B, hudKey = '', drawn = -1, fps = 30, t0 = 0, last = 0, mx = 0, my = 0, tx = 0, ty = 0, sent = false;
const tex = {}, HH = 200; let HW = 1600;             // ширина полосы хода: на экране стоя она уже, чтобы подписи не сжимались
// имя, подпись на дорожке, что происходит, до какой доли, сколько секунд обычно длится
const S = [
  ['street', 'Улица', 'Раскатываем асфальт', .08, 2], ['hotels', 'Отели', 'Строим отели на Оушен-драйв', .2, 2.4], ['walls', 'Граффити', 'Рисуем граффити в переулке', .3, 2.6],
  ['people', 'Жители', 'Жители выходят на улицу', .45, 5], ['walk', 'Прохожие', 'Прохожие расходятся по делам', .6, 4], ['neon', 'Неон', 'Зажигаем неон', .76, 3], ['snow', 'Снег', 'Ждём снега', 1, 5],
];
let cur = 0, inAt = 0, sub = 0, p = 0, over = 0, full = false, snowAt = 0, told = 0, gustAt = 0, gustOff = 0, asked = false;
let titleAt = 0, fire = false;        // название - с первым кадром полёта, снежок в камеру - по слову load.js
let town, townAt = 0, goal = 0, from = 0;       // телефон: пройденная по времени доля загрузки и доля, до которой дойдёт идущий сейчас кусок; from - где полоса стояла к началу стройки

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 R,M; uniform float t,lit,cap,ball,melt,pr,gust,vis; uniform vec4 on; uniform sampler2D T,HU;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float fb(vec2 p){ const mat2 m=mat2(1.68,1.26,-1.26,1.68); vec2 a=m*p+7., b=m*a+3.; return ns(p)*.5+ns(a)*.28+ns(b)*.22; }
void main(){
  vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R; float as=R.x/R.y; vec2 p=vec2((s.x-.5)*as,s.y-.5);
  // цвет уже умножен на прозрачность; начинаем с мягкой тени сверху и снизу, чтобы надписи читались и на дне, и на ночи
  float hk=max(R.x/1600.,.6*R.y/900.), hw=R.x/hk;
  float a=vis*max(.2*smoothstep(.12,-.44,p.y),.5*smoothstep(.2,.46,p.y)); vec3 c=vec3(.04,.045,.055)*a;
  // снежный порыв закрывает город, под ним полёт сменяется финалом; надписи остаются сверху
  if(gust>0.){ vec2 w=mat2(.94,-.34,.34,.94)*p; float n=fb(w*vec2(1.1,3.4)+vec2(-t*4.5,t*.6))*.62+fb(w*vec2(3.,11.)+vec2(-t*13.,0.))*.38, e=1.08-gust*1.3, f=smoothstep(e,e+.3,n);
    c=mix(c,mix(vec3(.7,.8,.94),vec3(.96,.98,1.),n),f); a=mix(a,1.,f); }
  if(ball<1.){
  // название
  float f=0.;
  if(vis>0.){ vec3 c0=c; float a0=a;
  float tw=min(.84,as*.6); vec2 tu=vec2(p.x/tw+.5+M.x*.012,(p.y+.485)/(tw*.5)+M.y*.012);
  vec3 ice=vec3(.62,.93,1.), pk=vec3(1.,.16,.5);
  float li=tu.x<.468?(tu.x<.272?on.x:on.y):(tu.x<.665?on.z:on.w);
  vec2 oc=vec2(li,smoothstep(lit+.01,lit-.03,tu.x))*(1.-.05*sin(t*31.)*sin(t*7.3));
  vec4 k=textureLod(T,tu,0.), g3=textureLod(T,tu,2.6), g5=textureLod(T,tu,4.6), g6=textureLod(T,tu,6.2);
  float bk=max(g3.r,g3.g), dk=1.-.6*clamp(g5.r+g5.g,0.,1.)-.36*bk; c*=dk; a=1.-(1.-a)*dk;
  c+=(ice*(g3.r*.55+g5.r*.6)*oc.x+pk*(g3.g*.75+g5.g*.75)*oc.y)+(ice*g6.r*.35*dot(on,vec4(.25))+pk*g6.g*.55*min(lit,1.));
  f=k.r*(1.-oc.x)*.55; c=mix(c,vec3(.32,.34,.38),f); a=mix(a,1.,f);
  f=k.g*(1.-oc.y)*.55; c=mix(c,vec3(.36,.2,.26),f); a=mix(a,1.,f);
  f=k.r*oc.x; c=mix(c,vec3(.93,.99,1.),f); a=mix(a,1.,f);
  f=k.g*oc.y; c=mix(c,vec3(1.,.78,.86),f); a=mix(a,1.,f);
  if(cap>0.){ vec2 du=vec2(0.,.034*cap*(.55+.6*ns(vec2(tu.x*60.,1.)))); float cp=max(textureLod(T,tu+du,1.).b,textureLod(T,tu+du*.5,1.).b)*(1.-textureLod(T,tu,.6).b); f=smoothstep(.25,.6,cp); c=mix(c,vec3(.93,.96,1.),f); a=mix(a,1.,f); }
  c=mix(c0,c,vis); a=mix(a0,a,vis); }
  // ход: светящаяся линия, снежок катится по ней и растёт
  if(ball<=0.){
    float fd=vis; vec2 h=vec2(s.x*hw,200.-gl_FragCoord.y/hk);
    float x0=70., x1=hw-70., k=(h.x-x0)/(x1-x0), xp=x0+pr*(x1-x0), r=9.+pr*15.; vec2 e=vec2(max(max(x0-h.x,h.x-x1),0.),h.y-128.); float l0=length(e), l1=length(vec2(max(max(x0-h.x,h.x-xp),0.),e.y));
    f=smoothstep(2.4,.8,l0)*.24*fd; c=mix(c,vec3(1.),f); a=mix(a,1.,f);
    vec3 g=mix(vec3(1.,.69,.29),vec3(1.,.93,.84),smoothstep(0.,.5,k)); g=mix(g,vec3(.56,.86,1.),smoothstep(.5,.85,k)); g=mix(g,vec3(.96,.99,1.),smoothstep(.85,1.,k));
    c+=g*exp(-l1*.16)*.55*fd; f=smoothstep(3.6,1.9,l1)*fd; c=mix(c,g*1.05,f); a=mix(a,1.,f);
    vec4 u=textureLod(HU,vec2(s.x,h.y/200.),0.)*fd*step(0.,h.y); c=c*(1.-u.a)+u.rgb; a=mix(a,1.,u.a);
    vec2 b=(h-vec2(xp,128.-r*.55))/r; float ro=(xp-x0)/14., cr=cos(ro), sr=sin(ro); vec2 b2=mat2(cr,-sr,sr,cr)*b; float lb=length(b)+(ns(b2*2.3+7.)-.5)*.16;
    c+=vec3(.5,.75,1.)*exp(-max(lb-1.,0.)*2.2)*.45*fd;
    vec3 sn=mix(vec3(.60,.72,.88),vec3(1.),clamp(.66-b.y*.5-b.x*.28+(fb(b2*3.5+3.)-.5)*.9,0.,1.)); f=smoothstep(1.+1.2/r,1.-1.2/r,lb)*fd; c=mix(c,sn,f); a=mix(a,1.,f);
  }
  }
  // свечение на светлом видео: прозрачность не меньше цвета
  a=clamp(max(a,max(c.r,max(c.g,c.b))),0.,1.);
  // снежок срывается с дорожки в экран
  if(ball>0.){
    float b=min(ball,1.), e=b*b; vec2 bc=mix(vec2((.484-70./hw)*as,.41),vec2(0.),smoothstep(0.,1.,b)); bc.y-=sin(b*3.1416)*.22; float br=mix(.02,1.25,e*e);
    vec2 d=(p-bc)/br; float l=length(d)+(fb(d*3.+b*4.)-.5)*.2;
    vec3 sn=mix(vec3(.5,.64,.84),vec3(1.),clamp(.6-d.y*.55-d.x*.25+(fb(d*5.+b*6.)-.5)*1.1+(ns(d*34.)-.5)*.35,0.,1.));
    float f=smoothstep(1.,.93,l); c=mix(c,sn,f); a=mix(a,1.,f);
    if(ball>1.){ float f=fb(p*3.2)*.66+fb(p*21.)*.14+length(p*vec2(.55,1.))*-.35+.25; float m=melt*1.15-.12; a=smoothstep(m-.012,m+.05,f); c=mix(vec3(.66,.8,.95),mix(vec3(.88,.93,.98),vec3(1.),fb(p*9.)),smoothstep(m,m+.16,f))*a; }
  }
  o=vec4(c,a);
}`;

const mk = (id, u) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, tex[id]); };
function put(id, src, mip, pre) {
  tex[id] ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex[id]);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
}
// ---------- название: неоновые трубки ----------
function title() {
  const c = new OffscreenCanvas(1600, 800), q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, 1600, 800);
  q.lineCap = q.lineJoin = 'round'; q.globalCompositeOperation = 'lighter';
  const L = [['M130 52Q130 0 68 0Q6 0 6 50Q6 100 68 100Q130 100 130 150Q130 200 68 200Q6 200 6 148', 162], ['M6 200V0L130 200V0', 476], ['M68 0Q6 0 6 58V142Q6 200 68 200Q130 200 130 142V58Q130 0 68 0Z', 790], ['M1.6 -20L50 200L96 0L142 200L190.4 -20', 1104]];
  for (const [d, x] of L) {                                  // каждая буква: контур и жила внутри, x - её левый край
    const b = new OffscreenCanvas(520, 520), g = b.getContext('2d'), P = new Path2D(d); g.translate(70, 60); g.scale(1.8, 1.8); g.lineCap = 'square'; g.lineJoin = 'miter';
    const line = (w, op, col) => { g.globalCompositeOperation = op; g.lineWidth = w; g.strokeStyle = col; g.save(); g.beginPath(); g.rect(-60, -w / 2, 380, 200 + w); g.clip(); g.stroke(P); g.restore(); };   // острые углы срезаны ровно по строке
    line(31, 'source-over', '#f00'); line(24, 'destination-out', '#000'); line(4.2, 'source-over', '#f00'); q.drawImage(b, x - 70, 20);
    line(31, 'source-over', '#00f'); q.drawImage(b, x - 70, 20);
  }
  // «in Miami» одной рукописной линией
  const P = new Path2D(), add = (d, x) => P.addPath(new Path2D(d), new DOMMatrix([1, 0, -.22, 1, x, 0]));
  const i = 'M0 80L14 8L6 66C4 100 28 104 48 80M20 -34L17 -22', a = 'M58 22C40 -4 0 12 0 58C0 106 42 108 60 62L68 8L62 70C60 100 80 104 100 80';
  add(i, 0); add('M-4 80C4 70 10 40 14 8L2 92C10 44 34 4 54 10C68 16 56 44 52 66C48 98 66 104 88 80', 52);
  add('M-34 88C-22 112 4 104 12 70L34 -52L74 62L128 -52L132 70C133 98 150 104 172 84', 236);
  add(i, 408); add(a, 464); add('M-4 80C4 70 10 40 14 8L2 92C10 44 32 4 50 10C62 16 52 50 44 92C52 44 76 4 94 10C108 16 96 44 92 66C88 98 106 104 128 80', 568); add(i, 696);
  q.save(); q.translate(372, 610); q.scale(1.15, 1.15); q.lineWidth = 8.4; q.strokeStyle = '#0f0'; q.stroke(P); q.restore();
  return c;
}

// ---------- дорожка ----------
const F = '"Segoe UI",system-ui,sans-serif', hud = new OffscreenCanvas(HW, HH), q = hud.getContext('2d', { willReadFrequently: true });
const X = k => 70 + k * (HW - 140), LY = 128;
function track(t) {
  const slim = HW < 1000; q.clearRect(0, 0, HW, HH); q.textBaseline = 'alphabetic';
  S.forEach((s, i) => {
    const sx = X(s[3]), ok = p >= s[3] - .002, now = i === cur; q.beginPath(); q.arc(sx, LY, ok ? 6 : 4.5, 0, 7); q.fillStyle = ok ? '#fff' : 'rgba(255,255,255,.45)'; q.fill();
    if (slim && !now) return;                              // на узком экране все подписи рядом не помещаются: видна текущая
    q.font = `${now ? 700 : 500} ${slim ? 25 : 21}px ${F}`; q.textAlign = i === S.length - 1 ? 'right' : 'center'; q.fillStyle = ok || now ? '#fff' : 'rgba(255,255,255,.55)'; q.fillText(s[1], i === S.length - 1 ? sx + 14 : sx, LY + 42);
  });
  const s = S[cur], fresh = Math.min(1, (t - inAt) * 3.5); q.textAlign = 'left'; q.globalAlpha = fresh; q.fillStyle = '#fff'; q.font = `600 ${slim ? 27 : 34}px ${F}`;
  const line1 = p >= 1 ? 'Снег пошёл!' : s[2]; q.fillText(line1, X(0) - 4 - (1 - fresh) * 18, 78);
  q.globalAlpha = 1; q.textAlign = 'right'; q.fillStyle = '#fff'; q.font = `300 ${slim ? 62 : 74}px ${F}`; const T = Math.round(30 * (1 - p)); q.fillText((T ? '+' + T : '0') + '°', X(1) + 8, 84);
}

const ramp = k => k < .8 ? k : 1 - .2 * Math.exp(-(k - .8) / .2);   // ровно, пока кусок идёт в свой срок; затянулся - всё тише, но не встаёт
const at = v => from + (1 - from) * v;       // стройка идёт от того места, где полоса уже стоит
const go = i => { if (i > cur) { cur = i; inAt = now(); sub = 0; } }, now = () => performance.now() / 1000 - t0;
function draw() {
  requestAnimationFrame(draw);
  const t = now(); if (t - drawn < 1 / fps - .005 && !full) return;      // пока игра строится, хватает 30 кадров: видеокарта нужна ей
  drawn = t; const dt = Math.min(.1, t - last); last = t;
  // ход: до следующей отметки плавно, дальше неё - только когда игра о ней сообщит
  if (town === undefined && cur < 3 && t - inAt > S[cur][4] && !over) go(cur + 1);
  const a = cur ? S[cur - 1][3] : 0, b = S[cur][3], creep = Math.max(sub, 1 - Math.exp(-(t - inAt) / S[cur][4] * 1.5)) * .96;
  const aim = over ? 1 : town === undefined ? a + (b - a) * creep : Math.max(p, town + Math.max(0, goal - town) * ramp((t - townAt) / (Math.max(0, goal - town) * 70 + 1))); p += (aim - p) * (1 - Math.exp(-dt * (over ? 14 : 3))); if (over && p > .995) p = 1;
  if (town !== undefined && !over) { p = Math.min(.99, p + dt * .0015); while (cur < S.length - 1 && p >= S[cur][3]) go(cur + 1); }   // не замирает; подпись идёт по полосе
  if (!snowAt && p >= .77) snowAt = t;                                     // на названии растёт снежная шапка
  let ball = 0, melt = 0;
  if (fire && !full) full = t;                                               // игра готова и финал показан: снежок в камеру
  if (full) { ball = Math.max(0, (t - full) / .45); if (ball >= 1) { if (!sent) { sent = true; postMessage('full'); } melt = Math.max(0, (t - full - .55) / .7); if (melt >= 1) { postMessage('bye'); return; } } }
  if (t - told > .1) { told = t; postMessage(p); }
  // порыв: нарос, попросил сменить видео, держится до первого кадра нового, стих
  let gust = 0; if (gustAt) { const g = t - gustAt; if (!gustOff) { gust = Math.min(1, g / .16); if (gust === 1 && !asked) { asked = true; postMessage('swap'); } if (g > 1) gustOff = t; } else if ((gust = 1 - (t - gustOff) / .25) <= 0) gustAt = gust = 0; }
  tx += (mx - tx) * dt * 4; ty += (my - ty) * dt * 4;
  const fl = (s, d) => { const x = t - s; return x < 0 ? 0 : x < d ? (Math.sin(x * 67) * Math.sin(x * 23) > 0 ? 1 : .15) : 1; };
  const V = {
    M: [tx, ty], t: [t], vis: [titleAt ? Math.max(0, Math.min(1, (t - titleAt) / .35)) : 0],
    lit: [titleAt ? Math.max(0, (t - titleAt - .5) / .9) * 1.1 : 0], on: [.05, .2, .35, .5].map(d => titleAt ? fl(titleAt + d, .35) : 0),
    cap: [snowAt ? Math.min(1, (t - snowAt) / 4) : 0], ball: [ball], melt: [melt], pr: [p], gust: [Math.min(1, gust)] };
  if (ball < 1) {
    const fresh = Math.min(1, (t - inAt) * 3.5), key = [cur, Math.round(30 * (1 - p)), fresh, p >= 1, S.filter(s => p >= s[3] - .002).length].join();
    if (key !== hudKey) { hudKey = key; track(t); put('hud', hud, false, true); }
    mk('T', 0); mk('hud', 1);
  }
  gl.viewport(0, 0, W, H); gl.uniform2f(B.u.R, W, H); for (const k in V) if (B.u[k]) gl['uniform' + V[k].length + 'fv'](B.u[k], V[k]); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function init(d) {
  C = d.c; size(d); gl = C.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw Error('webgl2');
  const p = gl.createProgram(), u = {}; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const sh = gl.createShader(k); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
  for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  ['T', 'HU'].forEach((k, i) => u[k] && gl.uniform1i(u[k], i)); B = { p, u };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  put('T', title(), true); t0 = performance.now() / 1000; draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); t0 = performance.now() / 1000; last = inAt = 0; drawn = -1; postMessage('first');
}
function size(d) { W = C.width = Math.round(d.w * d.d); H = C.height = Math.round(d.h * d.d); HW = hud.width = Math.round(W / Math.max(W / 1600, .6 * H / 900)); hudKey = ''; }
onmessage = ({ data: d }) => {
  if (d.k === 'init') init(d);
  else if (d.k === 'size') { if (C) size(d); }
  else if (d.k === 'move') { mx = d.x; my = d.y; }
  else if (d.k === 'gust') { gustAt = now(); gustOff = 0; asked = false; }
  else if (d.k === 'clear') gustOff = now();
  else if (d.k === 'title') titleAt ||= now() + (d.at - Date.now()) / 1000;   // знак ещё на экране, название загорится, когда он погаснет
  else if (d.k === 'ball') fire = true;
  else if (d.n === 'done') { over = 1; cur = S.length - 1; }
  else if (d.n === 'city') { if (town === undefined) { from = p; S.forEach((s, i) => { s[3] = (i + 1) / S.length; }); } if (!(at(d.v) <= town)) { town = at(d.v); townAt = now(); } }
  else if (d.n === 'next') goal = at(d.v);
  else if (town !== undefined) { if (d.n === 'walk') { town = at(.72 + .01 * d.v); goal = at(.73); townAt = now(); } else if (d.n === 'neon') { town = at(.73); goal = at(.99); townAt = now(); } }
  else { const i = S.findIndex(s => s[0] === d.n); go(i); if (i === cur) sub = Math.max(sub, d.v); }
};
