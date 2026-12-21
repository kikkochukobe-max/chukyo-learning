/* 場合の数マスター（数学A。math_hs_baai_no_kazu）の回帰テスト
   ・8種類の生成関数すべてを多数の種で回し、tests/fixtures/baai-no-kazu-check.js で検算する
       - 書き出して数えた答え（chk.num）＝ 解き方の公式の値（chk.fval）＝ テストの中で別に書いた公式（chk.f）
       - 選択肢が4つで重ならず、正解がちょうど1つ。かならず入れるひっかけが選択肢にある
       - question_text 255バイト・答え100バイト以内、TeX とまちがわれる文字・生の「<」が無い
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る
       - 同じ種から同じ問題が出る（?retry=1 の種方式の前提）
       - 集合の表し方は問題文の U・A・B と式だけから、ベン図は図の数だけから解き直すと答えになる
   ・すべてのモードが出題→採点→次の問題まで通る／発展はランダムに入らない
   ・誤答の記録から ?retry=1 で同じ問題。式・集合・文字列で答える問題は選択肢（question_choices）も送る
   ・中学・高校用の「正解」はんこが出て、次の問題で消える／10問で結果画面
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                                        */
const { test, expect } = require('@playwright/test');
const path = require('path');
const URL = '/learning/math/math_hs_baai_no_kazu.html';
const CHECK = path.join(__dirname, 'fixtures', 'baai-no-kazu-check.js');

const BASIC = ['shuugou', 'baai', 'junretsu', 'junretsu_iroiro', 'kumiawase', 'onaji'];
const HATTEN = ['chofuku', 'hatten'];
const ALL = [...BASIC, ...HATTEN];

test('8種類の生成関数を検算する（答え・選択肢・記録の文字・図・種の再現性）', async ({ page }) => {
  test.setTimeout(240000);
  await page.goto(URL);
  await page.addScriptTag({ path: CHECK });
  const r = await page.evaluate(() => window.BAAI_CHECK(600));
  expect(r.bad.slice(0, 30)).toEqual([]);
  /* どのモードも、いろいろな種類（タグ）が出ている */
  for (const k of ALL) {
    expect(r.stat[k].n).toBe(600);
    expect(Object.keys(r.stat[k].tags).length, k + ' ' + JSON.stringify(r.stat[k].tags)).toBeGreaterThanOrEqual(4);
  }
});

test('図があるのはベン図・最短経路・ぬり分けだけ', async ({ page }) => {
  await page.goto(URL);
  const tags = await page.evaluate((keys) => {
    const out = {};
    keys.forEach(k => { for (let s = 1; s <= 400; s++) { const q = window.makeQ(k, s * 7919); if (q.fig) out[q.tag] = 1; } });
    return Object.keys(out).sort();
  }, ALL);
  expect(tags).toEqual(['ぬり分け', 'ベン図', '最短経路'].sort());
});

test('正解の選択肢のかたよりが無い（4つの場所にちらばる）', async ({ page }) => {
  await page.goto(URL);
  const cnt = await page.evaluate((keys) => {
    const c = [0, 0, 0, 0];
    keys.forEach(k => { for (let s = 1; s <= 300; s++) c[window.makeQ(k, s * 104729).correct]++; });
    return c;
  }, ALL);
  const total = cnt.reduce((a, b) => a + b, 0);
  cnt.forEach(v => expect(v / total).toBeGreaterThan(0.18));
});

test('メニューの9枚・印刷ボタン・発展はランダムに入らない', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card[data-mode]').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...BASIC, 'mix', ...HATTEN]);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...BASIC].sort());
  const pb = await page.locator('.m-print-btns button').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(pb).toEqual([...BASIC, 'mix', ...HATTEN]);
});

test('中学・高校用の「正解」はんこが結線され、次の問題で消える', async ({ page }) => {
  await page.goto(URL);
  expect(await page.evaluate(() => !!window.__divpCorrectJHLoaded)).toBe(true);
  await page.click('.m-card[data-mode="junretsu"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  for (const mode of [...BASIC, 'mix', ...HATTEN]) {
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
  expect(errors.filter(e => !/Failed to load resource|404|api\//.test(e))).toEqual([]);
});

test('10問解くと結果画面（divp-result）が出る', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="kumiawase"]');
  for (let i = 0; i < 10; i++) {
    const ci = await page.evaluate(() => window.cur.correct);
    await page.click('.optBtn[data-idx="' + ci + '"]');
    await page.click('#checkBtn');
    if (i < 9) await page.click('#nextBtn');
  }
  await expect(page.locator('#nextBtn')).toHaveText(/結果を見る/);
});

test('補集合の上線は文字の上に引く（記録では文字ごとの上線 U+0305）', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="shuugou"]');
  await page.evaluate(() => { for (let i = 0; i < 400 && !(window.cur.tag === '集合の表し方' && /class="ol"/.test(window.cur.qHtml)); i++) window.newQuestion(); });
  const pos = await page.locator('#qText .ol').first().evaluate(e => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return { border: parseFloat(cs.borderTopWidth) > 0, deco: cs.textDecorationLine, h: r.height };
  });
  expect(pos.border).toBe(true);
  expect(pos.deco).toBe('none');                       /* text-decoration:overline は印刷で1行上にずれた */
  expect(await page.evaluate(() => window.cur.plainQ)).toMatch(/\u0305/);
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="onaji"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== '最短経路'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig, ans: window.cur.ansText }));
  expect(shown.fig).toContain('<svg');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('onaji');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_choices).toBeNull();              /* 数で答える問題は選択肢を送らない */
  expect(p.correct_answer).toBe(shown.ans);
  expect(p.wrong_answer).not.toBe(p.correct_answer);

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }, { question_params: { m: 'nope', s: 3 } }]);
    window.initRetry();
  }, p.question_params);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const again = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig, ans: window.cur.ansText }));
  expect(again).toEqual(shown);
  await page.click('.optBtn[data-idx="0"]');
  await page.click('#checkBtn');
  await page.click('#nextBtn');
  await expect(page.locator('#retryBanner')).toContainText('おつかれさま');
});

test('集合・式・文字列で答える問題は 選択肢（question_choices）も記録に送る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="shuugou"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== '集合の表し方'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('shuugou');
  expect(p.question_choices).toEqual(shown.map(v => ({ t: 'tex', v })));
  p.question_choices.forEach(c => expect(c.v).not.toMatch(/[{}\\^_<]/));   /* 全角の ｛ ｝ で書く */
  expect(p.question_figure).toBeNull();
  expect(p.correct_answer).toBe(shown[ci]);
  expect(p.wrong_answer).toBe(shown[(ci + 1) % 4]);
});

test('印刷シートが 問題・答え とも A4 1枚におさまる', async ({ page }) => {
  test.setTimeout(180000);
  /* 紙の中身のはば：210mm − 左右 11mm ＝ 188mm ≒ 711px、高さ 297 − 20 ＝ 277mm ≒ 1047px */
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const out = {};
    for (const mode of Object.keys(window.PRINT_KEYS)) {
      let maxQ = 0, maxA = 0;
      for (let t = 0; t < 80; t++) {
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
