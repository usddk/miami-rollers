// Телефон: экран «Разверните телефон» перед заставкой. Игра тем временем грузится под ним.
// __turn.to('landscape' | 'portrait') - обещание: телефон повёрнут или игрок решил играть так; __turn.full() - полный экран. Оба зовутся из касания.
(() => {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const box = document.createElement('div'), lies = matchMedia('(orientation: landscape)');
  let way = 'landscape', pass = null, at = 0;
  box.id = 'turn'; box.hidden = true;
  box.innerHTML = `<style>#turn{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--L)*.09);background:#2a1440;color:#fff;font:400 18px/1.35 "Segoe UI",system-ui,sans-serif;text-align:center;touch-action:none;cursor:default;--L:min(62vmin,300px);--W:calc(var(--L)*.487);--a:0deg;--b:-90deg;--c:-94deg;transition:opacity .45s}
#turn[hidden]{display:none}#turn.off{opacity:0;pointer-events:none}
#turn .bg{position:absolute;inset:-40px;background:url(a/load/s.webp) 50%/cover;filter:blur(14px) saturate(1.1)}#turn .bg+i{position:absolute;inset:0;background:linear-gradient(#2a1440d9,#5a224899 45%,#2a1440e6)}
#turn .st{position:relative;width:var(--L);height:var(--L);transition:transform .45s;animation:t-in 4.2s infinite}#turn.off .st{transform:scale(1.35)}
#turn svg{position:absolute;inset:-9%;width:118%;height:118%;fill:none;stroke:#ffc845;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;animation:t-ar 4.2s infinite}
#turn .ph{position:absolute;left:calc(50% - var(--W)/2);top:0;width:var(--W);height:var(--L);box-sizing:border-box;padding:2.5%;border-radius:calc(var(--L)*.085);background:linear-gradient(120deg,#8d8799,#3a3344 22%,#1b1623 60%,#6d667c);box-shadow:0 0 50px #0008;animation:t-ph 4.2s infinite}
#turn .ph:before,#turn .ph:after{content:"";position:absolute;right:-1.5%;width:2%;border-radius:2px;background:#6d667c;top:24%;height:9%}#turn .ph:after{top:36%;height:15%}
#turn .sc{position:relative;height:100%;overflow:hidden;border-radius:calc(var(--L)*.066);background:#0b0710}#turn .sc:after{content:"";position:absolute;left:calc(50% - 2.6%);top:1.8%;width:5.2%;aspect-ratio:1;border-radius:50%;background:#0b0710;box-shadow:0 0 0 1px #fff2}
#turn img{position:absolute;left:50%;top:50%;object-fit:cover;pointer-events:none}#turn .u{width:100%;height:100%;translate:-50% -50%;animation:t-a 4.2s infinite}#turn .l{width:calc(var(--L)*.95);height:calc(var(--L)*.437);translate:-50% -50%;rotate:90deg;animation:t-b 4.2s infinite}
#turn b{display:block;font-size:26px;line-height:1.25}#turn p{position:relative;margin:0;text-shadow:0 1px 8px #0009}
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
  // полный экран даёт только касание; повернуть картинку сама страница может только в нём. Не умеет телефон ни того, ни другого - ошибки не нужны
  async function full() {
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock(way); } catch {}
  }
  function to(w, wait = 0) {
    way = w; if (fits()) return Promise.resolve();
    box.querySelector('span').textContent = w === 'landscape' ? 'в горизонтальный режим' : 'в вертикальный режим';
    box.classList.toggle('up', w === 'portrait'); at = 0;
    const show = () => { if (pass) { box.classList.remove('off'); box.hidden = false; } };   // wait: на андроиде страница повернётся сама, экран не должен мигнуть
    return new Promise(ok => { pass = ok; wait ? setTimeout(show, wait) : show(); });
  }
  // первое касание поворачивает само; не повернулось - второе пускает дальше как есть, запирать игру нельзя
  box.addEventListener('click', () => { const now = performance.now(); if (at && now - at > 1200) return done(); at ||= now; full(); });
  globalThis.__turn = { to, full, get way() { return way; } };

  // заставка после поворота видна ещё пару секунд, даже если игра уже готова
  let back = false; try { back = !!sessionStorage.getItem('miami-back'); sessionStorage.removeItem('miami-back'); } catch {}
  if (back) way = lies.matches ? 'landscape' : 'portrait';   // вернулся из игры в меню: второй раз поворачивать не просим
  const load = globalThis.__load, seen = back ? Promise.resolve() : to('landscape').then(() => new Promise(ok => setTimeout(ok, 2200)));
  if (load) globalThis.__load = (n, v) => { if (n === 'off') done(); return n === 'done' ? seen.then(() => load(n)) : load(n, v); };
})();
