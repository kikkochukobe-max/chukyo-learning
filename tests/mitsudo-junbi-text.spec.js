// 中学準備テキスト「人口密度から密度へ」（print/print_math_es6_mitsudo_junbi_text.html）の回帰テスト
// - 問題データと解き方は handouts/mitsudo_junbi_data.js（MD）で、印刷とアニメーション解説ページ（handouts/mitsudo_junbi.html）が共用する
// - MD.check：途中式の「＝」で区切ったどの部分も、その計算の答えと同じ値か（分数で照合）、図が描けるか（全78問）
// - 答えは、問題の数から「別の道すじ」（くふうを使わずに ÷・×）で計算しなおして照合する
// - 印刷：問題の数・解答の数・ページ数がそろい、どのページも中身がはみ出していない
// - 解説ページ：全問が開けて、「全部見る」で全行と答えが出る。URL ?2A3 ／ ?2M ／ ?T4 で開ける
const { test, expect } = require('@playwright/test');

const URL = '/print/print_math_es6_mitsudo_junbi_text.html';
const KURL = '/handouts/mitsudo_junbi.html';

test.describe('人口密度から密度へ 中学準備テキスト', () => {
  test.skip(({ isMobile }) => isMobile, '印刷用シートなのでデスクトップだけ');

  test('エラーなく組み上がり、問題72問・解答78問（お手本6問をふくむ）がそろう', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    await page.waitForFunction(() => window.MITSUDO_BUILT && window.MITSUDO_BUILT.total > 10);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    expect(errors.filter(e => !/logo_chukyo|ERR_|Failed to load resource/.test(e))).toEqual([]);

    const r = await page.evaluate(() => {
      const B = window.MITSUDO_BUILT;
      return { B, pages: document.querySelectorAll('.page').length,
        ansShown: document.querySelectorAll('.page.ansp .aln').length,
        entries: window.MD.entries().length,
        qr: document.querySelectorAll('.page.body .sqr svg').length };
    });
    expect(r.B.cells).toBe(72);
    expect(r.B.answers).toBe(78);
    expect(r.ansShown).toBe(78);
    expect(r.pages).toBe(r.B.total);
    expect(Object.keys(r.B.start).length).toBe(6);
    // お手本・練習A・B・まとめテストの見出しに、解説ページの QR が1つずつ
    expect(r.qr).toBe(r.entries);
  });

  test('どのページも中身がはみ出していない', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.MITSUDO_BUILT);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.pc, .acol')]
      .filter(c => c.scrollHeight > c.clientHeight + 1)
      .map(c => c.closest('.page').querySelector('.pn').textContent));
    expect(bad).toEqual([]);
  });

  test('「答えを赤で書きこむ」で答えが出て、巻末解答は消せる', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.MITSUDO_BUILT);
    const ba = page.locator('.page.body .ba').first();
    await expect(ba).toBeHidden();
    await page.check('#ansChk');
    await expect(ba).toBeVisible();
    await page.uncheck('#bookChk');
    await expect(page.locator('.page.ansp').first()).toBeHidden();
  });

  test('全問の途中式が正しく、図が描ける（MD.check）。答えは別の道すじで計算しなおしても同じ', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.MITSUDO_BUILT);
    const res = await page.evaluate(() => {
      const MD = window.MD, err = [];
      const v = s => +s;                                   // 小数は2〜3けたなので、くらべるときは丸める
      const eq = (a, b) => Math.abs(a - b) < 1e-9;
      const dens = Object.fromEntries(MD.DENS.map(d => [d[0], +d[1]]));
      const liq = { '水': 1, 'エタノール': 0.79, '水銀': 13.55 };
      let n = 0;
      MD.entries().forEach(E => E.probs.forEach((p, i) => {
        n++;
        const key = E.key + (i + 1), r = MD.solve(p), A = r.ans;
        MD.check(r).forEach(x => err.push(key + ' ' + x));
        const vol = p.dims ? p.dims.reduce((s, x) => s * v(x), 1) : null;
        if (p.y === 'per') { if (!eq(v(A[0].v), v(p.t) / (vol || v(p.a)))) err.push(key + ' 答え ' + A[0].v); }
        else if (p.y === 'tot') { if (!eq(v(A[0].v), v(p.p) * (vol || v(p.a)))) err.push(key + ' 答え ' + A[0].v); }
        else if (p.y === 'amt') { if (!eq(v(A[0].v), v(p.t) / v(p.p))) err.push(key + ' 答え ' + A[0].v); }
        else if (p.y === 'id') {
          const d = v(p.t) / (vol || v(p.a));
          const nm = Object.keys(dens).find(k => eq(dens[k], d));
          if (!nm || A[1].v !== nm || !eq(v(A[0].v), d)) err.push(key + ' 物質 ' + r.ansText);
        } else if (p.y === 'cmp') {
          const f = S => p.by === 'inv' ? S.a / S.t : S.t / S.a;
          const a = f(p.A), b = f(p.B), winA = p.by === 'inv' ? a < b : a > b;
          if (A[0].v.charAt(0) !== (winA ? (p.A.n || 'A') : (p.B.n || 'B')).charAt(0)) err.push(key + ' くらべる ' + A[0].v);
        } else if (p.y === 'same') {
          const a = v(p.A.t) / v(p.A.a), b = v(p.B.t) / v(p.B.a);
          if (!eq(a, b) || A[1].v !== Object.keys(dens).find(k => eq(dens[k], a))) err.push(key + ' 同じ物質 ' + r.ansText);
        } else if (p.y === 'fl') {
          const liqs = p.liqs || ['水'];
          if (p.objs) {
            const up = p.objs.filter(b => v(b.t) / v(b.a) < liq[liqs[0]]).map(b => b.n).join('と');
            if (A[0].v !== up) err.push(key + ' 浮く ' + A[0].v);
          } else {
            const d = v(p.t) / v(p.a), words = A.filter(a => !a.u);
            liqs.forEach((nm, k) => { if (words[k].v !== (d < liq[nm] ? '浮く' : 'しずむ')) err.push(key + ' ' + nm + ' ' + words[k].v); });
          }
        } else err.push(key + ' 種類 ' + p.y);
      }));
      return { n, err };
    });
    expect(res.n).toBe(78);
    expect(res.err).toEqual([]);
  });

  test('くふうした計算は、わる数・かける数が 10・100・1000 か 1けたの数になる（楽に計算できる）', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.MITSUDO_BUILT);
    const bad = await page.evaluate(() => {
      const MD = window.MD, out = [];
      MD.entries().forEach(E => E.probs.forEach((p, i) => {
        const r = MD.solve(p);
        // 計算ごとに、「＝ {a|答え}」の1つ前の行（最後の計算）を見る
        r.steps.forEach((s, j) => {
          if (s.m !== 'm' || !/\{a\|/.test(s.x)) return;
          const prev = r.steps[j - 1], x = MD.plain(prev.x).replace(/^＝\s*/, '');
          const m = /^([\d.]+) ([×÷]) ([\d.]+)$/.exec(x);
          if (!m) return; // 分配の「270 ＋ 5.4」などはそのまま
          const k = m[2] === '÷' ? m[3] : (/^10+$/.test(m[1]) ? m[1] : m[3]);
          if (!/^(10+|[1-9])$/.test(k)) out.push(E.key + (i + 1) + ' ' + x);
        });
      }));
      return out;
    });
    // 小数でわる問題は、整数にしたあとのわり算（1080 ÷ 27 など）が残る。ここに出るのはそれだけ
    expect(bad.filter(x => !/^(5A4|5A6|5B3) /.test(x))).toEqual([]);
  });

  test('図の中身が枠（viewBox）からはみ出していない', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.MITSUDO_BUILT);
    const oob = await page.evaluate(() => {
      const MD = window.MD, out = [];
      const host = document.createElement('div'); host.style.width = '500px'; document.body.appendChild(host);
      MD.entries().forEach(E => E.probs.forEach((p, i) => {
        const r = MD.solve(p);
        for (let ph = 0; ph <= r.maxPh; ph++) {
          host.innerHTML = MD.figSVG(r.figs, ph, ph);
          const svg = host.querySelector('svg'); if (!svg) continue;
          const vb = svg.viewBox.baseVal;
          svg.querySelectorAll('text,rect,path,circle,line').forEach(t => {
            const b = t.getBBox();
            if (b.x < vb.x - 1 || b.y < vb.y - 1 || b.x + b.width > vb.x + vb.width + 1 || b.y + b.height > vb.y + vb.height + 1)
              out.push(E.key + (i + 1) + ' 段階' + ph + ' ' + t.tagName + ' ' + (t.textContent || '').slice(0, 20));
          });
        }
      }));
      host.remove();
      return out;
    });
    expect(oob).toEqual([]);
  });

  test('部屋・町の図は、かたよった人の点が「ならす」行で動いて全体に散らばる（点の数＝人数・人口）', async ({ page }) => {
    await page.goto(URL);
    await page.waitForFunction(() => window.MITSUDO_BUILT);
    const res = await page.evaluate(() => {
      const MD = window.MD, out = [], seen = { room: 0, map: 0 };
      const host = document.createElement('div'); document.body.appendChild(host);
      // 答えの段階の図のます目（1m²・1km²）で、点が1こでも入っているます目の数を数える。
      // ます目は図の枠（太さ2.2の rect）とその中の線から読む＝図の作り方に頼らない
      const cellsOf = () => {
        const lines = [...host.querySelectorAll('line')].map(l => ['x1', 'y1', 'x2', 'y2'].map(k => +l.getAttribute(k)));
        return [...host.querySelectorAll('rect[stroke-width="2.2"]')].map(R => {
          const x = +R.getAttribute('x'), y = +R.getAttribute('y'), w = +R.getAttribute('width'), h = +R.getAttribute('height');
          const xs = [x, x + w], ys = [y, y + h];
          lines.forEach(L => {
            if (L[0] === L[2] && L[0] > x && L[0] < x + w && L[1] >= y - 0.5 && L[3] <= y + h + 0.5) xs.push(L[0]);
            if (L[1] === L[3] && L[1] > y && L[1] < y + h && L[0] >= x - 0.5 && L[2] <= x + w + 0.5) ys.push(L[1]);
          });
          return { xs: [...new Set(xs)].sort((m, n) => m - n), ys: [...new Set(ys)].sort((m, n) => m - n) };
        });
      };
      const occ = (cs, G) => {
        const set = new Set();
        cs.forEach(a => G.forEach((g, gi) => {
          const cx = g.xs.findIndex((v, k) => k < g.xs.length - 1 && a[0] >= v && a[0] < g.xs[k + 1]);
          const cy = g.ys.findIndex((v, k) => k < g.ys.length - 1 && a[1] >= v && a[1] < g.ys[k + 1]);
          if (cx >= 0 && cy >= 0) set.add(gi + ':' + cx + ',' + cy);
        }));
        return set.size;
      };
      // 枠の中でいちばん人から遠い所の距離（かたよっていると大きな空き地ができて大きい）
      const gap = (cs, G) => {
        let mx = 0;
        G.forEach(g => {
          const x0 = g.xs[0], x1 = g.xs[g.xs.length - 1], y0 = g.ys[0], y1 = g.ys[g.ys.length - 1];
          for (let x = x0; x <= x1; x += (x1 - x0) / 24) for (let y = y0; y <= y1; y += (y1 - y0) / 12)
            mx = Math.max(mx, Math.min(...cs.map(a => Math.hypot(a[0] - x, a[1] - y))));
        });
        return mx;
      };
      const cellCount = G => G.reduce((s, g) => s + (g.xs.length - 1) * (g.ys.length - 1), 0);
      const dots = () => [...host.querySelectorAll('circle')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
      MD.entries().forEach(E => E.probs.forEach((p, i) => {
        const r = MD.solve(p), f = r.figs[0], id = E.key + (i + 1);
        if (f.type !== 'room' && f.type !== 'map') return;
        seen[f.type]++;
        host.innerHTML = MD.figSVG(r.figs, 0, -1); const d0 = dots(), t0 = host.textContent;
        host.innerHTML = MD.figSVG(r.figs, 1, 0); const d1 = dots(), moving = host.querySelectorAll('.md-m').length;
        host.innerHTML = MD.figSVG(r.figs, r.maxPh, r.maxPh - 1); const dz = dots(), movingZ = host.querySelectorAll('.md-m').length, G = cellsOf();
        if (!r.steps.some(s => s.ph === 1 && s.ex)) out.push(id + ' 「ならす」行が段階1に無い');
        if (d0.length !== d1.length || d1.length !== dz.length) out.push(id + ' 点の数が段階で変わる');
        if (moving !== d1.length) out.push(id + ' 段階1で動く点 ' + moving + '/' + d1.length);
        if (movingZ) out.push(id + ' 答えの段階で点がまた動く');
        const oz = occ(dz, G), all = cellCount(G);
        if (all < 3) out.push(id + ' ます目が読めない ' + all);
        // はじめは大きな空き地がある（いちばん人から遠い所が、ならしたあとの 1.5倍以上）
        const g0 = gap(d0, G), gz = gap(dz, G);
        if (!(g0 >= gz * 1.5)) out.push(id + ' はじめの点がかたよっていない（空き地 ' + g0.toFixed(1) + ' → ' + gz.toFixed(1) + '）');
        // 町は、ならすと どのます目にも人がいる（2.5km² の半分のます目もふくめて）
        if (f.type === 'map' && oz !== all) out.push(id + ' ならしても人のいないます目がある ' + oz + ' / ' + all);
        if (f.type === 'room') {
          const n = f.rooms.reduce((s, x) => s + x.n, 0);
          if (d0.length !== n) out.push(id + ' 点 ' + d0.length + ' ≠ 人数 ' + n);
        } else {
          const u = +(t0.match(/1こ ＝ (\d+)人/) || [])[1];
          if (d0.length * u !== +p.t) out.push(id + ' 点 ' + d0.length + '×' + u + '人 ≠ 人口 ' + p.t);
        }
      }));
      host.remove();
      return { out, seen };
    });
    expect(res.out).toEqual([]);
    expect(res.seen.room).toBeGreaterThanOrEqual(12);
    expect(res.seen.map).toBeGreaterThanOrEqual(12);
  });
});

test.describe('人口密度から密度へ アニメーション解説', () => {
  test('全問が開けて、「全部見る」で全行と答えが出る', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(KURL + '?1M');
    await page.waitForFunction(() => window.MITSUDO);
    const r = await page.evaluate(() => {
      const S = window.MITSUDO, o = { n: 0, bad: [], noFig: [] };
      S.LIST.forEach(E => E.probs.forEach((p, i) => {
        o.n++;
        S.go(E.key, i); document.getElementById('bAll').click();
        const want = S.state.r.steps.length + 1; // 考え方の行＋途中式
        const shown = document.querySelectorAll('.st.on').length;
        if (shown !== want) o.bad.push(E.key + (i + 1) + ' ' + shown + '/' + want);
        if (!document.getElementById('ans').classList.contains('on')) o.bad.push(E.key + (i + 1) + ' 答えが出ない');
        if (!document.querySelector('#fig svg')) o.noFig.push(E.key + (i + 1));
      }));
      return o;
    });
    expect(errors).toEqual([]);
    expect(r.n).toBe(78);
    expect(r.bad).toEqual([]);
    expect(r.noFig).toEqual([]);
  });

  test('「次へ」で1行ずつ出て、図が段階ごとに切りかわり、最後に答えが出る', async ({ page }) => {
    await page.goto(KURL + '?2A3');
    await page.waitForFunction(() => window.MITSUDO);
    await expect(page.locator('.pno')).toContainText('(3)');
    const n = await page.evaluate(() => window.MITSUDO.state.r.steps.length);
    const figs = [];
    for (let i = 0; i <= n; i++) {
      await page.click('#bNext');
      figs.push(await page.locator('#fig').innerHTML());
    }
    await expect(page.locator('.st.on')).toHaveCount(n + 1);
    await expect(page.locator('#ans')).toHaveClass(/on/);
    // 数直線 → 矢印 → 数の箱の段 → 答えの入った数直線、と図が変わっていく
    expect(new Set(figs).size).toBeGreaterThan(3);
    expect(figs[figs.length - 1]).toContain('1920');
  });

  test('URL の記号がないときは案内を出し、お手本（?4M）・まとめテスト（?T4）も開ける', async ({ page }) => {
    await page.goto(KURL);
    await expect(page.locator('.msg')).toContainText('QR');
    await page.goto(KURL + '?4M');
    await expect(page.locator('.crumb')).toContainText('第4章');
    await expect(page.locator('.pno.m')).toHaveCount(1);
    await page.goto(KURL + '?T4');
    await expect(page.locator('.crumb')).toContainText('まとめ');
    await expect(page.locator('.pno')).toContainText('(4)');
    await page.click('#bAll');
    await expect(page.locator('#ans')).toContainText('25km²');
  });
});
