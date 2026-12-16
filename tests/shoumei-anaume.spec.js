// 中2数学 証明の穴埋めテキスト（print_math_js2_shoumei_anaume.html）の回帰テスト
// - 図の上で、証明に出てくる等式・平行・合同の対応などが本当に成り立つか（chk を座標で照合）
// - 穴の数と巻末解答の数がそろっているか、ページからはみ出した中身がないか
// - アニメーション解説ページ（handouts/shoumei2m.html）：全問が開けて、証明の行の文字を図の点として読めるか、
//   「≡」の行で三角形がぴったり重なるところまで動くか（問題データは handouts/shoumei2m_data.js で共用）
const { test, expect } = require('@playwright/test');

const URL = '/print/print_math_js2_shoumei_anaume.html';

test.describe('証明の穴埋めテキスト', () => {
  test.skip(({ isMobile }) => isMobile, '印刷用シートなのでデスクトップだけ');

  test('エラーなく組み上がり、目次・解答がそろう', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    await page.waitForFunction(() => window.SHOUMEI_BUILT && window.SHOUMEI_BUILT.total > 10);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    expect(errors.filter(e => !/logo_chukyo|ERR_|Failed to load resource/.test(e))).toEqual([]);

    const r = await page.evaluate(() => {
      const B = window.SHOUMEI_BUILT;
      const blanks = document.querySelectorAll('.page.body .bk').length;
      const ans = B.answers.reduce((s, a) => s + a.ans.length, 0);
      const ansShown = document.querySelectorAll('.page.ansp .ai').length;
      return { blanks, ans, ansShown, pages: document.querySelectorAll('.page').length, total: B.total,
               chapters: Object.keys(B.start).length, tocRows: document.querySelectorAll('.toc tbody tr').length };
    });
    expect(r.blanks).toBe(r.ans);
    expect(r.ansShown).toBe(r.ans);
    expect(r.pages).toBe(r.total);
    expect(r.chapters).toBe(8);
    expect(r.tocRows).toBe(9);
    // 問題・お手本・「これではだめ」の見出しに、解説ページの QR が1つずつ
    const qr = await page.evaluate(() => ({
      n: document.querySelectorAll('.page.body .sqr svg').length,
      want: window.CH.reduce((s, C) => s + C.probs.length + (C.model ? 1 : 0) + (C.ng ? 1 : 0) + C.point.filter(p => p[2]).length, 0) }));
    expect(qr.n).toBe(qr.want);
  });

  test('どのページも中身がはみ出していない', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.SHOUMEI_BUILT);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.pc, .acol')]
      .filter(c => c.scrollHeight > c.clientHeight + 1)
      .map(c => c.closest('.page').querySelector('.pn').textContent));
    expect(bad).toEqual([]);
  });

  test('図の上で、証明に使うことがらが成り立つ（chk）', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.SHOUMEI_BUILT);
    const res = await page.evaluate(() => {
      const out = [], miss = [];
      window.CH.forEach(C => {
        const list = (C.anim ? [Object.assign({ no: '第' + C.no + '章合同条件のアニメ', pf: C.anim.pf.map(l => l[0]) }, C.anim)] : []).concat(C.ng ? [Object.assign({ no: '第' + C.no + '章だめな例', pf: [].concat(...C.ng.cases.map(c => c.pf)) }, C.ng)] : [])
          .concat(C.model ? [Object.assign({ no: '第' + C.no + '章お手本' }, C.model)] : []).concat(C.probs)
          .concat(C.finds ? C.finds.items.map(it => Object.assign({ no: '第' + C.no + '章 見つける「' + it.t + '」' }, it)) : []);
        list.forEach(p => {
          if (p.pf && !(p.chk && p.chk.length)) miss.push(p.no);
          if (p.how && !(p.chk && p.chk.length)) miss.push(p.no);
          if (!p.fig || !p.chk) return;
          const P = window.SFIG.resolvePts(p.fig.P);
          p.chk.forEach(s => {
            let ok;
            try { ok = window.SFIG.evalChk(P, s); } catch (e) { ok = String(e); }
            if (ok !== true) out.push(p.no + ' ' + s + ' → ' + ok);
          });
        });
      });
      return { out, miss };
    });
    expect(res.miss).toEqual([]);
    expect(res.out).toEqual([]);
  });

  test('「≡」の行の左右の三角形は、chk の対応と同じ並び', async ({ page }) => {
    // 証明に書いた「△ABD≡△ACE」（穴の答えも含む）が、図で確かめた対応（≡:ABD,ACE）と同じであること
    await page.goto(URL);
    await page.waitForFunction(() => window.SHOUMEI_BUILT);
    const bad = await page.evaluate(() => {
      const r = [];
      window.CH.forEach(C => {
        const list = (C.anim ? [Object.assign({ no: '第' + C.no + '章合同条件のアニメ', pf: C.anim.pf.map(l => l[0]) }, C.anim)] : []).concat(C.ng ? [Object.assign({ no: '第' + C.no + '章だめな例', pf: [].concat(...C.ng.cases.map(c => c.pf)) }, C.ng)] : [])
          .concat(C.model ? [Object.assign({ no: '第' + C.no + '章お手本' }, C.model)] : []).concat(C.probs);
        list.forEach(p => {
          if (!p.pf) return;
          const txt = p.pf.map(l => Array.isArray(l) ? l[0] : l).join('\n').replace(/\{\{|\}\}/g, '');
          const cong = (p.chk || []).filter(s => /^≡:/.test(s)).map(s => s.slice(2).split(','));
          const re = /△([A-Z]{3})≡△([A-Z]{3})/g; let m;
          while ((m = re.exec(txt))) {
            const ok = cong.some(c => (c[0] === m[1] && c[1] === m[2]));
            if (!ok) r.push(p.no + ' △' + m[1] + '≡△' + m[2]);
          }
        });
      });
      return r;
    });
    expect(bad).toEqual([]);
  });

  test('図の点の名前が図の外にはみ出していない', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.SHOUMEI_BUILT);
    const bad = await page.evaluate(() => {
      const r = [];
      document.querySelectorAll('.fg svg, .ppic svg, .fd svg').forEach((svg, i) => {
        const vb = svg.viewBox.baseVal;
        svg.querySelectorAll('text').forEach(t => {
          const b = t.getBBox();
          if (b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5) {
            const pb = svg.closest('.pb'); r.push((pb ? pb.dataset.no : 'お手本など') + ' ' + t.textContent);
          }
        });
      });
      return r;
    });
    expect(bad).toEqual([]);
  });
});

const KURL = '/handouts/shoumei2m.html';

test.describe('証明の穴埋めテキスト アニメーション解説', () => {
  test('全問が開けて、行の文字を図の点として読め、「≡」の行には重ねる動きがある', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(KURL + '?3-4');
    await page.waitForFunction(() => window.SHOUMEI2M);
    const r = await page.evaluate(() => {
      const S = window.SHOUMEI2M, out = { n: S.LIST.length, unres: [], noMove: [], badCount: [], noFig: [], noTip: [] };
      S.LIST.forEach(e => {
        const pl = S.plan(e), src = e.p || e.m || e.g;
        out.unres.push(...pl.unresolved);
        pl.plain.forEach((l, i) => { if (/≡/.test(l) && pl.fig && !pl.isNg && !pl.lines[i].move) out.noMove.push(e.key + ' ' + l); });
        S.go(e.key); document.getElementById('bAll').click();
        const want = pl.raw.length + (pl.tip ? 1 : 0);
        const shown = document.querySelectorAll('.st.on').length;
        if (shown !== want) out.badCount.push(e.key + ' ' + shown + '/' + want);
        if (src.fig && !document.querySelector('#fig svg')) out.noFig.push(e.key);
        if (!pl.tip && !e.m) out.noTip.push(e.key);
      });
      return out;
    });
    expect(errors).toEqual([]);
    expect(r.n).toBe(await page.evaluate(() => window.CH.reduce((s, C) => s + C.probs.length + (C.model ? 1 : 0) + (C.ng ? 1 : 0) + (C.anim ? 1 : 0), 0)));
    expect(r.unres).toEqual([]);
    expect(r.noMove).toEqual([]);
    expect(r.badCount).toEqual([]);
    expect(r.noFig).toEqual([]);
    expect(r.noTip).toEqual([]); // 問題にはどれも方針（kai・hint・自動）が出る
  });

  test('「次へ」で1行ずつ出て、「≡」の行で三角形がぴったり重なる', async ({ page }) => {
    await page.goto(KURL + '?3-4');
    await page.waitForFunction(() => window.SHOUMEI2M);
    const idx = await page.evaluate(() => window.SHOUMEI2M.state.lis.findIndex(li => /≡/.test(li.textContent)));
    expect(idx).toBeGreaterThan(0);
    for (let i = 0; i <= idx; i++) await page.click('#bNext');
    await expect(page.locator('.st.on')).toHaveCount(idx + 1);
    await expect(page.locator('.st.cur')).toContainText('≡');
    const mv = page.locator('#fig .hl-mv');
    await expect(mv).toHaveCount(1);
    await page.waitForTimeout(3600); // 裏返し 0.8秒＋動き 1.5秒（はじめに 0.6秒待つ）
    const d = await mv.evaluate(el => {
      const p = s => s.split(' ').map(q => q.split(',').map(Number));
      const a = p(el.getAttribute('points')), b = p(el.getAttribute('data-to'));
      return Math.max(...a.map((q, i) => Math.hypot(q[0] - b[i][0], q[1] - b[i][1])));
    });
    expect(d).toBeLessThan(0.05);
  });

  test('共通な部分のひとことが「足す」「引く」を正しく言う', async ({ page }) => {
    await page.goto(KURL + '?3-1');
    await page.waitForFunction(() => window.SHOUMEI2M);
    const notes = await page.evaluate(() => {
      const S = window.SHOUMEI2M, o = {};
      ['3-1', '3-2', '4-3', '4-4', '6-6', '8-5'].forEach(k => {
        o[k] = S.plan(S.LIST.find(e => e.key === k)).lines.map(l => l.note).filter(n => /共通な/.test(n)); });
      return o;
    });
    expect(notes['3-1']).toEqual(['共通な BC を足す', '共通な BC を足す']);
    expect(notes['3-2']).toEqual(['共通な BC を引く', '共通な BC を引く']);
    expect(notes['4-3']).toEqual(['共通な ∠CAD を足す', '共通な ∠CAD を足す']);
    expect(notes['4-4']).toEqual(['共通な ∠DAC を引く', '共通な ∠DAC を引く']);
    expect(notes['6-6']).toEqual(['共通な ∠BAD を引く', '共通な ∠BAD を引く']);
    expect(notes['8-5']).toEqual(['共通な △OBC を足す']);
  });

  test('「これではだめ」（?1-N）は、まちがいの ✕ と「どこがだめ？」が出て、「≡」でも三角形を動かさない', async ({ page }) => {
    await page.goto(KURL + '?1-N');
    await page.waitForFunction(() => window.SHOUMEI2M);
    await expect(page.locator('.pno.ng')).toHaveCount(1);
    await page.click('#bAll');
    const C1 = await page.evaluate(() => window.CH[0].ng.cases.length);
    await expect(page.locator('.st.kh.on')).toHaveCount(C1);
    await expect(page.locator('.st.kw.on')).toHaveCount(C1);
    await expect(page.locator('.st .nt.ngn')).toHaveCount(2);
    await expect(page.locator('#fig .hl-mv')).toHaveCount(0);
    // 第1章の並び：だめな例 → お手本 → 1-1
    const keys = await page.evaluate(() => window.SHOUMEI2M.LIST.slice(0, 4).map(e => e.key));
    expect(keys).toEqual(['1-G', '1-N', '1-M', '1-1']);
  });

  test('URL の番号がないときは案内を出し、お手本（?3-M）も開ける', async ({ page }) => {
    await page.goto(KURL);
    await expect(page.locator('.msg')).toContainText('QR');
    await page.click('#bNext');
    await expect(page.locator('.pno').first()).toContainText('合同条件');
    await page.goto(KURL + '?3-M');
    await expect(page.locator('.crumb')).toContainText('第3章');
    await expect(page.locator('.pno.m')).toHaveCount(1);
  });
});
