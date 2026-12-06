/* Teki lab characters: hand-built, inked vector art in the brand's comic style (bold outlines, cel shading,
   lime trim, gold accents, like the guardian art). Animated with CSS transforms only, so it stays smooth on phones.
   Source art with comments: .github/social/hud/characters/*.svg. This file holds the minified copies and a tiny "rig":
     rig.mood(name)  swaps the face (CSS reads data-mood)       rig.talk(ms)   flaps the mouth while a line is said
     rig.look(x, y)  moves the eyes (looking at the code)       rig.burst()    a few brand sparkles
   Blinks run on their own. Everything pauses when the character is off-screen; reduced motion is respected. */
(function () {
  'use strict';
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ART = {
    byte: "<svg class=\"tk-char tk-byte\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\" data-mood=\"idle\"> <defs> <clipPath id=\"tkByteHead\"><path d=\"M38 58c0-16 9.5-27 22-27s22 11 22 27c0 15-9 28-22 28S38 73 38 58z\"/></clipPath> </defs> <g class=\"tk-body\"> <path d=\"M22 116c-3-36 6-80 38-84 32 4 41 48 38 84z\" fill=\"#2b3430\" stroke=\"#0b0e0c\" stroke-width=\"3\" stroke-linejoin=\"round\"/> <path d=\"M4 120c2-17 14-26 30-29h52c16 3 28 12 30 29z\" fill=\"#1c2320\" stroke=\"#0b0e0c\" stroke-width=\"3\" stroke-linejoin=\"round\"/> <path d=\"M86 91c13 3 25 11 29 26\" fill=\"none\" stroke=\"#b2dd31\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".85\"/> <path d=\"M44 92c4 6 10 9 16 9s12-3 16-9\" fill=\"#121715\" stroke=\"#0b0e0c\" stroke-width=\"2.4\" stroke-linejoin=\"round\"/> <path d=\"M52 99l-2 13M68 99l2 13\" stroke=\"#b2dd31\" stroke-width=\"2\" stroke-linecap=\"round\"/> <circle cx=\"49.8\" cy=\"113.5\" r=\"1.8\" fill=\"#f4f3ed\"/><circle cx=\"70.2\" cy=\"113.5\" r=\"1.8\" fill=\"#f4f3ed\"/> <path d=\"M90 104l4-5 4 5-4 5z\" fill=\"#f2b63d\" stroke=\"#0b0e0c\" stroke-width=\"1.4\" stroke-linejoin=\"round\"/> <path d=\"M92 104l2-2.4 2 2.4-2 2.4z\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\".8\"/> <path d=\"M30 96c-2-30 8-56 30-58 22 2 32 28 30 58-8-6-18-8-30-8s-22 2-30 8z\" fill=\"#0f1311\"/> <path d=\"M52 80h16v13c-5 3-11 3-16 0z\" fill=\"#7a4a2c\" stroke=\"#0b0e0c\" stroke-width=\"2.4\" stroke-linejoin=\"round\"/> </g> <g class=\"tk-head\"> <path d=\"M38 58c0-16 9.5-27 22-27s22 11 22 27c0 15-9 28-22 28S38 73 38 58z\" fill=\"#9a6440\" stroke=\"#0b0e0c\" stroke-width=\"3\"/> <g clip-path=\"url(#tkByteHead)\"> <path d=\"M66 30c14 6 18 22 16 34-2 12-10 22-22 24 10-6 14-16 14-28 0-14-4-24-8-30z\" fill=\"#7a4a2c\"/> <path d=\"M44 46c2-6 6-9 10-10\" fill=\"none\" stroke=\"#b47a52\" stroke-width=\"2.4\" stroke-linecap=\"round\"/> </g> <path d=\"M39.5 50c-.6-12 8-20 20.5-20s21.2 8 20.5 20c-3.6-4.4-10-7-20.5-7s-16.9 2.6-20.5 7z\" fill=\"#151816\" stroke=\"#0b0e0c\" stroke-width=\"2.4\" stroke-linejoin=\"round\"/> <path d=\"M47 36.5c3-2 7-3 11-3M63 33.6c3 .2 6 1 8.6 2.6\" fill=\"none\" stroke=\"#3a423c\" stroke-width=\"1.6\" stroke-linecap=\"round\"/> <path d=\"M39.6 50.6c-.4 2.6-.2 5 .4 7M80.4 50.6c.4 2.6.2 5-.4 7\" fill=\"none\" stroke=\"#3b2a1f\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".7\"/> <path d=\"M28 70c-2-24 10-42 32-44 22 2 34 20 32 44\" fill=\"none\" stroke=\"#2b3430\" stroke-width=\"7\" stroke-linecap=\"round\"/> <path d=\"M28 70c-2-24 10-42 32-44 22 2 34 20 32 44\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"1.6\" stroke-linecap=\"round\" transform=\"translate(0 -3.4)\"/> <path d=\"M70 29c11 4 19 14 21 28\" fill=\"none\" stroke=\"#b2dd31\" stroke-width=\"1.6\" stroke-linecap=\"round\"/> <rect x=\"80\" y=\"54\" width=\"9\" height=\"15\" rx=\"4.5\" fill=\"#262e29\" stroke=\"#0b0e0c\" stroke-width=\"2.4\"/> <rect x=\"83.4\" y=\"57\" width=\"2.2\" height=\"9\" rx=\"1.1\" fill=\"#b2dd31\"/> <path d=\"M84 66c0 9-6 14-14 15\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"3.6\" stroke-linecap=\"round\"/> <path d=\"M84 66c0 9-6 14-14 15\" fill=\"none\" stroke=\"#3a443e\" stroke-width=\"1.6\" stroke-linecap=\"round\"/> <circle cx=\"69.4\" cy=\"81\" r=\"2.6\" fill=\"#b2dd31\" stroke=\"#0b0e0c\" stroke-width=\"1.4\"/> <path class=\"tk-brow tk-brow-l\" d=\"M45 50c3-2.4 7-3 10-1.6\" fill=\"none\" stroke=\"#151816\" stroke-width=\"3\" stroke-linecap=\"round\"/> <path class=\"tk-brow tk-brow-r\" d=\"M65 48.4c3-1.4 7-.8 10 1.6\" fill=\"none\" stroke=\"#151816\" stroke-width=\"3\" stroke-linecap=\"round\"/> <g class=\"tk-eyes\"> <ellipse cx=\"50.5\" cy=\"59\" rx=\"5.4\" ry=\"6.2\" fill=\"#f4f3ed\" stroke=\"#0b0e0c\" stroke-width=\"1.8\"/> <ellipse cx=\"69.5\" cy=\"59\" rx=\"5.4\" ry=\"6.2\" fill=\"#f4f3ed\" stroke=\"#0b0e0c\" stroke-width=\"1.8\"/> <g class=\"tk-pupils\"> <circle cx=\"51\" cy=\"60\" r=\"3.5\" fill=\"#3b2412\"/><circle cx=\"51\" cy=\"60\" r=\"1.9\" fill=\"#0b0e0c\"/><circle cx=\"49.7\" cy=\"58.4\" r=\"1.2\" fill=\"#fff\"/> <circle cx=\"70\" cy=\"60\" r=\"3.5\" fill=\"#3b2412\"/><circle cx=\"70\" cy=\"60\" r=\"1.9\" fill=\"#0b0e0c\"/><circle cx=\"68.7\" cy=\"58.4\" r=\"1.2\" fill=\"#fff\"/> </g> <g class=\"tk-lids\" fill=\"#9a6440\"> <ellipse class=\"tk-lid\" cx=\"50.5\" cy=\"59\" rx=\"5.4\" ry=\"6.2\"/> <ellipse class=\"tk-lid\" cx=\"69.5\" cy=\"59\" rx=\"5.4\" ry=\"6.2\"/> </g> <g class=\"tk-closed\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.2\" stroke-linecap=\"round\"><path d=\"M45.6 61c3 1.6 6.8 1.6 9.8 0\"/><path d=\"M64.6 61c3 1.6 6.8 1.6 9.8 0\"/></g> <g class=\"tk-happy-eyes\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.6\" stroke-linecap=\"round\"> <path d=\"M46 61c2-4 7-4 9 0\"/><path d=\"M65 61c2-4 7-4 9 0\"/> </g> </g> <path d=\"M60 63c-1.6 3.4-2 5.6.6 6.6\" fill=\"none\" stroke=\"#5e3820\" stroke-width=\"1.8\" stroke-linecap=\"round\"/> <ellipse class=\"tk-blush\" cx=\"45\" cy=\"68\" rx=\"3.6\" ry=\"2\" fill=\"#e8827a\" opacity=\".55\"/> <ellipse class=\"tk-blush\" cx=\"75\" cy=\"68\" rx=\"3.6\" ry=\"2\" fill=\"#e8827a\" opacity=\".55\"/> <path class=\"tk-m tk-m-idle\" d=\"M54 74.5c3 2.6 9 2.6 12 0\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.2\" stroke-linecap=\"round\"/> <g class=\"tk-m tk-m-happy\"><path d=\"M52.5 73c2 6 13 6 15 0z\" fill=\"#3a1410\" stroke=\"#0b0e0c\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M54 73.6h12l-.8 1.8H54.8z\" fill=\"#fff\"/></g> <path class=\"tk-m tk-m-oops\" d=\"M54 76c2-2 4-2 6 0s4 2 6 0\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.2\" stroke-linecap=\"round\"/> <path class=\"tk-m tk-m-think\" d=\"M55 75.4c3 .8 7 .2 10-2\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.2\" stroke-linecap=\"round\"/> <ellipse class=\"tk-m tk-m-talk\" cx=\"60\" cy=\"75\" rx=\"3.6\" ry=\"2.8\" fill=\"#3a1410\" stroke=\"#0b0e0c\" stroke-width=\"1.8\"/> <path class=\"tk-sweat\" d=\"M84 42c-2 3-3 5-1 6.4 2 1.2 4-.6 3-3z\" fill=\"#7fd8c9\" stroke=\"#0b0e0c\" stroke-width=\"1.4\"/> </g> </svg>",
    segfault: "<svg class=\"tk-char tk-segfault\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\" data-mood=\"idle\"> <defs> <clipPath id=\"tkSegHead\"><ellipse cx=\"60\" cy=\"62\" rx=\"27\" ry=\"24\"/></clipPath> <clipPath id=\"tkSegShell\"><path d=\"M12 120c0-22 18-34 48-34s48 12 48 34z\"/></clipPath> </defs> <g class=\"tk-body\"> <g class=\"tk-antenna tk-antenna-l\"><path d=\"M50 40C42 22 26 14 12 16\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M50 40C42 22 26 14 12 16\" fill=\"none\" stroke=\"#8a2f1e\" stroke-width=\"2\" stroke-linecap=\"round\"/></g> <g class=\"tk-antenna tk-antenna-r\"><path d=\"M70 40c8-18 24-26 38-24\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M70 40c8-18 24-26 38-24\" fill=\"none\" stroke=\"#8a2f1e\" stroke-width=\"2\" stroke-linecap=\"round\"/></g> <path d=\"M12 120c0-22 18-34 48-34s48 12 48 34z\" fill=\"#6b2316\" stroke=\"#0b0e0c\" stroke-width=\"3\" stroke-linejoin=\"round\"/> <g clip-path=\"url(#tkSegShell)\"> <path d=\"M12 120c0-22 18-34 48-34v34z\" fill=\"#8a2f1e\"/> <path d=\"M24 104c6-7 15-11 26-12\" fill=\"none\" stroke=\"#f4f3ed\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".8\"/> <path d=\"M78 96c8 2 15 6 20 12\" fill=\"none\" stroke=\"#ff7a59\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".7\"/> </g> <path d=\"M60 92v28\" stroke=\"#0b0e0c\" stroke-width=\"2.6\"/> <path d=\"M60 92l-13-6v13zM60 92l13-6v13z\" fill=\"#151816\" stroke=\"#0b0e0c\" stroke-width=\"2\" stroke-linejoin=\"round\"/> <rect x=\"56.6\" y=\"88.6\" width=\"6.8\" height=\"6.8\" rx=\"1.6\" fill=\"#f2b63d\" stroke=\"#0b0e0c\" stroke-width=\"1.6\"/> </g> <g class=\"tk-head\"> <ellipse cx=\"60\" cy=\"62\" rx=\"27\" ry=\"24\" fill=\"#8a2f1e\" stroke=\"#0b0e0c\" stroke-width=\"3\"/> <g clip-path=\"url(#tkSegHead)\"> <path d=\"M70 38c18 6 22 26 16 40-6 10-16 14-26 14 14-8 20-18 20-30 0-10-4-18-10-24z\" fill=\"#6b2316\"/> <path d=\"M40 54c2-8 8-13 16-15\" fill=\"none\" stroke=\"#f4f3ed\" stroke-width=\"2.6\" stroke-linecap=\"round\" opacity=\".85\"/> <path d=\"M38 62c0-2 .3-4 1-6\" fill=\"none\" stroke=\"#f4f3ed\" stroke-width=\"2.6\" stroke-linecap=\"round\" opacity=\".85\"/> </g> <g transform=\"rotate(-12 60 38)\"> <ellipse cx=\"60\" cy=\"40\" rx=\"20\" ry=\"4.6\" fill=\"#151816\" stroke=\"#0b0e0c\" stroke-width=\"2.4\"/> <path d=\"M48 39V19c0-2 2-3 12-3s12 1 12 3v20c-3 1.4-7 2-12 2s-9-.6-12-2z\" fill=\"#151816\" stroke=\"#0b0e0c\" stroke-width=\"2.4\" stroke-linejoin=\"round\"/> <path d=\"M48 33c3 1.4 7 2 12 2s9-.6 12-2v4c-3 1.4-7 2-12 2s-9-.6-12-2z\" fill=\"#b2dd31\" stroke=\"#0b0e0c\" stroke-width=\"1.4\"/> <path d=\"M52 21v10\" stroke=\"#3a423c\" stroke-width=\"2\" stroke-linecap=\"round\"/> </g> <path class=\"tk-brow tk-brow-l\" d=\"M40 52l13 4\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"3.6\" stroke-linecap=\"round\"/> <path class=\"tk-brow tk-brow-r\" d=\"M80 52l-13 4\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"3.6\" stroke-linecap=\"round\"/> <g class=\"tk-eyes\"> <ellipse cx=\"48\" cy=\"63\" rx=\"6.2\" ry=\"6.8\" fill=\"#f4f3ed\" stroke=\"#0b0e0c\" stroke-width=\"1.8\"/> <ellipse cx=\"72\" cy=\"63\" rx=\"6.2\" ry=\"6.8\" fill=\"#f4f3ed\" stroke=\"#0b0e0c\" stroke-width=\"1.8\"/> <g class=\"tk-pupils\"> <circle cx=\"49\" cy=\"64\" r=\"3.6\" fill=\"#ff7a59\"/><circle cx=\"49\" cy=\"64\" r=\"1.9\" fill=\"#0b0e0c\"/><circle cx=\"47.6\" cy=\"62.4\" r=\"1.1\" fill=\"#fff\"/> <circle cx=\"71\" cy=\"64\" r=\"3.6\" fill=\"#ff7a59\"/><circle cx=\"71\" cy=\"64\" r=\"1.9\" fill=\"#0b0e0c\"/><circle cx=\"69.6\" cy=\"62.4\" r=\"1.1\" fill=\"#fff\"/> </g> <g class=\"tk-lids\" fill=\"#8a2f1e\"> <ellipse class=\"tk-lid\" cx=\"48\" cy=\"63\" rx=\"6.2\" ry=\"6.8\"/><ellipse class=\"tk-lid\" cx=\"72\" cy=\"63\" rx=\"6.2\" ry=\"6.8\"/> </g> <g class=\"tk-closed\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.2\" stroke-linecap=\"round\"><path d=\"M42.4 65c3.4 1.8 7.8 1.8 11.2 0\"/><path d=\"M66.4 65c3.4 1.8 7.8 1.8 11.2 0\"/></g> <g class=\"tk-x-eyes\" stroke=\"#0b0e0c\" stroke-width=\"2.6\" stroke-linecap=\"round\"><path d=\"M44 59l8 8M52 59l-8 8\"/><path d=\"M68 59l8 8M76 59l-8 8\"/></g> </g> <g class=\"tk-monocle\"> <circle cx=\"72\" cy=\"63\" r=\"9.2\" fill=\"rgba(244,243,237,.12)\" stroke=\"#f2b63d\" stroke-width=\"2.6\"/> <path d=\"M67 58.4l3-2.4\" stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".8\"/> <path d=\"M80.6 66c6 6 7 14 4 22\" fill=\"none\" stroke=\"#f2b63d\" stroke-width=\"1.4\" stroke-dasharray=\"2 1.6\"/> </g> <path d=\"M44 74c-4 2-5 6-3 9 1-2 3-3 5-3M76 74c4 2 5 6 3 9-1-2-3-3-5-3\" fill=\"#6b2316\" stroke=\"#0b0e0c\" stroke-width=\"2\" stroke-linejoin=\"round\"/> <g class=\"tk-m tk-m-idle\"><path d=\"M50 76c4 3.4 16 3.4 20 0\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M52 77.4l1.6 2.4 1.6-2\" fill=\"#f4f3ed\" stroke=\"#0b0e0c\" stroke-width=\".8\"/></g> <g class=\"tk-m tk-m-smug\"><path d=\"M47 74c5 7 21 7 26-2-6 2-20 4-26 2z\" fill=\"#3a0f08\" stroke=\"#0b0e0c\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M50 75.4h20l-1.4 1.8H51z\" fill=\"#f4f3ed\"/></g> <g class=\"tk-m tk-m-hurt\"><rect x=\"49\" y=\"73.6\" width=\"22\" height=\"6.4\" rx=\"3\" fill=\"#f4f3ed\" stroke=\"#0b0e0c\" stroke-width=\"2\"/><path d=\"M54.5 73.6v6.4M60 73.6v6.4M65.5 73.6v6.4\" stroke=\"#0b0e0c\" stroke-width=\"1.2\"/></g> <path class=\"tk-m tk-m-panic\" d=\"M49 78c2.6-2.6 5.4-2.6 8 0s5.4 2.6 8 0 3.6-2 6-.6\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/> <path class=\"tk-m tk-m-dead\" d=\"M52 78c4-2 12-2 16 0\" fill=\"none\" stroke=\"#0b0e0c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/> <ellipse class=\"tk-m tk-m-talk\" cx=\"60\" cy=\"77\" rx=\"5\" ry=\"3.4\" fill=\"#3a0f08\" stroke=\"#0b0e0c\" stroke-width=\"1.8\"/> <path class=\"tk-sweat\" d=\"M88 46c-2.4 3.4-3.4 5.6-1.2 7 2.2 1.4 4.4-.6 3.4-3.4z\" fill=\"#7fd8c9\" stroke=\"#0b0e0c\" stroke-width=\"1.4\"/> </g> </svg>"
  };
  function rig(name, host) {
    host.insertAdjacentHTML('beforeend', ART[name]);
    var svg = host.lastElementChild, blinkT = 0, talkT = 0, lookT = 0;
    // One wrapper group for whole-body motion (hops, wobbles, flinches), so it never fights the face or the flip.
    var motion = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    motion.setAttribute('class', 'tk-motion');
    Array.prototype.slice.call(svg.childNodes).forEach(function (n) { if (n.nodeName !== 'defs') motion.appendChild(n); });
    svg.appendChild(motion);
    // Hover floats them (CSS); a tap or click floats them for a moment too, so phones get it as well.
    var floatT = 0;
    host.addEventListener('click', function () {
      host.classList.add('tk-floaty'); clearTimeout(floatT);
      floatT = setTimeout(function () { host.classList.remove('tk-floaty'); }, 2600);
    });
    LOOKERS.push(svg);
    function blink() {
      if (!REDUCED && svg.isConnected) {
        svg.classList.add('blink'); setTimeout(function () { svg.classList.remove('blink'); }, 130);
      }
      blinkT = setTimeout(blink, 2400 + Math.random() * 3600);
    }
    blinkT = setTimeout(blink, 1200 + Math.random() * 2000);
    // Pause the idle loops when nobody can see them (saves battery on phones).
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
      svg.classList.toggle('tk-paused', !e[0].isIntersecting);
    }).observe(svg);
    return {
      el: svg,
      mood: function (m) {
        svg.setAttribute('data-mood', m);
        // restart the body move, so the same mood twice still gets a reaction
        if (!REDUCED) { motion.style.animation = 'none'; motion.getBoundingClientRect(); motion.style.animation = ''; }
      },
      talk: function (ms) {
        clearTimeout(talkT); if (REDUCED) return;
        svg.classList.add('talk'); talkT = setTimeout(function () { svg.classList.remove('talk'); }, Math.min(ms, 2600));
      },
      look: function (x, y, ms) {
        clearTimeout(lookT); svg.style.setProperty('--look-x', x + 'px'); svg.style.setProperty('--look-y', y + 'px');
        lookT = setTimeout(function () { svg.style.removeProperty('--look-x'); svg.style.removeProperty('--look-y'); }, ms || 1400);
      },
      burst: function () {
        if (REDUCED) return;
        for (var i = 0; i < 8; i++) {
          var s = document.createElement('span'); s.className = 'tk-spark';
          s.style.setProperty('--dx', (Math.cos(i / 8 * 6.283) * (34 + Math.random() * 14)).toFixed(1) + 'px');
          s.style.setProperty('--dy', (Math.sin(i / 8 * 6.283) * (30 + Math.random() * 12) - 10).toFixed(1) + 'px');
          s.style.background = ['#b2dd31', '#f2b63d', '#f4f3ed', '#7fd8c9'][i % 4];
          host.appendChild(s); setTimeout(s.remove.bind(s), 900);
        }
      }
    };
  }
  /* Eyes follow the pointer a little (mouse and pen only; touch has no hover). One listener for every character. */
  var LOOKERS = [];
  if (!REDUCED && window.matchMedia && matchMedia('(pointer: fine)').matches) {
    var px = 0, py = 0, queued = false;
    addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY;
      if (queued) return; queued = true;
      requestAnimationFrame(function () {
        queued = false;
        LOOKERS.forEach(function (svg) {
          if (svg.classList.contains('tk-paused') || svg.getAttribute('data-mood') === 'dead') return;
          var r = svg.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
          svg.style.setProperty('--look-x', (dx / d * Math.min(2.2, d / 60)).toFixed(2) + 'px');
          svg.style.setProperty('--look-y', (dy / d * Math.min(1.6, d / 60)).toFixed(2) + 'px');
        });
      });
    }, { passive: true });
  }
  window.TekiArt = { rig: rig, names: Object.keys(ART) };
})();
