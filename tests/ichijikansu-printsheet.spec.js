// @ts-check
// 一次関数マスターの「プリントを印刷する」（A4・問題＋答え）の回帰テスト。
// teacher.php の解き直しプリント（tests/ichijikansu-print.spec.js）とは別物で、
// ツールが自分で作る練習プリント。画面と同じ生成関数から作るので、
// ①全種類で作れて問題数が合う ②「タップ」の操作説明が紙に残らない
// ③ undefined / NaN / KaTeX の赤字が出ない ④画面の問題と乱数を乱さない を見張る。
const { test, expect } = require('@playwright/test');

test('全種類のプリントが作れる（問題数・操作説明・数式）', async ({ page }) => {
  await page.goto('/learning/math/math_js2_ichijikansu.html');
  await page.waitForFunction(() => !!window.katex);
  const bad = await page.evaluate(() => {
    window.print = () => {};
    if (window.ChukyoPrint) window.ChukyoPrint.print = () => {};
    const out = [];
    const modes = Object.keys(GENS).concat(['mix']);
    for (let r = 0; r < 5; r++) {
      for (const m of modes) {
        printSheet(m);
        const a = document.getElementById('printArea');
        const want = m === 'mix' ? 6 : printCount(m);
        const n = a.querySelectorAll('.p-item').length;
        const an = a.querySelectorAll('.a-item').length;
        if (n !== want || an !== want) out.push([m, 'count', n, an]);
        if (/タップ/.test(a.textContent)) out.push([m, 'タップが残った']);
        if (/undefined|NaN|\[object/.test(a.innerHTML)) out.push([m, 'undefined/NaN']);
        if (a.querySelectorAll('.katex-error').length) out.push([m, 'katex-error']);
        if (a.querySelectorAll('.sheet').length !== 2) out.push([m, 'sheet']);
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('プリントのボタンはカードから作られ、グラフをかく種類は方眼が答えにも付く', async ({ page }) => {
  await page.goto('/learning/math/math_js2_ichijikansu.html');
  // カード13枚＋ランダム
  await expect(page.locator('#printBtns button')).toHaveCount(14);
  const r = await page.evaluate(() => {
    window.print = () => {};
    if (window.ChukyoPrint) window.ChukyoPrint.print = () => {};
    printSheet('graph');
    const a = document.getElementById('printArea');
    return {
      qFig: a.querySelectorAll('.p-fig.draw svg').length,
      aFig: a.querySelectorAll('.a-fig svg').length,
    };
  });
  expect(r).toEqual({ qFig: 4, aFig: 4 });
});

test('問題画面で印刷しても、いま出ている問題は変わらない', async ({ page }) => {
  await page.goto('/learning/math/math_js2_ichijikansu.html');
  await page.click('.chip[data-mode="tokucho"]');
  const before = await page.evaluate(() => ({ q: document.getElementById('qText').innerHTML, s: _rngState }));
  await page.evaluate(() => {
    window.print = () => {};
    if (window.ChukyoPrint) window.ChukyoPrint.print = () => {};
  });
  await page.click('#printBtn');
  const after = await page.evaluate(() => ({ q: document.getElementById('qText').innerHTML, s: _rngState }));
  expect(after).toEqual(before);
  await expect(page.locator('#printArea .p-title')).toContainText('式の特徴');
  // 画面には出さない（印刷のときだけ）
  await expect(page.locator('#printArea')).toBeHidden();
});
