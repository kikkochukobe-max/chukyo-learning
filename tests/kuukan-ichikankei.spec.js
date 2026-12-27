/* 空間の位置関係マスター（math_js1_kuukan_ichikankei）の回帰テスト
   ・5種類の生成関数すべてが、多数の種で
       - 選択肢が重複せず、正解の index（すべて選ぶ問題は index の配列）が範囲内で、
         ansText・解説の最後の太字と一致する
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」が無い
   ・答えをテストの中で別のやり方で求めなおす
       - 2直線：最小二乗で交点を解いて「ずれが0なら交わる」（ツールはスカラー三重積）
       - 直線と平面：4点の体積（行列式）で「面上・平行」、面の2辺との内積で「垂直」
       - 2平面：面の頂点の、もう一方の面からの高さがみな同じなら平行
       - 展開図：立方体を1マスずつ転がして組み立てる（ツールは面を起こす向きのベクトル）
       - 空間の性質：反例を立方体の座標で確かめる
   ・見取り図の点線（かくれる辺）を、辺の中点から見る人の方へ光線を飛ばして
     ほかの面に当たるかで求めなおして照合する
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない
   ・すべてのモードが 出題→採点→次の問題 まで通る（すべて選ぶ問題もふくむ）
   ・誤答の記録（種・図・選んだもの）から ?retry=1 で同じ問題が出る
   ・中学用の「正解」はんこが出て、次の問題で消える／体験モードは記録しない
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                          */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js1_kuukan_ichikankei.html';

/* api/save_answer.php の figure_is_safe() と同じ検証。
   ⚠ FIG_TAGS / FIG_ATTRS を PHP 側で増やしたらここも合わせること */
const FIG_TAGS = ['svg', 'g', 'line', 'polyline', 'polygon', 'rect', 'circle', 'ellipse', 'path',
  'text', 'tspan', 'defs', 'lineargradient', 'radialgradient', 'stop',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption', 'div', 'span', 'br',
  'b', 'strong', 'i', 'em', 'u', 'small', 'sub', 'sup'];
const FIG_ATTRS = ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points',
  'width', 'height', 'viewbox', 'xmlns', 'preserveaspectratio', 'fill', 'stroke', 'stroke-width',
  'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'font-size', 'font-family',
  'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'transform', 'opacity',
  'fill-opacity', 'class', 'style', 'colspan', 'rowspan', 'id', 'offset', 'stop-color',
  'stop-opacity', 'gradientunits', 'gradienttransform', 'spreadmethod',
  'role', 'aria-label', 'paint-order'];
const KEYS = ['chokusen', 'heimen', 'menmen', 'seishitsu', 'tenkai'];

test('5種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs, n }) => {
    function figBad(s) {
      if (new Blob([s]).size > 20000) return 'too big ' + new Blob([s]).size;
      if (/<!--|<!\[|<\?/.test(s)) return 'comment';
      const found = s.match(/<[^>]*>/g);
      if (!found) return 'no tags';
      for (const tag of found) {
        const t = tag.match(/^<\s*\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/);
        if (!t) return 'bad tag ' + tag;
        if (tags.indexOf(t[1].toLowerCase()) < 0) return 'tag ' + t[1];
        let inner = tag.slice(t[0].length).replace(/\/?\s*>$/, '').trim();
        while (inner !== '') {
          const a = inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/);
          if (!a) return 'bad attr ' + tag;
          if (attrs.indexOf(a[1].toLowerCase()) < 0) return 'attr ' + a[1];
          if (/javascript:|vbscript:|data:|expression\s*\(|url\s*\(|&#/i.test(a[2])) return 'value ' + a[1];
          inner = inner.slice(a[0].length);
        }
      }
      if (s.replace(/<[^>]*>/g, '').indexOf('<') >= 0) return 'raw <';
      return null;
    }
    const bytes = (s) => new Blob([String(s)]).size;
    const errs = [], kinds = {};
    for (const key of Object.keys(window.GENS)) {
      kinds[key] = {};
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 12345) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' [' + (q && q.tag) + ']';
        if (!q) { errs.push(at + ': null'); continue; }
        kinds[key][q.tag] = 1;
        if (q.key !== key) errs.push(at + ': question_key ' + q.key);
        const plains = q.options.map(o => o.plain), okeys = q.options.map(o => o.key);
        if (new Set(plains).size !== plains.length) errs.push(at + ': duplicate ' + plains.join('/'));
        if (new Set(okeys).size !== plains.length) errs.push(at + ': duplicate key');
        let cor;
        if (q.multi) {
          cor = q.correct;
          if (!Array.isArray(cor) || !cor.length || cor.length >= plains.length) errs.push(at + ': multi correct ' + cor);
          if (q.ansText !== cor.map(i => plains[i]).join('、')) errs.push(at + ': ansText');
        } else {
          if (!(q.correct >= 0 && q.correct < plains.length)) errs.push(at + ': correct ' + q.correct);
          if (plains.length < 3) errs.push(at + ': options ' + plains.length);
          if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText');
          cor = [q.correct];
        }
        const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
        const want = cor.map(i => q.options[i].html).join('、');
        if (!b.length || b[b.length - 1].replace(/^<b>|<\/b>$/g, '') !== want) errs.push(at + ': expl answer');
        if (bytes(q.plainQ) > 255) errs.push(at + ': plainQ ' + bytes(q.plainQ));
        if (bytes(q.ansText) > 100) errs.push(at + ': ansText ' + bytes(q.ansText));
        plains.forEach(p => { if (bytes(p) > 100) errs.push(at + ': option too long'); });
        const allPlain = q.plainQ + q.ansText + plains.join('');
        if (/[{}\\^_<]/.test(allPlain)) errs.push(at + ': TeX char or < in plain');
        if (/NaN|undefined|Infinity/.test(allPlain + q.expl + q.fig + q.ansFig)) errs.push(at + ': NaN');
        /* 図：空間の性質だけ図なし。図のある問題は figure_is_safe を通る */
        if (key === 'seishitsu') { if (q.fig) errs.push(at + ': seishitsu has fig'); }
        else {
          if (!q.fig) errs.push(at + ': no fig');
          else { const bad = figBad(q.fig); if (bad) errs.push(at + ': fig ' + bad); }
        }
        /* 文で答える・1つ選ぶ問題は question_choices（2f）も送る。生の < は書かない */
        if (q.printOpts) plains.forEach(p => { if (p.indexOf('<') >= 0) errs.push(at + ': < in choice'); });
        if (q.multi && q.printOpts) errs.push(at + ': multi with printOpts');
        window.rngSeed(seed);
        const q2 = window.GENS[key]();
        if (q2.plainQ !== q.plainQ || q2.fig !== q.fig || q2.ansText !== q.ansText || q2.expl !== q.expl)
          errs.push(at + ': not reproducible');
      }
    }
    return { errs, kinds };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 250 });
  expect(res.errs.slice(0, 20)).toEqual([]);
  /* 出る種類がそろっている */
  expect(Object.keys(res.kinds.chokusen).length).toBe(3);
  expect(Object.keys(res.kinds.heimen).length).toBe(7);
  expect(Object.keys(res.kinds.menmen).length).toBe(5);
  expect(Object.keys(res.kinds.seishitsu).length).toBe(2);
  expect(Object.keys(res.kinds.tenkai).length).toBe(3);
});

test('答えが、テストの中で別のやり方で求めなおした値と一致する', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((n) => {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const nrm = (a) => Math.sqrt(dot(a, a));
    const EPS = 1e-7;
    const det3 = (a, b, c) => dot(a, cross(b, c));
    const E = (S, k) => S.E.find(e => e[0] + e[1] === k);
    const F = (S, k) => S.F.find(f => f.join('') === k);
    const dir = (S, e) => sub(S.P[e[1]], S.P[e[0]]);
    /* 2直線：向きの角のコサインが±1なら平行、ちがえば最小二乗で交点をさがす */
    function LL(S, a, b) {
      const u = dir(S, a), v = dir(S, b);
      if (Math.abs(Math.abs(dot(u, v)) - nrm(u) * nrm(v)) < EPS * nrm(u) * nrm(v)) return 'par';
      const w = sub(S.P[b[0]], S.P[a[0]]);
      const A = dot(u, u), B = -dot(u, v), C = -dot(u, v), D = dot(v, v), r1 = dot(u, w), r2 = -dot(v, w);
      const dt = A * D - B * C, t = (r1 * D - B * r2) / dt, s = (A * r2 - C * r1) / dt;
      const g = sub([S.P[a[0]][0] + t * u[0], S.P[a[0]][1] + t * u[1], S.P[a[0]][2] + t * u[2]],
                    [S.P[b[0]][0] + s * v[0], S.P[b[0]][1] + s * v[1], S.P[b[0]][2] + s * v[2]]);
      return nrm(g) < 1e-6 ? 'int' : 'skew';
    }
    const perpLL = (S, a, b) => LL(S, a, b) === 'int' && Math.abs(dot(dir(S, a), dir(S, b))) < EPS * nrm(dir(S, a)) * nrm(dir(S, b));
    /* 平面：面の最初の3点。点の「体積」＝その点と3点でできる四面体の6倍の体積 */
    const vol = (S, f, p) => det3(sub(S.P[f[1]], S.P[f[0]]), sub(S.P[f[2]], S.P[f[0]]), sub(p, S.P[f[0]]));
    function LP(S, e, f) {
      const v0 = vol(S, f, S.P[e[0]]), v1 = vol(S, f, S.P[e[1]]), sc = nrm(dir(S, e)) * 100;
      if (Math.abs(v0) < EPS * sc && Math.abs(v1) < EPS * sc) return 'on';
      if (Math.abs(v0 - v1) < EPS * sc) return 'par';
      const u = dir(S, e), g1 = sub(S.P[f[1]], S.P[f[0]]), g2 = sub(S.P[f[2]], S.P[f[1]]);
      const pp = Math.abs(dot(u, g1)) < EPS * nrm(u) * nrm(g1) && Math.abs(dot(u, g2)) < EPS * nrm(u) * nrm(g2);
      return pp ? 'perp' : 'obl';
    }
    function PP(S, f1, f2) {
      const hs = f2.map(v => vol(S, f1, S.P[v]));
      if (hs.every(h => Math.abs(h - hs[0]) < 1e-6)) return 'par';
      const n1 = cross(sub(S.P[f1[1]], S.P[f1[0]]), sub(S.P[f1[2]], S.P[f1[0]]));
      const n2 = cross(sub(S.P[f2[1]], S.P[f2[0]]), sub(S.P[f2[2]], S.P[f2[0]]));
      return Math.abs(dot(n1, n2)) < EPS * nrm(n1) * nrm(n2) ? 'perp' : 'obl';
    }
    /* 展開図：立方体を1マスずつ転がす。world = M・local + t */
    function rollNet(cells) {
      const idx = {}; cells.forEach((c, i) => { idx[c[0] + ',' + c[1]] = i; });
      const T = []; T[0] = { M: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [cells[0][0], cells[0][1], 0] };
      const q = [0];
      const rot = (v, ax, sg) => { const r = v.slice(); const u = v[ax], z = v[2]; if (sg > 0) { r[ax] = z; r[2] = -u; } else { r[ax] = -z; r[2] = u; } return r; };
      while (q.length) {
        const i = q.shift(), c = cells[i];
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const j = idx[(c[0] + dx) + ',' + (c[1] + dy)];
          if (j == null || T[j]) return;
          const ax = dx ? 0 : 1, sg = dx || dy;
          const A = [0, 0, 0]; A[ax] = sg > 0 ? c[ax] + 1 : c[ax];
          const cols = [0, 1, 2].map(k => rot([T[i].M[0][k], T[i].M[1][k], T[i].M[2][k]], ax, sg));
          const M = [0, 1, 2].map(r => [cols[0][r], cols[1][r], cols[2][r]]);
          const tt = rot(sub(T[i].t, A), ax, sg);
          T[j] = { M, t: [tt[0] + A[0], tt[1] + A[1], tt[2] + A[2]] };
          q.push(j);
        });
      }
      const toLocal = (i, w) => { const d = sub(w, T[i].t); return [0, 1, 2].map(k => T[i].M[0][k] * d[0] + T[i].M[1][k] * d[1] + T[i].M[2][k] * d[2]); };
      /* 頂点の文字（上の行から左から A〜N）と、組み立てたときの位置 */
      const cs = {};
      cells.forEach(c => [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(o => { cs[(c[0] + o[0]) + ',' + (c[1] + o[1])] = [c[0] + o[0], c[1] + o[1]]; }));
      const cor = Object.values(cs).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      const lab = {}; cor.forEach((p, i) => { lab[p[0] + ',' + p[1]] = 'ABCDEFGHIJKLMN'[i]; });
      const pos = {};
      cells.forEach((c, i) => [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(o => {
        const x = c[0] + o[0], y = c[1] + o[1];
        pos[lab[x + ',' + y]] = toLocal(i, [x, y, 0]).map(v => Math.round(v)).join(',');
      }));
      const normal = cells.map((c, i) => toLocal(i, [c[0], c[1], -1]).map((v, k) => Math.round(v - toLocal(i, [c[0], c[1], 0])[k])).join(','));
      return { pos, normal };
    }
    const errs = []; let cnt = 0;
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < n; i++) {
        const seed = (i * 2246822519 + 777) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key](), c = q.chk, S = c.S;
        const at = key + ' seed=' + seed + ' [' + q.tag + '] ' + c.t;
        const ansSet = q.multi ? q.correct.map(k => q.options[k].key).sort() : [q.options[q.correct].key];
        const same = (want) => JSON.stringify(want.slice().sort()) === JSON.stringify(ansSet);
        cnt++;
        if (c.t === 'LL') { if (q.options[q.correct].key !== 'R:' + LL(S, E(S, c.a), E(S, c.b))) errs.push(at); }
        else if (c.t === 'LLall' || c.t === 'LLcnt') {
          const e = E(S, c.e), list = S.E.filter(o => o !== e).filter(o =>
            c.rel === 'perp' ? perpLL(S, e, o) : LL(S, e, o) === c.rel);
          if (c.t === 'LLall' && !same(list.map(o => 'E' + o[0] + o[1]))) errs.push(at + ' ' + ansSet);
          if (c.t === 'LLcnt' && q.options[q.correct].key !== 'C' + list.length) errs.push(at);
        }
        else if (c.t === 'LP') { if (q.options[q.correct].key !== 'LP:' + LP(S, E(S, c.e), F(S, c.f))) errs.push(at); }
        else if (c.t === 'FtoE') { const f = F(S, c.f); if (!same(S.E.filter(o => LP(S, o, f) === c.rel).map(o => 'E' + o[0] + o[1]))) errs.push(at); }
        else if (c.t === 'EtoF') { const e = E(S, c.e); if (!same(S.F.filter(f => LP(S, e, f) === c.rel).map(f => 'F' + f.join('')))) errs.push(at); }
        else if (c.t === 'DistE' || c.t === 'DistN') {
          /* 答えの辺は点Xを通り、面に垂直で、もう一方のはしが面上 */
          const f = F(S, c.f), e = c.t === 'DistE' ? E(S, c.ans) : null;
          const cand = S.E.filter(o => (o[0] === c.x || o[1] === c.x) && f.indexOf(o[0] === c.x ? o[1] : o[0]) >= 0 && LP(S, o, f) === 'perp');
          if (cand.length !== 1) errs.push(at + ' cand ' + cand.length);
          else if (c.t === 'DistE' && (cand[0] !== e || q.options[q.correct].key !== 'E' + c.ans)) errs.push(at);
          else if (c.t === 'DistN') {
            const L = nrm(dir(S, cand[0]));
            /* 点と平面の距離（体積÷底の平行四辺形の面積）とも一致 */
            const h = Math.abs(vol(S, f, S.P[c.x])) / nrm(cross(sub(S.P[f[1]], S.P[f[0]]), sub(S.P[f[2]], S.P[f[0]])));
            if (Math.abs(L - c.val) > 1e-9 || Math.abs(h - c.val) > 1e-9 || q.options[q.correct].val !== c.val) errs.push(at + ' ' + L + ' ' + h);
            /* 長さは図に書いてある */
            if (q.fig.indexOf('>' + c.val + 'cm<') < 0) errs.push(at + ' length not on fig');
          }
        }
        else if (c.t === 'PP') { if (q.options[q.correct].key !== 'PP:' + PP(S, F(S, c.f1), F(S, c.f2))) errs.push(at); }
        else if (c.t === 'PPall') { const f = F(S, c.f); if (!same(S.F.filter(g => g !== f && PP(S, f, g) === c.rel).map(g => 'F' + g.join('')))) errs.push(at); }
        else if (c.t === 'Kousen') {
          const f1 = F(S, c.f1), f2 = F(S, c.f2);
          const both = S.E.filter(o => LP(S, o, f1) === 'on' && LP(S, o, f2) === 'on');
          if (both.length !== 1 || q.options[q.correct].key !== 'E' + both[0][0] + both[0][1]) errs.push(at);
        }
        else if (c.t === 'DistFF') {
          const f1 = F(S, c.f1), f2 = F(S, c.f2);
          const h = Math.abs(vol(S, f1, S.P[f2[0]])) / nrm(cross(sub(S.P[f1[1]], S.P[f1[0]]), sub(S.P[f1[2]], S.P[f1[0]])));
          if (PP(S, f1, f2) !== 'par' || Math.abs(h - c.val) > 1e-9 || q.options[q.correct].val !== c.val) errs.push(at + ' ' + h);
          if (q.fig.indexOf('>' + c.val + 'cm<') < 0) errs.push(at + ' length not on fig');
        }
        else if (c.t === 'Plane') {
          const yes = ['一直線上にない3点', '交わる2直線', '平行な2直線', '1つの直線と、その上にない1点'];
          const hit = c.list.filter(s => (yes.indexOf(s) >= 0) === c.yes);
          if (hit.length !== 1 || hit[0] !== c.ans) errs.push(at);
        }
        else if (c.t === 'Stmt') {
          const hit = c.ids.filter(id => window.stmtById(id).ok === c.trueQ);
          if (hit.length !== 1 || hit[0] !== c.ans) errs.push(at);
        }
        else if (c.t.indexOf('Net') === 0) {
          const R = rollNet(c.cells);
          if (new Set(R.normal).size !== 6) errs.push(at + ' not a cube');
          if (c.t === 'NetFace') { if (R.normal[c.i].split(',').map(Number).map(v => -v).join(',') !== R.normal[c.ans]) errs.push(at); }
          if (c.t === 'NetPoint') {
            const w = Object.keys(R.pos).filter(l => l !== c.v && R.pos[l] === R.pos[c.v]);
            if (!same(w.map(l => 'P' + l))) errs.push(at);
          }
          if (c.t === 'NetEdge') {
            if (R.pos[c.a] !== R.pos[c.ans[0]] || R.pos[c.b] !== R.pos[c.ans[1]]) errs.push(at);
            /* まちがいの選択肢は重ならない辺 */
            q.options.forEach((o, k) => {
              if (k === q.correct) return;
              const l = o.plain.replace('辺', '').split('');
              const p = [R.pos[l[0]], R.pos[l[1]]].sort().join('|');
              if (p === [R.pos[c.a], R.pos[c.b]].sort().join('|')) errs.push(at + ' wrong option glues ' + o.plain);
            });
          }
        }
        else errs.push(at + ' unknown');
      }
    }
    return { errs, cnt };
  }, 300);
  expect(res.errs.slice(0, 20)).toEqual([]);
  expect(res.cnt).toBe(1500);
});

test('空間の性質の反例が、立方体の座標で本当に反例になっている', async ({ page }) => {
  await page.goto(URL);
  const bad = await page.evaluate(() => {
    const S = window.cubeEx();
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const L = (k) => [S.P[k[0]], S.P[k[1]]];
    const d = (l) => sub(l[1], l[0]);
    const par = (a, b) => { const u = d(a), v = d(b); return Math.abs(Math.abs(dot(u, v)) - Math.sqrt(dot(u, u) * dot(v, v))) < 1e-9; };
    const meetPerp = (a, b) => (a[0] === b[0] || a[0] === b[1] || a[1] === b[0] || a[1] === b[1]) && Math.abs(dot(d(a), d(b))) < 1e-9;
    const nrm = (fk) => window.cubeEx().N[fk];
    const lineParPlane = (l, fk) => { const f = S.F.find(x => x.join('') === fk); const n = nrm(fk);
      return Math.abs(dot(d(l), n)) < 1e-9 && Math.abs(dot(sub(l[0], S.P[f[0]]), n)) > 1e-9; };
    const linePerpPlane = (l, fk) => { const n = nrm(fk), u = d(l); return Math.abs(Math.abs(dot(u, n)) - Math.sqrt(dot(u, u))) < 1e-9; };
    const planePerp = (a, b) => Math.abs(dot(nrm(a), nrm(b))) < 1e-9;
    const ok = {
      2: meetPerp(L('AB'), L('BF')) && meetPerp(L('BF'), L('FG')) && !par(L('AB'), L('FG')),
      3: meetPerp(L('AB'), L('BF')) && meetPerp(L('BC'), L('BF')) && !par(L('AB'), L('BC')),
      5: lineParPlane(L('AB'), 'EFGH') && lineParPlane(L('BC'), 'EFGH') && !par(L('AB'), L('BC')),
      7: lineParPlane(L('AD'), 'EFGH') && lineParPlane(L('AD'), 'BCGF') && planePerp('EFGH', 'BCGF'),
      9: planePerp('ABFE', 'EFGH') && planePerp('EFGH', 'BCGF') && planePerp('ABFE', 'BCGF'),
      11: !par(L('AB'), L('CG')) && Math.abs(dot(sub(S.P.B, S.P.A), [ (S.P.G[1]-S.P.C[1])*(S.P.C[2]-S.P.A[2]) - (S.P.G[2]-S.P.C[2])*(S.P.C[1]-S.P.A[1]), (S.P.G[2]-S.P.C[2])*(S.P.C[0]-S.P.A[0]) - (S.P.G[0]-S.P.C[0])*(S.P.C[2]-S.P.A[2]), (S.P.G[0]-S.P.C[0])*(S.P.C[1]-S.P.A[1]) - (S.P.G[1]-S.P.C[1])*(S.P.C[0]-S.P.A[0]) ])) > 1e-9,   /* 4点が同じ平面上にない＝交わらない */
      14: meetPerp(L('AB'), L('BG')) && !linePerpPlane(L('BG'), 'ABCD'),
      15: linePerpPlane(L('AE'), 'EFGH') && lineParPlane(L('AB'), 'EFGH') && meetPerp(L('AE'), L('AB')),
      16: lineParPlane(L('AB'), 'EFGH') && !par(L('AB'), L('FG')),
    };
    const out = [];
    window.STMTS.filter(s => !s.ok).forEach(s => { if (!ok[s.id]) out.push(s.id + ' ' + s.t); });
    if (window.STMTS.filter(s => !s.ok).length !== Object.keys(ok).length) out.push('count');
    return out;
  });
  expect(bad).toEqual([]);
});

test('見取り図の点線（かくれる辺）が、光線を飛ばして求めた見え方と一致する', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const V = window.VIEW, w = [V.a, -1, V.b];    /* 見る人の方へ */
    /* 光線 m + t w が面 f（凸多角形）の内側に当たるか */
    function hits(S, f, m) {
      const P = f.map(v => S.P[v]), n = cross(sub(P[1], P[0]), sub(P[2], P[0]));
      const dn = dot(w, n);
      if (Math.abs(dn) < 1e-12) return false;
      const t = dot(sub(P[0], m), n) / dn;
      if (t < 1e-6) return false;
      const x = [m[0] + t * w[0], m[1] + t * w[1], m[2] + t * w[2]];
      let sg = 0;
      for (let i = 0; i < P.length; i++) {
        const s = dot(cross(sub(P[(i + 1) % P.length], P[i]), sub(x, P[i])), n);
        if (Math.abs(s) < 1e-9) continue;
        if (sg && Math.sign(s) !== sg) return false;
        sg = Math.sign(s);
      }
      return true;
    }
    const errs = []; let lines = 0, hidden = 0;
    const kinds = Object.keys(window.SOLID_MK);
    for (const k of kinds) {
      for (let i = 0; i < 6; i++) {
        window.rngSeed(31 + i * 101);
        const S = window.SOLID_MK[k](i % 2 === 0);
        const box = document.createElement('div');
        box.innerHTML = window.solidFig(S, {});
        S.E.forEach(e => {
          const key = e[0] + e[1];
          const m = S.P[e[0]].map((v, j) => (v + S.P[e[1]][j]) / 2);
          const hid = S.F.some(f => !(f.indexOf(e[0]) >= 0 && f.indexOf(e[1]) >= 0) && hits(S, f, m));
          const el = box.querySelector('line.e.' + key);
          if (!el) { errs.push(k + ' no line ' + key); return; }
          lines++;
          const dashed = el.hasAttribute('stroke-dasharray');
          if (hid) hidden++;
          if (dashed !== hid) errs.push(k + ' ' + key + ' dashed=' + dashed + ' ray=' + hid);
          if (el.classList.contains('h') !== dashed) errs.push(k + ' class h ' + key);
        });
        /* 頂点の文字はぜんぶ1回ずつ */
        const labs = [...box.querySelectorAll('text.v')].map(t => t.textContent).sort();
        if (JSON.stringify(labs) !== JSON.stringify(Object.keys(S.P).sort())) errs.push(k + ' labels ' + labs);
      }
    }
    return { errs, lines, hidden };
  });
  expect(res.errs.slice(0, 20)).toEqual([]);
  expect(res.hidden).toBeGreaterThan(50);
});

test('図の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const errs = []; let figs = 0;
    for (const key of ['chokusen', 'heimen', 'menmen', 'tenkai']) {
      for (let i = 0; i < 60; i++) {
        window.rngSeed(9000 + i * 37);
        const q = window.GENS[key]();
        for (const f of [q.fig, q.ansFig]) {
          if (!f) continue;
          figs++;
          host.innerHTML = f;
          const svg = host.querySelector('svg');
          const vb = svg.viewBox.baseVal;
          const bs = [...svg.querySelectorAll('text')].map(t => ({ s: t.textContent, b: t.getBBox() }));
          bs.forEach(x => {
            if (x.b.x < vb.x - 0.5 || x.b.y < vb.y - 0.5 || x.b.x + x.b.width > vb.x + vb.width + 0.5 || x.b.y + x.b.height > vb.y + vb.height + 0.5)
              errs.push(key + ' ' + i + ' outside ' + x.s);
          });
          for (let a = 0; a < bs.length; a++) for (let b = a + 1; b < bs.length; b++) {
            const A = bs[a].b, B = bs[b].b;
            const ox = Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x);
            const oy = Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y);
            if (ox > 1.5 && oy > 1.5) errs.push(key + ' ' + i + ' overlap ' + bs[a].s + '/' + bs[b].s);
          }
        }
      }
    }
    host.remove();
    return { errs, figs };
  });
  expect(res.errs.slice(0, 20)).toEqual([]);
  expect(res.figs).toBeGreaterThan(300);
});

test('すべてのモードが 出題→採点→次の問題 まで通る（すべて選ぶ問題もふくむ）', async ({ page }) => {
  await page.goto(URL);
  for (const m of [...KEYS, 'mix']) {
    await page.click('.m-card[data-mode="' + m + '"]');
    for (let k = 0; k < 6; k++) {
      const q = await page.evaluate(() => ({ multi: window.cur.multi, correct: window.cur.correct }));
      const pickIdx = q.multi ? q.correct : [q.correct];
      for (const i of pickIdx) await page.click('.optBtn[data-idx="' + i + '"]');
      await page.click('#checkBtn');
      await expect(page.locator('#fbMsg')).toHaveText(/正解/);
      await expect(page.locator('#scoreOk')).toHaveText(String(k + 1));
      /* すべての選択肢に答え合わせの印が付く */
      const marks = await page.evaluate(() => [...document.querySelectorAll('.optBtn')].map(b => b.getAttribute('data-divp-mark')));
      expect(marks.every(x => x)).toBe(true);
      await page.click('#nextBtn');
    }
    await page.click('#homeBtn');
  }
});

test('すべて選ぶ問題は、1つでも足りない・多いと不正解で、選ばなかった正解に印が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window._sent = []; window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); }; });
  await page.click('.m-card[data-mode="tenkai"]');
  /* すべて選ぶ問題が出るまで進める */
  for (let t = 0; t < 40; t++) {
    if (await page.evaluate(() => window.cur.multi)) break;
    await page.evaluate(() => window.newQuestion());
  }
  const q = await page.evaluate(() => ({ multi: window.cur.multi, correct: window.cur.correct, n: window.cur.options.length }));
  expect(q.multi).toBe(true);
  /* 正解のうち1つと、まちがいを1つ選ぶ */
  const wrong = [...Array(q.n).keys()].find(i => q.correct.indexOf(i) < 0);
  await page.click('.optBtn[data-idx="' + q.correct[0] + '"]');
  await page.click('.optBtn[data-idx="' + wrong + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#fbMsg')).toHaveText(/おしい/);
  const marks = await page.evaluate(() => [...document.querySelectorAll('.optBtn')].map(b => b.getAttribute('data-divp-mark')));
  expect(marks[q.correct[0]]).toBe('correct');
  expect(marks[wrong]).toBe('wrong');
  q.correct.slice(1).forEach(i => expect(marks[i]).toBe('answer'));
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  expect(sent[0].ok).toBe(false);
  expect(sent[0].p.question_choices).toBeNull();          /* 問題文と図だけで紙で解ける */
  expect(sent[0].p.wrong_answer).toContain('、');
  /* 答え合わせのあとは、答えの点に緑の丸がついた図になる */
  await expect(page.locator('#figArea .figcap')).toHaveText('緑が答え');
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window._sent = []; window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); }; });
  await page.click('.m-card[data-mode="heimen"]');
  for (let t = 0; t < 40; t++) {
    if (await page.evaluate(() => !window.cur.multi)) break;
    await page.evaluate(() => window.newQuestion());
  }
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig, n: window.cur.options.length, ci: window.cur.correct, po: window.cur.printOpts }));
  await page.click('.optBtn[data-idx="' + ((shown.ci + 1) % shown.n) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('heimen');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_figure).toContain('<svg');
  if (shown.po) expect(p.question_choices.length).toBe(shown.n);
  expect(p.wrong_answer).not.toBe(p.correct_answer);

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }, { question_params: { m: 'nai', s: 1 } }]);
    window.initRetry();
  }, p.question_params);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const again = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(again).toEqual({ text: shown.text, fig: shown.fig });
  await page.click('.optBtn[data-idx="0"]');
  await page.click('#checkBtn');
  await page.click('#nextBtn');
  await expect(page.locator('#retryBanner')).toContainText('おつかれさま');
});

test('中学用の「正解」はんこが結線され、次の問題で消える', async ({ page }) => {
  await page.goto(URL);
  expect(await page.evaluate(() => !!window.__divpCorrectJHLoaded)).toBe(true);
  await page.click('.m-card[data-mode="menmen"]');
  const q = await page.evaluate(() => ({ multi: window.cur.multi, correct: window.cur.correct }));
  for (const i of (q.multi ? q.correct : [q.correct])) await page.click('.optBtn[data-idx="' + i + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('体験モード：辺をタップすると色分けされ、学習記録には書かない', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window._sent = 0; window.Divp.answer = () => { window._sent++; }; });
  await page.click('#taikenBtn');
  await expect(page.locator('#tkInfo')).toContainText('ねじれの位置（4本）');   /* 直方体の辺AB */
  await page.locator('#tkFig line.hit[data-e="CG"]').dispatchEvent('click');
  await expect(page.locator('#tkInfo')).toContainText('えらんだ辺：辺CG');
  await expect(page.locator('#tkInfo')).toContainText('平行（3本）：辺AE、辺BF、辺DH');
  await page.click('#tkWhat button[data-w="face"]');
  await page.click('#tkFaces button[data-f="EFGH"]');
  await expect(page.locator('#tkInfo')).toContainText('面と垂直な辺：辺AE、辺BF、辺CG、辺DH');
  await page.click('#tkView');
  await page.click('#tkHome');
  expect(await page.evaluate(() => [window._sent, window.VIEW.a > 0])).toEqual([0, true]);
});

test('印刷シートが 問題・答え とも A4 1枚におさまる', async ({ page }) => {
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const out = {};
    for (const mode of Object.keys(window.PRINT_KEYS)) {
      let maxQ = 0, maxA = 0;
      for (let t = 0; t < 25; t++) {
        document.getElementById('printArea').innerHTML = window.buildPrint(mode);
        const sh = document.querySelectorAll('#printArea .sheet');
        maxQ = Math.max(maxQ, sh[0].getBoundingClientRect().height);
        maxA = Math.max(maxA, sh[1].getBoundingClientRect().height);
      }
      out[mode] = { q: Math.round(maxQ), a: Math.round(maxA) };
    }
    return out;
  });
  for (const mode of Object.keys(res)) {
    expect(res[mode].q, mode + ' 問題 ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
    expect(res[mode].a, mode + ' 答え ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
  }
});
