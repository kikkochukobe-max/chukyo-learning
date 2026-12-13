/* 関係を表す式マスター（math_js1_kankeishiki）の回帰テスト
   ・すべての生成関数が、多数の種で
       - 選択肢が6つで、文字としても「関係」としても重ならない（judge で互いに同じ関係にならない）
       - 正解の選択肢だけが問題の答え（ans）と同じ関係で、ほかの5つはちがう関係
       - 選択肢の式が読めて、NaN・負の数・ 0 が無い
       - 不等式は「正解の形で記号ちがい」が2つ以上ある（記号の使い分けを問う）
       - 同じ種からまったく同じ問題・同じ選択肢・同じ並びが出る（?retry=1 の種方式の前提）
       - question_text 255バイト以内、答えの記録が100バイト以内
   ・規則性の図が save_answer.php の figure_is_safe() を通る
   ・すべての場面が 出題→採点→次の問題 まで通る（答え合わせの色・はんこ）
   ・誤答の記録（g・s）から ?retry=1 で同じ問題と同じ選択肢が出る
   ・6択にする前の pending（同じ {g,s}）も読める
   ・選択肢の式がスマホのはばでボタンからはみ出さない
   ・印刷シートが 問題・答え とも A4 1枚におさまる                              */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js1_kankeishiki.html';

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

test('すべての生成関数で 6つの選択肢が正しく作られる', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs, n }) => {
    function figBad(s) {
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
          inner = inner.slice(a[0].length);
        }
      }
      return null;
    }
    const bytes = (s) => new Blob([String(s)]).size;
    const errs = []; let checked = 0; const kinds = { ok: 0, sign: 0, form: 0, both: 0 };
    for (const id of Object.keys(GEN_BY_ID)) {
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 977) >>> 0 || 1;
        const at = id + ' seed=' + seed;
        const q = makeQuestion(id, seed);
        checked++;
        const ss = q.options.map(o => o.s);
        if (ss.length !== 6) { errs.push(at + ': options ' + ss.length + ' ' + ss.join(' / ')); continue; }
        if (new Set(ss).size !== 6) errs.push(at + ': dup ' + ss.join(' / '));
        if (q.options[q.correct].kind !== 'ok') errs.push(at + ': correct idx');
        q.options.forEach((o, k) => {
          kinds[o.kind]++;
          const j = judge(q.ans, o.s);
          if (j.err === 'parse' || j.err === 'internal') errs.push(at + ': unreadable ' + o.s);
          if ((k === q.correct) !== j.ok) errs.push(at + ': equivalence ' + o.s + ' vs ' + q.ans + ' ' + JSON.stringify(j));
          if (/NaN|undefined|Infinity|e[+-]/.test(o.s)) errs.push(at + ': NaN ' + o.s);
          if (/(^|[=<>≦≧(+\-÷])-|(^|[^0-9.])0(?![.0-9])/.test(o.s)) errs.push(at + ': negative/zero ' + o.s);
          const vs = (s) => { const r = parseRelation(tokenize(s)); const set = new Set(); collect(r.l, set); collect(r.r, set); return [...set].sort().join(','); };
          if (vs(o.s) !== vs(q.ans)) errs.push(at + ': variables differ ' + o.s);
          if (/\(π÷|\([0-9.]+[+÷]π\)/.test(o.s)) errs.push(at + ': constant mutated ' + o.s);
          if (bytes(ansMarker(o.s)) > 100) errs.push(at + ': record too long ' + o.s);
          if (/class="ph"/.test(prettyMath(o.s))) errs.push(at + ': empty side ' + o.s);
        });
        /* 互いに同じ関係の選択肢が無い */
        for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) {
          if (judge(ss[a], ss[b]).ok) errs.push(at + ': same relation ' + ss[a] + ' ~ ' + ss[b]);
        }
        if (q.rel === 'ineq' && q.options.filter(o => o.kind === 'sign').length < 2) errs.push(at + ': few sign ' + ss.join(' / '));
        if (bytes(q.plainQ) > 255) errs.push(at + ': plainQ bytes');
        if (q.fig) { const b = figBad(q.fig); if (b) errs.push(at + ': FIG ' + b); }
        else if (q.cat === 'ki') errs.push(at + ': no figure');
        /* 種方式：同じ種から同じ問題・同じ選択肢・同じ並び */
        const q2 = makeQuestion(id, seed);
        if (q2.text !== q.text || q2.options.map(o => o.s).join('|') !== ss.join('|') || q2.correct !== q.correct) errs.push(at + ': not reproducible');
      }
    }
    return { errs: errs.slice(0, 40), n: errs.length, checked, kinds };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 60 });
  expect(res.checked).toBeGreaterThan(4000);
  expect(res.errs, res.n + ' errors\n' + res.errs.join('\n')).toEqual([]);
});

test('正解の位置がかたよらない', async ({ page }) => {
  await page.goto(URL);
  const cnt = await page.evaluate(() => {
    const c = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 1200; i++) c[pickQuestion('all', 'random').correct]++;
    return c;
  });
  cnt.forEach(v => expect(v).toBeGreaterThan(120));
});

test('すべての場面が 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  for (const rel of ['eq', 'ineq', 'random']) {
    await page.click('#relSeg button[data-rel="' + rel + '"]');
    for (const mode of ['kin', 'hei', 'hay', 'zu', 'ki', 'wari', 'all']) {
      await page.click('.m-card[data-mode="' + mode + '"]');
      for (let i = 0; i < 2; i++) {
        await expect(page.locator('.optBtn')).toHaveCount(6);
        const q = await page.evaluate(() => ({ rel: cur.rel, cat: cur.cat, ci: cur.correct, fig: !!cur.fig }));
        if (rel !== 'random') expect(q.rel).toBe(rel);
        if (mode !== 'all') expect(q.cat).toBe(mode);
        await expect(page.locator('#figArea svg')).toHaveCount(q.fig ? 1 : 0);
        const pick = i === 1 ? (q.ci + 1) % 6 : q.ci;
        await page.click('.optBtn[data-idx="' + pick + '"]');
        await page.click('#checkBtn');
        await expect(page.locator('#feedback')).toHaveClass(/show/);
        await expect(page.locator('.optBtn[data-divp-mark="' + (i === 1 ? 'answer' : 'correct') + '"]')).toHaveCount(1);
        if (i === 0) await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
        await page.click('#nextBtn');
        await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
      }
      await page.click('#homeBtn');
    }
  }
  expect(errors.filter(e => !/Failed to load resource|404|api\//.test(e))).toEqual([]);
});

test('誤答の記録から ?retry=1 で同じ問題・同じ選択肢が出る（6択にする前の pending も）', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window._sent = []; window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); }; });
  await page.click('.m-card[data-mode="ki"]');
  const shown = await page.evaluate(() => ({ text: cur.plainQ, fig: cur.fig, opts: cur.options.map(o => o.s), ci: cur.correct }));
  await page.click('.optBtn[data-idx="' + ((shown.ci + 1) % 6) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toMatch(/^ki_(eq|ineq)$/);
  expect(Object.keys(p.question_params).sort()).toEqual(['g', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_text).toContain('式で表しなさい');
  expect(p.question_figure).toBe(shown.fig);
  expect(p.wrong_answer).not.toBe(p.correct_answer);
  expect(p.question_choices).toBeUndefined();

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([
      { question_params: params },
      { question_params: { g: 'kin1', s: 12345 } },     /* 6択にする前に記録された形と同じ */
      { question_params: { g: 'nope', s: 3 } }]);
    initRetry();
  }, p.question_params);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 2');
  const again = await page.evaluate(() => ({ text: cur.plainQ, fig: cur.fig, opts: cur.options.map(o => o.s), ci: cur.correct }));
  expect(again).toEqual(shown);
  await page.click('.optBtn[data-idx="0"]');
  await page.click('#checkBtn');
  await page.click('#nextBtn');
  await expect(page.locator('#qTag')).toContainText('解き直し 2 / 2');
  await page.click('.optBtn[data-idx="0"]');
  await page.click('#checkBtn');
  await page.click('#nextBtn');
  await expect(page.locator('#retryBanner')).toContainText('おつかれさま');
});

test('選択肢の式がスマホのはばでボタンからはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(URL);
  await page.click('.m-card[data-mode="all"]');
  const bad = await page.evaluate(async () => {
    const out = [];
    /* いちばん長い式が出やすいように全部の生成関数を1回ずつ */
    for (const id of Object.keys(GEN_BY_ID)) {
      for (const s of [11, 222, 3333]) {
        cur = makeQuestion(id, s);
        renderOptions();
        document.querySelectorAll('.optBtn').forEach(b => {
          const ov = b.querySelector('.ov');
          if (b.children.length !== 1) out.push(id + ' children');
          if (ov.getBoundingClientRect().width > b.clientWidth - 2) out.push(id + ' ' + ov.textContent + ' ' + Math.round(ov.getBoundingClientRect().width) + '>' + b.clientWidth);
        });
      }
    }
    return out;
  });
  expect(bad.slice(0, 20), bad.length + ' overflow').toEqual([]);
});

test('印刷シートが 問題・答え とも A4 1枚におさまる', async ({ page }) => {
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const out = {};
    for (const rel of ['eq', 'ineq', 'random']) {
      REL = rel;
      for (const cat of ['kin', 'hei', 'hay', 'zu', 'ki', 'wari', 'all']) {
        let maxQ = 0, maxA = 0;
        for (let t = 0; t < 15; t++) {
          document.getElementById('printArea').innerHTML = buildPrint(cat);
          const sh = document.querySelectorAll('#printArea .sheet');
          maxQ = Math.max(maxQ, sh[0].getBoundingClientRect().height);
          maxA = Math.max(maxA, sh[1].getBoundingClientRect().height);
        }
        out[rel + ':' + cat] = { q: Math.round(maxQ), a: Math.round(maxA) };
      }
    }
    return out;
  });
  for (const k of Object.keys(res)) {
    expect(res[k].q, k + ' 問題 ' + JSON.stringify(res[k])).toBeLessThanOrEqual(1040);
    expect(res[k].a, k + ' 答え').toBeLessThanOrEqual(1040);
  }
});
