/* 手書き英単語（english_js1_tegaki）のテスト用「線の字」。
   小文字26字を、ブロック体の書き順に近い線（折れ線・弧）で組んだもの。
   座標は 基線 y=0・x の高さ 1・上に 1.8・下に -0.8。inkFor() がキャンバスの論理座標
   （4線の基線 y=120・1すき間 40）の [[x...],[y...],[t...]] の配列にする。
   ブラウザ（page.addInitScript）でも node でも読める。 */
(function (root) {
  var P = function () { return Array.prototype.slice.call(arguments); };
  var arc = function (cx, cy, rx, ry, a0, a1, n) {
    n = n || 16; var o = [];
    for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return o;
  };
  var F = {
    a: { w: .8, s: [arc(.35, .5, .35, .5, 0, -360), P([.7, 1], [.7, 0])] },
    b: { w: .8, s: [P([0, 1.8], [0, 0]), arc(.35, .5, .35, .5, 180, -180)] },
    c: { w: .75, s: [arc(.38, .5, .38, .5, 40, 320)] },
    d: { w: .8, s: [arc(.35, .5, .35, .5, 0, 360), P([.7, 1.8], [.7, 0])] },
    e: { w: .8, s: [[[0, .5], [.7, .5]].concat(arc(.36, .5, .36, .5, 0, 320))] },
    f: { w: .6, s: [arc(.45, 1.5, .25, .3, 20, 180).concat([[.2, 0]]), P([0, 1], [.5, 1])] },
    g: { w: .8, s: [arc(.35, .5, .35, .5, 0, 360), [[.7, 1], [.7, -.4]].concat(arc(.35, -.4, .35, .4, 0, -150))] },
    h: { w: .75, s: [P([0, 1.8], [0, 0]), [[0, .6]].concat(arc(.35, .6, .35, .4, 180, 0), [[.7, 0]])] },
    i: { w: .3, s: [P([.1, 1], [.1, 0]), P([.1, 1.45], [.11, 1.5])] },
    j: { w: .4, s: [[[.3, 1], [.3, -.4]].concat(arc(.1, -.4, .2, .4, 0, -180)), P([.3, 1.45], [.31, 1.5])] },
    k: { w: .7, s: [P([0, 1.8], [0, 0]), P([.6, 1], [0, .4]), P([.2, .55], [.65, 0])] },
    l: { w: .3, s: [P([.1, 1.8], [.1, 0])] },
    m: { w: 1.1, s: [P([0, 1], [0, 0]), [[0, .7]].concat(arc(.25, .7, .25, .3, 180, 0), [[.5, 0]]), [[.5, .7]].concat(arc(.75, .7, .25, .3, 180, 0), [[1, 0]])] },
    n: { w: .75, s: [P([0, 1], [0, 0]), [[0, .6]].concat(arc(.35, .6, .35, .4, 180, 0), [[.7, 0]])] },
    o: { w: .8, s: [arc(.36, .5, .36, .5, 90, 450)] },
    p: { w: .8, s: [P([0, 1], [0, -.8]), arc(.35, .5, .35, .5, 180, 540)] },
    q: { w: .8, s: [arc(.35, .5, .35, .5, 0, 360), P([.7, 1], [.7, -.8])] },
    r: { w: .55, s: [P([0, 1], [0, 0]), [[0, .6]].concat(arc(.3, .6, .3, .35, 180, 45))] },
    s: { w: .65, s: [arc(.3, .75, .28, .25, 20, 270).concat(arc(.3, .25, .28, .25, 90, -160))] },
    t: { w: .55, s: [[[.2, 1.5], [.2, .15]].concat(arc(.4, .15, .2, .15, 180, 330)), P([0, 1], [.5, 1])] },
    u: { w: .75, s: [[[0, 1], [0, .4]].concat(arc(.35, .4, .35, .4, 180, 360), [[.7, 1]]), P([.7, 1], [.7, 0])] },
    v: { w: .75, s: [P([0, 1], [.35, 0], [.7, 1])] },
    w: { w: 1.1, s: [P([0, 1], [.25, 0], [.5, .8], [.75, 0], [1, 1])] },
    x: { w: .7, s: [P([0, 1], [.65, 0]), P([.65, 1], [0, 0])] },
    y: { w: .75, s: [P([0, 1], [.35, 0]), P([.7, 1], [.2, -.8])] },
    z: { w: .7, s: [P([0, 1], [.65, 1], [0, 0], [.65, 0])] }
  };
  /* word を左から書いた線。gap＝文字のあいだ（x の高さに対する比） */
  function inkFor(word, opt) {
    opt = opt || {};
    var scale = opt.scale || 40, base = opt.base || 120, x = opt.ox || 20, gap = opt.gap == null ? .25 : opt.gap;
    var strokes = [], t = 0;
    String(word).toLowerCase().split('').forEach(function (ch) {
      var L = F[ch]; if (!L) { x += .6 * scale; return; }
      L.s.forEach(function (s) {
        var xs = [], ys = [], ts = [];
        s.forEach(function (p) { xs.push(Math.round(x + p[0] * scale)); ys.push(Math.round(base - p[1] * scale)); ts.push(t += 8); });
        strokes.push([xs, ys, ts]); t += 120;
      });
      x += (L.w + gap) * scale;
    });
    return { strokes: strokes, width: Math.round(x + (opt.ox || 20)) };
  }
  root.TegakiFont = { inkFor: inkFor, letters: Object.keys(F) };
  if (typeof module !== 'undefined') module.exports = root.TegakiFont;
})(typeof window !== 'undefined' ? window : globalThis);
