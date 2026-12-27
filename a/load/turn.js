// Телефон: экран «Разверните телефон» перед заставкой. Игра тем временем грузится под ним.
// __turn.to('landscape' | 'portrait') - обещание: телефон повёрнут или игрок решил играть так; __turn.full() - полный экран. Оба зовутся из касания.
(() => {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const box = document.createElement('div'), lies = matchMedia('(orientation: landscape)');
  let way = 'landscape', pass = null, at = 0;
  box.id = 'turn'; box.hidden = true;
  box.innerHTML = `<style>#turn{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--L)*.09);background:#0e1013;color:#fff;font:300 18px/1.35 Onest,"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;text-align:center;touch-action:none;cursor:default;--L:min(62vmin,300px);--W:calc(var(--L)*.487);--a:0deg;--b:-90deg;--c:-94deg;transition:opacity .45s}
#turn[hidden]{display:none}#turn.off{opacity:0;pointer-events:none}
#turn .bg{position:absolute;inset:-40px;background:url(a/load/s.webp) 50%/cover;filter:blur(14px) saturate(.2)}#turn .bg+i{position:absolute;inset:0;background:linear-gradient(#0a0c0fd9,#0a0c0f99 45%,#0a0c0fe6)}
#turn .st{position:relative;width:var(--L);height:var(--L);transition:transform .45s;animation:t-in 4.2s infinite}#turn.off .st{transform:scale(1.35)}
#turn svg{position:absolute;inset:-9%;width:118%;height:118%;fill:none;stroke:#ffc247;stroke-width:1.25;stroke-linecap:round;stroke-linejoin:round;animation:t-ar 4.2s infinite}
#turn .ph{position:absolute;left:calc(50% - var(--W)/2);top:0;width:var(--W);height:var(--L);box-sizing:border-box;padding:2.5%;border-radius:calc(var(--L)*.085);background:linear-gradient(120deg,#8b9096,#33373c 22%,#16181b 60%,#686d73);box-shadow:0 0 50px #0008;animation:t-ph 4.2s infinite}
#turn .ph:before,#turn .ph:after{content:"";position:absolute;right:-1.5%;width:2%;border-radius:2px;background:#686d73;top:24%;height:9%}#turn .ph:after{top:36%;height:15%}
#turn .sc{position:relative;height:100%;overflow:hidden;border-radius:calc(var(--L)*.066);background:#0a0b0d}#turn .sc:after{content:"";position:absolute;left:calc(50% - 2.6%);top:1.8%;width:5.2%;aspect-ratio:1;border-radius:50%;background:#0a0b0d;box-shadow:0 0 0 1px #fff2}
#turn img{position:absolute;left:50%;top:50%;object-fit:cover;pointer-events:none}#turn .u{width:100%;height:100%;translate:-50% -50%;animation:t-a 4.2s infinite}#turn .l{width:calc(var(--L)*.95);height:calc(var(--L)*.437);translate:-50% -50%;rotate:90deg;animation:t-b 4.2s infinite}
#turn b{display:block;font-weight:500;font-size:26px;line-height:1.25}#turn p{position:relative;margin:0;text-shadow:0 1px 8px #0009}
#turn.up{--a:-90deg;--b:0deg;--c:4deg}#turn.up .u{animation-name:t-b}#turn.up .l{animation-name:t-a}#turn.up svg{scale:-1 1}
@keyframes t-ph{0%,17%{transform:rotate(var(--a));animation-timing-function:cubic-bezier(.55,0,.2,1)}42%{transform:rotate(var(--c));animation-timing-function:ease-in-out}49%,100%{transform:rotate(var(--b))}}
@keyframes t-in{0%{opacity:0}6%,93%{opacity:1}100%{opacity:0}}
@keyframes t-a{0%,26%{opacity:1}34%,100%{opacity:0}}@keyframes t-b{0%,26%{opacity:0}34%,100%{opacity:1}}
@keyframes t-ar{0%,10%{opacity:0;transform:rotate(24deg)}20%{opacity:1}34%{opacity:1}46%,100%{opacity:0;transform:rotate(-58deg)}}</style>
<div class="bg"></div><i></i><div class="st"><svg viewBox="-60 -60 120 120"><path d="M50 -22A54.6 54.6 0 0 0 22 -50M31.5 -52.5L22 -50L26.500 -41.300M-50 22A54.6 54.6 0 0 0 -22 50M-31.500 52.500L-22 50L-26.500 41.300"/></svg>
<div class="ph"><div class="sc"><img class="u" src="a/load/t1.webp" alt=""><img class="l" src="a/load/t2.webp" alt=""></div></div></div><p><b>Разверните телефон</b><span></span></p>`;
  document.body.append(box);
  const fits = () => lies.matches === (way === 'landscape');
  const done = () => { if (!pass) return; pass(); pass = null; box.classList.add('off'); setTimeout(() => { if (!pass) box.hidden = true; }, 460); };
  lies.addEventListener('change', () => { if (fits()) done(); });
  // полный экран даёт касание или поворот телефона; повернуть картинку сама страница может только в нём. Не умеет телефон ни того, ни другого - ошибки не нужны
  // can - умеет ли страница (айфон в браузере не умеет; со значка на экране «Домой» и так во весь экран); off - игрок вышел сам (кнопкой или жестом), больше не навязываем
  const root = document.documentElement, OFF = 'miami-nofull';
  const can = !!root.requestFullscreen && document.fullscreenEnabled !== false && !navigator.standalone && !matchMedia('(display-mode: fullscreen)').matches;
  let off = false, asked = null; try { off = !!sessionStorage.getItem(OFF); } catch {}
  function enter() {
    if (!can || off || document.fullscreenElement) return Promise.resolve();
    return asked ||= root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}).finally(() => { asked = null; });   // один запрос на всех, кто услышал то же касание
  }
  async function full(lock) {   // lock - закрепить положение: только пункт паузы «Экран»
    try { await enter(); if (lock) await screen.orientation.lock(way); } catch {}
  }
  // свёрнутая вкладка не в счёт
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement || document.hidden) return; off = true; try { sessionStorage.setItem(OFF, '1'); } catch {} });
  function toggle() {
    off = !!document.fullscreenElement;
    try { off ? sessionStorage.setItem(OFF, '1') : sessionStorage.removeItem(OFF); } catch {}
    off ? document.exitFullscreen().catch(() => {}) : enter();
  }
  // первое же касание где угодно, и первое после возвращения; сама кнопка выхода не в счёт
  for (const n of ['pointerup', 'click']) addEventListener(n, e => { if (e.pointerType !== 'mouse' && !e.target.closest?.('[data-a=full]')) enter(); }, true);
  screen.orientation?.addEventListener('change', () => { enter(); });   // поворот телефона: Chrome на андроиде разрешает без касания
  function to(w, wait = 0) {
    way = w; if (fits()) return Promise.resolve();
    box.querySelector('span').textContent = w === 'landscape' ? 'в горизонтальный режим' : 'в вертикальный режим';
    box.classList.toggle('up', w === 'portrait'); at = 0;
    const show = () => { if (pass) { box.classList.remove('off'); box.hidden = false; } };   // wait: на андроиде страница повернётся сама, экран не должен мигнуть
    return new Promise(ok => { pass = ok; wait ? setTimeout(show, wait) : show(); });
  }
  // первое касание даёт полный экран; не повернули - второе пускает дальше как есть, запирать игру нельзя
  box.addEventListener('click', () => { const now = performance.now(); if (at && now - at > 1200) return done(); at ||= now; full(); });
  globalThis.__turn = { to, full, toggle, can, get way() { return way; } };

  // заставка после поворота видна ещё пару секунд, даже если игра уже готова
  let back = false; try { back = !!sessionStorage.getItem('miami-back'); sessionStorage.removeItem('miami-back'); } catch {}
  if (back) way = lies.matches ? 'landscape' : 'portrait';   // вернулся из игры в меню: второй раз поворачивать не просим
  // айфон в браузере не даёт странице полный экран: пока игра грузится, две картинки показывают дорогу к значку на экране «Домой» (№ 278)
  let tip = null;
  if (!back && /iPhone|iPod/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: fullscreen)').matches) {
    tip = document.createElement('div'); tip.id = 'a2h';
    const pic = (d, t) => `<span><svg viewBox="0 0 32 32"><path d="${d}"/></svg><b>${t}</b></span>`;
    tip.innerHTML = `<style>#a2h{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));translate:-50% 0;z-index:21;display:flex;align-items:center;gap:12px;padding:9px 16px;border:1px solid #ffffff73;background:#0c0e11d9;color:#fff;font:500 13px/1.2 Onest,"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;white-space:nowrap;pointer-events:none}
#a2h span{display:flex;flex-direction:column;align-items:center;gap:4px}#a2h svg{width:30px;height:30px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}#a2h i{color:#ffc845;font:700 22px/1 system-ui}
@media (orientation:landscape){#a2h{left:auto;right:calc(8px + env(safe-area-inset-right));translate:none;gap:8px;padding:6px 10px;border-radius:14px;font-size:11px}#a2h svg{width:24px;height:24px}}</style>`
      + pic('M11 11H8v18h16V11h-3M16 20V3M10.5 8.5L16 3l5.500 5.500', 'Поделиться') + '<i>\u203a</i>' + pic('M7 4h18a3 3 0 013 3v18a3 3 0 01-3 3H7a3 3 0 01-3-3V7a3 3 0 013-3zM16 10v12M10 16h12', 'На экран «Домой»');
    document.body.append(tip);
  }
  const turned = back ? Promise.resolve() : to('landscape');
  // тяжёлое (index.html ждёт wait) - только после поворота и нарисованного кадра нового размера
  globalThis.__turn.wait = turned.then(() => new Promise(ok => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(ok)), 500)));
  const load = globalThis.__load, seen = back ? Promise.resolve() : turned.then(() => new Promise(ok => setTimeout(ok, 2200)));
  if (load) globalThis.__load = (n, v) => { if (n === 'off') done(); if (n === 'off' || n === 'done') seen.then(() => tip?.remove()); return n === 'done' ? seen.then(() => load(n)) : load(n, v); };
})();
