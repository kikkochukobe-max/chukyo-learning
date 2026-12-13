/* 証明マスター（math_js2_shoumei）の回帰テスト
   ・7種類の生成関数すべてが、多数の種で
       - 選択肢が4つ（「対応する辺・角」「斜辺はどれ」だけ3つ）で重複せず、正解が ansText と一致する
       - 数の答えは生成時の答え(chk.ans)・解説の最後の太字と一致し、ほかの選択肢に同じ値が無い
       - 文の答えは解説の最後の太字と一致する
       - 図に書いた角・等しい角の印・平行の印・等しい長さの印・直角の印・辺の長さ・辺の上の点が
         図の上の実際の値と一致する
       - 証明の穴埋めは、穴の正解が図の上で成り立ち、まちがいの選択肢がはっきり成り立たない
         （式・共通な辺・合同の頂点の順・面積の引き算と足し算を、このテストの中の別の計算で照合）
       - 「どの三角形の合同を示すか」は正解の組だけが合同、「面積が等しい三角形」は正解だけが同じ面積
       - 図と証明（question_figure）が save_answer.php の figure_is_safe() を通り、20000バイト以内
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」が無い
   ・25本の証明がどれも穴埋めに出る
   ・文字が線にかかる図（chk.warn）がほとんど無い
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通り、証明の穴に正解が書きこまれる
   ・誤答の記録から ?retry=1 で同じ問題（図＋穴のあいた証明・選択肢も送る）
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                           */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js2_shoumei.html';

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

const KEYS = ['goudou', 'kakikata', 'nitouhen', 'chokkaku', 'heikou4', 'tokubetsu', 'menseki'];

test('7種類の生成関数が 選択肢・答え・図・証明の中身・種の再現性を満たす', async ({ page }) => {
  test.setTimeout(240_000);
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
    const num = s => Number(String(s).replace(/<[^>]*>/g, '').replace(/[^0-9.\-]/g, ''));

    /* ---- 図の上で計算しなおす道具（生成側の計算とは別に書いたもの） ---- */
    const D = (P, a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
    function ang(P, s) {           /* "ABC" → ∠ABC（度） */
      const v = P[s[1]], a = P[s[0]], b = P[s[2]];
      const u1 = [a[0] - v[0], a[1] - v[1]], u2 = [b[0] - v[0], b[1] - v[1]];
      const c = (u1[0] * u2[0] + u1[1] * u2[1]) / Math.hypot(...u1) / Math.hypot(...u2);
      return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
    }
    function area(P, s) {
      let t = 0;
      for (let i = 0; i < s.length; i++) {
        const p = P[s[i]], q = P[s[(i + 1) % s.length]];
        t += p[0] * q[1] - q[0] * p[1];
      }
      return Math.abs(t) / 2;
    }
    function dirDeg(P, s) { return Math.atan2(P[s[1]][1] - P[s[0]][1], P[s[1]][0] - P[s[0]][0]) * 180 / Math.PI; }
    /* 関係の文字列を図の上で評価：{ holds, clearlyFalse } */
    function value(P, t) {
      let m;
      if ((m = /^(?:△|四角形)([A-Z]{3,4})$/.exec(t))) return { k: 'area', v: area(P, m[1]) };
      if ((m = /^∠([A-Z]{3})$/.exec(t))) return { k: 'ang', v: ang(P, m[1]) };
      if ((m = /^(\d+)°$/.exec(t))) return { k: 'ang', v: +m[1] };
      if ((m = /^([A-Z]{2})$/.exec(t))) return { k: 'len', v: D(P, m[1][0], m[1][1]) };
      return null;
    }
    function judge(P, t) {
      let m;
      if ((m = /^([A-Z]{2})∥([A-Z]{2})$/.exec(t)) || (m = /^([A-Z]{2})⊥([A-Z]{2})$/.exec(t))) {
        let d = Math.abs(dirDeg(P, m[1]) - dirDeg(P, m[2])) % 180;
        if (d > 90) d = 180 - d;                       /* 2直線のなす角 0〜90° */
        const want = t.indexOf('∥') >= 0 ? 0 : 90;
        return { holds: Math.abs(d - want) < 1e-6, off: Math.abs(d - want) >= 3 };
      }
      const vs = t.split('=').map(p => value(P, p));
      if (vs.length < 2 || vs.some(v => !v) || vs.some(v => v.k !== vs[0].k)) return null;
      let gap = 0;
      vs.forEach(v => { gap = Math.max(gap, vs[0].k === 'ang' ? Math.abs(v.v - vs[0].v) / 3 : Math.abs(v.v - vs[0].v) / vs[0].v / 0.05); });
      return { holds: gap < 1e-6, off: gap >= 1 };
    }
    /* △XYZ と △UVW が「この頂点の順で」合同か（3辺をくらべる） */
    function congIn(P, l, r) {
      let g = 0;
      for (let i = 0; i < 3; i++) {
        const a = D(P, l[i], l[(i + 1) % 3]), b = D(P, r[i], r[(i + 1) % 3]);
        g = Math.max(g, Math.abs(a - b) / a / 0.05);
      }
      return g;
    }
    /* どんな順でも合同になりうるか（辺を長さの順にくらべる） */
    function congAny(P, l, r) {
      const s = t => [0, 1, 2].map(i => D(P, t[i], t[(i + 1) % 3])).sort((x, y) => x - y);
      const a = s(l), b = s(r);
      let g = 0;
      for (let i = 0; i < 3; i++) g = Math.max(g, Math.abs(a[i] - b[i]) / a[i] / 0.05);
      return g;
    }
    function slotErr(c, txt, want) {
      const P = c.P, sl = c.slot;
      if (sl.k === 'eq') {
        const j = judge(P, txt);
        if (!j) return 'cannot judge ' + txt;
        return want ? (j.holds ? null : 'not true ' + txt) : (j.off ? null : 'not clearly false ' + txt);
      }
      if (sl.k === 'common') {
        const ok = txt.replace(/^∠/, '').split('').every(ch => c.tris[0].indexOf(ch) >= 0 && c.tris[1].indexOf(ch) >= 0);
        return ok === want ? null : 'common ' + txt;
      }
      if (sl.k === 'cong') {
        const g = congIn(P, sl.left, txt.replace(/^△/, ''));
        return want ? (g < 1e-6 ? null : 'cong not true ' + txt) : (g >= 1 ? null : 'cong not clearly false ' + txt);
      }
      if (sl.k === 'areaSub' || sl.k === 'areaAdd') {
        const x = value(P, txt).v, W = area(P, sl.whole), Pa = area(P, sl.part);
        const g = sl.k === 'areaSub' ? Math.abs(W - x - Pa) / Pa / 0.05 : Math.abs(W - Pa - x) / W / 0.05;
        return want ? (g < 1e-6 ? null : 'area not true ' + txt) : (g >= 1 ? null : 'area not clearly false ' + txt);
      }
      return null;   /* word（根拠・合同条件のことば）は解説の太字で照合する */
    }

    const errs = [], kinds = {}, tpls = {};
    let geoChecked = 0, slotChecked = 0, warned = 0, count = 0;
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
        const three = q.tag === '対応する辺・角' || (q.tag === '斜辺と合同条件' && !!q.fig);
        if (len !== (three ? 3 : 4)) errs.push(at + ': options ' + len);
        const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key);
        if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
        if (new Set(keys).size !== len) errs.push(at + ': duplicate key ' + keys.join('/'));
        if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + o.plain);
          if (/NaN|undefined|Infinity/.test(o.html + o.plain)) errs.push(at + ': NaN option');
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        if (bytes(q.plainQ) > 255) errs.push(at + ': plainQ ' + bytes(q.plainQ) + 'B ' + q.plainQ);
        /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f） */
        if (/[{}\\^_<]/.test(q.plainQ + q.ansText + plains.join(''))) errs.push(at + ': TeX char or < in plain');
        const c = q.chk || {};
        const bolds = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
        const lastB = bolds.length ? bolds[bolds.length - 1].replace(/<\/?b>/g, '') : '';
        if (typeof c.ans === 'number') {
          if (!Number.isInteger(c.ans) || c.ans <= 0) errs.push(at + ': answer not a positive integer ' + c.ans);
          if (Math.abs(num(q.ansText) - c.ans) > 1e-6) errs.push(at + ': ans ' + q.ansText + ' != ' + c.ans);
          if (!bolds.length) errs.push(at + ': no bold answer');
          else if (Math.abs(num(lastB) - c.ans) > 1e-6) errs.push(at + ': expl ' + lastB + ' != ' + c.ans);
          plains.forEach((p, k) => {
            if (k !== q.correct && Math.abs(num(p) - c.ans) < 1e-9) errs.push(at + ': same value ' + p);
          });
        } else if (c.key) {
          if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
          /* 文の答えは解説の最後の太字にも出る */
          const plain = lastB.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
          if (plain !== plains[q.correct]) errs.push(at + ': expl answer ' + plain + ' != ' + plains[q.correct]);
        } else errs.push(at + ': no chk');

        /* 証明の穴埋め：正解は図の上で成り立ち、まちがいははっきり成り立たない */
        if (c.slot) {
          tpls[c.tpl] = (tpls[c.tpl] || 0) + 1;
          if (plains[q.correct] !== c.slot.t) errs.push(at + ': slot answer');
          const e0 = slotErr(c, c.slot.t, true);
          if (e0) errs.push(at + ' ' + c.tpl + ': ' + e0);
          plains.forEach((p, k) => {
            if (k === q.correct) return;
            const e = slotErr(c, p, false);
            if (e) errs.push(at + ' ' + c.tpl + ': ' + e);
          });
          slotChecked++;
          if (!/【証明】/.test(q.proof) || (q.proof.match(/data-blank/g) || []).length !== 1) errs.push(at + ': proof blank');
          if (!/【証明】/.test(q.recFig) || q.recFig.indexOf('？') < 0) errs.push(at + ': recFig proof');
        }
        /* どの三角形の合同を示すか：正解の組だけが合同 */
        if (c.pair) {
          const tri = s => /^△([A-Z]{3})と△([A-Z]{3})$/.exec(s);
          plains.forEach((p, k) => {
            const m = tri(p);
            if (!m) { errs.push(at + ': pair format ' + p); return; }
            const g = congAny(c.P, m[1], m[2]);
            if (k === q.correct ? !(g < 1e-6) : !(g >= 1)) errs.push(at + ' ' + c.tpl + ': pair ' + p + ' gap ' + g);
          });
        }
        /* 面積が等しい三角形・等積変形：正解だけが同じ面積 */
        if (c.area) {
          const A0 = area(c.P, c.area.ask);
          plains.forEach((p, k) => {
            const s = p.replace(/^△/, ''), r = Math.abs(area(c.P, s) - A0) / A0;
            if (k === q.correct ? !(r < 1e-6) : !(r > 0.05)) errs.push(at + ': area ' + p + ' ' + r);
          });
        }
        /* 図に書いた角・長さ・印＝図の上の実際の値 */
        (c.geo || []).forEach(([kind, real, want]) => {
          geoChecked++;
          if (!(Math.abs(real - want) < 0.01)) errs.push(at + ': ' + kind + ' ' + real + ' != ' + want);
          if (/^ang|^eq/.test(kind) && !(real >= 10)) errs.push(at + ': angle too small to draw ' + real);
        });
        if (c.warn) warned++;
        if (q.fig) {
          const bad = figBad(q.recFig);
          if (bad) errs.push(at + ': FIGURE ' + bad);
          if (q.recFig.indexOf(q.fig) !== 0) errs.push(at + ': recFig does not start with fig');
        } else if (q.recFig) errs.push(at + ': recFig without fig');
        ['qHtml', 'plainQ', 'expl', 'fig', 'proof', 'tag', 'label'].forEach(f => {
          if (/NaN|undefined|Infinity|\[object/.test(String(q[f]))) errs.push(at + ': NaN in ' + f);
        });
        /* 種方式：同じ種からまったく同じ問題 */
        window.rngSeed(seed);
        const q2 = window.GENS[key]();
        if (q2.recFig !== q.recFig || q2.ansText !== q.ansText || q2.plainQ !== q.plainQ ||
            q2.options.map(o => o.plain).join('|') !== plains.join('|') || q2.correct !== q.correct)
          errs.push(at + ': not reproducible from the same seed');
      }
    }
    const tagCount = {};
    Object.keys(kinds).forEach(k => { tagCount[k] = Object.keys(kinds[k]).length; });
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount,
             tpls: Object.keys(tpls).sort(), geoChecked, slotChecked, warned, count };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600 });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  expect(res.geoChecked).toBeGreaterThan(10000);
  expect(res.slotChecked).toBeGreaterThan(1200);
  /* 文字が線・ほかの文字にかかった図は 1% 未満 */
  expect(res.warned, res.warned + ' / ' + res.count).toBeLessThan(res.count * 0.01);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ goudou: 5, kakikata: 3, nitouhen: 4, chokkaku: 3, heikou4: 4, tokubetsu: 6, menseki: 4 });
  /* 25本の証明がどれも穴埋めに出る */
  expect(res.tpls).toEqual(['AR1', 'AR2', 'I1', 'I2', 'I3', 'I4', 'I5', 'PG1', 'PG2', 'PG3', 'PG4', 'PG5',
    'R1', 'R2', 'R3', 'R4', 'R5', 'SQ1', 'SQ2', 'SQ3', 'T1', 'T2', 'T3', 'T5', 'T6']);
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
  expect(tags).toEqual(['仮定と結論', '合同になる条件（文）', '対応する辺・角', '定義と定理', '逆と反例',
    '二等辺三角形になるか', '斜辺と合同条件', '平行四辺形になるための条件', '定義', '対角線と辺・角の性質',
    '図形どうしの関係'].sort());
});

test('正解の選択肢のかたよりが無い（ならべかえた選択肢・数の答え）', async ({ page }) => {
  await page.goto(URL);
  const pos = await page.evaluate(() => {
    const out = {};
    for (const key of Object.keys(window.GENS)) {
      const c = [0, 0, 0, 0];
      for (let i = 0; i < 600; i++) {
        window.rngSeed((i * 40503 + 99) >>> 0 || 1);
        const q = window.GENS[key]();
        if (q.options.length === 4 && (q.chk.shuf || !q.printOpts)) c[q.correct]++;
      }
      out[key] = c;
    }
    return out;
  });
  for (const key of Object.keys(pos)) {
    const sum = pos[key].reduce((a, b) => a + b, 0);
    pos[key].forEach(c => expect(c, key + ' ' + pos[key].join(',')).toBeGreaterThan(sum * 0.15));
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
  expect(out.checked).toBeGreaterThan(3000);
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
  await page.click('.m-card[data-mode="goudou"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの8枚と、ランダムがぜんぶの種類を出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...KEYS, 'mix']);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...KEYS].sort());
  const prints = await page.locator('.m-print-btns button').evaluateAll(els => els.map(e => e.dataset.mode));
  expect([...prints].sort()).toEqual([...KEYS, 'mix'].sort());
});

test('すべてのモードが 出題→採点→次の問題 まで通り、証明の穴に正解が入る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  for (const mode of [...KEYS, 'mix']) {
    await page.click('.m-card[data-mode="' + mode + '"]');
    for (let i = 0; i < 4; i++) {
      const n = await page.evaluate(() => window.cur.options.length);
      await expect(page.locator('.optBtn')).toHaveCount(n);
      const st = await page.evaluate(() => ({ fig: !!window.cur.fig, proof: !!window.cur.proof }));
      await expect(page.locator('#figArea svg')).toHaveCount(st.fig ? 1 : 0);
      await expect(page.locator('#proofArea .blank')).toHaveCount(st.proof ? 1 : 0);
      const k = await page.evaluate(() => window.curKey);
      expect(await page.evaluate(m => window.MODE_KEYS[m], mode)).toContain(k);
      const ci = await page.evaluate(() => window.cur.correct);
      const pick = i === 3 ? (ci + 1) % n : ci;
      await page.click('.optBtn[data-idx="' + pick + '"]');
      await page.click('#checkBtn');
      await expect(page.locator('#feedback')).toHaveClass(/show/);
      await expect(page.locator('.optBtn[data-divp-mark="' + (i === 3 ? 'answer' : 'correct') + '"]')).toHaveCount(1);
      if (st.proof) {
        const want = await page.evaluate(() => window.cur.ansText);
        await expect(page.locator('#proofArea .blank.ok')).toHaveText(want);
      }
      await page.click('#nextBtn');
    }
    if (mode !== 'mix') await expect(page.locator('#qTag')).toBeVisible();
    else await expect(page.locator('#qTag')).toBeHidden();
    await page.click('#homeBtn');
    await expect(page.locator('#proofArea')).toBeEmpty();
  }
  expect(errors).toEqual([]);
});

/* 種をさがす（本物の種 rngPick と同じく32bitに散らす） */
async function findSeed(page, key, tag) {
  return page.evaluate(({ key, tag }) => {
    for (let i = 1; i < 3000; i++) {
      const s = (i * 2654435761 + 12345) >>> 0 || 1;
      window.rngSeed(s);
      if (window.GENS[key]().tag === tag) return s;
    }
    return 0;
  }, { key, tag });
}

test('証明の穴埋めの誤答は 図＋穴のあいた証明・選択肢を送り、?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  const seed = await findSeed(page, 'kakikata', '証明の穴埋め');
  expect(seed).toBeGreaterThan(0);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.evaluate((s) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: { m: 'kakikata', s } }]);
    window.initRetry();
  }, seed);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, rec: window.cur.recFig, opts: window.cur.options.map(o => o.plain) }));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('kakikata');
  expect(p.question_params).toEqual({ m: 'kakikata', s: seed });
  expect(p.question_text).toBe(shown.text);
  expect(p.question_text).toContain('【証明の穴埋め】');
  expect(p.question_figure).toBe(shown.rec);
  expect(p.question_figure).toContain('<svg');
  expect(p.question_figure).toContain('【証明】');
  expect(p.question_choices.map(c => c.v)).toEqual(shown.opts);
  expect(p.question_choices.every(c => c.t === 'tex')).toBe(true);
  expect(p.wrong_answer).not.toBe(p.correct_answer);
  /* 1周したらモード選択にもどって案内が出る */
  await page.click('#nextBtn');
  await expect(page.locator('#retryBanner')).toContainText('おつかれさま');
  /* 同じ種でもう一度＝まったく同じ問題 */
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }]);
    window.initRetry();
  }, p.question_params);
  const again = await page.evaluate(() => ({ text: window.cur.plainQ, rec: window.cur.recFig, opts: window.cur.options.map(o => o.plain) }));
  expect(again).toEqual(shown);
});

test('数で答える問題（面積を求める）は question_choices を送らない', async ({ page }) => {
  await page.goto(URL);
  const seed = await findSeed(page, 'menseki', '面積を求める');
  expect(seed).toBeGreaterThan(0);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.evaluate((s) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: { m: 'menseki', s } }]);
    window.initRetry();
  }, seed);
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_choices).toBeNull();
  expect(p.question_figure).toContain('<svg');
  expect(p.question_figure).not.toContain('【証明】');
  expect(p.correct_answer).toMatch(/cm²$/);
});

test('印刷シートが 問題・答え とも A4 1枚におさまる', async ({ page }) => {
  test.setTimeout(180_000);
  /* 紙の中身のはば：210mm − 左右 11mm ＝ 188mm ≒ 711px、高さ 297 − 20 ＝ 277mm ≒ 1047px */
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const out = {};
    for (const mode of Object.keys(window.PRINT_KEYS)) {
      let maxQ = 0, maxA = 0;
      for (let t = 0; t < 40; t++) {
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
