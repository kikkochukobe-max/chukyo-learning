/* 書き順マスター（japanese_es_kanji_tegaki）の回帰テスト（ネットにはつながない＝Google は偽物）
   ・1026字ぶんの問題文・線のデータがそろい、問題文に答えの漢字が出ていない
   ・お手本どおりの字は形も書き順も通り、1画ぬいた字・順番をかえた字・逆向きの画を見分ける
   ・書く → こたえあわせ → 記録、書き順ちがいは △（記録は正解）、通信エラーは記録しない
   ・検索・20字まで・学年の1周・解き直し（{k} をそのまま送り返す） */
const { test, expect } = require('@playwright/test');
const URL = '/learning/japanese/japanese_es_kanji_tegaki.html';

test.beforeEach(async ({ page }) => {
  await page.route('**/inputtools.google.com/**', async (route) => {
    const n = route.request().postDataJSON().requests.length;
    const c = await page.evaluate(() => window.__cands);
    if (!c) return route.abort();
    await route.fulfill({ json: ['SUCCESS', Array(n).fill(['x', c])], headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto(URL);
  await page.evaluate(() => {
    window.__rec = [];
    window.Divp = window.Divp || {};
    Divp.answer = (ok, i) => { __rec.push([ok, i]); };
    Divp.correct = () => {};
    window.__write = (st) => {
      const cv = document.getElementById('pad'), r = cv.getBoundingClientRect();
      st.forEach((s) => {
        const ev = (t, p) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 1, pointerType: 'touch', bubbles: true, cancelable: true, clientX: r.left + p[0] / 109 * r.width, clientY: r.top + p[1] / 109 * r.height }));
        ev('pointerdown', s[0]); s.slice(1).forEach((p) => ev('pointermove', p)); ev('pointerup', s[s.length - 1]);
      });
    };
  });
});

test('1026字の問題文と線がそろい、答えが問題文に出ていない', async ({ page }) => {
  const r = await page.evaluate(() => ({
    n: KJ.ORDER.length, q: Object.keys(Q).length,
    g: [1, 2, 3, 4, 5, 6].map((g) => KJ.ORDER.filter((o) => o.g === g).length),
    bad: KJ.ORDER.filter((o) => !/^[^[\]]*\[[ぁ-ん]+\][^[\]]*$/.test(Q[o.k] || '') || Q[o.k].includes(o.k)).map((o) => o.k),
    long: KJ.ORDER.filter((o) => new TextEncoder().encode(Q[o.k]).length > 200).map((o) => o.k),
  }));
  expect(r).toEqual({ n: 1026, q: 1026, g: [80, 160, 200, 202, 193, 191], bad: [], long: [] });
});

test('形と書き順の判定（全字）', async ({ page }) => {
  const bad = await page.evaluate(() => {
    const out = [];
    KJ.ORDER.forEach((o) => {
      const s = KJ.strokes(o.k), a = KJ.shape(s, o.k);
      if (!a.ok || !a.inOrder || a.rev.length) out.push(o.k + ' お手本');
      if (KJ.nearest(s) !== o.k) out.push(o.k + ' いちばん近い字');
      if (o.n < 2) return;
      if (KJ.shape(s.slice(1), o.k).why !== 'count') out.push(o.k + ' 画数');
      const w = s.slice(); [w[0], w[1]] = [w[1], w[0]];
      const b = KJ.shape(w, o.k); if (!b.ok || b.inOrder) out.push(o.k + ' 順番');
      const v = s.slice(); v[0] = v[0].slice().reverse();
      const c = KJ.shape(v, o.k); if (!c.ok || c.rev.join() !== '0') out.push(o.k + ' 向き');
    });
    return out;
  });
  expect(bad).toEqual([]);
});

test('書く → 採点 → 記録', async ({ page }) => {
  await page.evaluate(() => { startSession('t', ['話', '話', '話', '未', '話']); __cands = ['話']; __write(KJ.strokes('話')); });
  await expect(page.locator('#pad-count')).toHaveText('いま 13 画');
  await page.click('#btn-check');
  await expect(page.locator('#j-order')).toHaveText('書き順もばっちり！');
  await page.click('#btn-next');
  await page.evaluate(() => __write(KJ.strokes('話').slice(0, 12)));                 // 1画たりない
  await page.click('#btn-check');
  await expect(page.locator('#j-why')).toContainText('画の数がちがう');
  await page.click('#btn-next');
  await page.evaluate(() => { const s = KJ.strokes('話').slice(); [s[2], s[3]] = [s[3], s[2]]; __write(s); });
  await page.click('#btn-check');
  await expect(page.locator('#j-order')).toContainText('3画目と4画目の順番が逆');
  await expect(page.locator('#j-mark')).toContainText('△');                            // 記録は正解のまま
  expect(await page.evaluate(() => [S.score, S.order.length, S.wrong.length])).toEqual([1, 1, 1]);
  await page.click('#btn-next');
  await page.evaluate(() => { __cands = ['末', '未']; __write(KJ.strokes('末')); });    // 似た字
  await page.click('#btn-check');
  await expect(page.locator('#j-why')).toContainText('「末」に見える');
  await page.click('#btn-next');
  await page.evaluate(() => { __cands = null; __write(KJ.strokes('話')); });            // 通信エラー
  await page.click('#btn-check');
  await expect(page.locator('#pad-count')).toContainText('通信');
  const rec = await page.evaluate(() => __rec);
  expect(rec.map((r) => r[0])).toEqual([true, false, true, false]);
  expect(rec[0][1].question_params).toEqual({ k: '話' });
  expect(rec[0][1].question_key).toBe('g2');
  expect(rec[0][1].question_text).not.toContain('話');
});

test('検索・えらぶ・学年の1周・解き直し', async ({ page }) => {
  await page.fill('#q-find', 'うみ');
  await page.click('#k-grid button[data-k="海"]');
  await page.fill('#q-find', '話');
  await page.click('#k-grid button[data-k="話"]');
  await expect(page.locator('#btn-go')).toHaveText('2字でチャレンジ');
  await page.click('#btn-go');
  await expect(page.locator('#tb-count')).toHaveText('1 / 2');
  const r = await page.evaluate(async () => {
    const seen = new Set();
    for (let i = 0; i < 8; i++) { startGrade(1); S.items.forEach((x) => seen.add(x.k)); }
    Divp.getRetries = () => Promise.resolve([{ question_key: 'g4', question_params: { k: '孫' }, params_hash: 'a' }]);
    await initRetry();
    document.getElementById('btn-giveup').click();
    const z = __rec[__rec.length - 1][1];
    return { seen: seen.size, title: S.title, k: z.question_params, qk: z.question_key };
  });
  expect(r).toEqual({ seen: 80, title: 'まちがい直し', k: { k: '孫' }, qk: 'g4' });
});
