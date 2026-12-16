// 小5・小6 計算の工夫deタイムアタック 練習テキスト（print_math_es5_keisan_kufuu_text.html）の回帰テスト
// - 問題データと解き方は handouts/kufuu5m_data.js（KF）で、印刷とアニメーション解説ページ（handouts/kufuu5m.html）が共用する
// - KF.check：途中式の「＝」の左右がどれも同じ値か、主の行が答えと同じ値か、図が描けるか（全207問）
// - 印刷：問題の数・解答の数・ページ数がそろい、どのページも中身がはみ出していない
// - 解説ページ：全問が開けて、「全部見る」で全行と答えが出る。URL ?1A3 ／ ?1M ／ ?T2 で開ける
const { test, expect } = require('@playwright/test');

const URL = '/print/print_math_es5_keisan_kufuu_text.html';
const KURL = '/handouts/kufuu5m.html';

test.describe('計算の工夫 練習テキスト', () => {
  test.skip(({ isMobile }) => isMobile, '印刷用シートなのでデスクトップだけ');

  test('エラーなく組み上がり、問題200問・解答207問（お手本7問をふくむ）がそろう', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    await page.waitForFunction(() => window.KUFUU_BUILT && window.KUFUU_BUILT.total > 10);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    expect(errors.filter(e => !/logo_chukyo|ERR_|Failed to load resource/.test(e))).toEqual([]);

    const r = await page.evaluate(() => {
      const B = window.KUFUU_BUILT;
      return { B, pages: document.querySelectorAll('.page').length,
        ansShown: document.querySelectorAll('.page.ansp .aln').length,
        entries: window.KF.entries().length,
        qr: document.querySelectorAll('.page.body .sqr svg').length };
    });
    expect(r.B.cells).toBe(200);
    expect(r.B.answers).toBe(207);
    expect(r.ansShown).toBe(207);
    expect(r.pages).toBe(r.B.total);
    expect(Object.keys(r.B.start).length).toBe(7);
    // お手本・練習A〜C・まとめの見出しに、解説ページの QR が1つずつ
    expect(r.qr).toBe(r.entries);
  });

  test('どのページも中身がはみ出していない', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.KUFUU_BUILT);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.pc, .acol')]
      .filter(c => c.scrollHeight > c.clientHeight + 1)
      .map(c => c.closest('.page').querySelector('.pn').textContent));
    expect(bad).toEqual([]);
  });

  test('「答えを赤で書きこむ」で答えが出て、巻末解答は消せる', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.KUFUU_BUILT);
    const ba = page.locator('.page.body .ba').first();
    await expect(ba).toBeHidden();
    await page.check('#ansChk');
    await expect(ba).toBeVisible();
    await page.uncheck('#bookChk');
    await expect(page.locator('.page.ansp').first()).toBeHidden();
  });

  test('全問の途中式が正しく、図が描ける（KF.check）', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.KUFUU_BUILT);
    const res = await page.evaluate(() => {
      const KF = window.KF, err = [];
      let n = 0;
      KF.entries().forEach(E => E.probs.forEach((p, i) => {
        n++;
        const r = KF.solve(p.k, p.e);
        // 答えは式をそのまま計算した値と同じ（solve の答えを別の道すじで確かめる）
        if (String(KF.valueOf(r.ex)) !== String(KF.valueOf(r.ans))) err.push(E.key + (i + 1) + ' 答え ' + r.ans);
        KF.check(r).forEach(x => err.push(E.key + (i + 1) + ' ' + x));
      }));
      return { n, err };
    });
    expect(res.n).toBe(207);
    expect(res.err).toEqual([]);
  });

  test('図の中身が枠（viewBox）からはみ出していない', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.KUFUU_BUILT);
    const oob = await page.evaluate(() => {
      const KF = window.KF, out = [];
      const host = document.createElement('div'); host.style.width = '500px'; document.body.appendChild(host);
      KF.entries().forEach(E => E.probs.forEach((p, i) => {
        const r = KF.solve(p.k, p.e);
        for (let ph = 0; ph <= r.maxPh; ph++) {
          host.innerHTML = KF.figSVG(r.fig, ph, ph);
          const svg = host.querySelector('svg'); if (!svg) continue;
          const vb = svg.viewBox.baseVal;
          svg.querySelectorAll('text,rect,path').forEach(t => {
            const b = t.getBBox();
            let g = t.parentNode, dx = 0, dy = 0;
            while (g && g !== svg) {
              const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(g.getAttribute('transform') || '');
              if (m) { dx += +m[1]; dy += +m[2]; }
              g = g.parentNode;
            }
            const x = b.x + dx, y = b.y + dy;
            if (x < vb.x - 1 || y < vb.y - 1 || x + b.width > vb.x + vb.width + 1 || y + b.height > vb.y + vb.height + 1)
              out.push(E.key + (i + 1) + ' 段階' + ph + ' ' + t.tagName + ' ' + (t.textContent || '').slice(0, 20));
          });
        }
      }));
      host.remove();
      return out;
    });
    expect(oob).toEqual([]);
  });
});

test.describe('計算の工夫 アニメーション解説', () => {
  test('全問が開けて、「全部見る」で全行と答えが出る', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(KURL + '?1M');
    await page.waitForFunction(() => window.KUFUU5M);
    const r = await page.evaluate(() => {
      const S = window.KUFUU5M, o = { n: 0, bad: [], noFig: [] };
      S.LIST.forEach(E => E.probs.forEach((p, i) => {
        o.n++;
        S.go(E.key, i); document.getElementById('bAll').click();
        const want = S.state.r.steps.length + 1; // くふう（方針）の行＋途中式
        const shown = document.querySelectorAll('.st.on').length;
        if (shown !== want) o.bad.push(E.key + (i + 1) + ' ' + shown + '/' + want);
        if (!document.getElementById('ans').classList.contains('on')) o.bad.push(E.key + (i + 1) + ' 答えが出ない');
        if (!document.querySelector('#fig svg')) o.noFig.push(E.key + (i + 1));
      }));
      return o;
    });
    expect(errors).toEqual([]);
    expect(r.n).toBe(207);
    expect(r.bad).toEqual([]);
    expect(r.noFig).toEqual([]);
  });

  test('「次へ」で1行ずつ出て、最後に答えが出る', async ({ page }) => {
    await page.goto(KURL + '?2A3');
    await page.waitForFunction(() => window.KUFUU5M);
    await expect(page.locator('.pno')).toContainText('(3)');
    const n = await page.evaluate(() => window.KUFUU5M.state.r.steps.length);
    for (let i = 0; i < n; i++) await page.click('#bNext');
    await expect(page.locator('.st.on')).toHaveCount(n + 1);
    await expect(page.locator('#ans')).toHaveClass(/on/);
  });

  test('URL の記号がないときは案内を出し、お手本（?1M）・まとめ（?T2）も開ける', async ({ page }) => {
    await page.goto(KURL);
    await expect(page.locator('.msg')).toContainText('QR');
    await page.goto(KURL + '?1M');
    await expect(page.locator('.crumb')).toContainText('第1章');
    await expect(page.locator('.pno.m')).toHaveCount(1);
    await page.goto(KURL + '?T2');
    await expect(page.locator('.crumb')).toContainText('まとめ');
    await page.click('#bAll');
    await expect(page.locator('.st.tip .kd')).toHaveCount(1); // まとめは、どのくふうかの印が出る
  });
});
