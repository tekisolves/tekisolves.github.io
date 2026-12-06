/* Engagement beacon: how long a page is actually read and how far it is scrolled.
   No cookies, no storage, no ids. Skipped when the browser asks not to be tracked (GPC or DNT).
   Sends one tiny message when the page is hidden or closed, plus a few Lab moments.
   The endpoint is set at build time (BEACON_URL); without it this file does nothing. */
(function () {
  var url = document.currentScript && document.currentScript.dataset.url;
  if (!url || !navigator.sendBeacon) return;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  var w = Math.min(screen.width, innerWidth);
  var dev = w < 600 ? 'phone' : w < 1024 ? 'tablet' : 'desktop';
  var path = location.pathname;
  var shown = 0, since = document.visibilityState === 'visible' ? Date.now() : 0, deepest = 0;

  function depth() {
    var h = document.documentElement.scrollHeight - innerHeight;
    var pct = h > 0 ? Math.round(scrollY / h * 100) : 100;
    if (pct > deepest) deepest = Math.min(100, pct);
  }
  function send(kind, item) {
    var secs = shown + (since ? (Date.now() - since) / 1000 : 0);
    var body = JSON.stringify({ p: path, k: kind, d: dev, i: item || '', t: Math.round(secs), s: deepest });
    try { navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' })); } catch (e) {}
  }
  addEventListener('scroll', depth, { passive: true });
  depth();

  var sent = false;
  function leave() {
    if (since) { shown += (Date.now() - since) / 1000; since = 0; }
    if (!sent) { sent = true; send('page'); }   // one page message per visit
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') leave(); else since = Date.now();
  });
  addEventListener('pagehide', leave);   // closing or navigating away (some browsers skip visibilitychange)

  // Money moments: clicks to a store (Gumroad, itch.io) and to the Bug of the week sign-up. Item = the product's slug.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var u; try { u = new URL(a.href); } catch (err) { return; }
    if (!/(^|\.)(gumroad\.com|itch\.io)$/.test(u.hostname)) return;
    var slug = (u.pathname.split('/').filter(Boolean).pop() || u.hostname.split('.')[0]).toLowerCase();
    send(/subscribe/.test(u.pathname) ? 'subscribe-click' : 'buy-click', slug);
  }, true);

  // Lab moments: which challenges people start, pass and need hints on.
  var started = {};
  addEventListener('teki:lab', function (e) {
    var t = e.detail && e.detail.type, id = (e.detail && e.detail.id) || (window.TekiLabApi && TekiLabApi.id) || '';
    if (t === 'type' && !started[id]) { started[id] = 1; send('lab-start', id); }
    else if (t === 'pass' || t === 'fail' || t === 'hint') send('lab-' + t, id);
  });
})();
