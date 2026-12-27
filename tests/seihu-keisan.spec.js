/* 正負の計算マスター（math_js1_seihu / math_js1_seihukeisanmaster.html）の回帰テスト
   2026-12 に「答えをキーで打ちこむ形」から6択にした。
   ・すべてのモード × 数の種類（整数・分数・小数・ランダム）で、多数の問題について
       - 選択肢が6つで、値として重ならない（約分すると同じ、も重なりとみなす）
       - 正解の値がちょうど1つで、cur.ans と一致する
       - 答えが0でなければ、どの値も「符号ちがい」が一緒に並ぶ（符号を選択肢から当てられない）
       - 整数の問題に分数・小数が混ざらない／小数の問題の値は小数第3位までで書ける
       - まちがいを作る計算（evalMistake）を「まちがえずに」回すと答えになる
       - 同じ問題（JSON にして戻したもの）から同じ選択肢・同じ並びが出る（?retry=1 の前提）
       - 記録の文字（correct_answer / wrong_answer）が100バイト以内
   ・正解の位置がかたよらない
   ・すべてのモードが 出題→採点→次の問題 まで通る（答え合わせの色・はんこ）
   ・誤答の記録の question_params が6択にする前と同じ形で、そこから ?retry=1 で同じ問題・同じ選択肢が出る
   ・選択肢がスマホのはばでボタンからはみ出さない                                       */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js1_seihukeisanmaster.html';
const NTS = ['int', 'frac', 'dec', 'random'];

test('すべてのモード・数の種類で 6つの選択肢が正しく作られる', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ nts, n }) => {
    const bytes = (s) => new Blob([String(s)]).size;
    const errs = []; let checked = 0; const kinds = {}; const pairs = { mistake: 0, filler: 0 };
    for (const nt of nts) {
      cfgNumType = nt;
      for (const m of MODE_KEYS) {
        for (let i = 0; i < n; i++) {
          const p = GENERATORS[m]();
          const at = nt + ':' + m + ' ' + exprText(p.ops, p.opers) + ' = ' + ansText(p);
          checked++;
          const base = evalMistake(p.ops, p.opers, null, { op: 0, leaf: 0 });
          if (!base || rKey(base) !== rKey(R(p.ans.n, p.ans.d))) { errs.push(at + ': evalMistake ' + JSON.stringify(base)); continue; }
          const ch = makeChoices(p);
          const ks = ch.options.map(o => rKey(o.v));
          if (ks.length !== 6) { errs.push(at + ': options ' + ch.options.map(o => o.text).join(' / ')); continue; }
          if (new Set(ks).size !== 6) errs.push(at + ': dup ' + ks.join(' '));
          if (new Set(ch.options.map(o => o.text)).size !== 6) errs.push(at + ': dup text');
          const hits = ks.filter(k => k === rKey(R(p.ans.n, p.ans.d))).length;
          if (hits !== 1 || ch.correct < 0 || ks[ch.correct] !== rKey(R(p.ans.n, p.ans.d))) errs.push(at + ': correct');
          if (p.ans.n !== 0) {
            ch.options.forEach(o => { if (ks.indexOf(rKey(rNeg(o.v))) < 0) errs.push(at + ': unpaired ' + o.text); });
          }
          const byMag = {};
          ch.options.forEach(o => { const a = rKey(rAbs(o.v)); if (a === rKey(rAbs(R(p.ans.n, p.ans.d)))) return; byMag[a] = byMag[a] || !!o.kind; });
          Object.values(byMag).forEach(v => { pairs[v ? 'mistake' : 'filler']++; });
          ch.options.forEach(o => {
            kinds[o.kind || '-'] = (kinds[o.kind || '-'] || 0) + 1;
            if (!choiceOk(o.v, p)) errs.push(at + ': not ok ' + o.text);
            if (p.flavor === 'int' && o.v.d !== 1) errs.push(at + ': non-int ' + o.text);
            if (p.flavor === 'dec' && /\//.test(o.text)) errs.push(at + ': frac in dec ' + o.text);
            if (/NaN|undefined|Infinity/.test(o.text + o.html)) errs.push(at + ': NaN ' + o.text);
            if (bytes(o.text) > 100) errs.push(at + ': long ' + o.text);
          });
          /* 同じ問題から同じ選択肢・同じ並び（DB から戻した params でも） */
          const back = JSON.parse(JSON.stringify({ ops: p.ops, opers: p.opers, ans: p.ans, flavor: p.flavor, mixSec: p.mixSec || null }));
          const ch2 = makeChoices(back);
          if (ch2.options.map(o => o.text).join('|') !== ch.options.map(o => o.text).join('|') || ch2.correct !== ch.correct) errs.push(at + ': not reproducible');
        }
      }
    }
    cfgNumType = 'int';
    return { errs: errs.slice(0, 40), n: errs.length, checked, kinds, pairs };
  }, { nts: NTS, n: 60 });
  expect(res.checked).toBeGreaterThan(3000);
  expect(res.errs, res.n + ' errors\n' + res.errs.join('\n')).toEqual([]);
  /* まちがいの値（2組）のうち、よくあるまちがいから作ったものが埋め草（±1 など）より多い */
  expect(res.pairs.mistake, JSON.stringify(res.pairs) + ' ' + JSON.stringify(res.kinds)).toBeGreaterThan(res.pairs.filler * 1.5);
});

test('正解の位置がかたよらない', async ({ page }) => {
  await page.goto(URL);
  const cnt = await page.evaluate(() => {
    const c = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 1300; i++) c[makeChoices(GENERATORS[MODE_KEYS[i % MODE_KEYS.length]]()).correct]++;
    return c;
  });
  cnt.forEach(v => expect(v).toBeGreaterThan(130));
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  for (const nt of ['int', 'frac', 'dec']) {
    await page.click('.mode-screen .nt-chip[data-nt="' + nt + '"]');
    for (const mode of await page.evaluate(() => MODE_KEYS)) {
      await page.click('.m-card[data-mode="' + mode + '"]');
      for (let i = 0; i < 2; i++) {
        await expect(page.locator('.optBtn')).toHaveCount(6);
        const ci = await page.evaluate(() => curCh.correct);
        const pick = i === 1 ? (ci + 1) % 6 : ci;
        await page.click('#checkBtn');
        await expect(page.locator('#toast')).toContainText('選んで');
        await page.click('.optBtn[data-idx="' + pick + '"]');
        await expect(page.locator('#ansSlot')).toHaveClass(/filled/);
        await page.click('#checkBtn');
        await expect(page.locator('#feedback')).toHaveClass(/show/);
        await expect(page.locator('.optBtn[data-divp-mark="' + (i === 1 ? 'answer' : 'correct') + '"]')).toHaveCount(1);
        if (i === 0) await expect(page.locator('#q-card .divp-hanko')).toHaveCount(1);
        else {
          await expect(page.locator('.optBtn[data-divp-mark="wrong"]')).toHaveCount(1);
          await expect(page.locator('#expl')).toContainText('正解');
        }
        await page.click('#nextBtn');
        await expect(page.locator('#q-card .divp-hanko')).toHaveCount(0);
      }
      await page.click('#homeBtn');
    }
  }
  expect(errors.filter(e => !/Failed to load resource|404|api\//.test(e))).toEqual([]);
});

test('キーボードの 1〜6 と Enter で解ける・10問で結果が出る', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="kakezan"]');
  for (let i = 0; i < 10; i++) {
    const ci = await page.evaluate(() => curCh.correct);
    await page.keyboard.press(String(ci + 1));
    await page.keyboard.press('Enter');
    await expect(page.locator('#feedback')).toHaveClass(/show/);
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.r-grade')).toHaveText('S');
});

test('誤答の記録から ?retry=1 で同じ問題・同じ選択肢が出る（6択にする前と同じ params）', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window._sent = []; window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); }; });
  await page.click('.m-card[data-mode="shisoku34"]');
  const shown = await page.evaluate(() => ({ ex: exprText(cur.ops, cur.opers), opts: curCh.options.map(o => o.text), ci: curCh.correct }));
  await page.click('.optBtn[data-idx="' + ((shown.ci + 1) % 6) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('shisoku34');
  expect(Object.keys(p.question_params).sort()).toEqual(['ans', 'flavor', 'mixSec', 'opers', 'ops']);
  expect(p.question_text).toBe(shown.ex + ' =');
  expect(p.correct_answer).toBe(shown.opts[shown.ci]);
  expect(p.wrong_answer).toBe(shown.opts[(shown.ci + 1) % 6]);
  expect(p.question_choices).toBeUndefined();

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([
      { question_key: 'shisoku34', question_params: JSON.parse(JSON.stringify(params)) },
      /* 6択にする前に記録された形と同じ（キー入力のころの pending） */
      { question_key: 'dofugo', question_params: { ops: [{ r: { n: -3, d: 1 }, disp: 'int', sgnParen: true }, { r: { n: -5, d: 1 }, disp: 'int', sgnParen: true }], opers: ['+'], ans: { n: -8, d: 1 }, flavor: 'int', mixSec: null } },
      { question_key: 'nope', question_params: { x: 1 } }]);
    initRetry();
  }, p.question_params);
  await expect(page.locator('[data-retry-key]')).toHaveCount(2);
  await page.click('[data-retry-key="shisoku34"]');
  const again = await page.evaluate(() => ({ ex: exprText(cur.ops, cur.opers), opts: curCh.options.map(o => o.text), ci: curCh.correct }));
  expect(again).toEqual(shown);
  await page.click('.optBtn[data-idx="' + again.ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#q-card .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('.r-cap')).toContainText('解き直しの結果');

  await page.click('#btn-modes');
  await page.click('[data-retry-key="dofugo"]');
  await expect(page.locator('.optBtn')).toHaveCount(6);
  const old = await page.evaluate(() => curCh.options.map(o => o.text));
  expect(old).toContain('−8');
  expect(old).toContain('8');
});

test('選択肢がスマホのはばでボタンからはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 740 });
  await page.goto(URL);
  await page.click('.m-card[data-mode="hatten"]');
  const bad = await page.evaluate(() => {
    const out = [];
    for (const nt of ['int', 'frac', 'dec']) {
      cfgNumType = nt;
      for (const m of MODE_KEYS) {
        for (let t = 0; t < 8; t++) {
          cur = GENERATORS[m]();
          curCh = makeChoices(cur); sel = -1;
          renderOptions();
          document.querySelectorAll('.optBtn').forEach(b => {
            const ov = b.querySelector('.ov');
            if (ov.getBoundingClientRect().width > b.clientWidth - 2) out.push(m + ' ' + ov.textContent + ' ' + Math.round(ov.getBoundingClientRect().width) + '>' + b.clientWidth);
          });
        }
      }
    }
    return out;
  });
  expect(bad.slice(0, 20), bad.length + ' overflow').toEqual([]);
});
