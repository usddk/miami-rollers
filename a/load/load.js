// Экран загрузки: название, полосу хода и снежок рисует отдельный поток (w.js), поэтому они не замирают, пока строится город.
// Игра сообщает о шагах через __load(имя, доля); __load('done') - обещание «снежок закрыл экран, можно показывать город».
// Порядок: чёрный экран, на нём возникает и гаснет знак студии (#s из index.html), полёт над городом (fly), снежный порыв, его финал (end), снежок.
// Прежняя заставка - строка body в index.html с s.webp и load-old.js.
(() => {
  const COVER = 2.15; // секунда файла end, к которой снежок закрывает кадр (28,5 с съёмки: дальше кабину фуры режет краем)
  const s = document.getElementById('s'), sign = s.firstElementChild, t0 = performance.now(); let done = () => {}, off = false, live = () => {}; const first = new Promise(ok => { live = ok; });
  globalThis.__load = () => Promise.resolve();
  if (!HTMLCanvasElement.prototype.transferControlToOffscreen) { sign.style.opacity = 1; return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, net = navigator.connection, V = [null, null]; let cur = 0, to = 0, lap = 0, rate = 1, busy = false, w = null;
  // секунды: SIGN - знак возник, два раза по нему пробежал блик, и он погас; полёт перед порывом не меньше FLIGHT; BALL летит снежок (w.js);
  // нет кадра полёта за LATE - картинка; готовую игру финал держит не дольше HOLD; на долгой загрузке последний кадр финала стоит REST, потом новый круг
  const SIGN = 5.6, FLIGHT = 1, BALL = .45, LATE = 9, HOLD = 4, REST = 0, now = () => performance.now() / 1000;
  let seen = 0, got = false, lit = false, begun = false, flew = 0, at = 0, ready = 0, thrown = false, up = false, pic = null, av1 = false;
  // лёжа всем один чёткий файл 1280x720; телефону стоя (узкая сторона меньше 500) - свой
  const film = i => 'a/load/' + ['fly', 'end'][i] + (innerHeight > innerWidth && innerWidth < 500 ? '-v' : '') + (av1 ? '.av1' : '') + '.mp4';
  // игра занимает страницу на несколько секунд разом, поэтому знак, полёт и название пускаем до неё, а дальше они идут без страницы:
  // полёт уже играет под чёрным и проявляется сам, когда знак погас
  const rise = el => { up = true; el.style.opacity = 1; el.style.animation = `on .5s ${Math.max(0, (seen || now()) + SIGN - now())}s backwards`; };
  const still = () => {                                     // картинка вместо полёта
    if (pic || off) return; pic = document.createElement('img'); pic.alt = '';
    pic.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:8;opacity:0' + (calm ? '' : ';transition:transform 12s linear');
    pic.onload = () => { if (flew || !pic) return; pic.offsetWidth; rise(pic); if (!calm) pic.style.transform = 'scale(1.06)'; };
    pic.src = 'a/load/s.webp'; s.after(pic);
  };
  const run = el => el.play().catch(e => { if (e.name === 'NotAllowedError') { drop(); still(); } });
  // полёт лёжа снят кругом: конец сходится с началом, поэтому повторяется сам, без порыва, даже когда страница занята игрой
  const put = (i, src) => { const el = V[i], x = el.currentTime; el.loop = /fly(\.av1)?\.mp4$/.test(src); el.src = src; el.currentTime = x; if (i === cur && begun) run(el); };
  const turn = () => V.forEach((el, i) => { if (el && el.getAttribute('src') !== film(i)) put(i, film(i)); });
  const quit = i => { const el = V[i]; if (!el) return; V[i] = null; el.onerror = null; el.pause(); el.removeAttribute('src'); el.load(); el.remove(); };
  const drop = () => { removeEventListener('resize', turn); quit(0); quit(1); };
  const make = i => {
    const el = V[i] = document.createElement('video');
    for (const a of ['muted', 'playsinline', 'disablepictureinpicture', 'disableremoteplayback']) el.setAttribute(a, '');
    el.muted = true; el.preload = 'auto'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:8;opacity:0';
    // не открылся: сначала тот же кадр в H.264, стоя - кадр лёжа; дальше финала нет, а вместо полёта картинка
    el.onerror = () => { const src = el.getAttribute('src'); if (src.includes('.av1')) put(i, src.replace('.av1', '')); else if (src.includes('-v')) put(i, src.replace('-v', '-m')); else if (i) quit(1); else { drop(); still(); } };
    document.body.append(el); put(i, film(i));
    if (i) el.play().then(() => { if (!cur) el.pause(); }, () => {});   // айфон без пуска финал не подгружает
    return el;
  };
  // полёт пошёл: виден станет, когда погаснет знак
  const show = () => { got = true; const el = V[0]; if (!seen || flew || !el) return; flew = at = Math.max(now(), seen + SIGN); rise(el); };
  const start = () => {
    const el = V[0]; begun = true;
    if (el.requestVideoFrameCallback) el.requestVideoFrameCallback(show); else el.addEventListener('playing', show, { once: true });
    run(el);
  };
  // AV1 только тем, кто раскодирует его видеочастью: процессор в это время строит город, и ролик шёл рывками; остальным H.264
  const pick = async () => {
    const type = 'video/mp4; codecs="av01.0.05M.10"', big = innerWidth >= 500;
    try { const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: type, width: big ? 1280 : 854, height: big ? 720 : 480, bitrate: big ? 800000 : 400000, framerate: 60 } }); return r.supported && r.smooth && r.powerEfficient; }
    catch { return false; }
  };
  // полоса тянет полёт за собой: и при короткой загрузке он успевает к фуре (стоя - к пляжу). Над улицей, где люди близко, почти не ускоряется
  const SEA = 18.5, TRUCK = 29, LAST = .74; let was = 0;
  const gust = i => { busy = true; to = i; w.postMessage({ k: 'gust' }); };
  const hid = () => { const lid = document.getElementById('turn'); return !!lid && !lid.hidden && !lid.classList.contains('off'); };
  // знак появляется, когда картинка раскодирована и слой с ней нарисован: иначе он выскакивает сразу вполовину яркости
  let ripe = false;
  Promise.all([...sign.querySelectorAll('img')].map(i => i.decode())).catch(() => {}).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { ripe = true; })));
  // знак идёт в счёт, когда его видно: не раньше картинки и не под экраном «Разверните телефон»
  // Холст (w.js) и полёт пускаем раньше знака и ждём их первые кадры: их запуск на полсекунды останавливает экран, и знак выскакивал вместо того, чтобы проявиться
  const go = () => {
    if (!asked || hid()) return;
    if (V[0] && !begun && !ready) start();
    if (seen || !lit || !ripe || !(none || got || ready || now() > asked + 2.5)) return;
    seen = now(); sign.style.animation = `z ${SIGN}s both`; sign.classList.add('go'); w.postMessage({ k: 'title', at: Date.now() + SIGN * 1000 });
    if (none) still(); else if (got) show();
  };
  const fly = p => {
    const t = now(); go(); if (!seen) return;
    if (!flew && t - seen >= (V[0] ? LATE : SIGN)) still();
    // игра готова: снежок, но сперва знак своё время и, если полёт уже идёт, порыв и финал до крупной фуры
    if (ready && !thrown && t - seen >= SIGN && (!flew || !(V[1]?.readyState > 2) || (cur && V[1].currentTime >= COVER - BALL) || t - ready > HOLD)) { thrown = true; w.postMessage({ k: 'ball' }); }
    const el = V[cur]; if (!el || !flew || busy || thrown) return; const x = el.currentTime, last = !el.loop && el.duration - x < .3 * el.playbackRate;
    if (cur) { if (!ready && t - at > COVER + REST) gust(0); return; }
    if (el.loop && x + 1 < was) lap++; was = x;
    if (!ready) { const top = touch || x < 3.5 ? 1.25 : el.loop ? 1.6 : 2;   // быстрее телефон не успевает раскодировать
       rate += ((lap ? 1 : Math.max(1, Math.min(top, 1 + (Math.min(1, p / LAST) * (el.loop ? TRUCK : SEA) - x) * .6))) - rate) * .3; el.playbackRate = rate; }
    if (!V[1] && (el.loop || !lap) && (p > .25 || el.readyState > 3)) make(1);
    if (V[1]?.readyState > 2 && (last || (ready ? t - at >= FLIGHT : !el.loop && !lap && p >= LAST))) gust(1); else if (last) gust(0);
  };
  // экран закрыт снегом: под ним начинается финал или новый круг полёта
  const swap = () => {
    const a = V[cur], b = V[to] || a, clear = () => w.postMessage({ k: 'clear' }); busy = false; if (!b) return clear();
    if (b !== a) { b.style.transition = a.style.transition = 'none'; b.style.opacity = 1; a.style.opacity = 0; a.pause(); cur = to; }
    if (!cur) lap++;
    // финал ждёт игру последним кадром: медленный наезд на фуру, чтобы картинка не замерла
    else { b.style.transform = ''; b.offsetWidth; b.style.transformOrigin = '25% 65%'; b.style.transition = 'transform 7s linear'; b.style.transform = 'scale(1.06)'; }
    at = now(); b.currentTime = 0; b.playbackRate = rate = 1; if (b.requestVideoFrameCallback) b.requestVideoFrameCallback(clear); else clear(); run(b);
  };
  s.style.zIndex = 8;                                       // над холстом игры, пока идёт загрузка
  const c = document.createElement('canvas'); c.id = 'load';
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9';
  document.body.append(c);
  w = new Worker('a/load/w.js'); const size = () => ({ w: innerWidth, h: innerHeight, d: Math.min(devicePixelRatio || 1, 1600 / innerWidth, 1.5) });
  const o = c.transferControlToOffscreen(); w.postMessage({ k: 'init', c: o, ...size() }, [o]);
  const rs = () => w.postMessage({ k: 'size', ...size() }), mv = e => w.postMessage({ k: 'move', x: e.clientX / innerWidth - .5, y: e.clientY / innerHeight - .5 });
  addEventListener('resize', rs); addEventListener('mousemove', mv);
  const came = new Set();                                    // кто из жителей уже пришёл
  const po = new PerformanceObserver(l => {
    for (const e of l.getEntries()) { const m = e.name.match(/\/a\/p\/([A-Z]\w+)\.bin/); if (m) came.add(m[1]); }
    if (came.size) w.postMessage({ k: 'step', n: 'people', v: Math.min(1, came.size / 24) });
  });
  po.observe({ type: 'resource', buffered: true });
  const end = () => { if (off) return; off = true; live(); done(); po.disconnect(); removeEventListener('resize', rs); removeEventListener('mousemove', mv); drop(); c.remove(); s.remove(); pic?.remove(); w.terminate(); };
  const cover = () => { drop(); s.style.visibility = 'hidden'; if (pic) pic.style.visibility = 'hidden'; done(); };    // город больше нечем заслонять
  // секунда - на случай вкладки в фоне: кадров она не рисует, а игру держать нельзя
  w.onmessage = e => { if (typeof e.data === 'number') fly(e.data); else if (e.data === 'swap') swap(); else if (e.data === 'first') { lit = true; setTimeout(live, 1000); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(live, 60))); } else if (e.data === 'full') cover(); else if (e.data === 'bye') end(); };
  w.onerror = end;
  const none = calm || net?.saveData || /^(slow-)?2g$/.test(net?.effectiveType);   // полёта нет: после знака картинка. «3g» браузер пишет и быстрой связи, пока качает игру, и помнит до следующего входа
  let asked = 0;                                            // когда страница начала загрузку: на телефоне это после поворота, до того полёт не качаем
  globalThis.__load = (n, v = 0) => {
    if (off) return Promise.resolve();
    // игру пускаем, когда первый живой кадр на экране, знак проявился и полёт под ним уже играет
    if (n === 'first') {
      asked = now(); if (!none) pick().then(ok => { if (off || ready) return; av1 = ok; make(0); addEventListener('resize', turn); });
      return Promise.all([first, (async () => { while (!off && !hid() && (go(), !up || now() < seen + 1.3)) await new Promise(ok => setTimeout(ok, 30)); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 60)))); })()]);
    }
    if (n === 'off') { end(); return Promise.resolve(); }     // игрок начал раньше срока
    w.postMessage({ k: 'step', n, v, at: performance.now() - t0 });
    if (n !== 'done') return Promise.resolve();
    ready = now();
    return new Promise(ok => { done = ok; if (document.hidden) end(); else { setTimeout(cover, 6500); setTimeout(end, 11000); } });
  };
})();
