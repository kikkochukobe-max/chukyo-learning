/* 割合マスター（math_es5_wariai）の回帰テスト
   ・8種類の生成関数すべてが、多数の種で
       - 選択肢が重複せず（ふつうは4つ、割合くらべは A・B・C の3つ）、正解が ansText と一致する
       - 数の答えは 生成時の 答え(chk.ans)・解説の最後の太字と一致し、ほかの選択肢に同じ値が無い
       - 歩合の 答え(chk.txt)も 解説の 最後の 太字と 一致する
       - 割合くらべは 解説の 値を 計算しなおして、正解が ほんとうに いちばん 大きい
       - 同じ種から まったく同じ問題が出る（?retry=1 の 種方式の前提）
       - question_text 255バイト・答え100バイトに おさまり、TeX と まちがわれる 文字が無い
   ・くらべる量・もとにする量は 問題文の 数だけで 計算しなおすと 答えになる
   ・グラフは 図（svg）から 読みとった 割合で 解きなおすと 答えになる。図は 20000バイト以内で、
     save_answer.php の ホワイトリストの タグ・属性だけで できている
   ・解説の 式（a ÷ b ＝ c など）が ぜんぶ 正しい。図の 文字が はみ出さず 重ならない
   ・すべての モードが 出題→採点→次の問題 まで通る。誤答の 記録から ?retry=1 で 同じ問題
   ・キラキラの正解エフェクトが結線される。印刷シートが A4 1枚（問題・答え それぞれ）に おさまる */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_es5_wariai.html';

const KEYS = ['wariai', 'wariai_hikaku', 'hyakubun', 'buai', 'kuraberu', 'moto', 'waribiki', 'graph'];

/* api/save_answer.php の FIG_TAGS / FIG_ATTRS の写し（PHP 側を 増やしたら ここも 合わせる） */
const FIG_TAGS = ['svg', 'g', 'line', 'polyline', 'polygon', 'rect', 'circle', 'ellipse', 'path', 'text', 'tspan',
  'defs', 'lineargradient', 'radialgradient', 'stop', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption', 'div',
  'span', 'br', 'b', 'strong', 'i', 'em', 'u', 'small', 'sub', 'sup'];
const FIG_ATTRS = ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points', 'width', 'height',
  'viewbox', 'xmlns', 'preserveaspectratio', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap',
  'stroke-linejoin', 'font-size', 'font-family', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline',
  'transform', 'opacity', 'fill-opacity', 'class', 'style', 'colspan', 'rowspan', 'id', 'offset', 'stop-color',
  'stop-opacity', 'gradientunits', 'gradienttransform', 'spreadmethod', 'role', 'aria-label', 'paint-order'];

test('8種類の生成関数が 選択肢・答え・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ n }) => {
    const bytes = (s) => new Blob([String(s)]).size;
    const num = s => Number(String(s).replace(/<[^>]*>/g, '').replace(/[²]/g, '').replace(/[^0-9.\-]/g, ''));
    const errs = [];
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 12345) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed;
        if (!q) { errs.push(at + ': null'); continue; }
        if (q.key !== key) errs.push(at + ': question_key ' + q.key);
        const isH = key === 'wariai_hikaku';
        const len = q.options.length;
        if (len !== (isH ? 3 : 4)) errs.push(at + ': options ' + len);
        const plains = q.options.map(o => o.plain);
        if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
        if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long');
          if (/NaN|undefined|Infinity/.test(o.html + o.plain)) errs.push(at + ': NaN option');
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        if (bytes(q.plainQ) > 255) errs.push(at + ': plainQ ' + bytes(q.plainQ) + 'B ' + q.plainQ);
        if (/[{}\\^_<>]/.test(q.plainQ + q.ansText + plains.join(''))) errs.push(at + ': TeX char in plain');
        ['qHtml', 'plainQ', 'expl', 'tag', 'label'].forEach(f => {
          if (/NaN|undefined|Infinity|\{\w+\}/.test(String(q[f]))) errs.push(at + ': NaN in ' + f);
        });
        if ((key === 'graph') !== !!q.fig) errs.push(at + ': fig');
        const bAll = String(q.expl).match(/<b>([^<]*)<\/b>/g) || [];
        const lastB = bAll.length ? bAll[bAll.length - 1].replace(/<[^>]*>/g, '').replace(/ /g, '') : '';
        if (!isH) {
          if (q.chk && typeof q.chk.txt === 'string') {
            /* 歩合「3割2分5厘」：答え・解説の 最後の 太字が 同じ 文字 */
            if (q.ansText !== q.chk.txt) errs.push(at + ': txt ' + q.ansText + ' != ' + q.chk.txt);
            if (lastB !== q.chk.txt) errs.push(at + ': expl ' + lastB + ' != ' + q.chk.txt);
          } else if (!q.chk || typeof q.chk.ans !== 'number') errs.push(at + ': no chk');
          else {
            if (Math.abs(num(q.ansText) - q.chk.ans) > 1e-6) errs.push(at + ': ans ' + q.ansText + ' != ' + q.chk.ans);
            if (!bAll.length) errs.push(at + ': no bold answer');
            else if (Math.abs(num(lastB) - q.chk.ans) > 1e-6) errs.push(at + ': expl ' + lastB + ' != ' + q.chk.ans);
            plains.forEach((p, k) => {
              if (k !== q.correct && Math.abs(num(p) - q.chk.ans) < 1e-9) errs.push(at + ': same value ' + p);
            });
          }
        } else {
          const box = document.createElement('div');
          box.innerHTML = q.expl;
          const vals = [];
          box.querySelectorAll('.step').forEach(s => {
            const m = s.textContent.match(/^[ABC]： (\d+) ÷ (\d+) ＝ ([\d.]+)$/);
            if (!m) return;
            const v = Number(m[1]) / Number(m[2]);
            if (Math.abs(v - Number(m[3])) > 1e-9) errs.push(at + ': calc ' + s.textContent);
            vals.push(v);
          });
          if (q.fallback !== false) errs.push(at + ': fallback table used');
          if (vals.length !== 3) { errs.push(at + ': steps ' + vals.length); continue; }
          if (new Set(vals).size !== 3) errs.push(at + ': same value ' + vals.join(','));
          if (vals[q.correct] !== Math.max(...vals)) errs.push(at + ': not best ' + vals.join(',') + ' correct=' + q.correct);
          /* 表の 数と 解説の 数が 同じ */
          const t = document.createElement('div');
          t.innerHTML = q.qHtml;
          const trs = [...t.querySelectorAll('tr')].slice(1);
          if (trs.length !== 3) errs.push(at + ': table rows');
          trs.forEach((tr, k) => {
            const td = tr.querySelectorAll('td');
            if (Math.abs(Number(td[1].textContent) / Number(td[2].textContent) - vals[k]) > 1e-9) errs.push(at + ': table/expl');
          });
        }
        /* 種方式：同じ種から まったく同じ問題 */
        window.rngSeed(seed);
        const q2 = window.GENS[key]();
        if (q2.ansText !== q.ansText || q2.plainQ !== q.plainQ || q2.expl !== q.expl || q2.qHtml !== q.qHtml ||
            q2.options.map(o => o.plain).join('|') !== plains.join('|') || q2.correct !== q.correct)
          errs.push(at + ': not reproducible from the same seed');
      }
    }
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length };
  }, { n: 400 });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
});

test('くらべる量・もとにする量・割引きは 問題文の 数だけで 計算しなおすと 答えに なる', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [];
    /* 問題文の 割合（35% ／ 3割5分）を 小数に */
    const rate = t => {
      let m = t.match(/(\d+(?:\.\d+)?)%/);
      if (m) return Number(m[1]) / 100;
      for (const b of t.matchAll(/(?:(\d+)割)?(?:(\d+)分)?(?:(\d+)厘)?/g)) {
        if (b[0]) return (Number(b[1] || 0) * 100 + Number(b[2] || 0) * 10 + Number(b[3] || 0)) / 1000;
      }
      return NaN;
    };
    const nums = t => (t.replace(/\d+(?:\.\d+)?%|(\d+割)?(\d+分)?(\d+厘)?(?=引き|の人|が|を|に|です)/g, ' ')
      .replace(/5年1組|5年生/g, '').match(/\d+(?:\.\d+)?/g) || []).map(Number);
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    let n = 0;
    for (const key of ['kuraberu', 'moto', 'waribiki']) {
      for (let i = 0; i < 400; i++) {
        const seed = (i * 1597334677 + 11) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const t = q.plainQ, r = rate(t), ns = nums(t), ans = q.chk.ans;
        const at = key + ' seed=' + seed + ' ' + t;
        /* 「何%引き？」だけは 問題文に 割合が 無い（定価と 買った ねだんから 求める） */
        if (!(r > 0) && !/何%引き/.test(t)) { errs.push(at + ': rate?'); continue; }
        if (ns.length < 1) { errs.push(at + ': nums ' + ns); continue; }
        let want;
        if (key === 'kuraberu') want = ns[0] * r;
        else if (key === 'moto') want = ns[0] / r;
        else if (/何%引き/.test(t)) want = (ns[0] - ns[1]) / ns[0] * 100;
        else if (/増量/.test(t)) want = ns[0] * (1 + r);
        else if (/定価は/.test(t)) want = ns[0] / (1 - r);
        else want = ns[0] * (1 - r);
        n++;
        if (!near(want, ans)) errs.push(at + ': ' + want + ' != ' + ans);
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, n };
  });
  expect(res.n).toBeGreaterThan(1000);
  expect(res.errs, res.total + '\n' + res.errs.join('\n')).toEqual([]);
});

test('割合を 求める・百分率と歩合も 問題文から 計算しなおすと 答えに なる', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [];
    const buai = s => {
      const m = s.match(/^(?:(\d+)割)?(?:(\d+)分)?(?:(\d+)厘)?$/);
      return m ? (Number(m[1] || 0) * 100 + Number(m[2] || 0) * 10 + Number(m[3] || 0)) / 1000 : NaN;
    };
    for (let i = 0; i < 600; i++) {
      const seed = (i * 2246822519 + 5) >>> 0 || 1;
      window.rngSeed(seed);
      const w = window.GENS.wariai();
      const ns = (w.plainQ.replace(/5年1組/g, '').match(/\d+/g) || []).map(Number);
      /* 前置きの 文は「もとにする量 → くらべる量」の 順に 数が 出る */
      const v = ns[1] / ns[0] * (/何%/.test(w.plainQ) ? 100 : 1);
      if (Math.abs(v - w.chk.ans) > 1e-9) errs.push('wariai ' + w.plainQ + ' ' + w.ansText);

      window.rngSeed(seed);
      const h = window.GENS.hyakubun();
      const x = Number(h.plainQ.match(/^[\d.]+/)[0]);
      const hv = /百分率で/.test(h.plainQ) ? x * 100 : x / 100;
      if (Math.abs(hv - h.chk.ans) > 1e-9) errs.push('hyakubun ' + h.plainQ + ' ' + h.ansText);

      window.rngSeed(seed);
      const b = window.GENS.buai();
      const qv = b.plainQ.match(/(\d+(?:\.\d+)?%|[\d.]+(?=を)|(?:\d+[割分厘])+)/)[0];
      const val = /%$/.test(qv) ? Number(qv.slice(0, -1)) / 100 : /[割分厘]/.test(qv) ? buai(qv) : Number(qv);
      const ansV = b.chk.txt ? buai(b.chk.txt) : /%$/.test(b.ansText) ? b.chk.ans / 100 : b.chk.ans;
      if (Math.abs(val - ansV) > 1e-9) errs.push('buai ' + b.plainQ + ' ' + b.ansText);
    }
    return { errs: errs.slice(0, 20), total: errs.length };
  });
  expect(res.errs, res.total + '\n' + res.errs.join('\n')).toEqual([]);
});

test('グラフは 図だけから 割合を 読みとって 解きなおすと 答えに なり、図は 保存できる 形', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs }) => {
    const errs = [];
    let bar = 0, pie = 0, k1 = 0, k2 = 0, k3 = 0;
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:400px';
    document.body.appendChild(host);
    for (let i = 0; i < 400; i++) {
      const seed = (i * 40503 + 77) >>> 0 || 1;
      window.rngSeed(seed);
      const q = window.GENS.graph();
      const at = 'seed=' + seed + ' ' + q.plainQ;
      if (new Blob([q.fig]).size > 20000) errs.push(at + ': fig too big');
      /* ホワイトリスト（save_answer.php の figure_is_safe と 同じ 見方） */
      for (const m of q.fig.matchAll(/<\/?([a-zA-Z0-9]+)([^>]*)>/g)) {
        if (!tags.includes(m[1].toLowerCase())) errs.push(at + ': tag ' + m[1]);
        let inner = m[2].replace(/\/\s*$/, '').trim();
        while (inner) {
          const a = inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/);
          if (!a) { errs.push(at + ': attr syntax ' + inner.slice(0, 30)); break; }
          if (!attrs.includes(a[1].toLowerCase())) errs.push(at + ': attr ' + a[1]);
          inner = inner.slice(a[0].length);
        }
      }
      if (!/class="divp-graph"/.test(q.fig)) errs.push(at + ': no divp-graph');
      host.innerHTML = q.fig;
      const svg = host.querySelector('svg');
      /* 図から 項目ごとの 割合を 読む：帯グラフは 長方形の はば、円グラフは 扇形の 角度 */
      const shares = {};
      const texts = [...svg.querySelectorAll('text')];
      if (/帯グラフ/.test(svg.getAttribute('aria-label'))) {
        bar++;
        const rects = [...svg.querySelectorAll('rect')];
        const W = rects.reduce((s, r) => s + Number(r.getAttribute('width')), 0);
        if (Math.abs(W - 320) > 0.5) errs.push(at + ': bar width ' + W);
        rects.forEach(r => {
          const x0 = Number(r.getAttribute('x')), w = Number(r.getAttribute('width')), cx = x0 + w / 2;
          /* その 長方形の まん中に いちばん 近い 名前（帯の 下に 出した 名前も 同じ x） */
          let best = null, bd = 1e9;
          texts.forEach(t => {
            if (!/[^\d()%]/.test(t.textContent) || Number(t.getAttribute('y')) < 40) return;
            const d = Math.abs(Number(t.getAttribute('x')) - cx);
            if (d < bd) { bd = d; best = t.textContent; }
          });
          if (bd > 0.6) errs.push(at + ': label far ' + best);
          shares[best] = Math.round(w / 320 * 100 * 10) / 10;
        });
      } else {
        pie++;
        const paths = [...svg.querySelectorAll('path')];
        paths.forEach(p => {
          const m = p.getAttribute('d').match(/^M150 124 L([\d.\-]+) ([\d.\-]+) A90 90 0 (\d) 1 ([\d.\-]+) ([\d.\-]+) Z$/);
          if (!m) { errs.push(at + ': path ' + p.getAttribute('d')); return; }
          const ang = (x, y) => (Math.atan2(x - 150, 124 - y) / (2 * Math.PI) * 100 + 100) % 100;
          let a0 = ang(+m[1], +m[2]), a1 = ang(+m[4], +m[5]);
          if (a1 <= a0 + 0.01) a1 += 100;
          const pc = Math.round(a1 - a0);
          /* 扇形の まん中の 向きに ある 名前 */
          const mid = (a0 + a1) / 2 / 100 * 2 * Math.PI;
          let best = null, bd = 1e9;
          texts.forEach(t => {
            if (!/[^\d]/.test(t.textContent) || Number(t.getAttribute('y')) < 18) return;
            const x = Number(t.getAttribute('x')) - 150, y = 124 - (Number(t.getAttribute('y')) - 4);
            const d = Math.abs(Math.atan2(x, y) - Math.atan2(Math.sin(mid), Math.cos(mid)));
            const dd = Math.min(d, 2 * Math.PI - d);
            if (Math.hypot(x, y) < 90 && dd < bd) { bd = dd; best = t.textContent; }
          });
          if (bd > 0.05) errs.push(at + ': pie label far ' + best + ' ' + bd);
          shares[best] = pc;
        });
      }
      const names = Object.keys(shares);
      if (names.length !== 5 || names[names.length - 1] !== 'その他') errs.push(at + ': names ' + names.join(','));
      const vals = names.map(nm => shares[nm]);
      if (vals.reduce((a, b) => a + b, 0) !== 100) errs.push(at + ': sum ' + vals.join(','));
      for (let k = 1; k < 4; k++) if (!(vals[k] < vals[k - 1])) errs.push(at + ': order ' + vals.join(','));
      if (!(vals[4] <= vals[3])) errs.push(at + ': etc ' + vals.join(','));
      /* 問題文と 図だけで 解きなおす */
      const t = q.plainQ;
      let want;
      let m;
      if ((m = t.match(/結果を(?:帯|円)グラフに表しました。(.+)は全体の何%ですか。$/))) { k1++; want = shares[m[1]]; }
      else if ((m = t.match(/結果を(?:帯|円)グラフに表しました。(.+?)は(.+)の何倍ですか。$/))) { k3++; want = shares[m[1]] / shares[m[2]]; }
      else {
        k2++;
        const N = Number(t.match(/(\d+)(?:人|さつ|km²)/)[1]);
        m = t.match(/表しました。(.+?)(?:と答えた人は|の本は|の面積は)/);
        want = N * shares[m[1]] / 100;
      }
      if (!(Math.abs(want - q.chk.ans) < 1e-9)) errs.push(at + ': want ' + want + ' ans ' + q.chk.ans);
    }
    host.remove();
    return { errs: errs.slice(0, 20), total: errs.length, bar, pie, k1, k2, k3 };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS });
  expect(res.errs, res.total + '\n' + res.errs.join('\n')).toEqual([]);
  expect(res.bar).toBeGreaterThan(120);
  expect(res.pie).toBeGreaterThan(120);
  expect(Math.min(res.k1, res.k2, res.k3)).toBeGreaterThan(60);
});

test('出しわけ（場面・百分率と小数・歩合の 4とおり・割引きの 4とおり）が ぜんぶ 出る', async ({ page }) => {
  await page.goto(URL);
  const seen = await page.evaluate(() => {
    const o = {};
    for (const key of Object.keys(window.GENS)) {
      o[key] = new Set();
      for (let i = 0; i < 400; i++) {
        window.rngSeed((i * 7919 + 3) >>> 0 || 1);
        const q = window.GENS[key]();
        o[key].add(key === 'kuraberu' || key === 'moto' ? q.u : q.tag);
      }
      o[key] = o[key].size;
    }
    return o;
  });
  expect(seen.wariai).toBe(2);           /* 小数・百分率 */
  expect(seen.hyakubun).toBe(2);         /* 小数→百分率・百分率→小数 */
  expect(seen.buai).toBe(4);
  expect(seen.waribiki).toBe(4);
  expect(seen.kuraberu).toBe(6);         /* 人・本・m²・ページ・円・mL */
  expect(seen.graph).toBe(6);            /* 帯・円 × 3とおり */
});

test('正解の 選択肢の かたよりが 無い', async ({ page }) => {
  await page.goto(URL);
  const pos = await page.evaluate(() => {
    const out = {};
    for (const key of Object.keys(window.GENS)) {
      const c = [0, 0, 0, 0];
      for (let i = 0; i < 600; i++) {
        window.rngSeed((i * 40503 + 99) >>> 0 || 1);
        c[window.GENS[key]().correct]++;
      }
      out[key] = c;
    }
    return out;
  });
  for (const key of Object.keys(pos)) {
    const n = key === 'wariai_hikaku' ? 3 : 4;
    for (let k = 0; k < n; k++) expect(pos[key][k], key + ' ' + pos[key].join(',')).toBeGreaterThan(600 / n * 0.5);
  }
});

test('解説の 数直線・問題の グラフの 文字が はみ出さず、重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(() => {
    const host = document.createElement('div');
    host.className = 'expl';
    host.style.cssText = 'position:absolute;left:0;top:0;width:420px';
    document.body.appendChild(host);
    const errs = [], laps = [];
    let checked = 0;
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 120; i++) {
        const seed = (i * 2246822519 + 7) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        host.innerHTML = q.expl + (q.fig || '');
        host.querySelectorAll('svg').forEach(svg => {
          svg.style.width = svg.getAttribute('aria-label') === '帯グラフ' ? '400px' : '330px';
          svg.style.maxWidth = 'none';
          const R = svg.getBoundingClientRect();
          const boxes = [];
          svg.querySelectorAll('text').forEach(t => {
            const r = t.getBoundingClientRect();
            checked++;
            if (r.left < R.left - 0.5 || r.right > R.right + 0.5 || r.top < R.top - 0.5 || r.bottom > R.bottom + 0.5)
              errs.push(key + ' seed=' + seed + ' "' + t.textContent + '"');
            boxes.push({ r, s: t.textContent });
          });
          for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
            const A = boxes[a].r, B = boxes[b].r;
            const w = Math.min(A.right, B.right) - Math.max(A.left, B.left);
            const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
            if (w <= 0 || h <= 0) continue;
            const sm = Math.min(A.width * A.height, B.width * B.height);
            if (w * h > sm * 0.2) laps.push(key + ' seed=' + seed + ' "' + boxes[a].s + '" × "' + boxes[b].s + '"');
          }
        });
      }
    }
    host.remove();
    return { errs: errs.slice(0, 15), total: errs.length, checked, laps: laps.slice(0, 20), lapTotal: laps.length };
  });
  expect(out.checked).toBeGreaterThan(5000);
  expect(out.errs, out.errs.join('\n')).toEqual([]);
  expect(out.laps, out.lapTotal + ' overlaps\n' + out.laps.join('\n')).toEqual([]);
});

test('解説の 式（a ÷ b ＝ c、a × b ＝ c、a ＋ b ＝ c、a − b ＝ c）が ぜんぶ 正しい', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [];
    let checked = 0;
    const N = s => Number(s.replace(/,/g, ''));
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 300; i++) {
        const seed = (i * 1103515245 + 4321) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const box = document.createElement('div');
        box.innerHTML = q.expl;
        box.querySelectorAll('.fig, .cap').forEach(e => e.remove());
        /* 行（.step）どうしが つながって「0.001」＋「1割」が「0.0011」に 見えない ように 区切る */
        box.querySelectorAll('.step').forEach(e => e.append(' / '));
        const tx = box.textContent.replace(/\s+/g, ' ');
        const re = /(?<![\d.,]|[÷×＋−] )([\d,]+(?:\.\d+)?) ([÷×＋−]) ([\d,]+(?:\.\d+)?) ＝ (?:[^\d\s]+ )?([\d,]+(?:\.\d+)?)(?!\d*(?:\.\d|…))/g;
        let m;
        while ((m = re.exec(tx))) {
          const a = N(m[1]), b = N(m[3]), c = N(m[4]);
          const v = m[2] === '÷' ? a / b : m[2] === '×' ? a * b : m[2] === '＋' ? a + b : a - b;
          checked++;
          if (Math.abs(v - c) > 1e-9) errs.push(key + ' seed=' + seed + ': ' + m[0]);
        }
        /* 1000分の1 より 細かい 小数（丸めた 数）は 出さない */
        if (/\d\.\d{4,}/.test(tx)) errs.push(key + ' seed=' + seed + ': long decimal ' + tx.match(/[\d.]*\d\.\d{4,}/)[0]);
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, checked };
  });
  expect(res.checked).toBeGreaterThan(3000);
  expect(res.errs, res.total + '\n' + res.errs.join('\n')).toEqual([]);
});

test('キラキラの正解エフェクトが結線される', async ({ page }) => {
  await page.goto(URL);
  const wired = await page.evaluate(() => ({
    fn: typeof window.DivpKirakira === 'function',
    registered: !!(window.DivpEffects && window.DivpEffects.kirakira),
    correct: window.Divp && window.Divp.correct === window.DivpKirakira
  }));
  expect(wired).toEqual({ fn: true, registered: true, correct: true });
});

test('すべての モードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const modes = await page.locator('.m-card').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual(['wariai', 'hyakubun', 'kuraberu', 'moto', 'waribiki', 'graph', 'mix']);
  const prints = await page.locator('#printBtns button').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(prints).toEqual(modes);
  for (const mode of modes) {
    await page.click('.m-card[data-mode="' + mode + '"]');
    for (let i = 0; i < 5; i++) {
      const n = await page.evaluate(() => window.cur.options.length);
      await expect(page.locator('.optBtn')).toHaveCount(n);
      const k = await page.evaluate(() => window.curKey);
      expect(await page.evaluate(m => window.MODE_KEYS[m], mode)).toContain(k);
      const ci = await page.evaluate(() => window.cur.correct);
      const pick = i === 4 ? (ci + 1) % n : ci;
      await page.click('.optBtn[data-idx="' + pick + '"]');
      await page.click('#checkBtn');
      await expect(page.locator('#feedback')).toHaveClass(/show/);
      await expect(page.locator('.optBtn[data-divp-mark="' + (i === 4 ? 'answer' : 'correct') + '"]')).toHaveCount(1);
      await page.click('#nextBtn');
    }
    if (mode !== 'mix') await expect(page.locator('#qTag')).toBeVisible();
    await page.click('#homeBtn');
  }
  expect(errors).toEqual([]);
});

test('誤答の 記録（種・図）から ?retry=1 で 同じ問題が 出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="graph"]');
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, ans: window.cur.ansText, key: window.curKey, fig: window.cur.fig }));
  const n = await page.evaluate(() => window.cur.options.length);
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % n) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('graph');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.correct_answer).toBe(shown.ans);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.wrong_answer).not.toBe(p.correct_answer);

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }]);
    window.initRetry();
  }, p.question_params);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const again = await page.evaluate(() => ({ text: window.cur.plainQ, ans: window.cur.ansText, key: window.curKey, fig: window.cur.fig }));
  expect(again).toEqual(shown);
});

test('印刷シートが 問題・答え とも A4 1枚に おさまる', async ({ page }) => {
  /* 紙の 中身の はば：210mm − 左右 11mm ＝ 188mm ≒ 711px、高さ 297 − 20 ＝ 277mm ≒ 1047px */
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const out = {};
    for (const mode of Object.keys(window.PRINT_KEYS)) {
      let maxQ = 0, maxA = 0;
      for (let t = 0; t < 60; t++) {
        document.getElementById('printArea').innerHTML = window.buildPrint(mode);
        const sh = document.querySelectorAll('#printArea .sheet');
        maxQ = Math.max(maxQ, sh[0].getBoundingClientRect().height);
        maxA = Math.max(maxA, sh[1].getBoundingClientRect().height);
      }
      out[mode] = { q: Math.round(maxQ), a: Math.round(maxA) };
    }
    return out;
  });
  console.log('print heights', JSON.stringify(res));
  for (const mode of Object.keys(res)) {
    expect(res[mode].q, mode + ' 問題 ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
    expect(res[mode].a, mode + ' 答え ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
  }
});
