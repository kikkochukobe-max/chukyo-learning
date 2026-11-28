/* 計算の工夫deタイムアタック（math_es5_keisan_kufuu）の回帰テスト
   ・7しゅるい×枠(a,b) の 生成関数すべてが、多数の 種で
       - 答えが 式を そのまま 計算した 値と 一致する（浮動小数で 検算）
       - くふうの 手じゅんの 最後の 太字が 答えと 一致する
       - 同じ 種から まったく 同じ 問題が 出る（?retry=1 の 種方式の 前提）
       - question_text に TeX と まちがわれる 文字が 無く、255バイトに おさまる
   ・タイムアタックの 1セットは 毎回 14問＝7しゅるい×枠 a・b が 1問ずつ、同じ しゅるいは となりに しない
     （「毎回 難しさが ほぼ 同じ」の 前提。ここが くずれると タイムの くらべっこが こわれる）
   ・タイムアタックを 通しで 解く：ミスで 止まって ヒントが 出る → 結果画面 → saveTime('set')
   ・れんしゅうの 誤答記録（{m,v,s}）から ?retry=1 で 同じ問題
   ・正解エフェクト（divp-correct.js）が 結線される
   ・印刷シート：問題の 枠が タイム欄に、こたえが 注意書きに かからない                 */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_es5_keisan_kufuu.html';

test('生成関数（7しゅるい×枠a,b）の 答え・手じゅん・種の 再現性', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((n) => {
    const errs = [];
    const ev = (q) => {
      const nums = q.terms.map(Number); let v = nums[0];
      for (let i = 1; i < nums.length; i++) {
        if (q.op === '×') v *= nums[i]; else if (q.op === '÷') v /= nums[i]; else v += nums[i];
      }
      return v;
    };
    for (const k of Object.keys(window.GENS)) {
      for (const v of ['a', 'b']) {
        for (let i = 0; i < n; i++) {
          const seed = ((i + 1) * 2654435761 + 777) >>> 0 || 1;
          const q = window.makeQ(k, v, seed), q2 = window.makeQ(k, v, seed);
          const at = k + '.' + v + ' seed=' + seed + ' ' + q.plain;
          if (q.plain !== q2.plain || q.ans !== q2.ans) errs.push(at + ': not reproducible');
          if (q.key !== k || q.v !== v) errs.push(at + ': key');
          if (!q.ans) { errs.push(at + ': no ans'); continue; }
          const val = ev(q);
          if (Math.abs(val - Number(q.ans)) > 1e-7 * Math.max(1, val)) errs.push(at + ': ans ' + q.ans + ' != ' + val);
          const bs = q.steps.join(' ').match(/<b>([^<]*)<\/b>/g) || [];
          const lastB = bs.length ? bs[bs.length - 1].replace(/<[^>]*>/g, '') : '';
          if (window.canon(lastB) !== q.ans) errs.push(at + ': last <b> ' + lastB);
          if (/NaN|undefined|Infinity|null/.test(q.expr + q.plain + q.steps.join('') + q.hint)) errs.push(at + ': NaN');
          if (/[{}\\^_<>]/.test(q.plain + q.ans)) errs.push(at + ': TeX char');
          if (new Blob([q.plain]).size > 255) errs.push(at + ': long plain');
          q.terms.forEach(t => { if (!/^[1-9]\d*(\.\d+)?$|^0\.\d+$/.test(t)) errs.push(at + ': term ' + t); });
          if (k === 'tashizan') {
            if (q.terms.length !== (v === 'a' ? 6 : 5)) errs.push(at + ': term count');
            if (new Set(q.terms).size !== q.terms.length) errs.push(at + ': dup term');
          }
        }
      }
    }
    return errs.slice(0, 30);
  }, 1500);
  expect(res).toEqual([]);
});

test('1セットは 14問＝7しゅるい×枠a・b が 1問ずつ、同じ しゅるいは となりに しない', async ({ page }) => {
  await page.goto(URL);
  const errs = await page.evaluate(() => {
    const e = [];
    for (let s = 0; s < 300; s++) {
      const set = window.buildSet();
      if (set.length !== 14) e.push('length ' + set.length);
      const slots = new Set(set.map(q => q.key + '.' + q.v));
      if (slots.size !== 14) e.push('composition ' + [...slots].join(','));
      for (let i = 1; i < set.length; i++) if (set[i].key === set[i - 1].key) e.push('adjacent ' + set[i].key);
    }
    return e.slice(0, 10);
  });
  expect(errs).toEqual([]);
});

test('タイムアタックを 通しで 解く（ミス→ヒント→結果→saveTime）', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = []; window._time = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
    window.Divp.saveTime = (p) => { window._time.push(p); return Promise.resolve({ ok: true, is_first: true }); };
  });
  await page.click('#btnTA');
  await page.waitForFunction(() => window.phase === 'q', null, { timeout: 5000 });

  /* 1問目は いちど まちがえる → 先に すすまず、ミスが 数えられて ヒントが 出る */
  await page.keyboard.type('99999');
  await page.keyboard.press('Enter');
  await expect(page.locator('#taMiss')).toHaveText('1');
  await expect(page.locator('#help')).toBeVisible();
  expect(await page.evaluate(() => window.taIdx)).toBe(0);

  for (let i = 0; i < 14; i++) {
    await page.waitForFunction(() => window.phase === 'q' || !document.getElementById('scrResult').hidden);
    const ans = await page.evaluate(() => window.cur.ans);
    await page.keyboard.type(ans);
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('#scrResult')).toBeVisible();
  await expect(page.locator('#resList details')).toHaveCount(14);
  await expect(page.locator('#resMiss')).toHaveText('1');
  await expect(page.locator('#recordBadge')).toHaveClass(/show/);

  const r = await page.evaluate(() => ({ sent: window._sent, time: window._time }));
  expect(r.sent).toHaveLength(14);                       /* 1問1回（2回目の こたえは 記録しない） */
  expect(r.sent[0].ok).toBe(false);
  expect(r.sent[0].p.wrong_answer).toBe('99999');
  expect(r.sent.slice(1).every(s => s.ok)).toBe(true);
  expect(r.time).toHaveLength(1);
  expect(r.time[0].question_key).toBe('set');
  expect(r.time[0].miss_count).toBe(1);
  expect(r.time[0].time_ms).toBeGreaterThan(0);
});

test('れんしゅうの 誤答（種）から ?retry=1 で 同じ問題が 出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.t-card[data-key="yakubun"]');
  const shown = await page.evaluate(() => ({ plain: window.cur.plain, ans: window.cur.ans, key: window.cur.key }));
  /* 画面の テンキー（pointerdown）で まちがった 答えを 入れる */
  await page.click('#pad button[data-k="7"]');
  await page.click('#pad button[data-k="."]');
  await page.click('#pad button[data-k="7"]');
  await page.click('#btnGo');
  await expect(page.locator('#help')).toContainText('こたえは');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe(shown.key);
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's', 'v']);
  expect(p.question_text).toBe(shown.plain);
  expect(p.correct_answer).toBe(shown.ans);
  expect(p.wrong_answer).toBe('7.7');

  await page.click('#btnQuit');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }]);
    window.initRetry();
  }, p.question_params);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const again = await page.evaluate(() => ({ plain: window.cur.plain, ans: window.cur.ans, key: window.cur.key }));
  expect(again).toEqual(shown);
});

test('メモ欄：数字キーは メモに 入り、こたえには 入らない／次の 問題で 消える', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.Divp.answer = () => {}; });
  await page.click('.t-card[data-key="kakewaru"]');
  await expect(page.locator('#memoBox')).toBeHidden();
  await page.click('#btnMemo');
  await expect(page.locator('#memoBox')).toBeVisible();
  await page.keyboard.type('11×2×45');                       /* 開くと メモに フォーカスが 入る */
  await expect(page.locator('#memoText')).toHaveValue('11×2×45');
  expect(await page.evaluate(() => window.input)).toBe('');  /* こたえには 入らない */
  await page.keyboard.press('Escape');                       /* Esc で こたえの 入力に もどる */
  await page.keyboard.type('3');
  expect(await page.evaluate(() => window.input)).toBe('3');
  await page.click('#memoText');
  await page.click('#pad button[data-k="5"]');               /* テンキーで メモから はなれる */
  expect(await page.evaluate(() => document.activeElement.id)).not.toBe('memoText');
  expect(await page.evaluate(() => window.input)).toBe('35');
  /* 正解して 次の 問題へ：メモは 空に なり、開いた ままを 引きつぐ */
  await page.evaluate(() => { window.input = window.cur.ans; });
  await page.click('#btnGo'); await page.click('#btnGo');
  await expect(page.locator('#memoText')).toHaveValue('');
  await expect(page.locator('#memoBox')).toBeVisible();
});

test('正解エフェクト（divp-correct.js）が 結線される', async ({ page }) => {
  await page.goto(URL);
  expect(await page.evaluate(() => !!(window.Divp && window.Divp.correct && window.Divp.correct._divp))).toBe(true);
});

test('印刷シート：問題の 枠が タイム欄に、こたえが 注意書きに かからない', async ({ page }) => {
  /* 紙の 中身の はば：210mm − 左右 11mm ＝ 188mm ≒ 711px */
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const r = el => el.getBoundingClientRect();
    let q = -1e9, a = -1e9, sheetH = 0;
    for (let t = 0; t < 40; t++) {
      const area = document.getElementById('printArea');
      area.innerHTML = window.buildPrint(1);
      const sh = area.querySelectorAll('.sheet');
      sheetH = Math.max(sheetH, r(sh[0]).height, r(sh[1]).height);
      q = Math.max(q, r(sh[0].querySelector('.p-grid')).bottom - r(sh[0].querySelector('.p-foot')).top);
      a = Math.max(a, r(sh[1].querySelector('.a-grid')).bottom - r(sh[1].querySelector('.a-note')).top);
    }
    return { q: Math.round(q), a: Math.round(a), sheetH: Math.round(sheetH) };
  });
  console.log('print', JSON.stringify(res));
  expect(res.sheetH).toBeLessThanOrEqual(1030);          /* 本文枠 277mm ≒ 1047px に 余裕を 残す */
  expect(res.q).toBeLessThanOrEqual(-8);
  expect(res.a).toBeLessThanOrEqual(-8);
});
