/* 正負の数マスター（math_js1_seihunokazu）の回帰テスト
   ・6種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず（数は値で比べる）、正解が ansText と一致する
       - 数の答えは生成時の答え(chk.ans)・解説の最後の太字と一致する
       - かならず入れるひっかけ（符号ちがいなど）が選択肢にある
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る。図の無い種類は決まっている
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」、
         問題文の組み立て用の「@」が残っていない
   ・問題文・図・表だけから答えを計算しなおすと、正解と一致する（ほとんどの種類）
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。文で答える問題は選択肢（question_choices）も送る
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                           */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js1_seihunokazu.html';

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

const KEYS = ['hyouji', 'suuchokusen', 'daishou', 'soinsuu', 'hanni', 'riyou'];
/* 図のある種類（数直線の目もりを読む・点を選ぶ、基準との差の表）。ほかは問題文だけで解ける */
const FIG_TAGS_Q = ['数直線の点が表す数', '数を表す点を選ぶ',
  '表からもとの値', '基準との差から平均', 'いちばん大きい値と小さい値の差', '前の日との比較', '基準をかえて表す'];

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
    const errs = [], kinds = {};
    let total = 0;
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
        if (len !== 4) errs.push(at + ': options ' + len);
        const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key);
        if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
        if (new Set(keys).size !== len) errs.push(at + ': duplicate key (same value) ' + plains.join('/'));
        if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + o.plain);
          if (/NaN|undefined|Infinity/.test(o.html + o.plain)) errs.push(at + ': NaN option');
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        const c = q.chk || {};
        if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
        /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f）・組み立て用の「@」 */
        const rec = q.plainQ + q.ansText + plains.join('');
        if (/[{}\\^_<@]/.test(rec)) errs.push(at + ': TeX char, < or @ in plain ' + rec);
        if (/[{}\\^_@]/.test(text(q.qHtml))) errs.push(at + ': @ or TeX char in question ' + q.qHtml);
        /* 分数は F(分子/分母) の形だけ（スラッシュ直書きは除算と区別できない） */
        if (/\//.test(rec.replace(/F\(\d+\/\d+\)/g, ''))) errs.push(at + ': bare slash ' + rec);
        if (c.key) {
          if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
        } else if (typeof c.ans === 'string') {
          if (c.corOk === false) errs.push(at + ': answer not ok ' + c.ans + q.u);
          if (q.ansText !== c.ans + q.u) errs.push(at + ': ans ' + q.ansText + ' != ' + c.ans + q.u);
          const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
          if (!b.length) errs.push(at + ': no bold answer');
          else if (b[b.length - 1].replace(/^<b>|<\/b>$/g, '') !== c.ansH) errs.push(at + ': expl ' + b[b.length - 1] + ' != ' + c.ansH);
          (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/')); });
        } else errs.push(at + ': no chk');
        if (!q.fig) {
          if (figTags.indexOf(q.tag) >= 0) errs.push(at + ': no figure ' + q.tag);
        } else {
          if (figTags.indexOf(q.tag) < 0) errs.push(at + ': unexpected figure ' + q.tag);
          const bad = figBad(q.fig);
          if (bad) errs.push(at + ': FIGURE ' + bad);
        }
        /* 文で答える問題の選択肢は question_choices として送る（300バイト・生の「<」なし） */
        if (q.printOpts) plains.forEach(p => { if (p.indexOf('<') >= 0 || bytes(p) > 300) errs.push(at + ': choice ' + p); });
        ['qHtml', 'plainQ', 'expl', 'fig', 'tag', 'label'].forEach(f => {
          if (/NaN|undefined|Infinity|\[object/.test(String(q[f]))) errs.push(at + ': NaN in ' + f);
        });
        /* 種方式：同じ種からまったく同じ問題 */
        window.rngSeed(seed);
        const q2 = window.GENS[key]();
        if (q2.fig !== q.fig || q2.ansText !== q.ansText || q2.plainQ !== q.plainQ ||
            q2.options.map(o => o.plain).join('|') !== plains.join('|') || q2.correct !== q.correct)
          errs.push(at + ': not reproducible from the same seed');
      }
    }
    const tagCount = {};
    Object.keys(kinds).forEach(k => { tagCount[k] = Object.keys(kinds[k]).length; });
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount, count: total };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600, figTags: FIG_TAGS_Q });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ hyouji: 5, suuchokusen: 5, daishou: 8, soinsuu: 5, hanni: 4, riyou: 5 });
});

test('問題文・図・表だけから答えを計算しなおすと、正解と一致する', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [], cnt = {};
    const EPS = 1e-9;
    /* 記録用の文字の数（+5 / −3 / 2.5 / −F(7/2)）→ 値 */
    function num(s) {
      s = String(s).trim().replace(/[個点人mkg℃円時間cm]+$/, '');
      const m = s.match(/^([+−-]?)(?:F\((\d+)\/(\d+)\)|(\d+(?:\.\d+)?))$/);
      if (!m) return NaN;
      const v = m[2] ? (+m[2]) / (+m[3]) : +m[4];
      return m[1] === '−' || m[1] === '-' ? -v : v;
    }
    const NUM = '([+−]?(?:F\\(\\d+\\/\\d+\\)|\\d+(?:\\.\\d+)?))';
    const parse = (fig) => { const d = document.createElement('div'); d.innerHTML = fig; return d; };
    function isPrime(n) { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }
    function gcd(a, b) { while (b) { [a, b] = [b, a % b]; } return a; }
    const isSq = (n) => Number.isInteger(Math.sqrt(n));
    const fmtI = (i) => (i > 0 ? '+' + i : i < 0 ? '−' + (-i) : '0');
    /* 「絶対値が○以下の（正の/負の）整数」などの条件 → 整数 i があてはまるか */
    function intRule(s) {
      let m;
      if ((m = s.match(new RegExp('^絶対値が' + NUM + '(以下の|未満の|より小さい|以上の)(正の|負の)?整数')))) {
        const x = num(m[1]), op = m[2], side = m[3];
        return (i) => {
          const a = Math.abs(i);
          const inAbs = op === '以下の' ? a <= x : op === '以上の' ? a >= x : a < x;
          return inAbs && (side === '正の' ? i > 0 : side === '負の' ? i < 0 : true);
        };
      }
      if ((m = s.match(new RegExp('^' + NUM + 'より大きく、' + NUM + 'より小さい整数')))) return (i) => i > num(m[1]) && i < num(m[2]);
      m = s.match(new RegExp('^' + NUM + 'より大きい負の整数'));
      return (i) => i > num(m[1]) && i < 0;
    }
    /* 表（tableFig）を行ごとに読む */
    function rows(fig) {
      const T = [...parse(fig).querySelectorAll('text')];
      const by = {};
      T.forEach(e => { const y = e.getAttribute('y'); (by[y] = by[y] || []).push({ x: +e.getAttribute('x'), s: e.textContent }); });
      return Object.keys(by).map(Number).sort((a, b) => a - b).map(y => by[y].sort((a, b) => a.x - b.x).map(c => c.s));
    }
    /* 数直線を読む：目もりの数字（y=21）から x → 値、朱の丸と名前 */
    function line(fig) {
      const d = parse(fig);
      const labs = [...d.querySelectorAll('text')].filter(e => e.getAttribute('y') === '21')
        .map(e => ({ x: +e.getAttribute('x'), v: num(e.textContent) }));
      const names = [...d.querySelectorAll('text[fill="#C73E2E"]')].map(e => ({ x: +e.getAttribute('x'), nm: e.textContent }));
      const dots = [...d.querySelectorAll('circle[fill="#C73E2E"]')].map(e => +e.getAttribute('cx'));
      const a = labs[0], b = labs[labs.length - 1];
      const val = (x) => a.v + (x - a.x) * (b.v - a.v) / (b.x - a.x);
      return { names, dots, val };
    }
    const solve = {
      '数直線の点が表す数': (q) => {
        const nm = q.plainQ.match(/点(.)が表す数/)[1];
        const L = line(q.fig), p = L.names.find(e => e.nm === nm);
        if (!L.dots.some(x => Math.abs(x - p.x) < 0.01)) return 'no dot under ' + nm;
        return L.val(p.x);
      },
      '数を表す点を選ぶ': (q) => {
        const v = num(q.plainQ.match(new RegExp('^' + NUM + 'を表す点'))[1]);
        const L = line(q.fig);
        const hit = L.names.filter(e => Math.abs(L.val(e.x) - v) < EPS);
        return hit.length === 1 ? '点' + hit[0].nm : 'points at v: ' + hit.length;
      },
      '〜より大きい数・小さい数': (q) => {
        const m = q.plainQ.match(new RegExp('^' + NUM + 'より' + NUM + '(大きい|小さい)数'));
        return num(m[1]) + (m[3] === '大きい' ? 1 : -1) * num(m[2]);
      },
      'ちょうど真ん中の数': (q) => {
        const m = q.plainQ.match(new RegExp(NUM + 'と' + NUM + 'のちょうど真ん中'));
        return (num(m[1]) + num(m[2])) / 2;
      },
      'あてはまる整数の個数': (q) => {
        const ok = intRule(q.plainQ);
        let c = 0; for (let i = -30; i <= 30; i++) if (ok(i)) c++;
        return c;
      },
      /* 整数のならび（記録の文字）。以上はかぎりなく続くので 0 に近い2つずつ＋「…」 */
      'あてはまる整数を選ぶ': (q) => {
        const ok = intRule(q.plainQ), L = [];
        for (let i = -30; i <= 30; i++) if (ok(i)) L.push(i);
        if (/以上の整数/.test(q.plainQ)) {
          const neg = L.filter(i => i < 0).slice(-2), pos = L.filter(i => i > 0).slice(0, 2);
          return '…、' + neg.concat(pos).map(fmtI).join('、') + '、…';
        }
        if (/大きい順/.test(q.plainQ)) L.reverse();
        return L.map(fmtI).join('、');
      },
      '数の絶対値': (q) => Math.abs(num(q.plainQ.match(new RegExp('^' + NUM + 'の絶対値'))[1])),
      '絶対値の順にならべる': (q) => {
        const T = q.plainQ.split('　')[1].split('、'), desc = /大きい順/.test(q.plainQ);
        return T.slice().sort((a, b) => desc ? Math.abs(num(b)) - Math.abs(num(a)) : Math.abs(num(a)) - Math.abs(num(b))).join('、');
      },
      '絶対値の大小': (q) => {
        const L = q.plainQ.split('　')[1].split('、').map(num);
        const big = /大きい/.test(q.plainQ);
        return L.reduce((a, b) => (big ? (Math.abs(b) > Math.abs(a) ? b : a) : (Math.abs(b) < Math.abs(a) ? b : a)));
      },
      'いちばん大きい数・小さい数': (q) => {
        const L = q.plainQ.split('　')[1].split('、').map(num);
        return /小さい数/.test(q.plainQ) ? Math.min(...L) : Math.max(...L);
      },
      '逆数': (q) => 1 / num(q.plainQ.match(new RegExp('^' + NUM + 'の逆数'))[1]),
      '何の2乗か': (q) => Math.sqrt(+q.plainQ.match(/^(\d+)は/)[1]),
      'ある数の2乗にする': (q) => {
        const N = +q.plainQ.match(/^(\d+)/)[1], mul = /をかけて/.test(q.plainQ);
        for (let k = 1; k <= N; k++) {
          if (!mul && N % k) continue;
          const v = mul ? N * k : N / k;
          if (k > 1 && isSq(v)) return /何の2乗/.test(q.plainQ) ? Math.sqrt(v) : k;
        }
        return 'none';
      },
      '最大公約数と最小公倍数': (q) => {
        const m = q.plainQ.match(/^(\d+)と(\d+)の(最大公約数|最小公倍数)/), a = +m[1], b = +m[2], g = gcd(a, b);
        return m[3] === '最大公約数' ? g : a * b / g;
      },
      '素数を見分ける': (q) => {
        const L = q.plainQ.split('　')[1].split('、').map(Number);
        const want = /素数でないもの/.test(q.plainQ) ? L.filter(x => !isPrime(x)) : L.filter(isPrime);
        return want.length === 1 ? want[0] : 'answers: ' + want.join(',');
      },
      '基準との差で表す': (q) => {
        const m = q.plainQ.match(/^[^0-9]*(\d+)(cm|点|℃|kg|人)を基準.*が(\d+)(cm|点|℃|kg|人)のとき/);
        return +m[3] - +m[1];
      },
      '基準との差からもとの値': (q) => {
        const m = q.plainQ.match(new RegExp('^[^0-9]*(\\d+)(?:cm|点|℃|kg|人)を基準.*は' + NUM + '(?:cm|点|℃|kg|人)と表され'));
        return +m[1] + num(m[2]);
      },
      '反対の性質を正負の数で': (q) => {
        /* 「〜を+5kmと表すとき、（反対の向き）3km…」→ 符号が反対で、大きさは2つ目の数 */
        const m = q.plainQ.match(new RegExp('を' + NUM + '[^、]*と表すとき、[^0-9]*(\\d+)'));
        return -Math.sign(num(m[1])) * +m[2];
      }
    };
    /* 表の問題（基準との差・前の日との差） */
    function riyou(q) {
      const R = rows(q.fig), head = R[0].slice(1), d = R[1].slice(1).map(num);
      const B = (q.plainQ.match(/(\d+)(?:点|m|個|人)を基準/) || [])[1];
      const who = (s) => head.indexOf(s);
      switch (q.tag) {
        case '表からもとの値': { const w = q.plainQ.match(/。(.)(?:さん|曜日)/)[1]; return +B + d[who(w)]; }
        case '基準との差から平均': return +B + d.reduce((a, b) => a + b, 0) / d.length;
        case 'いちばん大きい値と小さい値の差': return Math.max(...d) - Math.min(...d);
        case '前の日との比較': {
          const M = +q.plainQ.match(/月曜日は(\d+)/)[1], w = q.plainQ.match(/。(.)曜日(?:の利用者数|に売れた)/)[1];
          let s = M; for (let i = 0; i <= who(w); i++) s += d[i]; return s;
        }
        case '基準をかえて表す': {
          const m = q.plainQ.match(/(.)(?:さん|曜日)の(?:点数|記録|個数|利用者数)を基準にすると、(.)(?:さん|曜日)/);
          return d[who(m[2])] - d[who(m[1])];
        }
      }
      return 'unknown';
    }
    for (let i = 0; i < 300; i++) {
      const seed = (i * 2246822519 + 31337) >>> 0 || 1;
      for (const key of Object.keys(window.GENS)) {
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' ' + q.tag;
        let want;
        try {
          if (key === 'riyou') want = riyou(q);
          else if (solve[q.tag]) want = solve[q.tag](q);
          else if (q.tag === '素因数分解する') {
            /* 正解は「素数だけの積で値が N」。まちがいの選択肢はどれもそうではない */
            const N = +q.plainQ.match(/^(\d+)を/)[1];
            const SUP = { '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7 };
            const okF = (s) => {
              let v = 1, prime = true;
              s.split('×').forEach(t => { const m = t.match(/^(\d+)([²³⁴⁵⁶⁷]?)$/); const b = +m[1]; if (!isPrime(b)) prime = false; v *= Math.pow(b, m[2] ? SUP[m[2]] : 1); });
              return prime && v === N;
            };
            const good = q.options.map(o => okF(o.plain));
            want = good.filter(Boolean).length === 1 && good[q.correct] ? q.ansText : 'factor ' + good.join(',');
          } else if (q.tag === '不等号で表す') {
            const asc = (s) => { const v = s.split('＜').map(num); return v.every((x, k) => !k || v[k - 1] < x); };
            const good = q.options.map(o => asc(o.plain));
            want = good.filter(Boolean).length === 1 && good[q.correct] ? q.ansText : 'ineq ' + good.join(',');
          } else continue;
        } catch (e) { errs.push(at + ': parse error ' + e.message + ' / ' + q.plainQ); continue; }
        cnt[q.tag] = (cnt[q.tag] || 0) + 1;
        if (typeof want === 'string') { if (want !== q.ansText) errs.push(at + ': ' + q.ansText + ' != ' + want + ' / ' + q.plainQ); }
        else if (!(Math.abs(num(q.ansText) - want) < 1e-9)) errs.push(at + ': ' + q.ansText + ' != ' + want + ' / ' + q.plainQ);
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, cnt };
  });
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 検算した種類（文で答える問題のうち、計算で決まらないものはのぞく） */
  expect(Object.keys(res.cnt).sort()).toEqual([
    '〜より大きい数・小さい数', 'あてはまる整数の個数', 'ある数の2乗にする', 'いちばん大きい数・小さい数',
    'いちばん大きい値と小さい値の差', 'ちょうど真ん中の数', '何の2乗か', '前の日との比較', '反対の性質を正負の数で',
    '基準との差からもとの値', '基準との差から平均', '基準との差で表す', '基準をかえて表す', '数を表す点を選ぶ',
    '数直線の点が表す数', '最大公約数と最小公倍数', '不等号で表す', '素因数分解する', '素数を見分ける',
    '絶対値の大小', '表からもとの値', '逆数',
    '数の絶対値', '絶対値の順にならべる', 'あてはまる整数を選ぶ'].sort());
  Object.keys(res.cnt).forEach(k => expect(res.cnt[k], k).toBeGreaterThanOrEqual(15));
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
    let checked = 0;
    for (const key of ['suuchokusen', 'riyou']) {
      for (let i = 0; i < 300; i++) {
        const seed = (i * 2246822519 + 7) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        if (!q.fig) continue;
        host.innerHTML = q.fig;
        const svg = host.querySelector('svg');
        svg.style.width = '340px';
        const R = svg.getBoundingClientRect();
        const boxes = [];
        host.querySelectorAll('text').forEach(t => {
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
          const small = Math.min(A.width * A.height, B.width * B.height);
          if (w * h > small * 0.2) laps.push(key + ' seed=' + seed + ' "' + boxes[a].s + '" × "' + boxes[b].s + '"');
        }
      }
    }
    host.remove();
    return { errs: errs.slice(0, 15), total: errs.length, checked, laps: laps.slice(0, 30), lapTotal: laps.length };
  });
  expect(out.checked).toBeGreaterThan(3000);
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
  await page.click('.m-card[data-mode="daishou"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの7枚と計算マスターへのリンク、ランダムがぜんぶの種類を出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card[data-mode]').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...KEYS, 'mix']);
  await expect(page.locator('a.m-card.link')).toHaveAttribute('href', '/learning/math/math_js1_seihukeisanmaster.html');
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...KEYS].sort());
  /* 印刷も全モードぶん */
  const pk = await page.evaluate(() => Object.keys(window.PRINT_KEYS));
  expect(pk.sort()).toEqual([...KEYS, 'mix'].sort());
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

test('選択肢の分数・指数がボタンの中でくずれない（span 1つに包む）', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="soinsuu"]');
  /* 素因数分解（指数のある選択肢）が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 200 && window.cur.tag !== '素因数分解する'; i++) window.newQuestion(); });
  const kids = await page.locator('.optBtn').evaluateAll(els => els.map(e => e.children.length));
  expect(kids).toEqual([1, 1, 1, 1]);
  await expect(page.locator('.optBtn sup').first()).toBeVisible();
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="riyou"]');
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
  expect(p.question_choices).toBeNull();          /* 数で答える問題は選択肢を送らない */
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
  await page.click('.m-card[data-mode="hanni"]');
  /* 分数をふくむ文の選択肢（自然数・整数・負の数）が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== '自然数・整数・負の数'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('hanni');
  expect(p.question_choices).toEqual(shown.map(v => ({ t: 'tex', v })));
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
      for (let t = 0; t < 40; t++) {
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

test('印刷のア〜エで、負の分数の「−」が分数より左にある（ぶら下げの字下げが分数の中に効かない）', async ({ page }) => {
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    let checked = 0; const bad = [];
    for (let t = 0; t < 60 && checked < 20; t++) {
      document.getElementById('printArea').innerHTML = window.buildPrint('daishou');
      document.querySelectorAll('#printArea .sit .fr').forEach((fr) => {
        const prev = fr.previousSibling;
        if (!prev || prev.nodeType !== 3 || !/−$/.test(prev.textContent)) return;
        /* 「−」の文字の右はしと、分数の左はし */
        const r = document.createRange(); const L = prev.textContent.length;
        r.setStart(prev, L - 1); r.setEnd(prev, L);
        const minusRight = r.getBoundingClientRect().right;
        /* 箱ではなく分子の数字そのもの（字下げは箱の中の文字を動かす） */
        const r2 = document.createRange(); r2.selectNodeContents(fr.firstElementChild);
        const digits = r2.getBoundingClientRect();
        checked++;
        if (!(digits.left >= minusRight - 1)) bad.push(fr.closest('.sit').textContent + ' minus=' + minusRight + ' frac=' + digits.left);
      });
    }
    return { checked, bad: bad.slice(0, 5) };
  });
  expect(res.checked).toBeGreaterThan(5);
  expect(res.bad, res.bad.join('\n')).toEqual([]);
});
