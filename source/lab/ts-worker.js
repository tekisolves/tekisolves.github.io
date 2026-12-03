/* Teki Solves TypeScript Lab worker.
   Runs the real TypeScript compiler off the main thread, so typing stays smooth on low-end phones
   and an answer with an infinite loop can be stopped without freezing the page. */
var v = self.location.search;   // the page's cache-busting version, passed on to the files we load
importScripts('ts-compiler.js' + v, 'ts-lib.js' + v, 'ts-engine.js' + v);

self.onmessage = function (e) {
  var m = e.data;
  self.TekiTsEngine.evaluate(self.ts, self.TekiTsLib, m.ch, m.code, m.withTests).then(
    function (res) { self.postMessage({ id: m.id, res: res }); },
    function (err) { self.postMessage({ id: m.id, error: String(err && err.message || err) }); });
};
self.postMessage({ ready: true, version: self.ts.version });
