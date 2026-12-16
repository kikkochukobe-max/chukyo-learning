/* 平面図形マスター（math_js1_heimen_zukei）の回帰テスト
   ・6種類の生成関数すべてが、多数の種で
       - 選択肢の数が決まりどおりで重複せず、正解が ansText・解説の最後の太字と一致する
       - 数の答えは、ほかの選択肢に同じ値が無い
       - 図に書いた長さ・角（○cm・○°・x）、問題文に書いた長さが図の上の実際の値と一致し、
         直角の印・平行の印・等しい長さ/角の印・直線や円の上の点も図のとおりになっている
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」が無い
   ・答えの中身を図から確かめる
       - 直線・線分・半直線／平行と垂直の記号／∠の表し方 が図のとおり
       - 方眼の移動（平行・回転・対称）で、正解の三角形だけがその移動で重なる
       - 対応する点・線分・角、作図の図（垂直二等分線・角の二等分線・垂線）、最短の道のり
       - おうぎ形・組み合わせた図形は、色をつけた部分の面積・周、赤い線の長さを
         ブラウザで実際に測って答えと照合する
   ・文字が線にかかる図（chk.warn）がほとんど無い／文字が viewBox の外にはみ出さず重ならない
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題（文で答える問題は question_choices も送る）
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                           */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js1_heimen_zukei.html';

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

/* メニューのカード（＝ランダムに入る種類）と、「おうぎ形」カードの下の しぼったモード */
const CARD_KEYS = ['chokusen', 'idou', 'sakuzu', 'en', 'ougi', 'ougi_riyou'];
const SUB_KEYS = ['ougi_ko', 'ougi_menseki', 'ougi_shuu', 'ougi_kaku'];
const KEYS = [...CARD_KEYS, ...SUB_KEYS];
/* 選択肢の数が4つでない種類（3つの用語から選ぶもの・方眼で見つかった三角形の数だけ出すもの） */
const NOPT = {
  '何の作図か': [3], 'どの移動か': [3], 'どの作図を使うか': [3, 4],
  '平行移動': [3, 4], '回転移動': [3, 4], '対称移動': [3, 4], '最短の道のり': [3, 4],
};

test('10種類の生成関数が 選択肢・答え・図の値・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs, n, nopt }) => {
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
    let geoChecked = 0, warned = 0, count = 0, noFig = 0;
    for (const key of Object.keys(window.GENS)) {
      kinds[key] = {};
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 12345) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' [' + (q && q.tag) + ']';
        if (!q) { errs.push(at + ': null'); continue; }
        count++;
        kinds[key][q.tag] = 1;
        if (q.key !== key) errs.push(at + ': question_key ' + q.key);
        const len = q.options.length;
        const want = nopt[q.tag] || [4];
        if (want.indexOf(len) < 0) errs.push(at + ': options ' + len);
        const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key);
        if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
        if (new Set(keys).size !== len) errs.push(at + ': duplicate key ' + keys.join('/'));
        if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long');
          if (/NaN|undefined|Infinity/.test(o.html + o.plain)) errs.push(at + ': NaN option');
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        if (bytes(q.plainQ) > 255) errs.push(at + ': plainQ ' + bytes(q.plainQ) + 'B ' + q.plainQ);
        /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f）。
           「F(」は分数の印 F(分子/分母) のときだけ */
        const allPlain = q.plainQ + q.ansText + plains.join('');
        if (/[{}\\^_<]/.test(allPlain)) errs.push(at + ': TeX char or < in plain');
        if (/F\(/.test(allPlain.replace(/F\(\d+\/\d+\)/g, ''))) errs.push(at + ': stray F( in plain');
        /* 解説の最後の太字＝正解の選択肢（画面と同じ書き方） */
        const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
        if (!b.length || b[b.length - 1].replace(/^<b>|<\/b>$/g, '') !== q.options[q.correct].html)
          errs.push(at + ': expl answer ' + (b[b.length - 1] || '-') + ' != ' + q.options[q.correct].html);
        const c = q.chk || {};
        if (typeof c.val === 'number') {
          const same = q.options.filter(o => typeof o.val === 'number' && Math.abs(o.val - c.val) < 1e-6);
          if (same.length !== 1 || same[0] !== q.options[q.correct]) errs.push(at + ': value ' + c.val + ' in ' + plains.join('/'));
          if (!(c.val > 0)) errs.push(at + ': answer not positive ' + c.val);
        } else if (c.key) {
          if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
        } else errs.push(at + ': no chk');
        /* 図に書いた長さ・角＝図の上の実際の値（[種類, 実際, 書いた値]） */
        (c.geo || []).forEach(([kind, real, w]) => {
          geoChecked++;
          if (!(Math.abs(real - w) < 0.01)) errs.push(at + ': ' + kind + ' ' + real + ' != ' + w);
          if (/^ang|^eq|^cang/.test(kind) && !(real >= 10)) errs.push(at + ': angle too small to draw ' + real);
        });
        if (c.warn) warned++;
        if (!q.fig) noFig++;
        else {
          const bad = figBad(q.fig);
          if (bad) errs.push(at + ': FIGURE ' + bad);
          if (/F\(/.test(q.fig)) errs.push(at + ': F( marker in figure text');
        }
        ['qHtml', 'plainQ', 'expl', 'fig', 'tag', 'label'].forEach(f => {
          if (/NaN|undefined|Infinity|\[object/.test(String(q[f]))) errs.push(at + ': NaN in ' + f);
        });
        /* 種方式：同じ種からまったく同じ問題 */
        window.rngSeed(seed);
        const q2 = window.GENS[key]();
        if (q2.fig !== q.fig || q2.ansText !== q.ansText || q2.plainQ !== q.plainQ ||
            q2.options.map(o => o.plain).join('|') !== plains.join('|') || q2.correct !== q.correct)
          errs.push(at + ': not reproducible from the same seed');
      }
    }
    const tagCount = {};
    Object.keys(kinds).forEach(k => { tagCount[k] = Object.keys(kinds[k]).length; });
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount, geoChecked, warned, count, noFig };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 500, nopt: NOPT });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  expect(res.geoChecked).toBeGreaterThan(4000);
  /* 文字が線・ほかの文字にかかった図は 1% 未満 */
  expect(res.warned, res.warned + ' / ' + res.count).toBeLessThan(res.count * 0.01);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ chokusen: 7, idou: 7, sakuzu: 7, en: 6, ougi: 7, ougi_riyou: 8,
    ougi_ko: 1, ougi_menseki: 2, ougi_shuu: 1, ougi_kaku: 1 });
});

test('答えの中身が図のとおり（記号・∠の名前・移動・対応・作図・最短の道のり）', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((n) => {
    const errs = [], seen = {};
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
    const len = (v) => Math.hypot(v[0], v[1]);
    const unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l]; };
    const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
    const ang = (v, a, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(a, v)), unit(sub(b, v)))))) * 180 / Math.PI;
    const dir = (v) => Math.round(((Math.atan2(v[1], v[0]) * 180 / Math.PI) + 360) % 360 * 2) / 2;
    const ptKey = (T) => T.map(p => p[0] + ',' + p[1]).sort().join(' ');
    const rot = (T, O, k) => T.map(p => { let x = p[0] - O[0], y = p[1] - O[1]; for (let i = 0; i < k; i++) { const t = x; x = -y; y = t; } return [O[0] + x, O[1] + y]; });
    const refl = (T, ax) => T.map(p => ax.v ? [2 * ax.k - p[0], p[1]] : [p[0], 2 * ax.k - p[1]]);
    const sides = (T) => [len(sub(T[0], T[1])), len(sub(T[1], T[2])), len(sub(T[2], T[0]))].map(v => Math.round(v * 1000)).sort((a, b) => a - b).join(',');
    const distLine = (p, a, b) => Math.abs(cross(sub(b, a), sub(p, a))) / len(sub(b, a));
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < n; i++) {
        const seed = (i * 2246822519 + 99) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const c = q.chk || {}, at = key + ' seed=' + seed + ' [' + q.tag + ']', ans = q.ansText;
        const opts = q.options.map(o => o.plain);
        seen[q.tag] = (seen[q.tag] || 0) + 1;
        if (q.tag === '直線・線分・半直線') {
          const want = { '直線AB': [true, true], '線分AB': [false, false], '半直線AB': [false, true], '半直線BA': [true, false] }[ans];
          if (!want || want[0] !== c.extA || want[1] !== c.extB) errs.push(at + ': ' + ans + ' ext ' + c.extA + c.extB);
        }
        if (q.tag === '平行と垂直') {
          const P = c.P;
          const truth = opts.map(s => {
            const m = s.match(/^([A-D])([A-D])(∥|⊥)([A-D])([A-D])$/);
            if (!m) return null;
            const u = sub(P[m[2]], P[m[1]]), v = sub(P[m[5]], P[m[4]]);
            return m[3] === '∥' ? Math.abs(cross(u, v)) < 1e-9 : Math.abs(dot(u, v)) < 1e-9;
          });
          truth.forEach((t, k) => { if (t !== (k === q.correct)) errs.push(at + ': ' + opts[k] + ' is ' + t); });
        }
        if (q.tag === '角の表し方') {
          const P = c.P, [v, a, b] = c.mark;
          const want = [dir(sub(P[a], P[v])), dir(sub(P[b], P[v]))].sort().join('/');
          opts.forEach((s, k) => {
            const m = s.match(/^∠([A-D])([A-D])([A-D])$/);
            if (!m) { errs.push(at + ': bad name ' + s); return; }
            const got = [dir(sub(P[m[1]], P[m[2]])), dir(sub(P[m[3]], P[m[2]]))].sort().join('/');
            const same = m[2] === v && got === want;
            if (same !== (k === q.correct)) errs.push(at + ': ' + s + ' same=' + same);
          });
        }
        if (c.tris) {
          const T = c.tris, A = T['ア'], ask = c.ask;
          Object.keys(T).forEach(L => { if (sides(T[L]) !== sides(A)) errs.push(at + ': ' + L + ' not congruent'); });
          if (ask.kind === 'which') {
            const B = T['イ'], d0 = sub(B[0], A[0]);
            const tr = [1, 2].every(k => len(sub(sub(B[k], A[k]), d0)) < 1e-9);
            const sameOri = Math.sign(cross(sub(A[1], A[0]), sub(A[2], A[0]))) === Math.sign(cross(sub(B[1], B[0]), sub(B[2], B[0])));
            const want = tr ? '平行移動' : sameOri ? '回転移動' : '対称移動';
            if (want !== ans) errs.push(at + ': which ' + want + ' != ' + ans);
          } else {
            Object.keys(T).filter(L => L !== 'ア').forEach(L => {
              const B = T[L];
              let hit;
              if (ask.kind === 'T') { const d0 = sub(B[0], A[0]); hit = A.every((p, k) => len(sub(sub(B[k], p), d0)) < 1e-9); }
              else if (ask.kind === 'R') hit = ptKey(B) === ptKey(rot(A, ask.O, ask.k));
              else hit = ptKey(B) === ptKey(refl(A, ask.ax));
              if (hit !== (L === ans)) errs.push(at + ': ' + L + ' hit=' + hit + ' ans=' + ans);
            });
          }
        }
        if (q.tag === '対応する点と線分' || q.tag === '対応する角') {
          const P = c.P;
          const segLen = (s) => len(sub(P[s[0]], P[s[1]]));
          if (ans === 'AD⊥ℓ') {
            const u = unit(sub(c.L[1], c.L[0])), w = unit(sub(P.D, P.A));
            if (Math.abs(dot(u, w)) > 1e-9) errs.push(at + ': AD not perpendicular');
            const m = [(P.A[0] + P.D[0]) / 2, (P.A[1] + P.D[1]) / 2];
            if (distLine(m, c.L[0], c.L[1]) > 1e-9) errs.push(at + ': midpoint not on l');
            ['AD∥ℓ', 'AB⊥ℓ', 'AB∥ℓ'].forEach(s => {
              const seg = s.slice(0, 2), v2 = unit(sub(P[seg[1]], P[seg[0]]));
              const t = s[2] === '⊥' ? Math.abs(dot(u, v2)) < 0.05 : Math.abs(cross(u, v2)) < 0.05;
              if (t) errs.push(at + ': distractor true ' + s);
            });
          } else if (ans === 'DM') {
            const am = segLen('AM');
            if (Math.abs(segLen('DM') - am) > 1e-9) errs.push(at + ': DM != AM');
            opts.forEach((s, k) => { if (k !== q.correct && Math.abs(segLen(s) - am) < 0.25) errs.push(at + ': ' + s + ' close to AM'); });
          } else if (ans === 'BE') {
            const ad = sub(P.D, P.A);
            opts.forEach((s, k) => {
              const w = sub(P[s[1]], P[s[0]]), good = len(sub(w, ad)) < 1e-9 || len([w[0] + ad[0], w[1] + ad[1]]) < 1e-9;
              if (good !== (k === q.correct)) errs.push(at + ': ' + s + ' translate=' + good);
            });
          } else if (ans === '∠BOE') {
            const th = ang(P.O, P.A, P.D);
            if (Math.abs(th - c.th) > 1e-6 || Math.abs(ang(P.O, P.B, P.E) - th) > 1e-6) errs.push(at + ': BOE != AOD');
            opts.forEach((s, k) => { if (k !== q.correct && Math.abs(ang(P.O, P[s[1]], P[s[3]]) - th) < 5) errs.push(at + ': ' + s + ' close'); });
          } else errs.push(at + ': unknown answer ' + ans);
        }
        if (q.tag === '何の作図か') {
          const K = c.cons, Ld = unit(sub(K.L[1], K.L[0]));
          const want = { pb: '垂直二等分線', ab: '角の二等分線', perp: '垂線' }[K.kind];
          if (want !== ans) errs.push(at + ': ' + K.kind + ' answered ' + ans);
          if (K.kind === 'pb') {
            const m = [(K.A[0] + K.B[0]) / 2, (K.A[1] + K.B[1]) / 2];
            if (distLine(m, K.L[0], K.L[1]) > 1e-9 || Math.abs(dot(Ld, unit(sub(K.B, K.A)))) > 1e-9) errs.push(at + ': not a perpendicular bisector');
            K.X.forEach(x => { if (Math.abs(len(sub(x, K.A)) - len(sub(x, K.B))) > 1e-9) errs.push(at + ': arc point not equidistant'); });
          } else if (K.kind === 'ab') {
            if (Math.abs(ang(K.O, K.X, K.L[1]) - ang(K.O, K.L[1], K.Y)) > 1e-6) errs.push(at + ': not a bisector');
            if (distLine(K.X2[2], K.L[0], K.L[1]) > 1e-9) errs.push(at + ': arc crossing not on the line');
          } else {
            if (Math.abs(dot(Ld, unit(sub(K.l[1], K.l[0])))) > 1e-9 || distLine(K.P, K.L[0], K.L[1]) > 1e-9) errs.push(at + ': not a perpendicular');
          }
          /* コンパスの弧の両はしが作図の点を通る（弧が交わるところに線がある） */
          K.arcs.forEach(a => { if (!(a.r > 0)) errs.push(at + ': bad arc'); });
        }
        if (q.tag === '最短の道のり') {
          const f = x => len(sub(c.A, [x, 0])) + len(sub(c.B, [x, 0]));
          const vals = c.xs.map(f), mi = vals.indexOf(Math.min(...vals));
          if (['ア', 'イ', 'ウ', 'エ'][mi] !== c.ans || c.ans !== ans) errs.push(at + ': shortest ' + mi + ' ans ' + ans);
          const px = c.B[0] * c.A[1] / (c.A[1] + c.B[1]);
          if (Math.abs(c.xs[mi] - px) > 1e-9) errs.push(at + ': answer is not the reflection point');
          for (let k = 1; k < c.xs.length; k++) if (c.xs[k] - c.xs[k - 1] < 1.19) errs.push(at + ': points too close');
        }
      }
    }
    return { errs: errs.slice(0, 25), total: errs.length, seen };
  }, 600);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  ['直線・線分・半直線', '平行と垂直', '角の表し方', '平行移動', '回転移動', '対称移動', 'どの移動か',
   '対応する点と線分', '対応する角', '何の作図か', '最短の道のり'].forEach(t => {
    expect(res.seen[t] || 0, t).toBeGreaterThan(20);
  });
});

test('おうぎ形・組み合わせた図形は、図を実際に測ると答えになる', async ({ page }) => {
  /* 図の線を1500点に分けて測るので重い（しぼったモード4つを足して、2つ並べて動かすと60秒をこえた） */
  test.setTimeout(120000);
  await page.goto(URL);
  await page.evaluate((k) => { window.SUB_KEYS_T = k; }, SUB_KEYS);
  const res = await page.evaluate((n) => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:320px';
    document.body.appendChild(host);
    const errs = [], kinds = {};
    function polyArea(el) {
      const L = el.getTotalLength(), N = 1500;
      let s = 0, p0 = el.getPointAtLength(0), prev = p0;
      for (let i = 1; i <= N; i++) {
        const p = el.getPointAtLength(L * i / N);
        s += prev.x * p.y - p.x * prev.y;
        prev = p;
      }
      s += prev.x * p0.y - p0.x * prev.y;
      return Math.abs(s) / 2;
    }
    for (const key of ['ougi', 'ougi_riyou', 'en', ...window.SUB_KEYS_T]) {
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 4242) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const c = q.chk || {};
        if (!c.measure) continue;
        const at = key + ' seed=' + seed + ' [' + q.tag + '] ' + c.measure;
        host.innerHTML = q.fig;
        const shade = [...host.querySelectorAll('path')].filter(e => e.getAttribute('fill') === '#F6CFC7');
        const red = [...host.querySelectorAll('path,line')].filter(e => e.getAttribute('stroke') === '#C73E2E' && e.getAttribute('stroke-width') === '3');
        let got;
        if (c.measure === 'area') got = shade.reduce((s, e) => s + polyArea(e), 0) / (c.sc * c.sc);
        else if (c.measure === 'peri') got = shade.reduce((s, e) => s + e.getTotalLength(), 0) / c.sc;
        else got = red.reduce((s, e) => s + (e.tagName === 'line'
          ? Math.hypot(e.x2.baseVal.value - e.x1.baseVal.value, e.y2.baseVal.value - e.y1.baseVal.value)
          : e.getTotalLength()), 0) / c.sc;
        if (c.measure !== 'len' && !shade.length) errs.push(at + ': no shaded path');
        if (c.measure === 'len' && !red.length) errs.push(at + ': no red line');
        if (!(Math.abs(got - c.val) <= c.val * 0.004)) errs.push(at + ': measured ' + got.toFixed(3) + ' != ' + c.val.toFixed(3));
        kinds[q.tag + ':' + c.measure] = (kinds[q.tag + ':' + c.measure] || 0) + 1;
      }
    }
    host.remove();
    return { errs: errs.slice(0, 20), total: errs.length, kinds };
  }, 160);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  /* 測った種類：おうぎ形7種類のうち図で答えが測れる5種類＋組み合わせた図形8種類（面積・周） */
  const tags = Object.keys(res.kinds);
  ['円周と面積:area', '円周と面積:len', '弧の長さ:len', 'おうぎ形の面積:area', 'おうぎ形の周の長さ:peri',
   '弧の長さと半径から面積:area', '正方形とおうぎ形:area', '正方形とおうぎ形:peri', '葉っぱの形:area', '葉っぱの形:peri',
   '半円の組み合わせ:area', '半円の組み合わせ:peri', 'おうぎ形の差:area', 'おうぎ形の差:peri', 'おうぎ形と三角形:area',
   '4つのおうぎ形:area', '4つのおうぎ形:peri', '正方形と円:area', '円と正方形:area'].forEach(t => {
    expect(tags, t).toContain(t);
  });
});

test('図の無い問題は、問題文だけで解ける種類にかぎる', async ({ page }) => {
  await page.goto(URL);
  const tags = await page.evaluate(() => {
    const out = {};
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 400; i++) {
        window.rngSeed((i * 40503 + 7) >>> 0 || 1);
        const q = window.GENS[key]();
        if (!q.fig) out[q.tag] = 1;
      }
    }
    return Object.keys(out).sort();
  });
  expect(tags).toEqual(['用語と記号', '移動の性質と用語', '作図の性質', 'どの作図を使うか', '作図でできる角',
    '円の性質', '中心角と弧・面積', '円の何分のいくつ',
    /* おうぎ形を しぼったモードの「図なし」の半分 */
    '弧の長さ', 'おうぎ形の面積', 'おうぎ形の周の長さ', '中心角を求める', '弧の長さと半径から面積'].sort());
});

test('おうぎ形を しぼったモードは 図あり・図なしが半々で、図なしは問題文だけで解ける（直径で与える問題も）', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((subs) => {
    const out = {}, errs = [];
    for (const key of subs) {
      let fig = 0, nofig = 0, diam = 0;
      for (let i = 0; i < 400; i++) {
        const seed = (i * 2654435761 + 777) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' [' + q.tag + ']';
        if (q.fig) {
          fig++;
          /* 直径で与えるのは図なしだけ（図には半径を書いているため） */
          if (/直径/.test(q.plainQ)) errs.push(at + ': diameter with figure');
          continue;
        }
        nofig++;
        if (/直径/.test(q.plainQ)) {
          diam++;
          /* 直径の値から半径を出す手順が解説にあり、「直径のまま公式に入れた」まちがいが選択肢にある */
          const d = +q.plainQ.match(/直径(\d+)cm/)[1];
          if (q.expl.indexOf((d) + '÷2＝' + (d / 2) + 'cm') < 0) errs.push(at + ': no d/2 step');
          if (q.options.length !== 4) errs.push(at + ': options');
        }
        /* 図なしは「図の x」を書かない・図を前提にした言い方をしない */
        if (/∠|図/.test(q.qHtml.replace(/<[^>]*>/g, '') + q.label)) errs.push(at + ': refers to figure ' + q.qHtml);
        if (q.chk.measure) errs.push(at + ': measure without figure');
        /* 問題文に半径がある。弧の長さ・面積・中心角のうち2つ目の手がかりもある */
        const t = q.plainQ;
        if (!/(半径|直径)\d+cm/.test(t)) errs.push(at + ': no radius ' + t);
        if (!/中心角\d+°|弧の長さ ?\S+cm|面積 ?\S+cm²/.test(t)) errs.push(at + ': no 2nd value ' + t);
      }
      out[key] = { fig, nofig, diam };
    }
    /* まとめの「おうぎ形」は今までどおりすべて図がある */
    for (let i = 0; i < 300; i++) {
      window.rngSeed((i * 40503 + 5) >>> 0 || 1);
      if (!window.GENS.ougi().fig) { errs.push('ougi without figure'); break; }
    }
    return { out, errs: errs.slice(0, 15) };
  }, SUB_KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  for (const key of SUB_KEYS) {
    const { fig, nofig, diam } = res.out[key];
    expect(fig, key).toBeGreaterThan(140);
    expect(nofig, key).toBeGreaterThan(140);
    /* 図なしの3回に1回くらいが直径 */
    expect(diam, key).toBeGreaterThan(nofig * 0.2);
    expect(diam, key).toBeLessThan(nofig * 0.5);
  }
});

test('正解の選択肢のかたよりが無い（選択肢の場所にちらばる）', async ({ page }) => {
  await page.goto(URL);
  const pos = await page.evaluate(() => {
    const out = {};
    for (const key of Object.keys(window.GENS)) {
      const c = [0, 0, 0, 0];
      for (let i = 0; i < 600; i++) {
        window.rngSeed((i * 40503 + 99) >>> 0 || 1);
        const q = window.GENS[key]();
        if (q.options.length === 4) c[q.correct]++;
      }
      out[key] = c;
    }
    return out;
  });
  for (const key of Object.keys(pos)) {
    const total = pos[key].reduce((a, b) => a + b, 0);
    expect(total, key).toBeGreaterThan(200);
    pos[key].forEach(c => expect(c, key + ' ' + pos[key].join(',')).toBeGreaterThan(total * 0.14));
  }
});

test('図の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(() => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:300px';
    document.body.appendChild(host);
    const errs = [], laps = [];
    let checked = 0;
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 150; i++) {
        const seed = (i * 2246822519 + 7) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        if (!q.fig) continue;
        host.innerHTML = q.fig;
        const svg = host.querySelector('svg');
        svg.style.width = '300px';
        const R = svg.getBoundingClientRect();
        const boxes = [];
        host.querySelectorAll('text').forEach(t => {
          const r = t.getBoundingClientRect();
          checked++;
          if (r.left < R.left - 0.5 || r.right > R.right + 0.5 || r.top < R.top - 0.5 || r.bottom > R.bottom + 0.5)
            errs.push(key + ' seed=' + seed + ' "' + t.textContent + '"');
          boxes.push({ r, s: t.textContent });
        });
        for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
          const A = boxes[a].r, B = boxes[b].r;
          const w = Math.min(A.right, B.right) - Math.max(A.left, B.left);
          const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
          if (w <= 0 || h <= 0) continue;
          const small = Math.min(A.width * A.height, B.width * B.height);
          if (w * h > small * 0.2) laps.push(key + ' seed=' + seed + ' [' + q.tag + '] "' + boxes[a].s + '" × "' + boxes[b].s + '"');
        }
      }
    }
    host.remove();
    return { errs: errs.slice(0, 15), total: errs.length, checked, laps: laps.slice(0, 30), lapTotal: laps.length };
  });
  expect(out.checked).toBeGreaterThan(2000);
  expect(out.errs, out.errs.join('\n')).toEqual([]);
  expect(out.laps, out.lapTotal + ' overlaps\n' + out.laps.join('\n')).toEqual([]);
});

test('中学用の「正解」はんこが結線され、次の問題で消える', async ({ page }) => {
  await page.goto(URL);
  const wired = await page.evaluate(() => ({
    jh: !!window.__divpCorrectJHLoaded,
    kirakira: typeof window.DivpKirakira === 'function',
  }));
  expect(wired).toEqual({ jh: true, kirakira: false });
  await page.click('.m-card[data-mode="ougi"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの7枚＋おうぎ形の小ボタン4つと、ランダムがカードの種類をぜんぶ出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...CARD_KEYS, 'mix']);
  const subs = await page.locator('.m-subbtn').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(subs).toEqual(SUB_KEYS);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...CARD_KEYS].sort());
  const printModes = await page.locator('.m-print-btns button').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(printModes).toEqual([...CARD_KEYS, 'mix']);
  /* しぼったモードも、画面の「🖨 プリント」でそのモードの紙が出る（ランダムに化けない） */
  const pk = await page.evaluate(() => window.PRINT_KEYS);
  for (const k of SUB_KEYS) expect(pk[k], k).toEqual(Array(6).fill(k));
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  for (const mode of [...KEYS, 'mix']) {
    await page.click('.m-card[data-mode="' + mode + '"], .m-subbtn[data-mode="' + mode + '"]');
    for (let i = 0; i < 4; i++) {
      const n = await page.evaluate(() => window.cur.options.length);
      await expect(page.locator('.optBtn')).toHaveCount(n);
      /* 選択肢の中身は1つの span にまとまっている（分数が flex でばらけない） */
      await expect(page.locator('.optBtn > .ov')).toHaveCount(n);
      const hasFig = await page.evaluate(() => !!window.cur.fig);
      await expect(page.locator('#figArea svg')).toHaveCount(hasFig ? 1 : 0);
      const k = await page.evaluate(() => window.curKey);
      expect(await page.evaluate(m => window.MODE_KEYS[m], mode)).toContain(k);
      const ci = await page.evaluate(() => window.cur.correct);
      const pick = i === 3 ? (ci + 1) % n : ci;
      await page.click('.optBtn[data-idx="' + pick + '"]');
      await page.click('#checkBtn');
      await expect(page.locator('#feedback')).toHaveClass(/show/);
      await expect(page.locator('.optBtn[data-divp-mark="' + (i === 3 ? 'answer' : 'correct') + '"]')).toHaveCount(1);
      await page.click('#nextBtn');
    }
    if (mode !== 'mix') await expect(page.locator('#qTag')).toBeVisible();
    else await expect(page.locator('#qTag')).toBeHidden();
    await page.click('#homeBtn');
  }
  expect(errors).toEqual([]);
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  /* 図のある数の問題が出るまで進める（おうぎ形はすべて図がある） */
  await page.click('.m-card[data-mode="ougi"]');
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  const ci = await page.evaluate(() => window.cur.correct);
  const n = await page.evaluate(() => window.cur.options.length);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % n) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('ougi');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_figure).toContain('<svg');
  expect(p.question_choices).toBeNull();
  expect(p.wrong_answer).not.toBe(p.correct_answer);

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }, { question_params: { m: 'nai', s: 1 } }]);
    window.initRetry();
  }, p.question_params);
  /* 知らないモードの pending は飛ばす */
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const again = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(again).toEqual(shown);
  /* 1周したらモード選択にもどって案内が出る */
  await page.click('.optBtn[data-idx="0"]');
  await page.click('#checkBtn');
  await page.click('#nextBtn');
  await expect(page.locator('#retryBanner')).toContainText('おつかれさま');
});

test('おうぎ形を しぼったモードの図なしの誤答も、?retry=1 で同じ問題（図なし）が出る', async ({ page }) => {
  await page.goto(URL);
  const seed = await page.evaluate(() => {
    for (let i = 1; i < 4000; i++) {
      const s = (i * 2654435761 + 12345) >>> 0 || 1;
      window.rngSeed(s);
      if (!window.GENS.ougi_kaku().fig) return s;
    }
    return 0;
  });
  expect(seed).toBeGreaterThan(0);
  await page.evaluate((seed) => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
    window.Divp.getRetries = () => Promise.resolve([{ question_params: { m: 'ougi_kaku', s: seed } }]);
    window.initRetry();
  }, seed);
  await expect(page.locator('#qTag')).toContainText('中心角を求める');
  await expect(page.locator('#figArea svg')).toHaveCount(0);
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('ougi_kaku');
  expect(p.question_params).toEqual({ m: 'ougi_kaku', s: seed });
  expect(p.question_figure).toBeNull();
  expect(p.correct_answer).toMatch(/^\d+°$/);
});

/* 種類 tag の問題が出る種をさがして、?retry=1 の流れで出す */
async function showTag(page, key, tag) {
  const seed = await page.evaluate(({ key, tag }) => {
    for (let i = 1; i < 4000; i++) {
      const s = (i * 2654435761 + 12345) >>> 0 || 1;   /* 本物の種（rngPick）と同じく32bitに散らす */
      window.rngSeed(s);
      if (window.GENS[key]().tag === tag) return s;
    }
    return 0;
  }, { key, tag });
  expect(seed, tag).toBeGreaterThan(0);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.evaluate(({ key, seed }) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: { m: key, s: seed } }]);
    window.initRetry();
  }, { key, seed });
  await expect(page.locator('#qTag')).toContainText(tag);
  const ci = await page.evaluate(() => window.cur.correct);
  const n = await page.evaluate(() => window.cur.options.length);
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  await page.click('.optBtn[data-idx="' + ((ci + 1) % n) + '"]');
  await page.click('#checkBtn');
  return { p: (await page.evaluate(() => window._sent))[0].p, shown };
}

test('文で答える問題（平行と垂直）は question_choices も送る', async ({ page }) => {
  await page.goto(URL);
  const { p, shown } = await showTag(page, 'chokusen', '平行と垂直');
  await expect(page.locator('.optBtn.txt')).toHaveCount(4);
  expect(p.question_choices.map(c => c.v)).toEqual(shown);
  expect(p.question_choices.every(c => c.t === 'tex' && c.v.indexOf('<') < 0)).toBe(true);
  expect(p.question_figure).toContain('<svg');
});

test('方眼の三角形を記号で選ぶ問題は、図に記号があるので question_choices を送らない', async ({ page }) => {
  await page.goto(URL);
  const { p } = await showTag(page, 'idou', '回転移動');
  expect(p.question_choices).toBeNull();
  expect(p.question_figure).toContain('>ア<');
  expect(p.question_figure).toContain('>O<');
  expect(p.correct_answer).toMatch(/^[イウエオ]$/);
});

test('π の答えは分数を F(分子/分母) で記録し、画面は分数の形で出す', async ({ page }) => {
  await page.goto(URL);
  /* 弧の長さで π の係数が分数になる種をさがす */
  const seed = await page.evaluate(() => {
    for (let i = 1; i < 4000; i++) {
      const s = (i * 2654435761 + 12345) >>> 0 || 1;
      window.rngSeed(s);
      const q = window.GENS.ougi();
      if (q.tag === '弧の長さ' && /^F\(\d+\/\d+\)πcm$/.test(q.ansText)) return s;
    }
    return 0;
  });
  expect(seed).toBeGreaterThan(0);
  await page.evaluate((seed) => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
    window.Divp.getRetries = () => Promise.resolve([{ question_params: { m: 'ougi', s: seed } }]);
    window.initRetry();
  }, seed);
  const ci = await page.evaluate(() => window.cur.correct);
  await expect(page.locator('.optBtn[data-idx="' + ci + '"] .fr')).toHaveCount(1);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.correct_answer).toMatch(/^F\(\d+\/\d+\)πcm$/);
  /* 分子・分母の数字が左右にずれない（分数の箱が flex アイテムにばらけていない） */
  const box = await page.locator('.optBtn[data-idx="' + ci + '"] .fr').evaluate(e => {
    const a = e.children[0].getBoundingClientRect(), b = e.children[1].getBoundingClientRect();
    return { top: a.top < b.top, dx: Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2) };
  });
  expect(box.top).toBe(true);
  expect(box.dx).toBeLessThan(2);
});

test('印刷シートが 問題・答え とも A4 1枚におさまる', async ({ page }) => {
  /* 紙の中身のはば：210mm − 左右 11mm ＝ 188mm ≒ 711px、高さ 297 − 20 ＝ 277mm ≒ 1047px */
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const out = {};
    for (const mode of Object.keys(window.PRINT_KEYS)) {
      let maxQ = 0, maxA = 0;
      for (let t = 0; t < 30; t++) {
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
