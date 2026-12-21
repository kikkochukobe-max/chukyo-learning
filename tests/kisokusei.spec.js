/* 規則性マスター（math_js3_kisokusei）の回帰テスト
   ・6種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず、正解が ansText・解説の最後の太字と一致する
       - かならず入れるひっかけ（差を n 回たす・わり切れるときの1番目 など）が選択肢にある
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字・生の「<」がなく、
         スラッシュは F(分子/分母) の中だけ
   ・問題文（とカレンダーの図）だけから、公式で答えを計算しなおすと、正解と一致する
     （ツールは図形を組み立てて数える／はじめから順に並べて数える。テストは公式で解く＝別の解き方）
   ・図の中のマッチ棒・碁石・いす・タイル・カードを数えると、1番目〜3番目の数と一致する
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。中学用の「正解」はんこ。印刷が A4 1枚におさまる      */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js3_kisokusei.html';

/* api/save_answer.php の figure_is_safe() と同じ検証。
   ⚠ FIG_TAGS / FIG_ATTRS を PHP 側で増やしたらここも合わせること */
const FIG_TAGS = ['svg', 'g', 'line', 'polyline', 'polygon', 'rect', 'circle', 'ellipse', 'path',
  'text', 'tspan', 'defs', 'lineargradient', 'radialgradient', 'stop',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption', 'div', 'span', 'br',
  'b', 'strong', 'i', 'em', 'u', 'small', 'sub', 'sup'];
const FIG_ATTRS = ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points',
  'width', 'height', 'viewbox', 'xmlns', 'preserveaspectratio', 'fill', 'stroke', 'stroke-width',
  'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'font-size', 'font-family',
  'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'transform', 'opacity',
  'fill-opacity', 'class', 'style', 'colspan', 'rowspan', 'id', 'offset', 'stop-color',
  'stop-opacity', 'gradientunits', 'gradienttransform', 'spreadmethod',
  'role', 'aria-label', 'paint-order'];

const KEYS = ['kazu', 'zukei', 'shiki', 'hyou', 'nijou', 'nyuushi'];
/* 図のない種類（問題文だけで解ける） */
const NOFIG = ['数の並び（n番目）', '数の並び（何番目）', 'くり返しの並び', 'くり返しの和', 'くり返しの回数', '曜日',
  '碁石の並び', '数の並びを式で', '2つの並びを比べる', 'はじめてこえる', '差が変わる並び', '奇数・偶数の和',
  '群に分ける並び', '分数の並び', '紙を切る'];

test('6種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs, n, nofig }) => {
    function figBad(s) {
      if (new Blob([s]).size > 20000) return 'too big ' + new Blob([s]).size;
      if (/<!--|<!\[|<\?/.test(s)) return 'comment';
      const found = s.match(/<[^>]*>/g);
      if (!found) return 'no tags';
      for (const tag of found) {
        const t = tag.match(/^<\s*\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/);
        if (!t) return 'bad tag ' + tag;
        if (tags.indexOf(t[1].toLowerCase()) < 0) return 'tag ' + t[1];
        let inner = tag.slice(t[0].length).replace(/\/?\s*>$/, '').trim();
        while (inner !== '') {
          const a = inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/);
          if (!a) return 'bad attr ' + tag;
          if (attrs.indexOf(a[1].toLowerCase()) < 0) return 'attr ' + a[1];
          if (/javascript:|vbscript:|data:|expression\s*\(|url\s*\(|&#/i.test(a[2])) return 'value ' + a[1];
          inner = inner.slice(a[0].length);
        }
      }
      if (s.replace(/<[^>]*>/g, '').indexOf('<') >= 0) return 'raw <';
      return null;
    }
    const bytes = (s) => new Blob([String(s)]).size;
    const text = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
    const P = window.P;
    const errs = [], kinds = {};
    let total = 0, maxFig = 0;
    for (const key of Object.keys(window.GENS)) {
      kinds[key] = {};
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 12345) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' ' + q.tag;
        total++;
        kinds[key][q.tag] = 1;
        if (q.key !== key) errs.push(at + ': question_key ' + q.key);
        if (!(q.lv >= 1 && q.lv <= 3)) errs.push(at + ': lv ' + q.lv);
        const len = q.options.length;
        if (len !== 4) errs.push(at + ': options ' + len);
        const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key);
        if (new Set(plains).size !== len || new Set(keys).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
        if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + o.plain);
          if (/NaN|undefined|Infinity|bad/.test(o.html + o.plain)) errs.push(at + ': NaN option');
          if (P(o.html) !== o.plain) errs.push(at + ': plain != P(html) ' + o.plain);
          /* 数の答えは正の整数（0・負の数・小数は選択肢に出さない） */
          const m = o.plain.match(/^(-?[\d.]+)/);
          if (m && !/^[1-9]\d*$/.test(m[1])) errs.push(at + ': not a natural number ' + o.plain);
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        const c = q.chk || {};
        if (q.ansText !== c.ans) errs.push(at + ': chk.ans ' + c.ans);
        if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
        const rec = (q.plainQ + q.ansText + plains.join('')).replace(/F\(\d+\/\d+\)/g, '');
        if (/[{}\\^_<@/]/.test(rec)) errs.push(at + ': TeX char, < / or @ in plain ' + rec);
        if (/[{}\\^_@]/.test(text(q.qHtml))) errs.push(at + ': TeX char in question');
        const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
        if (!b.length || P(b[b.length - 1].replace(/^<b>|<\/b>$/g, '')) !== q.ansText) errs.push(at + ': expl answer');
        (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/')); });
        if (!q.fig) {
          if (nofig.indexOf(q.tag) < 0) errs.push(at + ': no figure');
        } else {
          if (nofig.indexOf(q.tag) >= 0) errs.push(at + ': unexpected figure');
          const bad = figBad(q.fig);
          if (bad) errs.push(at + ': FIGURE ' + bad);
          maxFig = Math.max(maxFig, bytes(q.fig));
        }
        ['qHtml', 'plainQ', 'expl', 'fig', 'tag', 'label'].forEach(f => {
          if (/NaN|undefined|Infinity|\[object/.test(String(q[f]))) errs.push(at + ': NaN in ' + f);
        });
        /* 種方式：同じ種からまったく同じ問題 */
        window.rngSeed(seed);
        const q2 = window.GENS[key]();
        if (q2.fig !== q.fig || q2.ansText !== q.ansText || q2.plainQ !== q.plainQ || q2.expl !== q.expl ||
            q2.options.map(o => o.plain).join('|') !== plains.join('|') || q2.correct !== q.correct)
          errs.push(at + ': not reproducible from the same seed');
      }
    }
    const tagCount = {};
    Object.keys(kinds).forEach(k => { tagCount[k] = Object.keys(kinds[k]).length; });
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount, count: total, maxFig };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600, nofig: NOFIG });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ kazu: 7, zukei: 3, shiki: 4, hyou: 5, nijou: 6, nyuushi: 6 });
  expect(res.maxFig).toBeLessThan(12000);
});

test('問題文だけから公式で答えを計算しなおすと、正解と一致する', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [], cnt = {};
    const DOW = ['日', '月', '火', '水', '木', '金', '土'];
    /* 「3, 7, 11, …」の数 */
    const seqs = (s) => [...s.matchAll(/(\d+(?:, \d+)+), …/g)].map(m => m[1].split(', ').map(Number));
    const num = (s, re) => { const m = s.match(re); if (!m) throw new Error('no match ' + re + ' in ' + s); return +m[1]; };
    /* n の式の文字（ツールの linP とは別に書く） */
    const expr = (a, b) => {
      let s = a === 1 ? 'n' : a === -1 ? '−n' : (a < 0 ? '−' + (-a) : a) + 'n';
      if (b > 0) s += '＋' + b; else if (b < 0) s += '−' + (-b);
      return s;
    };
    /* 図形の並び：はじめの文から n 番目の数の公式を決める */
    function linF(s) {
      if (/正方形を横につなげた/.test(s)) return { a: 3, b: 1 };
      if (/正方形を上下2段/.test(s)) return { a: 5, b: 2 };
      if (/正三角形/.test(s)) return { a: 2, b: 1 };
      if (/正六角形/.test(s)) return { a: 5, b: 1 };
      if (/正方形のわく/.test(s)) return { a: 4, b: 0 };
      if (/テーブル/.test(s)) return { a: 2, b: 2 };
      throw new Error('pattern ' + s);
    }
    const tri = (n) => n * (n + 1) / 2;
    const solve = {
      '数の並び（n番目）': (q) => { const L = seqs(q)[0]; return String(L[0] + (L[1] - L[0]) * (num(q, /(\d+) 番目の数を求め/) - 1)); },
      '数の並び（何番目）': (q) => { const L = seqs(q)[0], T = num(q, /… (\d+) は、/); return ((T - L[0]) / (L[1] - L[0]) + 1) + '番目'; },
      'くり返しの並び': (q) => { const L = seqs(q)[0], p = L.length / 2, n = num(q, /(\d+) 番目の数を求め/); return String(L[(n - 1) % p]); },
      'くり返しの和': (q) => {
        const L = seqs(q)[0], p = L.length / 2, pat = L.slice(0, p), n = num(q, /(\d+) 番目までの数の和/);
        const S = pat.reduce((a, b) => a + b, 0);
        return String(Math.floor(n / p) * S + pat.slice(0, n % p).reduce((a, b) => a + b, 0));
      },
      'くり返しの回数': (q) => {
        const L = seqs(q)[0], p = L.length / 2, pat = L.slice(0, p), n = num(q, /(\d+) 番目までに/), x = num(q, /までに、(\d+) は/);
        const c = (a) => a.filter(v => v === x).length;
        return (Math.floor(n / p) * c(pat) + c(pat.slice(0, n % p))) + '回';
      },
      '曜日': (q) => {
        let m = q.match(/今日は(.)曜日です。今日から (\d+) 日後/);
        if (m) return DOW[(DOW.indexOf(m[1]) + +m[2]) % 7] + '曜日';
        m = q.match(/4月1日は(.)曜日です。同じ年の (\d+)月(\d+)日/);
        const days = (Date.UTC(2027, +m[2] - 1, +m[3]) - Date.UTC(2027, 3, 1)) / 864e5;
        return DOW[(DOW.indexOf(m[1]) + days) % 7] + '曜日';
      },
      '碁石の並び': (q) => {
        const s = q.match(/並べていきます。 ([○●]+)…/)[1];
        let p = 1;
        while ([...s].some((ch, i) => ch !== s[i % p])) p++;
        const pat = s.slice(0, p), cb = [...pat].filter(ch => ch === '●').length;
        let m = q.match(/はじめから (\d+) 個並べたとき/);
        if (m) { const n = +m[1]; return (Math.floor(n / p) * cb + [...pat.slice(0, n % p)].filter(ch => ch === '●').length) + '個'; }
        const K = num(q, /ちょうど (\d+) 個になる/);
        const blacks = [...pat].map((ch, i) => ch === '●' ? i + 1 : 0).filter(Boolean);
        return (p * Math.floor((K - 1) / cb) + blacks[(K - 1) % cb]) + '個';
      },
      '図形の並び（n番目）': (q) => {
        const f = linF(q), n = num(q, /(\d+) (?:番目|台つなげた)/);
        return (f.a * n + f.b) + (/マッチ棒/.test(q) ? '本' : '個');
      },
      '図形の並び（何番目）': (q) => {
        const f = linF(q), X = num(q, /(\d+)(?:本 |個 | 個置け)/);
        return ((X - f.b) / f.a) + (/テーブル/.test(q) ? '台' : '番目');
      },
      '図形の並び（いくつまで）': (q) => {
        const f = linF(q);
        if (/テーブル/.test(q)) { const X = num(q, /(\d+) 人が/); return Math.ceil((X - f.b) / f.a) + '台'; }
        const N = num(q, /が (\d+)(?:本|個) ある/);
        return Math.floor((N - f.b) / f.a) + '番目';
      },
      '図形の並びを式で': (q) => { const f = linF(q); return expr(f.a, f.b); },
      '数の並びを式で': (q) => { const L = seqs(q)[0], d = L[1] - L[0]; return expr(d, L[0] - d); },
      '2つの並びを比べる': (q) => {
        const A = q.match(/A： ([\d, ]+), …/)[1].split(', ').map(Number), B = q.match(/B： ([\d, ]+), …/)[1].split(', ').map(Number);
        const da = A[1] - A[0], db = B[1] - B[0];
        /* A0＋da(n−1) ＞ B0＋db(n−1) ⇔ (n−1)(da−db) ＞ B0−A0 */
        return (Math.floor((B[0] - A[0]) / (da - db)) + 2) + '番目';
      },
      'はじめてこえる': (q) => {
        const L = seqs(q)[0], d = L[1] - L[0], X = num(q, /はじめて (\d+) より/);
        return (Math.floor((X - L[0]) / d) + 2) + '番目';
      },
      '数の表（場所）': (q) => {
        const k = num(q, /1行に (\d+) 個ずつ/), N = num(q, /並べていきます。(\d+) は/), R = Math.ceil(N / k);
        return R + '行目の' + (N - k * (R - 1)) + '列目';
      },
      '数の表（数）': (q) => {
        const k = num(q, /1行に (\d+) 個ずつ/), R = num(q, /(\d+) 行目の/), C = num(q, /行目の (\d+) 列目/);
        return String(k * (R - 1) + C);
      },
      '折り返す表': (q) => {
        const k = num(q, /1行に (\d+) 個ずつ/);
        let m = q.match(/並べていきます。(\d+) は/);
        if (m) {
          const N = +m[1], R = Math.ceil(N / k), j = N - k * (R - 1);
          return R + '行目の' + (R % 2 ? j : k + 1 - j) + '列目';
        }
        const R = num(q, /(\d+) 行目の/), C = num(q, /行目の (\d+) 列目/);
        return String(k * (R - 1) + (R % 2 ? C : k + 1 - C));
      },
      'カレンダー': (q) => {
        const S = num(q, /和が (\d+) のとき/);
        if (/たて2つ・横2つ/.test(q)) return String((S - 16) / 4);
        const k = /9個/.test(q) ? 9 : /5個/.test(q) ? 5 : 3;
        return String(S / k);
      },
      '三角形に並べた数': (q) => {
        const odd = /奇数/.test(q), val = (i) => odd ? 2 * i - 1 : i;
        let m = q.match(/(\d+) 段目の(右|左)はし/);
        if (m) { const r = +m[1]; return String(m[2] === '右' ? val(tri(r)) : val(tri(r - 1) + 1)); }
        const N = num(q, /並べていきます。(\d+) は/), idx = odd ? (N + 1) / 2 : N;
        let r = 1;
        while (tri(r) < idx) r++;
        return r + '段目の左から' + (idx - tri(r - 1)) + '番目';
      },
      '正方形に並べた碁石': (q) => {
        let m = q.match(/(\d+) 番目の図形に並ぶ/);
        if (m) return ((+m[1] + 1) ** 2) + '個';
        return (Math.sqrt(num(q, /碁石を (\d+) 個使う/)) - 1) + '番目';
      },
      'タイルの白と黒': (q) => {
        let m;
        if ((m = q.match(/(\d+) 番目の白いタイル/))) return (4 * +m[1] + 4) + '枚';
        if ((m = q.match(/(\d+) 番目で使うタイルは全部/))) return ((+m[1] + 2) ** 2) + '枚';
        if ((m = q.match(/黒いタイルが (\d+) 枚のとき/))) return (4 * Math.sqrt(+m[1]) + 4) + '枚';
        m = q.match(/白いタイルが (\d+) 枚のとき/);
        return (((+m[1] - 4) / 4) ** 2) + '枚';
      },
      '三角形に並べた碁石': (q) => {
        let m = q.match(/(\d+) 番目の図形に並ぶ/);
        if (m) return tri(+m[1]) + '個';
        const X = num(q, /碁石 (\d+) 個を/);
        return ((-1 + Math.sqrt(1 + 8 * X)) / 2) + '番目';
      },
      'マッチ棒の方眼': (q) => { const n = num(q, /(\d+) 番目の図形/); return (2 * n * (n + 1)) + '本'; },
      '差が変わる並び': (q) => {
        const L = seqs(q)[0], k = num(q, /(\d+) 番目の数を求め/), d0 = L[1] - L[0], e = (L[2] - L[1]) - d0;
        return String(L[0] + d0 * (k - 1) + e * (k - 1) * (k - 2) / 2);
      },
      '奇数・偶数の和': (q) => {
        let m = q.match(/^1＋3＋5＋…＋(\d+)/);
        if (m) return String(((+m[1] + 1) / 2) ** 2);
        const L = num(q, /^2＋4＋6＋…＋(\d+)/), n = L / 2;
        return String(n * (n + 1));
      },
      'タイルと2次方程式': (q) => {
        let m = q.match(/白いタイルより (\d+) 枚多い/);
        if (m) return (2 + Math.sqrt(8 + +m[1])) + '番目';   /* n²−4n−4＝X */
        const n = Math.sqrt(num(q, /全部で (\d+) 枚使う/)) - 2;
        return (4 * n + 4) + '枚';
      },
      '群に分ける並び': (q) => {
        let m;
        if ((m = q.match(/はじめて (\d+) が出てくる/))) return tri(+m[1]) + '番目';
        if ((m = q.match(/(\d+) 番目の数を求め/))) {
          const N = +m[1]; let g = 1; while (tri(g) < N) g++;
          return String(N - tri(g - 1));
        }
        const N = num(q, /(\d+) 番目までの数の和/); let g = 1; while (tri(g) < N) g++;
        const r = N - tri(g - 1);
        return String((g - 1) * g * (g + 1) / 6 + tri(r));
      },
      '分数の並び': (q) => {
        let m;
        if ((m = q.match(/… F\((\d+)\/(\d+)\) は、はじめから/))) return (tri(+m[2] - 2) + +m[1]) + '番目';
        const N = num(q, /(\d+) 番目の分数/); let b = 2; while (tri(b - 1) < N) b++;
        return 'F(' + (N - tri(b - 2)) + '/' + b + ')';
      },
      '紙テープ': (q) => {
        const w = num(q, /横 (\d+)cm の長方形/), c = num(q, /のりしろを (\d+)cm/), len = (n) => n * w - (n - 1) * c;
        let m;
        if ((m = q.match(/はじめて (\d+)cm 以上/))) { let n = 1; while (len(n) < +m[1]) n++; return n + '枚'; }
        const n = num(q, /紙を (\d+) 枚つないだ/);
        if (/面積/.test(q)) return (len(n) * num(q, /たて (\d+)cm/)) + 'cm²';
        return len(n) + 'cm';
      },
      'カードの和': (q) => {
        let m;
        if ((m = q.match(/(\d+) 番目に並べたカード/))) return String((+m[1]) ** 2);
        if ((m = q.match(/1番目から (\d+) 番目まで/))) return ((+m[1]) ** 2) + '枚';
        return Math.sqrt(num(q, /和が (\d+) になる/)) + '番目';
      },
      '紙を切る': (q) => {
        let m;
        if ((m = q.match(/はじめて (\d+) 枚以上/))) return Math.ceil(Math.log2(+m[1]) - 1e-9) + '回';
        if ((m = q.match(/この操作を (\d+) 回くり返す/))) return (3 * +m[1] + 1) + '枚';
        return ((num(q, /紙が (\d+) 枚になる/) - 1) / 3) + '回';
      }
    };
    /* カレンダー：答えの位置の囲みが、図のカレンダーの中にちゃんとおさまる */
    function calCheck(q, ans) {
      const d = document.createElement('div'); d.innerHTML = q.fig;
      const pos = {};
      d.querySelectorAll('text').forEach(t => { if (/^\d+$/.test(t.textContent)) pos[+t.textContent] = [+t.getAttribute('x'), +t.getAttribute('y')]; });
      const cells = /9個/.test(q.plainQ) ? [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 0], [0, 1], [1, -1], [1, 0], [1, 1]]
        : /十字/.test(q.plainQ) ? [[-1, 0], [0, -1], [0, 0], [0, 1], [1, 0]]
        : /たて2つ・横2つ/.test(q.plainQ) ? [[0, 0], [0, 1], [1, 0], [1, 1]]
        : /たてに3つ/.test(q.plainQ) ? [[-1, 0], [0, 0], [1, 0]] : [[-1, -1], [0, 0], [1, 1]];
      const x = +ans, c0 = pos[x];
      if (!c0) return 'no cell ' + x;
      let S = 0;
      for (const [dr, dc] of cells) {
        const want = [c0[0] + dc * 30, c0[1] + dr * 22];
        const day = Object.keys(pos).find(k => Math.abs(pos[k][0] - want[0]) < 0.1 && Math.abs(pos[k][1] - want[1]) < 0.1);
        if (!day) return 'cell missing ' + dr + ',' + dc;
        S += +day;
      }
      return S === +q.plainQ.match(/和が (\d+) のとき/)[1] ? null : 'sum ' + S;
    }
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 500; i++) {
        const seed = (i * 1103515245 + 777) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' ' + q.tag;
        const f = solve[q.tag];
        if (!f) { errs.push(at + ': no solver'); continue; }
        cnt[q.tag] = (cnt[q.tag] || 0) + 1;
        let a;
        try { a = f(q.plainQ); } catch (e) { errs.push(at + ': ' + e.message); continue; }
        if (a !== q.ansText) errs.push(at + ': ' + a + ' != ' + q.ansText + ' ／ ' + q.plainQ);
        if (q.tag === 'カレンダー') { const bad = calCheck(q, q.ansText); if (bad) errs.push(at + ': calendar ' + bad); }
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, cnt };
  });
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(Object.keys(res.cnt).length).toBe(31);
});

test('図の中のマッチ棒・碁石・いす・タイル・カードを数えると、1番目〜の数と一致する', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [], seen = {};
    /* 図の g.f番号 の中身を数える */
    function parts(fig) {
      const d = document.createElement('div'); d.innerHTML = fig;
      const out = {};
      d.querySelectorAll('g[class^="f"]').forEach(g => {
        const n = +g.getAttribute('class').slice(1);
        out[n] = {
          lines: g.querySelectorAll('line').length,
          circles: g.querySelectorAll('circle').length,
          seats: g.querySelectorAll('circle[stroke="#2C5F8A"]').length,
          black: g.querySelectorAll('rect[fill="#5A5850"]').length,
          white: g.querySelectorAll('rect[fill="#FFFFFF"]').length,
          cards: [...g.querySelectorAll('text')].map(t => +t.textContent)
        };
      });
      return out;
    }
    const tri = (n) => n * (n + 1) / 2;
    function expect3(at, got, want) {
      if (JSON.stringify(got) !== JSON.stringify(want)) errs.push(at + ': ' + JSON.stringify(got) + ' != ' + JSON.stringify(want));
    }
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 300; i++) {
        window.rngSeed((i * 69069 + 5) >>> 0 || 1);
        const q = window.GENS[key]();
        if (!q.fig || !/class="f1"/.test(q.fig)) continue;
        const s = q.plainQ, p = parts(q.fig), ns = Object.keys(p).map(Number), at = key + ' ' + q.tag + ' ' + s.slice(0, 40);
        let kind;
        if (/正方形を横につなげた/.test(s)) { kind = 'sq'; expect3(at, ns.map(n => p[n].lines), ns.map(n => 3 * n + 1)); }
        else if (/上下2段/.test(s)) { kind = 'sq2'; expect3(at, ns.map(n => p[n].lines), ns.map(n => 5 * n + 2)); }
        else if (/正三角形/.test(s)) { kind = 'tri'; expect3(at, ns.map(n => p[n].lines), ns.map(n => 2 * n + 1)); }
        else if (/正六角形/.test(s)) { kind = 'hex'; expect3(at, ns.map(n => p[n].lines), ns.map(n => 5 * n + 1)); }
        else if (/正方形のわく/.test(s)) { kind = 'stone'; expect3(at, ns.map(n => p[n].circles), ns.map(n => 4 * n)); }
        else if (/テーブル/.test(s)) { kind = 'table'; expect3(at, ns.map(n => p[n].seats), ns.map(n => 2 * n + 2)); }
        else if (/すきまなく/.test(s)) { kind = 'fill'; expect3(at, ns.map(n => p[n].circles), ns.map(n => (n + 1) ** 2)); }
        else if (/三角形の形に/.test(s)) { kind = 'tri-stone'; expect3(at, ns.map(n => p[n].circles), ns.map(tri)); }
        else if (/たて n 個・横 n 個/.test(s)) { kind = 'grid'; expect3(at, ns.map(n => p[n].lines), ns.map(n => 2 * n * (n + 1))); }
        else if (/白いタイルで1周/.test(s)) {
          kind = 'tile';
          expect3(at, ns.map(n => [p[n].black, p[n].white]), ns.map(n => [n * n, 4 * n + 4]));
        } else if (/カード/.test(s)) {
          kind = 'card';
          expect3(at, ns.map(n => [p[n].cards.length, p[n].cards.reduce((a, b) => a + b, 0)]), ns.map(n => [2 * n - 1, n * n]));
        } else { errs.push(at + ': unknown figure'); continue; }
        seen[kind] = 1;
        if (ns.join(',') !== (kind === 'tri-stone' || kind === 'card' ? '1,2,3,4' : '1,2,3')) errs.push(at + ': figures ' + ns.join(','));
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, seen: Object.keys(seen).sort() };
  });
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.seen).toEqual(['card', 'fill', 'grid', 'hex', 'sq', 'sq2', 'stone', 'table', 'tile', 'tri', 'tri-stone']);
});

test('正解の選択肢のかたよりが無い（4択は4つの場所にちらばる）', async ({ page }) => {
  await page.goto(URL);
  const pos = await page.evaluate(() => {
    const out = {};
    for (const key of Object.keys(window.GENS)) {
      const c = [0, 0, 0, 0];
      for (let i = 0; i < 400; i++) {
        window.rngSeed((i * 40503 + 99) >>> 0 || 1);
        c[window.GENS[key]().correct]++;
      }
      out[key] = c;
    }
    return out;
  });
  for (const key of Object.keys(pos)) {
    pos[key].forEach(c => expect(c, key + ' ' + pos[key].join(',')).toBeGreaterThan(50));
  }
});

test('図の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(() => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:340px';
    document.body.appendChild(host);
    const errs = [], laps = [];
    let checked = 0, figs = 0;
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 120; i++) {
        const seed = (i * 2246822519 + 7) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        if (!q.fig) continue;
        host.innerHTML = q.fig;
        const svg = host.querySelector('svg');
        figs++;
        svg.style.width = '320px'; svg.style.display = 'block';
        const R = svg.getBoundingClientRect();
        const boxes = [];
        svg.querySelectorAll('text').forEach(t => {
          const r = t.getBoundingClientRect();
          checked++;
          if (r.left < R.left - 0.5 || r.right > R.right + 0.5 || r.top < R.top - 0.5 || r.bottom > R.bottom + 0.5)
            errs.push(key + ' seed=' + seed + ' ' + q.tag + ' "' + t.textContent + '"');
          boxes.push({ r, s: t.textContent });
        });
        for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
          const A = boxes[a].r, B = boxes[b].r;
          const w = Math.min(A.right, B.right) - Math.max(A.left, B.left);
          const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
          if (w <= 0 || h <= 0) continue;
          const small = Math.min(A.width * A.height, B.width * B.height);
          if (w * h > small * 0.2) laps.push(key + ' seed=' + seed + ' ' + q.tag + ' "' + boxes[a].s + '" × "' + boxes[b].s + '"');
        }
      }
    }
    host.remove();
    return { errs: errs.slice(0, 15), total: errs.length, checked, figs, laps: laps.slice(0, 30), lapTotal: laps.length };
  });
  expect(out.figs).toBeGreaterThan(300);
  expect(out.checked).toBeGreaterThan(4000);
  expect(out.errs, out.errs.join('\n')).toEqual([]);
  expect(out.laps, out.lapTotal + ' overlaps\n' + out.laps.join('\n')).toEqual([]);
});

test('中学用の「正解」はんこが結線され、次の問題で消える', async ({ page }) => {
  await page.goto(URL);
  const wired = await page.evaluate(() => ({ jh: !!window.__divpCorrectJHLoaded, kirakira: typeof window.DivpKirakira === 'function' }));
  expect(wired).toEqual({ jh: true, kirakira: false });
  await page.click('.m-card[data-mode="kazu"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの7枚と、ランダムがぜんぶの種類を出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card[data-mode]').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...KEYS, 'mix']);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...KEYS].sort());
  const pk = await page.evaluate(() => Object.keys(window.PRINT_KEYS));
  expect(pk.sort()).toEqual([...KEYS, 'mix'].sort());
  const pb = await page.locator('.m-print-btns button').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(pb).toEqual([...KEYS, 'mix']);
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  for (const mode of [...KEYS, 'mix']) {
    await page.click('.m-card[data-mode="' + mode + '"]');
    for (let i = 0; i < 4; i++) {
      await expect(page.locator('.optBtn')).toHaveCount(4);
      const k = await page.evaluate(() => window.curKey);
      expect(await page.evaluate(m => window.MODE_KEYS[m], mode)).toContain(k);
      const hasFig = await page.evaluate(() => !!window.cur.fig);
      await expect(page.locator('#figArea svg')).toHaveCount(hasFig ? 1 : 0);
      /* 種類バッジ：ランダムは種類名を出さず、難しさの★だけ */
      const tag = await page.locator('#qTag').textContent();
      const want = await page.evaluate(m => (m === 'mix' ? '' : window.cur.tag) + ['', '★', '★★', '★★★'][window.cur.lv], mode);
      expect(tag).toBe(want);
      const ci = await page.evaluate(() => window.cur.correct);
      const pick = i === 3 ? (ci + 1) % 4 : ci;
      await page.click('.optBtn[data-idx="' + pick + '"]');
      await page.click('#checkBtn');
      await expect(page.locator('#feedback')).toHaveClass(/show/);
      await expect(page.locator('.optBtn[data-divp-mark="' + (i === 3 ? 'answer' : 'correct') + '"]')).toHaveCount(1);
      await page.click('#nextBtn');
    }
    await page.click('#homeBtn');
  }
  /* ローカルの静的サーバーでは学習記録の API が無いので、その通信エラーだけはのぞく */
  expect(errors.filter(e => !/Failed to load resource|404|api\//.test(e))).toEqual([]);
});

test('式・分数の選択肢がボタンの中でくずれない（span 1つに包む）', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="shiki"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && !/n/.test(window.cur.ansText); i++) window.newQuestion(); });
  expect(await page.locator('.optBtn').evaluateAll(els => els.map(e => e.children.length))).toEqual([1, 1, 1, 1]);
  await expect(page.locator('.optBtn .v').first()).toBeVisible();
  await page.click('#homeBtn');
  await page.click('.m-card[data-mode="nyuushi"]');
  await page.evaluate(() => { for (let i = 0; i < 400 && !/^F\(/.test(window.cur.ansText); i++) window.newQuestion(); });
  const fr = await page.locator('.optBtn .fr').evaluateAll(els => els.map(e => {
    const [n, d] = e.children;
    const a = n.getBoundingClientRect(), b = d.getBoundingClientRect();
    return { above: a.bottom <= b.top + 1, centered: Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2) < 2 };
  }));
  expect(fr).toHaveLength(4);
  fr.forEach(f => expect(f).toEqual({ above: true, centered: true }));
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="hyou"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== 'カレンダー'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(shown.fig).toContain('<svg');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('hyou');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_choices).toBeUndefined();
  expect(p.wrong_answer).not.toBe(p.correct_answer);

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }, { question_params: { m: 'nope', s: 3 } }]);
    window.initRetry();
  }, p.question_params);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const again = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(again).toEqual(shown);
  /* 1周したらモード選択にもどって案内が出る */
  await page.click('.optBtn[data-idx="0"]');
  await page.click('#checkBtn');
  await page.click('#nextBtn');
  await expect(page.locator('#retryBanner')).toContainText('おつかれさま');
});

test('印刷シートが 問題・答え とも A4 1枚におさまる', async ({ page }) => {
  /* 紙の中身のはば：210mm − 左右 11mm ＝ 188mm ≒ 711px、高さ 297 − 20 ＝ 277mm ≒ 1047px */
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const out = {};
    for (const mode of Object.keys(window.PRINT_KEYS)) {
      let maxQ = 0, maxA = 0;
      for (let t = 0; t < 120; t++) {
        document.getElementById('printArea').innerHTML = window.buildPrint(mode);
        const sh = document.querySelectorAll('#printArea .sheet');
        maxQ = Math.max(maxQ, sh[0].getBoundingClientRect().height);
        maxA = Math.max(maxA, sh[1].getBoundingClientRect().height);
      }
      out[mode] = { q: Math.round(maxQ), a: Math.round(maxA) };
    }
    return out;
  });
  for (const mode of Object.keys(res)) {
    expect(res[mode].q, mode + ' 問題 ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
    expect(res[mode].a, mode + ' 答え ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
  }
});
