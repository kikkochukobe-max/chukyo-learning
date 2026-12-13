/* 確率マスター（math_js2_kakuritsu）の回帰テスト
   ・6種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず（確率は約分した値で比べる）、正解が ansText と一致する
       - 確率の答えは生成時に数えた a/n を約分したもの・解説の最後の太字と一致する
       - かならず入れるひっかけ（色の種類で考える・順番を考えない・もどすともどさない など）が選択肢にある
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る。図があるのはルーレットと点の移動だけ
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字・生の「<」がなく、
         スラッシュは F(分子/分母) の中だけ
   ・問題文（と図）だけから、公式・別の数え方で答えを計算しなおすと、正解と一致する
   ・図・解き方の表の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。文で答える問題は選択肢（question_choices）も送る
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                                       */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js2_kakuritsu.html';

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

const KEYS = ['kihon', 'jukeizu', 'saikoro', 'toridasu', 'okoranai', 'riyou'];
/* 図のある種類。ほかは問題文だけで解ける */
const FIG_TAGS_Q = ['ルーレット', '点の移動'];

test('6種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs, n, figTags }) => {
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
        const at = key + ' seed=' + seed;
        if (!q) { errs.push(at + ': null'); continue; }
        total++;
        kinds[key][q.tag] = 1;
        if (q.key !== key) errs.push(at + ': question_key ' + q.key);
        const len = q.options.length;
        if (len !== 4) errs.push(at + ': options ' + len + ' ' + q.tag);
        const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key);
        if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
        if (new Set(keys).size !== len) errs.push(at + ': duplicate key (same value) ' + plains.join('/'));
        if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + bytes(o.plain) + 'B ' + o.plain);
          if (/NaN|undefined|Infinity|bad/.test(o.html + o.plain)) errs.push(at + ': NaN option');
          /* 記録の文字は画面の HTML から作る（分数 → F(分子/分母)） */
          if (P(o.html) !== o.plain) errs.push(at + ': plain != P(html) ' + o.plain);
          /* 確率の選択肢は 0 より大きく 1 より小さい、約分した分数 */
          const f = o.plain.match(/^F\((\d+)\/(\d+)\)$/);
          if (f) {
            const a = +f[1], b = +f[2];
            if (!(a > 0 && a < b)) errs.push(at + ': not a probability ' + o.plain);
            if (window.gcd(a, b) !== 1) errs.push(at + ': not reduced ' + o.plain);
          }
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        const c = q.chk || {};
        if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
        /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f）。スラッシュは F() の中だけ */
        const rec = (q.plainQ + q.ansText + plains.join('')).replace(/F\(\d+\/\d+\)/g, '');
        if (/[{}\\^_<@/]/.test(rec)) errs.push(at + ': TeX char, < / or @ in plain ' + rec);
        if (/[{}\\^_@]/.test(text(q.qHtml))) errs.push(at + ': @ or TeX char in question ' + q.qHtml);
        if (c.key) {
          if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
        } else if (typeof c.ans === 'string') {
          if (c.corOk === false) errs.push(at + ': answer not ok ' + c.ans + ' ' + q.tag);
          if (q.ansText !== c.ans) errs.push(at + ': ans ' + q.ansText + ' != ' + c.ans);
          /* 数えた a/n を約分すると答えになる */
          if (c.n) {
            const g = window.gcd(c.a, c.n);
            if ('F(' + c.a / g + '/' + c.n / g + ')' !== q.ansText) errs.push(at + ': a/n ' + c.a + '/' + c.n + ' != ' + q.ansText);
          }
          const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
          if (!b.length) errs.push(at + ': no bold answer');
          else {
            const last = P(b[b.length - 1].replace(/^<b>|<\/b>$/g, ''));
            if (last !== q.ansText.replace(/(通り|本|試合)$/, '')) errs.push(at + ': expl ' + last + ' != ' + q.ansText);
          }
          (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/') + ' ' + q.tag); });
        } else errs.push(at + ': no chk');
        if (!q.fig) {
          if (figTags.indexOf(q.tag) >= 0) errs.push(at + ': no figure ' + q.tag);
        } else {
          if (figTags.indexOf(q.tag) < 0) errs.push(at + ': unexpected figure ' + q.tag);
          const bad = figBad(q.fig);
          if (bad) errs.push(at + ': FIGURE ' + bad);
          maxFig = Math.max(maxFig, bytes(q.fig));
        }
        if (q.printOpts) plains.forEach(p => { if (p.indexOf('<') >= 0 || bytes(p) > 300) errs.push(at + ': choice ' + p); });
        ['qHtml', 'plainQ', 'expl', 'fig', 'tag', 'label'].forEach(f => {
          if (/NaN|undefined|Infinity|\[object/.test(String(q[f]))) errs.push(at + ': NaN in ' + f + ' ' + q.tag);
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
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600, figTags: FIG_TAGS_Q });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ kihon: 7, jukeizu: 4, saikoro: 5, toridasu: 6, okoranai: 5, riyou: 5 });
  expect(res.maxFig).toBeLessThan(8000);
});

test('問題文・図だけから答えを計算しなおすと、正解と一致する', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [], cnt = {};
    const g = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
    /* 答えの文字（約分した分数・整数＋単位）に直す */
    const F = (a, b) => { const k = g(a, b); a /= k; b /= k; return b === 1 ? String(a) : 'F(' + a + '/' + b + ')'; };
    const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return Math.round(r); };
    const Pm = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r *= (n - i); return r; };
    const fact = (n) => Pm(n, n);
    const prime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
    const num = (s) => +s;
    /* 2つのさいころ：36通りを数える */
    const dice = (f) => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (f(a, b)) c++; return c; };
    /* さいころのことがらの文 → 判定（空白と「になる」はのぞいて読む） */
    function diceEv(s) {
      s = s.replace(/\s/g, '').replace(/(になる|が出る|になら|が出)$/, '');
      let m;
      if (s === '同じ目') return (a, b) => a === b;
      if ((m = s.match(/和が(\d+)$/))) return (a, b) => a + b === +m[1];
      if ((m = s.match(/和が(\d+)以上$/))) return (a, b) => a + b >= +m[1];
      if ((m = s.match(/和が(\d+)以下$/))) return (a, b) => a + b <= +m[1];
      if ((m = s.match(/和が(\d+)の倍数$/))) return (a, b) => (a + b) % +m[1] === 0;
      if (/和が素数$/.test(s)) return (a, b) => prime(a + b);
      if (/和が奇数$/.test(s)) return (a, b) => (a + b) % 2 === 1;
      if (/和が偶数$/.test(s)) return (a, b) => (a + b) % 2 === 0;
      if ((m = s.match(/差が(\d+)$/))) return (a, b) => Math.abs(a - b) === +m[1];
      if ((m = s.match(/差が(\d+)以上$/))) return (a, b) => Math.abs(a - b) >= +m[1];
      if ((m = s.match(/差が(\d+)以下$/))) return (a, b) => Math.abs(a - b) <= +m[1];
      if (/積が奇数$/.test(s)) return (a, b) => (a * b) % 2 === 1;
      if (/積が偶数$/.test(s)) return (a, b) => (a * b) % 2 === 0;
      if ((m = s.match(/積が(\d+)の倍数$/))) return (a, b) => (a * b) % +m[1] === 0;
      if ((m = s.match(/積が(\d+)以上$/))) return (a, b) => a * b >= +m[1];
      if ((m = s.match(/積が(\d+)$/))) return (a, b) => a * b === +m[1];
      if (s === 'aがbより大きくなる') return (a, b) => a > b;
      if (s === 'aがbの2倍') return (a, b) => a === 2 * b;
      if (s === 'a÷bがわり切れる') return (a, b) => a % b === 0;
      if ((m = s.match(/^2a＋bの値が(\d+)$/))) return (a, b) => 2 * a + b === +m[1];
      if (s === '10a＋bが3の倍数') return (a, b) => (10 * a + b) % 3 === 0;
      if ((m = s.match(/少なくとも(?:1つは|一方は)(\d)の目$/))) return (a, b) => a === +m[1] || b === +m[1];
      if (/少なくとも一方は偶数の目$/.test(s)) return (a, b) => a % 2 === 0 || b % 2 === 0;
      if (/少なくとも一方は5以上の目$/.test(s)) return (a, b) => a >= 5 || b >= 5;
      if (/少なくとも一方は3の倍数の目$/.test(s)) return (a, b) => a % 3 === 0 || b % 3 === 0;
      throw new Error('dice event ' + s);
    }
    /* 1つのさいころ・1〜N のカードのことがら */
    function oneEv(s, N) {
      let m;
      if (/偶数/.test(s)) return (x) => x % 2 === 0;
      if (/奇数/.test(s)) return (x) => x % 2 === 1;
      if ((m = s.match(/(\d+)の倍数/))) return (x) => x % +m[1] === 0;
      if ((m = s.match(/(\d+)の約数/))) return (x) => +m[1] % x === 0;
      if (/素数/.test(s)) return prime;
      if ((m = s.match(/(\d+)以上/))) return (x) => x >= +m[1];
      if ((m = s.match(/(\d+)以下/))) return (x) => x <= +m[1];
      if ((m = s.match(/^(\d)か(\d)の目/))) return (x) => x === +m[1] || x === +m[2];
      if ((m = s.match(/^(\d)の目/))) return (x) => x === +m[1];
      throw new Error('event ' + s);
    }
    const countTo = (N, f) => { let c = 0; for (let x = 1; x <= N; x++) if (f(x)) c++; return c; };
    /* 硬貨：表の枚数ごとの場合の数は C(n,h) */
    function coinEv(s, n) {
      let m;
      s = s.replace(/回/g, '枚');
      if ((m = s.match(/^(\d)枚とも表$/))) return (h) => h === n;
      if ((m = s.match(/^(\d)枚とも裏$/))) return (h) => h === 0;
      if (/^1枚は表で1枚は裏$/.test(s)) return (h) => h === 1;
      if ((m = s.match(/^表が(\d)枚、裏が(\d)枚$/))) return (h) => h === +m[1];
      if ((m = s.match(/^表が(\d)枚以上$/))) return (h) => h >= +m[1];
      if (/同じ面$/.test(s)) return (h) => h === 0 || h === n;
      if (/^表と裏の両方/.test(s)) return (h) => h > 0 && h < n;
      if ((m = s.match(/^表がちょうど(\d)枚$/))) return (h) => h === +m[1];
      if ((m = s.match(/^裏が(\d)枚以上$/))) return (h) => n - h >= +m[1];
      throw new Error('coin ' + s);
    }
    const coinCount = (n, f) => { let c = 0; for (let h = 0; h <= n; h++) if (f(h)) c += C(n, h); return c; };
    /* 2色（r 個・w 個）から2つ：同時（組）・続けて（もどさない）・もどす */
    function pair2(s, r, w, how) {
      const n = r + w;
      s = s.replace(/男子/g, '赤玉').replace(/女子/g, '白玉').replace(/人/g, '個').replace(/性別/g, '色');
      if (how === 'comb') {
        const T = C(n, 2);
        if (s === '2個とも赤玉') return F(C(r, 2), T);
        if (s === '2個とも白玉') return F(C(w, 2), T);
        if (s === '赤玉と白玉が1個ずつ') return F(r * w, T);
        if (s === '2個とも同じ色') return F(C(r, 2) + C(w, 2), T);
        if (s === '少なくとも1個は白玉') return F(T - C(r, 2), T);
      } else if (how === 'perm') {
        const T = n * (n - 1);
        if (s === '1個目が赤玉、2個目が白玉') return F(r * w, T);
        if (s === '2個目が赤玉') return F(r, n);
        if (s === '2個とも赤玉') return F(r * (r - 1), T);
      } else {
        const T = n * n;
        if (s === '1回目が赤玉、2回目が白玉') return F(r * w, T);
        if (s === '赤玉と白玉が1回ずつ') return F(2 * r * w, T);
        if (s === '2回とも同じ色') return F(r * r + w * w, T);
        if (s === '2回とも赤玉') return F(r * r, T);
      }
      throw new Error('pair ' + how + ' ' + s);
    }
    /* 図の文字 */
    const svgTexts = (fig) => { const d = document.createElement('div'); d.innerHTML = fig; return [...d.querySelectorAll('text')].map(t => ({ s: t.textContent, x: +t.getAttribute('x'), y: +t.getAttribute('y') })); };
    const TRUMP = (t) => {
      /* 52枚を作って数える（マーク4種×13） */
      let c = 0;
      for (const suit of ['ハート', 'ダイヤ', 'クラブ', 'スペード']) for (let r = 1; r <= 13; r++) {
        const face = r >= 11, red = suit === 'ハート' || suit === 'ダイヤ';
        const ok = t === 'ハートのカード' ? suit === 'ハート'
          : t === '絵札（J、Q、K）' ? face
          : t === 'エース（A）' ? r === 1
          : t === '赤いマークのカード' ? red
          : t === 'ハートの絵札' ? suit === 'ハート' && face
          : t === '数字が7のカード' ? r === 7
          : t === '絵札かエース' ? face || r === 1 : null;
        if (ok === null) throw new Error('trump ' + t);
        if (ok) c++;
      }
      return F(c, 52);
    };
    const solve = {
      'さいころ1個': (q) => { const m = q.plainQ.match(/とき、(.+)が出る確率/); return F(countTo(6, oneEv(m[1])), 6); },
      '袋の玉': (q) => {
        const cs = {}; let tot = 0;
        for (const m of q.plainQ.matchAll(/(赤|白|青|黒)玉が(\d+)個/g)) { cs[m[1]] = +m[2]; tot += +m[2]; }
        const ask = q.plainQ.match(/とき、(.+)が出る確率/)[1].split('か').map(s => s.replace('玉', ''));
        return F(ask.reduce((s, c) => s + cs[c], 0), tot);
      },
      'カード・トランプ': (q) => {
        let m = q.plainQ.match(/1から(\d+)までの\d+枚のカードから1枚引く。(.+)のカードを引く確率/);
        if (m) return F(countTo(+m[1], oneEv(m[2])), +m[1]);
        m = q.plainQ.match(/トランプから1枚引く。(.+)を引く確率/);
        return TRUMP(m[1]);
      },
      'くじの本数': (q) => {
        let m = q.plainQ.match(/^(\d+)本のくじの中に、あたりくじが (\d+) 本.*、(あたり|はずれ)を引く確率/);
        if (m) return F(m[3] === 'あたり' ? +m[2] : +m[1] - +m[2], +m[1]);
        m = q.plainQ.match(/あたりが(\d+)本のくじ。1本引いてあたる確率はF\((\d+)\/(\d+)\)。(はずれくじは|くじは全部で)/);
        const N = +m[1] * +m[3] / +m[2];
        return (m[4] === 'はずれくじは' ? N - +m[1] : N) + '本';
      },
      'ルーレット': (q) => {
        /* 図の数字を読む（矢印の P などは無い。円盤の中の数字だけ） */
        const labs = svgTexts(q.fig).map(t => t.s);
        const N = +q.plainQ.match(/^(\d+)等分/)[1];
        if (labs.length !== N) throw new Error('labels ' + labs.length);
        const m = q.plainQ.match(/「(\d)」を読む/);
        const c = labs.filter(s => m ? s === m[1] : +s % 2 === 0).length;
        return F(c, N);
      },
      '確率のとりうる値': (q) => {
        if (/範囲/.test(q.plainQ)) return '0≦p≦1';
        const s = q.plainQ;
        if (/7の目|白玉|決して起こらない/.test(s)) return '0';
        if (/6以下の目|1から6までのどれか|赤玉が出る|かならず起こる/.test(s)) return '1';
        throw new Error('range ' + s);
      },
      '硬貨の表と裏': (q) => {
        const n = /3枚|3回/.test(q.plainQ) ? 3 : 2;
        if (/出方は全部で/.test(q.plainQ)) return Math.pow(2, n) + '通り';
        const ev = q.plainQ.match(/とき、(.+)が出る確率/)[1];
        return F(coinCount(n, coinEv(ev, n)), Math.pow(2, n));
      },
      '並べ方': (q) => {
        let m;
        const s = q.plainQ;
        if ((m = s.match(/の(\d)人が1列に並ぶ/))) return fact(+m[1]) + '通り';
        if ((m = s.match(/^(\d)人の中から委員長と副委員長/))) return Pm(+m[1], 2) + '通り';
        if ((m = s.match(/^0、.*の(\d)枚のカードから2枚/))) return (+m[1] - 1) * (+m[1] - 1) + '通り';
        if ((m = s.match(/の(\d)枚のカードから(\d)枚を並べて/))) return Pm(+m[1], +m[2]) + '通り';
        throw new Error('narabe ' + s);
      },
      '選び方': (q) => {
        let m;
        const s = q.plainQ;
        if ((m = s.match(/(\d)人の中から(\d)人の/))) return C(+m[1], +m[2]) + '通り';
        if ((m = s.match(/^(\d)チームの総あたり戦/))) return C(+m[1], 2) + '試合';
        if ((m = s.match(/の(\d)色から2色/))) return C(+m[1], 2) + '通り';
        throw new Error('erabi ' + s);
      },
      '並べ方と確率': (q) => {
        let m;
        const s = q.plainQ;
        if ((m = s.match(/の(\d)人がくじで1列に並ぶ。(.+)確率/))) {
          const n = +m[1], e = m[2];
          if (e === 'Aが先頭になる') return F(1, n);
          if (e === 'AとBがとなり合う') return F(2 * fact(n - 1), fact(n));
          if (e === 'Aが両はしのどちらかになる') return F(2, n);
          if (e === 'AがBより前になる') return F(1, 2);
        }
        if ((m = s.match(/の(\d)人からくじで2人の代表を選ぶ。(.+)確率/))) {
          const n = +m[1], e = m[2], T = C(n, 2);
          if (e === 'Aが選ばれる') return F(n - 1, T);
          if (e === 'AとBの2人が選ばれる') return F(1, T);
          if (e === 'AもBも選ばれない') return F(C(n - 2, 2), T);
        }
        if ((m = s.match(/^(\d)人の中からくじで委員長と副委員長を選ぶ。(.+)確率/))) {
          const n = +m[1], e = m[2], T = n * (n - 1);
          if (e === 'Aが委員長、Bが副委員長になる') return F(1, T);
          if (e === 'Aが委員長になる') return F(n - 1, T);
          if (e === 'Aが委員長か副委員長になる') return F(2 * (n - 1), T);
        }
        throw new Error('narabe-p ' + s);
      },
      '目の和': (q) => F(dice(diceEv(q.plainQ.match(/とき、(.+)確率/)[1])), 36),
      '目の差・同じ目': (q) => F(dice(diceEv(q.plainQ.match(/とき、(.+)確率/)[1])), 36),
      '目の積': (q) => F(dice(diceEv(q.plainQ.match(/とき、(.+)確率/)[1])), 36),
      '文字で表すことがら': (q) => F(dice(diceEv(q.plainQ.match(/とする。(.+)確率/)[1])), 36),
      '目の出方の数': (q) => {
        if (/目の出方は全部で/.test(q.plainQ)) return '36通り';
        const k = +q.plainQ.match(/和が(\d+)になる出方/)[1];
        return dice((a, b) => a + b === k) + '通り';
      },
      '同時に2個取り出す': (q) => { const m = q.plainQ.match(/赤玉(\d)個、白玉(\d)個の袋から同時に2個取り出す。(.+)になる確率/); return pair2(m[3], +m[1], +m[2], 'comb'); },
      '代表を選ぶ': (q) => { const m = q.plainQ.match(/男子(\d)人、女子(\d)人からくじで2人の代表を選ぶ。(.+)になる確率/); return pair2(m[3], +m[1], +m[2], 'comb'); },
      '続けて取り出す': (q) => { const m = q.plainQ.match(/赤玉(\d)個、白玉(\d)個.*もどさずに.*。(.+)である確率/); return pair2(m[3], +m[1], +m[2], 'perm'); },
      'もとにもどして取り出す': (q) => { const m = q.plainQ.match(/赤玉(\d)個、白玉(\d)個.*もどしてから.*。(.+)である確率/); return pair2(m[3], +m[1], +m[2], 'rep'); },
      'くじを順に引く': (q) => {
        const m = q.plainQ.match(/^(\d)本のくじにあたりが(\d)本。.*（もどさない）。(.+)確率/);
        const N = +m[1], k = +m[2], e = m[3], T = N * (N - 1);
        if (e === 'Aがあたる' || e === 'Bがあたる') return F(k, N);
        if (e === 'Aだけがあたる') return F(k * (N - k), T);
        if (e === 'どちらか1人だけがあたる') return F(2 * k * (N - k), T);
        if (e === '2人ともあたる') return F(k * (k - 1), T);
        throw new Error('kuji ' + e);
      },
      '2けたの整数をつくる': (q) => {
        const m = q.plainQ.match(/の(\d)枚のカードを.*整数をつくる。(.+)確率/);
        const n = +m[1], e = m[2];
        let c = 0, T = 0, mm;
        for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) {
          if (a === b) continue;
          T++;
          const v = 10 * a + b;
          const ok = e === '偶数になる' ? v % 2 === 0 : e === '奇数になる' ? v % 2 === 1
            : (mm = e.match(/^(\d)の倍数になる$/)) ? v % +mm[1] === 0
            : (mm = e.match(/^(\d+)以上になる$/)) ? v >= +mm[1]
            : e === '十の位の数が一の位の数より大きくなる' ? a > b : null;
          if (ok === null) throw new Error('2keta ' + e);
          if (ok) c++;
        }
        return F(c, T);
      },
      '起こらない確率': (q) => { const m = q.plainQ.match(/確率がF\((\d+)\/(\d+)\)のとき/); return F(+m[2] - +m[1], +m[2]); },
      'さいころの起こらない確率': (q) => {
        let m = q.plainQ.match(/^1つのさいころを投げるとき、(.+)が出ない確率/);
        if (m) return F(6 - countTo(6, oneEv(m[1])), 6);
        m = q.plainQ.match(/とき、(.+)ない確率/);
        return F(36 - dice(diceEv(m[1])), 36);
      },
      '硬貨 少なくとも1枚': (q) => { const n = +q.plainQ.match(/(\d)(?:枚の硬貨を同時に|回続けて)/)[1]; return F(Math.pow(2, n) - 1, Math.pow(2, n)); },
      'さいころ 少なくとも1つ': (q) => F(dice(diceEv(q.plainQ.match(/とき、(.+)確率/)[1])), 36),
      '玉・くじ 少なくとも1つ': (q) => {
        let m = q.plainQ.match(/赤玉(\d)個、白玉(\d)個の袋から同時に2個取り出す。(.+)である確率/);
        if (m) return pair2(m[3], +m[1], +m[2], 'comb');
        m = q.plainQ.match(/^(\d)本のくじにあたりが(\d)本。.*少なくとも1人はあたる/);
        const N = +m[1], k = +m[2], T = N * (N - 1);
        return F(T - (N - k) * (N - k - 1), T);
      },
      'くじの先と後': () => 'AとBのあたりやすさは同じ',
      'じゃんけん': (q) => {
        const three = /3人/.test(q.plainQ), e = q.plainQ.match(/とき、(.+)確率/)[1];
        const T = { 'あいこになる': three ? F(9, 27) : F(3, 9), 'Aだけが勝つ': F(3, 27), '1人だけが勝つ': F(9, 27),
                    '2人が勝つ': F(9, 27), 'Aが勝つ': F(3, 9), '勝負が決まる': F(6, 9) }[e];
        if (!T) throw new Error('janken ' + e);
        return T;
      },
      'どちらが有利か': (q) => {
        const m = q.plainQ.match(/「(.+)」ならAさん、「(.+)」ならBさんの勝ち/);
        let ca, cb, mm;
        if (/さいころ/.test(q.plainQ)) {
          const fix = (s) => s === '同じ目が出る' ? '同じ目' : s;
          ca = dice(diceEv(fix(m[1]))); cb = dice(diceEv(fix(m[2])));
        } else if ((mm = q.plainQ.match(/赤玉(\d)個、白玉(\d)個/))) {
          const r = +mm[1], w = +mm[2], same = C(r, 2) + C(w, 2), diff = r * w;
          ca = m[1] === '2個が同じ色' ? same : diff; cb = m[2] === '2個が同じ色' ? same : diff;
        } else {
          ca = coinCount(3, coinEv(m[1], 3)); cb = coinCount(3, coinEv(m[2], 3));
        }
        return ca > cb ? 'Aさんのほうが勝ちやすい' : ca < cb ? 'Bさんのほうが勝ちやすい' : 'AさんとBさんの勝ちやすさは同じ';
      },
      '点の移動': (q) => {
        const n = { '正方形': 4, '正五角形': 5, '正六角形': 6 }[q.plainQ.match(/^(正方形|正五角形|正六角形)/)[1]];
        /* 図から頂点の順と矢印の向きを読む：矢印（藍の三角）の先は、辺の次の頂点のほうを向いている */
        const d = document.createElement('div'); d.innerHTML = q.fig;
        const vt = svgTexts(q.fig).filter(t => /^[A-F]$/.test(t.s));
        if (vt.length !== n) throw new Error('vertices ' + vt.length);
        const V = {}; vt.forEach(t => { V[t.s] = t; });
        const arrows = [...d.querySelectorAll('polygon[fill="#2C5F8A"]')].map(p => p.getAttribute('points').trim().split(/\s+/).map(s => s.split(',').map(Number)));
        if (arrows.length !== n) throw new Error('arrows ' + arrows.length);
        const L = 'ABCDEF'.slice(0, n);
        for (let i = 0; i < n; i++) {
          const A = V[L[i]], B = V[L[(i + 1) % n]];
          const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
          /* その辺のまん中にいちばん近い矢印 */
          const ar = arrows.slice().sort((p, r) => Math.hypot(p[0][0] - mx, p[0][1] - my) - Math.hypot(r[0][0] - mx, r[0][1] - my))[0];
          const cx = (ar[1][0] + ar[2][0]) / 2, cy = (ar[1][1] + ar[2][1]) / 2;     /* 三角の底辺のまん中 */
          const dot = (ar[0][0] - cx) * (B.x - A.x) + (ar[0][1] - cy) * (B.y - A.y);
          if (!(dot > 0)) throw new Error('arrow ' + L[i] + '→' + L[(i + 1) % n] + ' points backward');
        }
        const X = L.indexOf(q.plainQ.match(/Pが頂点([A-F])にある/)[1]);
        const diff = /反対の向き/.test(q.plainQ);
        return F(dice((a, b) => (diff ? (((a - b) % n) + n) % n : (a + b) % n) === X), 36);
      },
      'あたりやすい箱': (q) => {
        const m = q.plainQ.match(/箱Aは(\d+)本中あたり(\d+)本、箱Bは(\d+)本中あたり(\d+)本/);
        const c = +m[2] * +m[3] - +m[4] * +m[1];
        return c > 0 ? '箱Aのほうがあたりやすい' : c < 0 ? '箱Bのほうがあたりやすい' : '箱Aと箱Bのあたりやすさは同じ';
      }
    };
    for (let i = 0; i < 400; i++) {
      const seed = (i * 2246822519 + 31337) >>> 0 || 1;
      for (const key of Object.keys(window.GENS)) {
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' ' + q.tag;
        if (!solve[q.tag]) continue;
        let want;
        try { want = solve[q.tag](q); } catch (e) { errs.push(at + ': parse error ' + e.message + ' / ' + q.plainQ); continue; }
        cnt[q.tag] = (cnt[q.tag] || 0) + 1;
        if (want !== q.ansText) errs.push(at + ': ' + q.ansText + ' != ' + want + ' / ' + q.plainQ);
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, cnt };
  });
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 検算した種類（「確率の正しい説明」だけは文の正しさなので計算では決まらない） */
  expect(Object.keys(res.cnt).length).toBe(31);
  Object.keys(res.cnt).forEach(k => expect(res.cnt[k], k).toBeGreaterThanOrEqual(12));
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

test('図と解き方の表の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(() => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:340px';
    document.body.appendChild(host);
    const errs = [], laps = [];
    let checked = 0, figs = 0;
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 150; i++) {
        const seed = (i * 2246822519 + 7) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        /* 問題の図と、解き方の中の表（2つのさいころ） */
        const svgs = (q.fig || '') + (String(q.expl).match(/<svg[\s\S]*?<\/svg>/g) || []).join('');
        if (!svgs) continue;
        host.innerHTML = svgs;
        host.querySelectorAll('svg').forEach(svg => {
          figs++;
          svg.style.width = '300px'; svg.style.display = 'block';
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
        });
      }
    }
    host.remove();
    return { errs: errs.slice(0, 15), total: errs.length, checked, figs, laps: laps.slice(0, 30), lapTotal: laps.length };
  });
  expect(out.figs).toBeGreaterThan(300);
  expect(out.checked).toBeGreaterThan(10000);
  expect(out.errs, out.errs.join('\n')).toEqual([]);
  expect(out.laps, out.lapTotal + ' overlaps\n' + out.laps.join('\n')).toEqual([]);
});

test('中学用の「正解」はんこが結線され、次の問題で消える', async ({ page }) => {
  await page.goto(URL);
  const wired = await page.evaluate(() => ({
    jh: !!window.__divpCorrectJHLoaded,
    kirakira: typeof window.DivpKirakira === 'function',
  }));
  expect(wired).toEqual({ jh: true, kirakira: false });
  await page.click('.m-card[data-mode="kihon"]');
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
      const ci = await page.evaluate(() => window.cur.correct);
      const pick = i === 3 ? (ci + 1) % 4 : ci;
      await page.click('.optBtn[data-idx="' + pick + '"]');
      await page.click('#checkBtn');
      await expect(page.locator('#feedback')).toHaveClass(/show/);
      await expect(page.locator('.optBtn[data-divp-mark="' + (i === 3 ? 'answer' : 'correct') + '"]')).toHaveCount(1);
      await page.click('#nextBtn');
    }
    if (mode !== 'mix') await expect(page.locator('#qTag')).toBeVisible();
    else await expect(page.locator('#qTag')).toBeHidden();
    await page.click('#homeBtn');
  }
  /* ローカルの静的サーバーでは学習記録の API が無いので、その通信エラーだけはのぞく */
  expect(errors.filter(e => !/Failed to load resource|404|api\//.test(e))).toEqual([]);
});

test('分数の選択肢がボタンの中でくずれない（span 1つに包み、分子が分母の上にある）', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="saikoro"]');
  await page.evaluate(() => { for (let i = 0; i < 200 && !/^F\(/.test(window.cur.ansText); i++) window.newQuestion(); });
  const kids = await page.locator('.optBtn').evaluateAll(els => els.map(e => e.children.length));
  expect(kids).toEqual([1, 1, 1, 1]);
  const fr = await page.locator('.optBtn .fr').evaluateAll(els => els.map(e => {
    const [n, d] = e.children;
    const a = n.getBoundingClientRect(), b = d.getBoundingClientRect();
    return { above: a.bottom <= b.top + 1, centered: Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2) < 2 };
  }));
  expect(fr).toHaveLength(4);
  fr.forEach(f => expect(f).toEqual({ above: true, centered: true }));
  /* 場合の数の単位（通り）も1つの span の中 */
  await page.click('#homeBtn');
  await page.click('.m-card[data-mode="jukeizu"]');
  await page.evaluate(() => { for (let i = 0; i < 200 && !/通り$/.test(window.cur.ansText); i++) window.newQuestion(); });
  await expect(page.locator('.optBtn .u').first()).toBeVisible();
  expect(await page.locator('.optBtn').evaluateAll(els => els.map(e => e.children.length))).toEqual([1, 1, 1, 1]);
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="riyou"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== '点の移動'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(shown.fig).toContain('<svg');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('riyou');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_choices).toBeNull();          /* 確率で答える問題は選択肢を送らない */
  expect(p.correct_answer).toMatch(/^F\(\d+\/\d+\)$/);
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

test('文で答える問題は 選択肢（question_choices）も記録に送る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="riyou"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== 'どちらが有利か'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('riyou');
  expect(p.question_choices).toEqual(shown.map(v => ({ t: 'tex', v })));
  expect(p.question_figure).toBeNull();
  expect(p.correct_answer).toBe(shown[ci]);
  expect(p.wrong_answer).toBe(shown[(ci + 1) % 4]);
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
