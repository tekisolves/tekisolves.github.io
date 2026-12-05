/* Byte and Sir Segfault for the campaign art (clips and cards).
   The SVGs come from characters/ (make.py and card.py put them in window.CHARS before the page loads).
   Moods use the same data-mood names as the labs (lab.css), so the art matches what people see in the lab.
   Nothing here runs on a timer: every pose is worked out from the clip time t, so each frame renders the same way twice. */
(function () {
  var css = [
    '.tk-char{display:block;overflow:visible;width:100%;height:100%}',
    '.tk-char .tk-m,.tk-char .tk-happy-eyes,.tk-char .tk-sweat,.tk-char .tk-closed,.tk-char .tk-x-eyes{display:none}',
    '.tk-char[data-mood=idle] .tk-m-idle,.tk-char[data-mood=happy] .tk-m-happy,.tk-char[data-mood=oops] .tk-m-oops,.tk-char[data-mood=think] .tk-m-think,',
    '.tk-char[data-mood=smug] .tk-m-smug,.tk-char[data-mood=hurt] .tk-m-hurt,.tk-char[data-mood=panic] .tk-m-panic,.tk-char[data-mood=dead] .tk-m-dead{display:inline}',
    '.tk-char.talk:not([data-mood=dead]) .tk-m{display:none}',
    '.tk-char.talk:not([data-mood=dead]) .tk-m-talk{display:inline;transform-box:fill-box;transform-origin:center;transform:scaleY(var(--jaw,1))}',
    '.tk-char .tk-lid{transform:scaleY(0);transform-box:fill-box;transform-origin:50% 0}',
    '.tk-char.blink .tk-lid{transform:scaleY(1)}',
    '.tk-char.blink .tk-eyes>ellipse,.tk-char.blink .tk-pupils{visibility:hidden}',
    '.tk-char.blink .tk-closed{display:inline}',
    '.tk-char .tk-brow{transform-box:fill-box;transform-origin:center}',
    '.tk-char .tk-blush{opacity:0}',
    // Byte
    '.tk-char[data-mood=happy] .tk-happy-eyes{display:inline}',
    '.tk-char[data-mood=happy] .tk-eyes>ellipse,.tk-char[data-mood=happy] .tk-pupils,.tk-char[data-mood=happy] .tk-lids{display:none}',
    '.tk-char[data-mood=happy] .tk-blush{opacity:.55}',
    '.tk-char[data-mood=happy] .tk-brow{transform:translateY(-1.2px)}',
    '.tk-char[data-mood=oops] .tk-sweat,.tk-char[data-mood=panic] .tk-sweat{display:inline}',
    '.tk-char[data-mood=think] .tk-pupils{transform:translate(1.6px,-2px)}',
    '.tk-char[data-mood=think] .tk-lid{transform:scaleY(.42)}',
    '.tk-char[data-mood=think] .tk-brow-r{transform:translateY(-2px) rotate(-6deg)}',
    // Sir Segfault
    '.tk-char[data-mood=smug] .tk-lid{transform:scaleY(.45)}',
    '.tk-char[data-mood=hurt] .tk-lid{transform:scaleY(1)}',
    '.tk-char[data-mood=hurt] .tk-eyes>ellipse,.tk-char[data-mood=hurt] .tk-pupils{visibility:hidden}',
    '.tk-char[data-mood=hurt] .tk-closed{display:inline}',
    '.tk-char[data-mood=panic] .tk-pupils{transform:scale(.7);transform-box:fill-box;transform-origin:center}',
    '.tk-char[data-mood=panic] .tk-brow-l{transform:rotate(-24deg) translateY(-2px)}',
    '.tk-char[data-mood=panic] .tk-brow-r{transform:rotate(24deg) translateY(-2px)}',
    '.tk-char[data-mood=dead] .tk-eyes>ellipse,.tk-char[data-mood=dead] .tk-pupils,.tk-char[data-mood=dead] .tk-lids,.tk-char[data-mood=dead] .tk-monocle{display:none}',
    '.tk-char[data-mood=dead] .tk-x-eyes{display:inline}',
    '.tk-char .tk-body,.tk-char .tk-head{transform-box:view-box;transform-origin:60px 90px}',
    '.tk-char .tk-antenna-l{transform-box:view-box;transform-origin:50px 40px}.tk-char .tk-antenna-r{transform-box:view-box;transform-origin:70px 40px}',
    // the speech bubble and name tag
    '.who{position:absolute}',
    '.who .glowc{position:absolute;inset:6% 2% -4%;border-radius:50%}',
    '.who.byte .glowc{background:radial-gradient(closest-side,rgba(178,221,49,.30),rgba(178,221,49,.08) 60%,transparent)}',
    '.who.seg .glowc{background:radial-gradient(closest-side,rgba(255,122,89,.26),rgba(255,122,89,.07) 60%,transparent)}',
    '.who .art{position:absolute;inset:0}',
    '.bub{position:absolute;background:#F4F3ED;color:#101311;border:3px solid #0b0e0c;border-radius:20px;padding:16px 20px;font:600 26px/1.3 "Inter Display","Inter",sans-serif;box-shadow:6px 6px 0 rgba(0,0,0,.45)}',
    '.bub b{display:block;font:500 17px "DM Mono";letter-spacing:3px;color:#8a2f1e;margin-bottom:6px}',
    '.bub.byte b{color:#5d7a12}',
    '.bub:after{content:"";position:absolute;width:22px;height:22px;background:#F4F3ED;border:3px solid #0b0e0c;border-top:0;border-left:0}',
    '.bub.tail-r:after{right:-14px;top:38px;transform:rotate(-45deg)}',
    '.bub.tail-b:after{right:46px;bottom:-14px;transform:rotate(45deg)}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // Put a character into a box. kind is 'byte' or 'seg'.
  window.mountChar = function (box, kind) {
    var svg = (window.CHARS || {})[kind === 'byte' ? 'byte' : 'segfault'] || '';
    box.classList.add('who', kind);
    box.innerHTML = '<div class="glowc"></div><div class="art">' + svg + '</div>';
    return box.querySelector('svg');
  };

  // Pose a character at time t: mood, talking (jaw moves), blinking, gentle breathing and antenna sway.
  window.poseChar = function (svg, t, mood, talking, seed) {
    if (!svg) return;
    seed = seed || 0;
    svg.setAttribute('data-mood', mood);
    svg.classList.toggle('talk', !!talking);
    svg.style.setProperty('--jaw', talking ? (0.35 + 0.65 * Math.abs(Math.sin((t + seed) * 14))).toFixed(2) : 1);
    var bt = (t + seed) % 3.4; svg.classList.toggle('blink', bt > 3.25 && mood !== 'dead' && mood !== 'happy');
    var body = svg.querySelector('.tk-body'), head = svg.querySelector('.tk-head');
    if (body) body.style.transform = 'translateY(' + (Math.sin((t + seed) * 1.75) * 1.2).toFixed(2) + 'px)';
    if (head) head.style.transform = 'rotate(' + (Math.sin((t + seed) * 1.05) * 1.6).toFixed(2) + 'deg)';
    var sw = Math.sin((t + seed) * (mood === 'panic' ? 12 : 2.2)) * 6;
    svg.querySelectorAll('.tk-antenna-l').forEach(function (a) { a.style.transform = 'rotate(' + sw.toFixed(2) + 'deg)'; });
    svg.querySelectorAll('.tk-antenna-r').forEach(function (a) { a.style.transform = 'rotate(' + (-sw).toFixed(2) + 'deg)'; });
  };
})();
