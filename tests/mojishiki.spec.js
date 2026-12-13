/* 文字式マスター（math_js1_mojishiki）の回帰テスト
   ・7種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず、正解が ansText と一致する（式は値で比べる＝同じ式の書きかえが2つ並ばない。
         表し方の問題だけは書き方で比べる）
       - 答えは生成時の答え(chk.ans)・解説の最後の太字と一致する
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る。図があるのは規則性だけ
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」が無い。
         分数は F(分子/分母) の形だけで、F() の中にかっこ・スラッシュが無い（講師画面の約束）
   ・計算の問題は、問題の式と答えの式の値が一致し、まちがいの選択肢はどれも一致しない（このテストの中の
     別の計算器で確かめる）。式の値の問題は、問題の式に値を入れると答えになる
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。文で答える問題は選択肢（question_choices）も送る
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                           */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js1_mojishiki.html';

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

const KEYS = ['hyouki', 'suuryou', 'atai', 'kou', 'kagen', 'jojo', 'kakko'];

/* このテストの中だけの計算器：式の書き方（spec）→ JS の式。ツールの exV() とは別に作ってある */
const TO_JS = `function toJs(s) {
  let t = s;
  for (let k = 0; k < 6; k++) t = t.replace(/\\[([^\\[\\]|]*)\\|([^\\[\\]|]*)\\]/g, '(($1)/($2))');
  t = t.replace(/π/g, 'P').replace(/:/g, '/').replace(/\\^(\\d)/g, '**$1');
  for (let k = 0; k < 4; k++) t = t.replace(/([0-9a-zP)])(?=[a-zP(])/g, '$1*');
  t = t.replace(/([a-zP)])(?=\\d)/g, '$1*');
  t = t.replace(/(^|[(*/+\\-])-([a-zP0-9.]+\\*\\*\\d)/g, '$1-($2)');
  return t;
}
function ev(s, env) {
  return new Function('env', 'const P=Math.PI;with(env){return ' + toJs(s) + ';}')(env);
}`;

test('7種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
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
    const text = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
    const errs = [], kinds = {};
    let total = 0, fb = 0;
    for (const key of Object.keys(window.GENS)) {
      kinds[key] = {};
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 12345) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' [' + (q && q.tag) + ']';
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
        if (q.options.some(o => o.fb)) fb++;
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + o.plain);
          if (/NaN|undefined|Infinity/.test(o.html + o.plain)) errs.push(at + ': NaN option');
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        const c = q.chk || {};
        if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
        /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f） */
        const rec = q.plainQ + q.ansText + plains.join('');
        if (/[{}\\^_<@#]/.test(rec)) errs.push(at + ': TeX char or < in plain ' + rec);
        if (/[{}\\^_@#|]/.test(text(q.qHtml))) errs.push(at + ': TeX char in question ' + q.qHtml);
        /* 分数は F(分子/分母) の形だけ。中身にかっこ・スラッシュを入れない（講師画面の正規表現） */
        if (/\//.test(rec.replace(/F\([^()\/]+\/[^()\/]+\)/g, ''))) errs.push(at + ': bare slash or ( ) in F() ' + rec);
        if (c.key) {
          if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
        } else if (typeof c.ans === 'string') {
          if (c.corOk === false) errs.push(at + ': answer not ok ' + c.ans);
          if (q.ansText !== c.ans) errs.push(at + ': ans ' + q.ansText + ' != ' + c.ans);
          const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
          if (!b.length) errs.push(at + ': no bold answer');
          else if (b[b.length - 1].replace(/^<b>|<\/b>$/g, '') !== c.ansH) errs.push(at + ': expl ' + b[b.length - 1] + ' != ' + c.ansH);
          (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/')); });
        } else errs.push(at + ': no chk');
        if (!q.fig) {
          if (q.tag === '規則性') errs.push(at + ': no figure');
        } else {
          if (q.tag !== '規則性') errs.push(at + ': unexpected figure');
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
        if (q2.fig !== q.fig || q2.ansText !== q.ansText || q2.plainQ !== q.plainQ || q2.qHtml !== q.qHtml ||
            q2.options.map(o => o.plain).join('|') !== plains.join('|') || q2.correct !== q.correct)
          errs.push(at + ': not reproducible from the same seed');
      }
    }
    const tagCount = {};
    Object.keys(kinds).forEach(k => { tagCount[k] = Object.keys(kinds[k]).length; });
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount, count: total, fb };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600 });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ hyouki: 4, suuryou: 9, atai: 5, kou: 5, kagen: 5, jojo: 4, kakko: 3 });
  /* ねらったまちがいで4択がうまる（足りないときの「近くの式」でうめるのは1%未満） */
  expect(res.fb / res.count).toBeLessThan(0.01);
});

test('計算・式の値の答えを、別の計算器で計算しなおすと正解と一致し、まちがいは一致しない', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((toJsSrc) => {
    eval(toJsSrc);   /* toJs() と ev() を作る */
    const errs = [], cnt = {};
    const xs = [1.7, -2.3, 0.6, 3.1];
    for (const key of ['atai', 'kagen', 'jojo', 'kakko']) {
      for (let i = 0; i < 500; i++) {
        const seed = (i * 40503 + 17) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' [' + q.tag + ']';
        const c = q.chk;
        if (c.env) {
          /* 式の値：問題の式に値を入れる。答えは記録の文字（-3・F(1/2) など）から読む */
          const want = ev(c.exp, c.env);
          const got = ev(q.ansText.replace(/F\((\d+)\/(\d+)\)/g, '[$1|$2]'), {});
          if (Math.abs(want - got) > 1e-9) errs.push(at + ': ' + c.exp + ' ' + JSON.stringify(c.env) + ' = ' + want + ' but ' + q.ansText);
          q.options.forEach((o, k) => {
            if (k === q.correct) return;
            const v = ev(o.plain.replace(/F\((\d+)\/(\d+)\)/g, '[$1|$2]'), {});
            if (Math.abs(v - want) < 1e-9) errs.push(at + ': distractor equals answer ' + o.plain);
          });
        } else {
          q.chk.optSpecs.forEach((s, k) => {
            const same = xs.every(x => Math.abs(ev(s, { [c.v]: x }) - ev(c.exp, { [c.v]: x })) < 1e-9);
            if (k === q.correct && !same) errs.push(at + ': WRONG ' + c.exp + ' -> ' + s);
            if (k !== q.correct && same) errs.push(at + ': distractor equals answer ' + c.exp + ' -> ' + s);
          });
        }
        cnt[q.tag] = (cnt[q.tag] || 0) + 1;
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, cnt };
  }, TO_JS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  expect(Object.keys(res.cnt).length).toBe(17);
  Object.keys(res.cnt).forEach(k => expect(res.cnt[k], k).toBeGreaterThanOrEqual(25));
});

test('数量の問題で、答えの式と値が同じ式がまちがいの選択肢に無い（正解が2つにならない）', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((toJsSrc) => {
    eval(toJsSrc);
    const errs = [];
    const envs = [{ a: 1.3, b: 2.9, c: 0.7, h: 1.9, n: 3.3, r: 1.1, x: 2.6, y: 0.8 },
                  { a: -0.6, b: 1.7, c: 3.2, h: 0.4, n: -1.4, r: 2.3, x: -1.9, y: 2.2 }];
    for (let i = 0; i < 800; i++) {
      window.rngSeed((i * 2246822519 + 3) >>> 0 || 1);
      const q = window.GENS.suuryou();
      if (q.printOpts) continue;
      const sp = q.chk.optSpecs, cor = sp[q.correct];
      sp.forEach((s, k) => {
        if (k === q.correct) return;
        if (envs.every(e => Math.abs(ev(s, e) - ev(cor, e)) < 1e-9)) errs.push(q.tag + ': ' + cor + ' == ' + s);
      });
    }
    return errs.slice(0, 20);
  }, TO_JS);
  expect(res, res.join('\n')).toEqual([]);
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

test('規則性の図の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(() => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:340px';
    document.body.appendChild(host);
    const errs = [], laps = [];
    let checked = 0;
    for (const fig of [window.figSquares(), window.figTriangles(), window.figGo()]) {
      host.innerHTML = fig;
      const svg = host.querySelector('svg');
      svg.style.width = '340px';
      const R = svg.getBoundingClientRect();
      const boxes = [];
      host.querySelectorAll('text').forEach(t => {
        const r = t.getBoundingClientRect();
        checked++;
        if (r.left < R.left - 0.5 || r.right > R.right + 0.5 || r.top < R.top - 0.5 || r.bottom > R.bottom + 0.5)
          errs.push('"' + t.textContent + '"');
        boxes.push({ r, s: t.textContent });
      });
      for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
        const A = boxes[a].r, B = boxes[b].r;
        const w = Math.min(A.right, B.right) - Math.max(A.left, B.left);
        const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
        if (w > 0 && h > 0) laps.push('"' + boxes[a].s + '" × "' + boxes[b].s + '"');
      }
    }
    /* マッチ棒の本数が図のとおり（正方形 4・7・10 本、三角形 3・5・7 本）、碁石は 8・12 個 */
    host.innerHTML = window.figSquares();
    const sq = host.querySelectorAll('line').length;
    host.innerHTML = window.figTriangles();
    const tri = host.querySelectorAll('line').length;
    host.innerHTML = window.figGo();
    const go = host.querySelectorAll('circle').length;
    host.remove();
    return { errs, laps, checked, sq, tri, go };
  });
  expect(out.checked).toBe(8);
  expect(out.errs).toEqual([]);
  expect(out.laps).toEqual([]);
  expect(out.sq).toBe(4 + 7 + 10);
  expect(out.tri).toBe(3 + 5 + 7);
  expect(out.go).toBe(8 + 12);
});

test('中学用の「正解」はんこが結線され、次の問題で消える', async ({ page }) => {
  await page.goto(URL);
  const wired = await page.evaluate(() => ({
    jh: !!window.__divpCorrectJHLoaded,
    kirakira: typeof window.DivpKirakira === 'function',
  }));
  expect(wired).toEqual({ jh: true, kirakira: false });
  await page.click('.m-card[data-mode="kagen"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの8枚と、ランダム・印刷がぜんぶの種類を出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card[data-mode]').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...KEYS, 'mix']);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...KEYS].sort());
  const pk = await page.evaluate(() => Object.keys(window.PRINT_KEYS));
  expect(pk.sort()).toEqual([...KEYS, 'mix'].sort());
  const pb = await page.locator('.m-print-btns button').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(pb).toEqual([...KEYS, 'mix']);
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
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
  /* ローカルの静的サーバーでは学習記録の API が無いので、その通信エラーだけはのぞく */
  expect(errors.filter(e => !/Failed to load resource|404|api\//.test(e))).toEqual([]);
});

test('選択肢の分数・指数がボタンの中でくずれない（span 1つに包む）', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="kakko"]');
  /* 分数の形の式の加減（分子に式がある分数の選択肢）が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== '分数の形の式の加減'; i++) window.newQuestion(); });
  const kids = await page.locator('.optBtn').evaluateAll(els => els.map(e => e.children.length));
  expect(kids).toEqual([1, 1, 1, 1]);
  /* 分数は分子が上・分母が下（縦にならぶ） */
  const fr = await page.locator('.optBtn .fr').first().evaluate(e => {
    const s = e.children; return s[0].getBoundingClientRect().bottom <= s[1].getBoundingClientRect().top + 1;
  });
  expect(fr).toBe(true);
  await page.click('#homeBtn');
  await page.click('.m-card[data-mode="suuryou"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && !/πr\^2|a\^2|a\^3/.test(window.cur.chk.ansSpec || ''); i++) window.newQuestion(); });
  await expect(page.locator('.optBtn sup').first()).toBeVisible();
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="suuryou"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== '規則性'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(shown.fig).toContain('<svg');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('suuryou');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_choices).toBeNull();          /* 式で答える問題は選択肢を送らない */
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
  await page.click('.m-card[data-mode="hyouki"]');
  /* 分数をふくむ文の選択肢（表し方のきまり）が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== '表し方のきまり'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('hyouki');
  expect(p.question_choices).toEqual(shown.map(v => ({ t: 'tex', v })));
  expect(p.correct_answer).toBe(shown[ci]);
  expect(p.wrong_answer).toBe(shown[(ci + 1) % 4]);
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
