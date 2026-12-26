// Экран загрузки: рисует отдельный поток (w.js), поэтому картинка не замирает, пока строится город.
// Игра сообщает о шагах через __load(имя, доля); __load('done') - обещание «снежок закрыл экран, можно показывать город».
(() => {
  const s = document.getElementById('s'), t0 = performance.now(); let done = () => {}, off = false, live = () => {}; const first = new Promise(ok => { live = ok; });
  globalThis.__load = () => Promise.resolve();
  if (!HTMLCanvasElement.prototype.transferControlToOffscreen) return;
  const c = document.createElement('canvas'); c.id = 'load';
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9';
  document.body.append(c);
  const w = new Worker('a/load/w-old.js'), size = () => ({ w: innerWidth, h: innerHeight, d: Math.min(devicePixelRatio || 1, 1600 / innerWidth, 1.5) });
  const o = c.transferControlToOffscreen(); w.postMessage({ k: 'init', c: o, ...size() }, [o]);
  const rs = () => w.postMessage({ k: 'size', ...size() }), mv = e => w.postMessage({ k: 'move', x: e.clientX / innerWidth - .5, y: e.clientY / innerHeight - .5 });
  addEventListener('resize', rs); addEventListener('mousemove', mv);
  const seen = new Set();                                    // кто из жителей уже пришёл
  const po = new PerformanceObserver(l => {
    for (const e of l.getEntries()) { const m = e.name.match(/\/a\/p\/([A-Z]\w+)\.bin/); if (m) seen.add(m[1]); }
    if (seen.size) w.postMessage({ k: 'step', n: 'people', v: Math.min(1, seen.size / 24) });
  });
  po.observe({ type: 'resource', buffered: true });
  const end = () => { if (off) return; off = true; live(); done(); po.disconnect(); removeEventListener('resize', rs); removeEventListener('mousemove', mv); c.remove(); s?.remove(); w.terminate(); };
  // секунда - на случай вкладки в фоне: кадров она не рисует, а игру держать нельзя
  w.onmessage = e => { if (e.data === 'first') { setTimeout(live, 1000); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(live, 60))); } else if (e.data === 'full') { if (s) s.style.visibility = 'hidden'; done(); } else if (e.data === 'bye') end(); };
  w.onerror = end;
  globalThis.__load = (n, v = 0) => {
    if (off) return Promise.resolve();
    if (n === 'first') return first;                         // первый живой кадр уже на экране
    if (n === 'off') { end(); return Promise.resolve(); }     // игрок начал раньше срока
    w.postMessage({ k: 'step', n, v, at: performance.now() - t0 });
    if (n !== 'done') return Promise.resolve();
    return new Promise(ok => { done = ok; if (document.hidden) end(); else { setTimeout(ok, 4500); setTimeout(end, 9000); } });
  };
})();
