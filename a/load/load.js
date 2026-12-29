// Экран загрузки: название, полосу хода и снежок рисует отдельный поток (w.js), поэтому они не замирают, пока строится город.
// Игра сообщает о шагах через __load(имя, доля); __load('done') - обещание «снежок закрыл экран, можно показывать город».
// Порядок: чёрный экран, на нём возникает и гаснет знак студии (#s из index.html), полёт над городом по кругу (fly), когда город готов - снежок.
// Прежняя заставка - строка body в index.html с s.webp и load-old.js.
(() => {
  const s = document.getElementById('s'), sign = s.firstElementChild, t0 = performance.now(); let done = () => {}, off = false, live = () => {}; const first = new Promise(ok => { live = ok; });
  globalThis.__load = () => Promise.resolve();
  if (!HTMLCanvasElement.prototype.transferControlToOffscreen) { sign.style.opacity = 1; return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, net = navigator.connection; let vid = null, w = null;
  // секунды: SIGN - знак возник, два раза по нему пробежал блик, и он погас; виденный полёт идёт до снежка не меньше FLIGHT;
  // нет кадра полёта за LATE - картинка. STREET - секунда файла fly, где начинается улица: круг начинается на 6,03, первые 0,7 с зима растворяется в лето
  const SIGN = 5.6, FLIGHT = 2.5, LATE = 9, STREET = 7, now = () => performance.now() / 1000;
  // Маршрут всегда целый (№ 468): от улицы по кругу и обратно к ней, ROUTE секунд ролика; скорость - под загрузку этого устройства.
  // Сколько ждать, знаем по прошлому разу (KEEP); впервые - обычный срок. Готово раньше - остаток летим примерно за HOME секунд, но не быстрее FAST
  const LAP = 34, ROUTE = 32.7, HOME = 3, FAST = 5, KEEP = 'snow-load', phone = matchMedia('(pointer: coarse)').matches;
  let span = phone ? 45 : 25, trip = 0, was = 0, tick = 0, top = 0; try { const k = +localStorage.getItem(KEEP); if (k > 3 && k < 150) span = k; } catch {}
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pace = v => { if (vid && Math.abs(vid.playbackRate - v) > .02) vid.playbackRate = v; };
  const steer = part => {
    const t = now(), dt = Math.min(.3, t - tick); tick = t; if (!vid || !flew || t < flew) return;
    const x = vid.currentTime, d = (x - was + LAP) % LAP; if (d < LAP - 2) { trip += d; was = x; } if (!ready && trip > ROUTE + 5) trip -= LAP;   // улица кончилась, а игры всё нет - новый круг
    const rest = ROUTE - trip; let aim;
    if (ready) aim = clamp(rest * 1.5, 1, top ||= clamp(rest / HOME, 1, FAST));   // к улице подлетаем, сбавляя ход
    else {                                                  // срок вышел, а игра не готова - тише; быстрее скачанного не летим
      aim = rest > 0 ? clamp(rest / Math.max(asked + span - t, 2 + 8 * (1 - part)), .6, 2.6) : .6;
      let end = x; for (let b = vid.buffered, i = 0; i < b.length; i++) if (b.start(i) <= x) end = Math.max(end, b.end(i));
      if (end < LAP - .5) aim = Math.min(aim, Math.max(.6, (end - x) / 4));
    }
    pace(vid.playbackRate + (aim - vid.playbackRate) * (1 - Math.exp(-dt * 4)));
  };
  const WAIT = 11; let told = false;
  let seen = 0, got = false, lit = false, begun = false, flew = 0, ready = 0, thrown = false, up = false, pic = null, av1 = false;
  // лёжа всем один чёткий файл 1280x720; телефону стоя (узкая сторона меньше 500) - свой
  const film = () => 'a/load/fly' + (innerHeight > innerWidth && innerWidth < 500 ? '-v' : '') + (av1 ? '.av1' : '') + '.mp4';
  // игра занимает страницу на несколько секунд разом, поэтому знак, полёт и название пускаем до неё, а дальше они идут без страницы:
  // полёт уже играет под чёрным и проявляется сам, когда знак погас
  const rise = (el, when = (seen || now()) + SIGN) => { up = true; el.style.opacity = 1; el.style.animation = `on .5s ${Math.max(0, when - now())}s backwards`; };
  const still = () => {                                     // картинка вместо полёта
    if (pic || off) return; pic = document.createElement('img'); pic.alt = '';
    pic.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:8;opacity:0' + (calm ? '' : ';transition:transform 12s linear');
    pic.onload = () => { if (flew || !pic) return; pic.offsetWidth; rise(pic); if (!calm) pic.style.transform = 'scale(1.06)'; };
    pic.src = 'a/load/s.webp'; s.after(pic);
  };
  const run = el => el.play().catch(e => { if (e.name === 'NotAllowedError') { drop(); still(); } });
  // полёт снят кругом: конец сходится с началом, поэтому повторяется сам, даже когда страница занята игрой
  const put = src => { const x = vid.currentTime; vid.src = src; vid.currentTime = x; if (begun) run(vid); };
  const turn = () => { if (vid && vid.getAttribute('src') !== film()) put(film()); };
  const drop = () => { removeEventListener('resize', turn); const el = vid; if (!el) return; vid = null; el.onerror = null; el.pause(); el.removeAttribute('src'); el.load(); el.remove(); };
  const make = () => {
    vid = document.createElement('video');
    for (const a of ['muted', 'playsinline', 'disablepictureinpicture', 'disableremoteplayback']) vid.setAttribute(a, '');
    vid.muted = true; vid.loop = true; vid.preload = 'auto'; vid.setAttribute('aria-hidden', 'true');
    vid.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:8;opacity:0';
    // не открылся: сначала тот же кадр в H.264, стоя - кадр лёжа; дальше вместо полёта картинка
    vid.onerror = () => { const src = vid.getAttribute('src'); if (src.includes('.av1')) put(src.replace('.av1', '')); else if (src.includes('-v')) put(src.replace('-v', '-m')); else { drop(); still(); } };
    document.body.append(vid); put(film());
  };
  // полёт пошёл: виден станет, когда погаснет знак и в кадре будет начало улицы. Знак опоздал - под чёрным отматываем назад,
  // ролик опоздал (медленная сеть) - вперёд мотаем только по уже скачанному, иначе ждём улицу под чёрным
  const has = t => { const b = vid.buffered; for (let i = 0; i < b.length; i++) if (b.start(i) <= t && b.end(i) >= t + 1) return true; return false; };
  const show = () => {
    got = true; if (!seen || flew || !vid) return;
    flew = Math.max(seen + SIGN, now()); const v = clamp(ROUTE / Math.max(1, asked + span - flew), .6, 1.15), want = STREET - .25 - (flew - now()) * v;
    const ahead = want - vid.currentTime; pace(v); was = STREET - .25;   // скорость ставим сразу: дальше страница надолго занята игрой
    if (want >= 0 && (ahead < -.4 || ahead > .15 && has(want))) vid.currentTime = want; else if (ahead > .15) flew += ahead / v;
    rise(vid, flew);
  };
  const start = () => {
    begun = true;
    if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(show); else vid.addEventListener('playing', show, { once: true });
    run(vid);
  };
  // AV1 только тем, кто раскодирует его видеочастью: процессор в это время строит город, и ролик шёл рывками; остальным H.264
  const pick = async () => {
    const type = 'video/mp4; codecs="av01.0.05M.10"', big = innerWidth >= 500;
    try { const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: type, width: big ? 1280 : 854, height: big ? 720 : 480, bitrate: big ? 800000 : 400000, framerate: 60 } }); return r.supported && r.smooth && r.powerEfficient; }
    catch { return false; }
  };
  const hid = () => { const lid = document.getElementById('turn'); return !!lid && !lid.hidden && !lid.classList.contains('off'); };
  // знак появляется, когда картинка раскодирована и слой с ней нарисован: иначе он выскакивает сразу вполовину яркости
  let ripe = false;
  Promise.all([...sign.querySelectorAll('img')].map(i => i.decode())).catch(() => {}).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { ripe = true; })));
  // знак идёт в счёт, когда его видно: не раньше картинки и не под экраном «Разверните телефон»
  // Холст (w.js) и полёт пускаем раньше знака и ждём их первые кадры: их запуск на полсекунды останавливает экран, и знак выскакивал вместо того, чтобы проявиться
  const go = () => {
    if (!asked || hid()) return;
    if (vid && !begun && !ready) start();
    if (seen || !lit || !ripe || !(none || got || ready || now() > asked + 2.5)) return;
    seen = now(); sign.style.animation = `z ${SIGN}s both`; sign.classList.add('go'); w.postMessage({ k: 'title', at: Date.now() + SIGN * 1000 });
    if (none) still(); else if (got) show();
  };
  const fly = part => {
    const t = now(); go(); if (!seen) return; steer(part);
    if (!flew && t - seen >= (vid ? LATE : SIGN)) still();
    // город готов: полоса доходит до конца вместе с полётом, у стартовой улицы его закрывает снежок. Полёт встал - ждём не дольше WAIT
    if (ready && !told) { told = true; w.postMessage({ k: 'step', n: 'done', s: vid && flew && t >= flew ? clamp((ROUTE - trip) / 5, 0, HOME) : 0 }); }
    if (ready && !thrown && t - seen >= SIGN && (!vid || !flew || t < flew || t - flew >= FLIGHT && (trip >= ROUTE || t - ready > WAIT))) { thrown = true; w.postMessage({ k: 'ball' }); }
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
  w.onmessage = e => { if (typeof e.data === 'number') fly(e.data); else if (e.data === 'first') { lit = true; setTimeout(live, 1000); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(live, 60))); } else if (e.data === 'full') cover(); else if (e.data === 'bye') end(); };
  w.onerror = end;
  const none = calm || net?.saveData || /^(slow-)?2g$/.test(net?.effectiveType);   // полёта нет: после знака картинка. «3g» браузер пишет и быстрой связи, пока качает игру, и помнит до следующего входа
  let asked = 0;                                            // когда страница начала загрузку: на телефоне это после поворота, до того полёт не качаем
  globalThis.__load = (n, v = 0) => {
    if (off) return Promise.resolve();
    // игру пускаем, когда первый живой кадр на экране, знак проявился и полёт под ним уже играет
    if (n === 'first') {
      asked = now(); if (!none) pick().then(ok => { if (off || ready) return; av1 = ok; make(); addEventListener('resize', turn); });
      return Promise.all([first, (async () => { while (!off && !hid() && (go(), !up || now() < seen + 1.3)) await new Promise(ok => setTimeout(ok, 30)); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 60)))); })()]);
    }
    if (n === 'off') { end(); return Promise.resolve(); }     // игрок начал раньше срока
    if (n === 'walk' && !v && phone) span = Math.min(span, (now() - asked) * 1.35);   // телефон: прохожие выходят на трёх четвертях срока
    if (n !== 'done') { w.postMessage({ k: 'step', n, v, at: performance.now() - t0 }); return Promise.resolve(); }
    ready = now(); if (!document.hidden) try { localStorage.setItem(KEEP, (ready - asked).toFixed(1)); } catch {}
    return new Promise(ok => { done = ok; if (document.hidden) end(); else { const more = vid && flew ? WAIT * 1000 : 0; setTimeout(cover, 6500 + more); setTimeout(end, 11000 + more); } });
  };
})();
