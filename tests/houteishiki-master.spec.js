/* 方程式マスター（math_js1_houteishiki_master）の回帰テスト
   2026-12 に正負の数マスターと同じ画面（モード選択画面・紙面のカード・下に固定したボタン・
   10問の結果）に作り直し、モード選択画面からプリントを刷れるようにした。式を解く問題の答えは6択。
   ・6択は重ならず正解がちょうど1つ、符号ちがいがかならず入る（選択肢は記録に入れない）
   ・モード選択画面に11のモードとプリントのボタン、文章題編へのリンクがある
   ・すべてのモードで10問を正しく答えると S、記録（Divp.answer）が飛ぶ
   ・記録の question_params は作り直す前と同じ形（params_hash が変わると既存の pending が引けない）
   ・誤答の記録から ?retry=1（＋focus）で同じ問題が出る／その場の解き直し
   ・KaTeX のエラー（赤字）が画面・紙のどこにも出ない
   ・印刷シートが 問題・答え とも A4 1枚におさまり、式が枠からはみ出さない            */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js1_houteishiki_master.html';
const MODES = ['kai', 'toushiki', 'keisu_nashi', 'keisu_ari', 'doruikou', 'kakko',
  'bunsuu', 'shousuu', 'hireishiki', 'ouyou', 'mix'];

async function capture(page) {
  await page.evaluate(() => {
    window._sent = [];
    window.Divp = window.Divp || {};
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
}
/* いま出ている問題に正しく答える */
async function answerRight(page) {
  const q = await page.evaluate(() => ({ type: window.cur.type, corrects: window.cur.corrects, nc: window.cur.numCorrect }));
  const idx = q.type === 'choice' ? q.corrects : [q.nc];
  for (const i of idx) await page.click('.optBtn[data-idx="' + i + '"]');
  await page.click('#checkBtn');
}
/* いま出ている問題をまちがえる（正解でない選択肢を1つ選ぶ） */
async function answerWrong(page) {
  const w = await page.evaluate(() => {
    const n = document.querySelectorAll('#opts .optBtn').length;
    const ok = window.cur.type === 'choice' ? window.cur.corrects : [window.cur.numCorrect];
    for (let i = 0; i < n; i++) if (ok.indexOf(i) < 0) return i;
  });
  await page.click('.optBtn[data-idx="' + w + '"]');
  await page.click('#checkBtn');
  return w;
}

test('モード選択画面に 11 のモード・プリントのボタン・文章題編へのリンク', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('.m-card[data-mode]')).toHaveCount(11);
  await expect(page.locator('#printBtns button')).toHaveCount(11);
  await expect(page.locator('a.m-card.link')).toHaveAttribute('href', '/learning/math/math_js1_houteishiki_riyou.html');
  await expect(page.locator('.app')).toBeHidden();
  await expect(page.locator('#bottom')).toBeHidden();
});

for (const mode of MODES) {
  test('「' + mode + '」を10問正しく答えると S・記録が飛ぶ', async ({ page }) => {
    await page.goto(URL);
    await capture(page);
    await page.click('.m-card[data-mode="' + mode + '"]');
    await expect(page.locator('#qNo')).toHaveText('第 1 問 / 10');
    for (let i = 0; i < 10; i++) {
      await answerRight(page);
      await expect(page.locator('#fbMsg')).toHaveText('正解！ よくできました');
      expect(await page.locator('.katex-error').count()).toBe(0);
      await page.click('#nextBtn');
    }
    await expect(page.locator('.r-grade')).toHaveText('S');
    const sent = await page.evaluate(() => window._sent);
    expect(sent).toHaveLength(10);
    for (const s of sent) {
      expect(s.ok).toBe(true);
      expect(s.p.question_key).not.toBe('mix');
      if (mode !== 'mix') expect(s.p.question_key).toBe(mode);
      expect(s.p.question_params.mode).toBe(s.p.question_key);
      expect(s.p.question_text).toBe(s.p.question_params.latex);
    }
    await page.click('#btn-modes');
    await expect(page.locator('#modeScreen')).toBeVisible();
  });
}

test('式を解く問題の答えは6択：重ならず、正解はちょうど1つ、符号ちがいが入る', async ({ page }) => {
  await page.goto(URL);
  const bad = await page.evaluate((modes) => {
    const out = [], stat = {};
    modes.filter((m) => m !== 'kai' && m !== 'toushiki' && m !== 'mix').forEach((m) => {
      for (let n = 0; n < 1500; n++) {
        const q = window.genQ(m);
        const o = window.numChoices(q);
        const keys = o.map((v) => v[0] + '/' + v[1]);
        const hits = o.filter((v) => window.req(v, q.ans)).length;
        const at = m + ' ' + q.latex + ' → ' + keys.join(', ');
        if (o.length !== 6) out.push('len ' + at);
        if (new Set(keys).size !== keys.length) out.push('dup ' + at);
        if (hits !== 1) out.push('hits ' + at);
        if (o.some((v) => v[1] < 1 || window.gcd(v[0], v[1]) !== 1)) out.push('not reduced ' + at);
        if (q.ans[0] !== 0 && !o.some((v) => v[0] === -q.ans[0] && v[1] === q.ans[1])) out.push('no sign trap ' + at);
        /* 分数の答えなら、ほかにも分数の選択肢がある（分数だけで正解が見分けられない） */
        if (q.ans[1] !== 1 && o.filter((v) => v[1] !== 1).length < 2) out.push('frac alone ' + at);
      }
    });
    return out.slice(0, 20);
  }, MODES);
  expect(bad).toEqual([]);
});

test('記録の question_params は作り直す前と同じ形', async ({ page }) => {
  await page.goto(URL);
  await capture(page);
  await page.click('.m-card[data-mode="bunsuu"]');
  const w0 = await answerWrong(page);
  const wv = await page.evaluate((i) => window.cur.numOpts[i], w0);
  await page.click('#nextBtn');
  await page.click('#homeBtn');
  await page.click('.m-card[data-mode="kai"]');
  const wrong = await page.evaluate(() => {
    const c = window.cur.corrects;
    for (let i = 0; i < 5; i++) if (c.indexOf(i) < 0) return i;
    return 0;
  });
  await page.click('.optBtn[data-idx="' + wrong + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent[0].ok).toBe(false);
  expect(Object.keys(sent[0].p.question_params)).toEqual(['mode', 'type', 'latex', 'ans', 'steps']);
  expect(sent[0].p.question_params.type).toBe('input');
  expect(sent[0].p.wrong_answer).toBe(wv[1] === 1 ? String(wv[0]) : wv[0] + '/' + wv[1]);
  expect(sent[0].p.correct_answer).toMatch(/^x = /);
  expect(sent[1].ok).toBe(false);
  expect(Object.keys(sent[1].p.question_params))
    .toEqual(['mode', 'type', 'latex', 'ans', 'steps', 'multi', 'caption', 'corrects', 'choices']);
  expect(sent[1].p.correct_answer).toMatch(/^[アイウエオ](・[アイウエオ])*$/);
  /* 答え合わせの色（divp-choice-mark.js）が全部の選択肢に付く */
  const marks = await page.$$eval('#opts .optBtn', (bs) => bs.map((b) => b.getAttribute('data-divp-mark')));
  expect(marks.every((m) => m)).toBe(true);
  expect(marks[wrong]).toBe('wrong');
});

test('誤答の記録から ?retry=1 で同じ問題が出る（focus なら その1問だけ）', async ({ page }) => {
  await page.goto(URL);
  await capture(page);
  await page.click('.m-card[data-mode="mix"]');
  const recs = [];
  for (let i = 0; i < 3; i++) {
    const shown = await page.evaluate(() => window.cur.latex);
    const type = await page.evaluate(() => window.cur.type);
    if (type === 'choice') {
      const w = await page.evaluate(() => { const c = window.cur.corrects; for (let k = 0; k < 5; k++) if (c.indexOf(k) < 0) return k; });
      await page.click('.optBtn[data-idx="' + w + '"]');
      await page.click('#checkBtn');
    } else {
      await answerWrong(page);
    }
    const s = (await page.evaluate(() => window._sent))[i];
    expect(s.ok).toBe(false);
    recs.push({ question_key: s.p.question_key, question_params: s.p.question_params, params_hash: String(i).repeat(64), shown });
    await page.click('#nextBtn');
  }
  await page.click('#homeBtn');

  /* 全部の pending（古い形式・知らない種類はとばす） */
  await page.evaluate((items) => {
    window.Divp.getRetries = () => Promise.resolve(items.concat([
      { question_key: 'nope', question_params: { latex: 'x', ans: [1, 1] } },
      { question_key: 'kakko', question_params: { n: 3 } }
    ]));
    window.initRetry();
  }, recs);
  await expect(page.locator('#qNo')).toHaveText('第 1 問 / 3');
  await expect(page.locator('.qtag.retry')).toBeVisible();
  for (let i = 0; i < 3; i++) {
    expect(await page.evaluate(() => window.cur.latex)).toBe(recs[i].shown);
    await answerRight(page);
    const last = await page.evaluate(() => window._sent[window._sent.length - 1].p);
    /* 解き直しで送る params は最初の記録とまったく同じ（同じ params_hash になる） */
    expect(last.question_params).toEqual(recs[i].question_params);
    expect(last.question_key).toBe(recs[i].question_key);
    await page.click('#nextBtn');
  }
  await expect(page.locator('.r-cap')).toContainText('解き直しの結果');
  await expect(page.locator('#btn-again')).toHaveCount(0);

  /* focus（マイページの「今日の1問」）はその1問だけ */
  await page.goto(URL + '?retry=1&focus=' + '1'.repeat(64));
  await page.evaluate((items) => {
    window.Divp.getRetries = () => Promise.resolve(items);
    window.initRetry();
  }, recs);
  await expect(page.locator('#qNo')).toHaveText('第 1 問 / 1');
  expect(await page.evaluate(() => window.cur.latex)).toBe(recs[1].shown);
});

test('解き直せる問題が無いときは モード選択画面に案内が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window.Divp.getRetries = () => Promise.resolve([]);
    window.initRetry();
  });
  await expect(page.locator('#retryBanner')).toContainText('解き直せる問題はまだありません');
  await expect(page.locator('#modeScreen')).toBeVisible();
});

test('その場の解き直しは 同じ問題オブジェクト（同じ params）', async ({ page }) => {
  await page.goto(URL);
  await capture(page);
  await page.click('.m-card[data-mode="keisu_ari"]');
  const first = [];
  for (let i = 0; i < 10; i++) {
    if (i < 2) { first.push(await page.evaluate(() => window.cur.latex)); await answerWrong(page); }
    else await answerRight(page);
    await page.click('#nextBtn');
  }
  await expect(page.locator('.r-grade')).toHaveText('A');
  await page.click('#btn-wrong-retry');
  await expect(page.locator('#qNo')).toHaveText('第 1 問 / 2');
  expect(await page.evaluate(() => window.cur.latex)).toBe(first[0]);
  await answerRight(page);
  const sent = await page.evaluate(() => window._sent);
  expect(sent[sent.length - 1].p.question_params).toEqual(sent[0].p.question_params);
});

test('とばすと問題だけ変わり、記録は飛ばない', async ({ page }) => {
  await page.goto(URL);
  await capture(page);
  await page.click('.m-card[data-mode="kakko"]');
  await page.click('#btn-skip');
  await expect(page.locator('#qNo')).toHaveText('第 1 問 / 10');
  expect(await page.evaluate(() => window._sent.length)).toBe(0);
});

test('印刷シートが 問題・答え とも A4 1枚におさまり、式が枠からはみ出さない', async ({ page }) => {
  /* 本文の幅 186mm ≒ 703px、高さ 297 − 28 ＝ 269mm ≒ 1017px */
  await page.setViewportSize({ width: 703, height: 1017 });
  await page.goto(URL);
  await page.waitForFunction(() => !!window.katex);
  await page.emulateMedia({ media: 'print' });
  for (const mode of MODES) {
    for (let rep = 0; rep < 3; rep++) {
      const r = await page.evaluate((mode) => new Promise((resolve) => {
        const area = document.getElementById('print-area');
        area.innerHTML = window.buildPrint(mode);
        window.fitPrintSheet(() => {
          const sheet = area.querySelector('.p-sheet');
          const key = area.querySelector('.p-keypage');
          const top = sheet.getBoundingClientRect().top;
          const qH = key.getBoundingClientRect().top - top;
          const kH = key.getBoundingClientRect().height;
          const bad = [];
          area.querySelectorAll('.p-item').forEach((it, i) => {
            const box = it.getBoundingClientRect();
            it.querySelectorAll('.p-ex, .p-opt, .p-cap').forEach((e) => {
              const b = e.getBoundingClientRect();
              if (b.right > box.right + 1) bad.push('q' + (i + 1) + ' ' + e.className + ' ' + Math.round(b.right - box.right));
            });
            if (it.scrollHeight > it.clientHeight + 1) bad.push('q' + (i + 1) + ' tall');
          });
          area.querySelectorAll('.k-item').forEach((it, i) => {
            const box = it.getBoundingClientRect();
            it.querySelectorAll('.k-st .katex').forEach((e) => {
              const b = e.getBoundingClientRect();
              if (b.right > box.right + 1) bad.push('k' + (i + 1) + ' step ' + Math.round(b.right - box.right));
            });
          });
          resolve({ qH, kH, bad, err: area.querySelectorAll('.katex-error').length, n: area.querySelectorAll('.p-item').length });
        });
      }), mode);
      expect(r.n, mode).toBe(10);
      expect(r.err, mode).toBe(0);
      expect(r.bad, mode).toEqual([]);
      expect(r.qH, mode + ' 問題面').toBeLessThanOrEqual(1017);
      expect(r.kH, mode + ' 答え面').toBeLessThanOrEqual(1017);
    }
  }
});
