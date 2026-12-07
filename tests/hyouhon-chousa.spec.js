/* 標本調査マスター（math_js3_hyouhon_chousa）の回帰テスト
   ・6種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず、正解が ansText と一致する
       - 数の答えは生成時の答え(chk.ans)・解説の最後の太字と一致し、整数でしか意味のない単位
         （個・人・匹…）で小数にならない（chk.corOk）
       - かならず入れるひっかけ（もう一方の数・印のついた数を足し忘れる など）が選択肢にある
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る。図の無い種類は決まっている
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」、
         問題文の組み立て用の「@」が残っていない
   ・図から読みとった数だけで解き直すと答えになる（乱数表・碁石・ヒストグラム）
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。文で答える問題は選択肢（question_choices）も送る
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・体験「標本をとってみよう」が動き、学習記録は送らない
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                           */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js3_hyouhon_chousa.html';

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

const KEYS = ['zensuu', 'chuushutsu', 'heikin', 'wariai', 'hokaku', 'oyou'];
/* 図の無い種類（問題文だけで解ける）。数を読む図（表・碁石・ヒストグラム・乱数表）がある種類だけ図を持つ */
const NO_FIG_TAGS = ['標本調査が適するもの', '全数調査が適するもの', '調査のしかたの理由', '母集団と標本', '標本の大きさ',
  '無作為に抽出する方法', 'かたよった選び方', '標本調査の考え方',
  '合計から全体の重さ',
  '不良品の数', '赤玉と白玉', 'アンケートの人数', 'アンケートの割合',
  '印をつけて数える', 'はじめにあった数', '入れたあとの全体', 'わかっている数から',
  '概数で答える', '数をそろえる', '2人の結果を合わせる'];

test('6種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs, n, noFig }) => {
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
    const text = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
    const errs = [], kinds = {};
    let total = 0;
    for (const key of Object.keys(window.GENS)) {
      kinds[key] = {};
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 12345) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed;
        if (!q) { errs.push(at + ': null'); continue; }
        total++;
        kinds[key][q.tag] = 1;
        if (q.key !== key) errs.push(at + ': question_key ' + q.key);
        const len = q.options.length;
        if (len !== 4) errs.push(at + ': options ' + len);
        const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key);
        if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
        if (new Set(keys).size !== len) errs.push(at + ': duplicate key (same value) ' + plains.join('/'));
        if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + o.plain);
          if (/NaN|undefined|Infinity/.test(o.html + o.plain)) errs.push(at + ': NaN option');
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        const c = q.chk || {};
        if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
        /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f）・組み立て用の「@」 */
        const rec = q.plainQ + q.ansText + plains.join('');
        if (/[{}\\^_<@]/.test(rec)) errs.push(at + ': TeX char, < or @ in plain ' + rec);
        if (/[{}\\^_@]/.test(text(q.qHtml))) errs.push(at + ': @ or TeX char in question ' + q.qHtml);
        if (c.key) {
          if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
        } else if (typeof c.ans === 'string') {
          if (c.corOk === false) errs.push(at + ': answer is not a whole number ' + c.ans + q.u);
          if (q.ansText !== c.ans + q.u) errs.push(at + ': ans ' + q.ansText + ' != ' + c.ans + q.u);
          const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
          if (!b.length) errs.push(at + ': no bold answer');
          else if (text(b[b.length - 1]).trim() !== c.ans) errs.push(at + ': expl ' + text(b[b.length - 1]) + ' != ' + c.ans);
          (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/')); });
        } else errs.push(at + ': no chk');
        if (!q.fig) {
          if (noFig.indexOf(q.tag) < 0) errs.push(at + ': no figure ' + q.tag);
        } else {
          if (noFig.indexOf(q.tag) >= 0) errs.push(at + ': unexpected figure ' + q.tag);
          const bad = figBad(q.fig);
          if (bad) errs.push(at + ': FIGURE ' + bad);
        }
        /* 文で答える問題の選択肢は question_choices として送る（300バイト・生の「<」なし） */
        if (q.printOpts) plains.forEach(p => { if (p.indexOf('<') >= 0 || bytes(p) > 300) errs.push(at + ': choice ' + p); });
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
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount, count: total };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600, noFig: NO_FIG_TAGS });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ zensuu: 5, chuushutsu: 4, heikin: 5, wariai: 5, hokaku: 4, oyou: 5 });
});

test('図から読みとった数だけで解き直すと答えになる（乱数表・碁石・ヒストグラム）', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [], cnt = { ransu: 0, stones: 0, hist: 0 };
    const parse = (fig) => { const d = document.createElement('div'); d.innerHTML = fig; return d; };
    const num = (s) => Number(String(s).replace(/,/g, ''));
    for (let i = 0; i < 4000; i++) {
      const seed = (i * 2654435761 + 4242) >>> 0 || 1;
      for (const key of ['chuushutsu', 'wariai', 'oyou']) {
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' ' + q.tag;
        if (q.tag === '乱数表の読み方') {
          /* 1行目を左から2けたずつ読み、N より大きい数・00・2回目の数をとばして5人 */
          cnt.ransu++;
          const N = Number((q.plainQ.match(/1から(\d+)の番号/) || [])[1]);
          const t = [...parse(q.fig).querySelectorAll('text')].map(e => e.textContent);
          const k = t.indexOf('1行目'), row = t.slice(k + 1, k + 11);
          if (!N || k < 0 || row.length !== 10 || row.some(s => !/^\d\d$/.test(s))) { errs.push(at + ': cannot read ' + t.join(' ')); continue; }
          const got = [];
          for (const v of row.map(Number)) {
            if (got.length >= 5) break;
            if (v === 0 || v > N || got.indexOf(v) >= 0) continue;
            got.push(v);
          }
          if (got.length !== 5) errs.push(at + ': 1行目だけでは5人そろわない ' + row.join(' '));
          const want = got.slice().sort((a, b) => a - b).join(', ');
          if (q.ansText !== want) errs.push(at + ': ' + q.ansText + ' != ' + want + ' (N=' + N + ' ' + row.join(' ') + ')');
        } else if (q.tag === '取り出した碁石の図') {
          /* 図の黒・白の碁石を数えて、袋の中の数を出す */
          cnt.stones++;
          const m = q.plainQ.match(/合わせて(\d+)個の袋から(\d+)個取り出した.*袋の中の(黒い碁石|白い碁石)/);
          if (!m) { errs.push(at + ': cannot read question ' + q.plainQ); continue; }
          const N = +m[1], n = +m[2];
          const cs = [...parse(q.fig).querySelectorAll('circle')];
          const black = cs.filter(e => e.getAttribute('fill') !== '#FFFFFF').length, white = cs.length - black;
          if (cs.length !== n) errs.push(at + ': 碁石が ' + cs.length + ' 個（問題文は ' + n + ' 個）');
          if (!(black > 0 && white > 0)) errs.push(at + ': 黒か白が0個');
          const want = N * (m[3] === '黒い碁石' ? black : white) / n;
          if (num(q.chk.ans) !== want) errs.push(at + ': ' + q.chk.ans + ' != ' + want);
        } else if (q.tag === 'ヒストグラムから') {
          /* 棒の上の人数と横じくの目もりから、条件に合う人数を数える */
          cnt.hist++;
          const m = q.plainQ.match(/全校生徒(\d+)人から(\d+)人を選んで.*。(\d+)分(以上|未満)の生徒/);
          if (!m) { errs.push(at + ': cannot read question ' + q.plainQ); continue; }
          const N = +m[1], n = +m[2], E = +m[3], ge = m[4] === '以上';
          const d = parse(q.fig), T = [...d.querySelectorAll('text')];
          const bars = T.filter(e => e.getAttribute('fill') === '#2C5F8A').map(e => ({ x: +e.getAttribute('x'), v: +e.textContent }));
          const edges = T.filter(e => e.getAttribute('fill') === '#33312B' && e.getAttribute('y') === '13')
            .map(e => ({ x: +e.getAttribute('x'), v: +e.textContent })).sort((a, b) => a.x - b.x);
          if (edges.length !== 7 || edges.some(e => isNaN(e.v))) { errs.push(at + ': 目もりが読めない'); continue; }
          let sum = 0, c = 0;
          bars.forEach(b => {
            const j = edges.findIndex((e, k) => k < edges.length - 1 && e.x < b.x && b.x < edges[k + 1].x);
            if (j < 0) { errs.push(at + ': 棒の位置 ' + b.x); return; }
            sum += b.v;
            if (ge ? edges[j].v >= E : edges[j + 1].v <= E) c += b.v;
            /* 棒の高さ＝書いた人数（どの棒も同じ比で描く） */
            const r = [...d.querySelectorAll('rect[fill="#DCE8F3"]')].find(e => Math.abs(+e.getAttribute('x') + 21 - b.x) < 0.01);
            if (!r) errs.push(at + ': 棒が無い ' + b.v);
            else b.h = +r.getAttribute('height');
          });
          /* 座標は小数第2位で丸めてあるので、高さは 0.02 までのずれを許す */
          const top = bars.reduce((a, b) => (b.v > a.v ? b : a), bars[0]), sy = top.h / top.v;
          if (bars.some(b => !(Math.abs(b.h - b.v * sy) <= 0.02))) errs.push(at + ': 棒の高さが人数に比例しない');
          if (sum !== n) errs.push(at + ': 人数の合計 ' + sum + ' != 標本 ' + n);
          const want = N * c / n;
          if (num(q.chk.ans) !== want) errs.push(at + ': ' + q.chk.ans + ' != ' + want);
        }
      }
      if (cnt.ransu >= 200 && cnt.stones >= 200 && cnt.hist >= 200) break;
    }
    return { errs: errs.slice(0, 20), total: errs.length, cnt };
  });
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  expect(res.cnt.ransu).toBeGreaterThanOrEqual(200);
  expect(res.cnt.stones).toBeGreaterThanOrEqual(200);
  expect(res.cnt.hist).toBeGreaterThanOrEqual(200);
});

test('正解の選択肢のかたよりが無い（4択は4つの場所にちらばる）', async ({ page }) => {
  await page.goto(URL);
  const pos = await page.evaluate(() => {
    const out = {};
    for (const key of Object.keys(window.GENS)) {
      const c = [0, 0, 0, 0];
      for (let i = 0; i < 400; i++) {
        window.rngSeed((i * 40503 + 99) >>> 0 || 1);
        c[window.GENS[key]().correct]++;
      }
      out[key] = c;
    }
    return out;
  });
  for (const key of Object.keys(pos)) {
    pos[key].forEach(c => expect(c, key + ' ' + pos[key].join(',')).toBeGreaterThan(50));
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
      for (let i = 0; i < 200; i++) {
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
          if (w * h > small * 0.2) laps.push(key + ' seed=' + seed + ' "' + boxes[a].s + '" × "' + boxes[b].s + '"');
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
  await page.click('.m-card[data-mode="hokaku"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの7枚＋体験の1枚と、ランダムがぜんぶの種類を出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card[data-mode]').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...KEYS, 'mix']);
  await expect(page.locator('.m-card.sim')).toHaveCount(1);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...KEYS].sort());
  /* 印刷も全モードぶん */
  const pk = await page.evaluate(() => Object.keys(window.PRINT_KEYS));
  expect(pk.sort()).toEqual([...KEYS, 'mix'].sort());
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  for (const mode of [...KEYS, 'mix']) {
    await page.click('.m-card[data-mode="' + mode + '"]');
    for (let i = 0; i < 4; i++) {
      await expect(page.locator('.optBtn')).toHaveCount(4);
      const k = await page.evaluate(() => window.curKey);
      expect(await page.evaluate(m => window.MODE_KEYS[m], mode)).toContain(k);
      const hasFig = await page.evaluate(() => !!window.cur.fig);
      await expect(page.locator('#figArea svg')).toHaveCount(hasFig ? 1 : 0);
      const ci = await page.evaluate(() => window.cur.correct);
      const pick = i === 3 ? (ci + 1) % 4 : ci;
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
  await page.click('.m-card[data-mode="oyou"]');
  /* 図のある問題が出るまで送る（記録は送らずに次の問題へ） */
  await page.evaluate(() => { for (let i = 0; i < 200 && !window.cur.fig; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(shown.fig).toContain('<svg');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('oyou');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_choices).toBeNull();          /* 数で答える問題は選択肢を送らない */
  expect(p.wrong_answer).not.toBe(p.correct_answer);

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }, { question_params: { m: 'nope', s: 3 } }]);
    window.initRetry();
  }, p.question_params);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const again = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(again).toEqual(shown);
  /* 1周したらモード選択にもどって案内が出る */
  await page.click('.optBtn[data-idx="0"]');
  await page.click('#checkBtn');
  await page.click('#nextBtn');
  await expect(page.locator('#retryBanner')).toContainText('おつかれさま');
});

test('文で答える問題は 選択肢（question_choices）も記録に送る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="zensuu"]');
  /* 「標本の大きさ」は数で答えるので、文で答える問題が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 200 && !window.cur.printOpts; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('zensuu');
  expect(p.question_choices).toEqual(shown.map(v => ({ t: 'tex', v })));
  expect(p.correct_answer).toBe(shown[ci]);
  expect(p.wrong_answer).toBe(shown[(ci + 1) % 4]);
});

test('体験「標本をとってみよう」が動き、学習記録は送らない', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card.sim');
  await expect(page.locator('#simScreen')).toBeVisible();
  await expect(page.locator('.mode-screen')).toBeHidden();
  await expect(page.locator('#simBag svg circle')).toHaveCount(1000);
  for (const n of [10, 200]) {
    await page.click('#simSize button[data-n="' + n + '"]');
    for (let i = 0; i < 3; i++) await page.click('#simDraw');
  }
  /* 最後に取り出した200個に赤い輪。推定は 1000 × 黒の数 ÷ 取り出した数 */
  await expect(page.locator('#simBag svg circle[stroke="#C73E2E"]')).toHaveCount(200);
  const st = await page.evaluate(() => {
    const s = window.sim;
    let k = 0;
    Object.keys(s.sampled).forEach(i => { if (s.bag[i]) k++; });
    return { recs: s.recs, last: Math.round(1000 * k / 200) };
  });
  expect(st.recs[10]).toHaveLength(3);
  expect(st.recs[200]).toHaveLength(3);
  expect(st.recs[200][2]).toBe(st.last);
  await expect(page.locator('#simResult')).toContainText('およそ ' + st.last + ' 個');
  await expect(page.locator('#simNote')).toHaveClass(/got/);
  /* 中を見ると、黒い玉の数が本当の数と一致する */
  await page.click('#simReveal');
  const black = await page.evaluate(() => window.sim.black);
  await expect(page.locator('#simResult')).toContainText(String(black));
  await expect(page.locator('#simBag svg circle[fill="#33312B"]')).toHaveCount(black);
  await expect(page.locator('#simPlot svg text', { hasText: '本当は' + black })).toHaveCount(1);
  /* 新しい袋で記録がリセットされる */
  await page.click('#simNew');
  expect(await page.evaluate(() => window.sim.recs[200].length)).toBe(0);
  await page.click('#simHome');
  await expect(page.locator('.mode-screen')).toBeVisible();
  expect(await page.evaluate(() => window._sent)).toEqual([]);
  expect(errors).toEqual([]);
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
