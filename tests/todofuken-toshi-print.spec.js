// @ts-check
// 都道府県・県庁所在地マスター（白地図プリント）と 日本の主要都市マスター（練習プリント）の印刷の回帰テスト。
// ① どの はんい でも印刷ボタンから紙が開き、番号・書く欄・答えの数がそろう
// ② 地図の番号の丸どうしが重ならない（全国の地図は関東・近畿・四国が混み合う）
// ③ 番号の丸（線でつないだものは線の根もと）が、その番号の都道府県の形の中にある
// ④ 答えのページの番号と地図の番号が同じ都道府県・都市をさす
// ⑤ どのページも A4 の印刷はば(180mm)で1枚の高さ（273mm）に入る＝白紙・はみ出しのページが出ない
const { test, expect } = require('@playwright/test');

const KEN = '/learning/social/social_es4_todofuken.html';
const TOSHI = '/learning/social/social_js_shuyou_toshi.html';
const RANGES = ['全国', '北海道・東北', '関東', '中部', '近畿', '中国・四国', '九州・沖縄'];
const COUNT = { '全国': 47, '北海道・東北': 7, '関東': 7, '中部': 9, '近畿': 7, '中国・四国': 9, '九州・沖縄': 8 };

async function openPrint(page, context) {
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    page.locator('#printBtn').click(),
  ]);
  await popup.waitForLoadState();
  // 紙の印刷はば（A4 縦 210mm − 左右の余白 15mm×2 = 180mm ≒ 680px）で測る
  await popup.setViewportSize({ width: 680, height: 1000 });
  await popup.emulateMedia({ media: 'print' });
  return popup;
}

/* 地図の丸を調べる（popup の中で実行）。丸どうしの重なりと、丸の根もとが県の形の中にあるか */
function inspectMap() {
  const svg = document.querySelector('.mp svg');
  const nbs = Array.from(svg.querySelectorAll('.lbl circle.nb'));
  const boxes = nbs.map(c => { const b = c.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2 }; });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 0.5) overlaps.push(nbs[i].getAttribute('data-code') + '/' + nbs[j].getAttribute('data-code'));
  }
  // 根もと：直前に線があれば線の始点、なければ丸の中心（.prefectures の座標）
  const outside = [];
  nbs.forEach(c => {
    const code = c.getAttribute('data-code');
    const prev = c.previousElementSibling && c.previousElementSibling.previousElementSibling;
    const ln = prev && prev.tagName === 'line' ? prev : null;
    const x = +(ln ? ln.getAttribute('x1') : c.getAttribute('cx'));
    const y = +(ln ? ln.getAttribute('y1') : c.getAttribute('cy'));
    const g = svg.querySelector('.prefecture[data-code="' + code + '"]');
    const m = g.transform.baseVal.consolidate().matrix.inverse();
    const p = new DOMPoint(x, y).matrixTransform(m);
    const inside = Array.from(g.querySelectorAll('polygon,path')).some(s => s.isPointInFill(p));
    if (!inside) outside.push(code);
  });
  const nums = {};
  nbs.forEach(c => { nums[c.nextElementSibling.textContent] = +c.getAttribute('data-code'); });
  return { n: nbs.length, overlaps, outside, nums };
}

function pageHeights() {
  return Array.from(document.querySelectorAll('.page')).map(e => e.getBoundingClientRect().height * 25.4 / 96);
}

test('都道府県：どの はんい でも白地図プリントが開き、番号・表・答えがそろう', async ({ page, context }) => {
  await page.goto(KEN);
  for (const r of RANGES) {
    await page.locator('#rangeGrid .r-btn', { hasText: r }).first().click();
    const popup = await openPrint(page, context);
    const n = COUNT[r];
    const map = await popup.evaluate(inspectMap);
    expect(map.n, r).toBe(n);
    expect(map.overlaps, r + ' 重なり').toEqual([]);
    expect(map.outside, r + ' 県の外').toEqual([]);
    // 地図の外（灰色）の県に番号は無い
    const offWithNum = await popup.evaluate(() =>
      Array.from(document.querySelectorAll('.mp .lbl circle.nb')).filter(c =>
        document.querySelector('.mp .prefecture.off[data-code="' + c.getAttribute('data-code') + '"]')).length);
    expect(offWithNum, r).toBe(0);
    // 書く表は空欄、答えの表は 番号 → その番号の県名
    const rows = await popup.evaluate(() => ({
      blank: Array.from(document.querySelectorAll('.tb:not(.ans) .tr:not(.th)')).map(e => e.textContent.trim()),
      ans: Array.from(document.querySelectorAll('.tb.ans .tr:not(.th)')).map(e => ({
        no: e.querySelector('.no').textContent, pref: e.querySelector('.an').firstChild.textContent })),
    }));
    expect(rows.blank.length, r).toBe(n);
    expect(rows.blank.every((t, i) => t === String(i + 1)), r).toBe(true);
    expect(rows.ans.length, r).toBe(n);
    const names = await page.evaluate(() => { const o = {}; for (let c = 1; c <= 47; c++) o[c] = __todofukenPrt.name(c); return o; });
    for (const a of rows.ans) expect(a.pref, r + ' ' + a.no).toBe(names[map.nums[a.no]]);
    // ページ：全国は 地図／表／答え の3枚、地方は 地図と表／答え の2枚。どれも1枚の高さに入る
    const hs = await popup.evaluate(pageHeights);
    expect(hs.length, r).toBe(r === '全国' ? 3 : 2);
    for (const h of hs) expect(h, r + ' ページの高さ(mm)').toBeLessThan(271);
    await popup.close();
  }
});

test('都道府県：番号のまぜ方を変えても、全国の地図の丸は重ならず県の中にある', async ({ page }) => {
  await page.goto(KEN);
  // 番号が1けた・2けたのどちらでも丸の大きさは同じなので、番号＝県コードの並びで見れば十分だが、
  // 念のため乱数を変えて数回作る
  for (let t = 0; t < 3; t++) {
    const html = await page.evaluate(() => __todofukenPrt.html('all'));
    const p2 = await page.context().newPage();
    await p2.addInitScript(() => { window.print = () => {}; });
    await p2.setContent(html);
    const map = await p2.evaluate(inspectMap);
    expect(map.n).toBe(47);
    expect(map.overlaps).toEqual([]);
    expect(map.outside).toEqual([]);
    await p2.close();
  }
});

test('主要都市：どの はんい でも練習プリント20問が開き、答えの地図の点と番号がそろう', async ({ page, context }) => {
  await page.goto(TOSHI);
  for (const r of RANGES) {
    await page.locator('#rangeGrid .r-btn', { hasText: r }).first().click();
    for (let t = 0; t < 2; t++) {
      const popup = await openPrint(page, context);
      await popup.evaluate(() => document.fonts.ready.then(() => window.fit()));
      const info = await popup.evaluate(() => {
        const svg = document.querySelector('.mp svg');
        const nbs = Array.from(svg.querySelectorAll('circle.nb')).map(c => { const b = c.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2 }; });
        const dots = Array.from(svg.querySelectorAll('circle.dot')).map(c => { const b = c.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2 }; });
        const sb = svg.getBoundingClientRect();
        const bad = [];
        nbs.forEach((a, i) => {
          nbs.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 0.5) bad.push('丸' + (i + 1) + '/' + (j + 1)); });
          dots.forEach((b, j) => { if (j !== i && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 0.5) bad.push('丸' + (i + 1) + '/点' + (j + 1)); });
          if (a.x - a.r < sb.left - 0.5 || a.x + a.r > sb.right + 0.5 || a.y - a.r < sb.top - 0.5 || a.y + a.r > sb.bottom + 0.5) bad.push('枠の外' + (i + 1));
        });
        return {
          q: Array.from(document.querySelectorAll('.q .ct')).map(e => e.firstChild.textContent),
          lines: document.querySelectorAll('.q .ln').length,
          a: Array.from(document.querySelectorAll('.a .ar')).map(e => ({ city: e.children[1].textContent, pref: e.querySelector('b').textContent })),
          nb: nbs.length, dots: dots.length, bad,
        };
      });
      const n = info.q.length;
      // ボタンの「〇〇の N都市から M問」と同じ数（地方は都市が20より少ないことがある。九州・沖縄は12）
      const sub = await page.locator('#printSub').textContent();
      expect(n, r).toBe(+(/から (\d+)問/.exec(sub) || [])[1]);
      expect(n, r).toBeLessThanOrEqual(20);
      expect(new Set(info.q).size, r + ' 同じ都市が2回').toBe(n);
      expect(info.lines, r).toBe(n);
      expect(info.nb, r).toBe(n);
      expect(info.dots, r).toBe(n);
      expect(info.bad, r).toEqual([]);
      // 答え：問題と同じ順で、その都市の都道府県
      expect(info.a.map(x => x.city), r).toEqual(info.q);
      const truth = await page.evaluate(() => { const o = {}; Object.values(__toshiPrt.CITY).forEach(c => { o[c.n] = __toshiPrt.PD[c.p].n; }); return o; });
      for (const x of info.a) expect(x.pref, r + ' ' + x.city).toBe(truth[x.city]);
      // 問題1枚・答え1枚。答えのページは地図を縮めてでも1枚に入れる
      const hs = await popup.evaluate(pageHeights);
      expect(hs.length, r).toBe(2);
      for (const h of hs) expect(h, r + ' ページの高さ(mm)').toBeLessThan(271);
      await popup.close();
    }
  }
});

test('主要都市：「県庁所在地もふくめる」を外すと、プリントにも県庁所在地が出ない', async ({ page, context }) => {
  await page.goto(TOSHI);
  await page.locator('#capToggle').uncheck();
  const popup = await openPrint(page, context);
  const caps = await popup.evaluate(() => document.querySelectorAll('.a .cap').length);
  expect(caps).toBe(0);
  await expect(popup.locator('.pt').first()).toContainText('県庁所在地をのぞく');
  await popup.close();
});
