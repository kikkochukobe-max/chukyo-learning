/* 関数y=ax²マスター（math_js3_nijikansu）の回帰テスト
   ・7種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず、正解が作るときにねらった選択肢（chk.key）と一致する
       - かならず入れるひっかけ（2乗し忘れ・両はしだけを代入 など）が選択肢にある
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る。図の無い種類は決まっている
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」が無い
   ・問題文（question_text）だけから答えを計算しなおすと、正解と一致する
     （変化の割合・増加量・変域・直線の式・面積・交点・y の値・追いつく時刻 など）
   ・図から読みとると答えになる（グラフから式を読む：点 P の座標／グラフを選ぶ：記号の近くの放物線）
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。選択肢が問題の中身の問題は選択肢（question_choices）も送る
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・体験「グラフを動かしてみよう」が動き、学習記録は送らない
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる

   ⚠ 検査の中身は page.evaluate に渡す「名前つきの関数」にしてある（関数の外の変数を使わない）。
     node の無い環境でも、このファイルをそのままブラウザに読ませて同じ関数を呼べる。 */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js3_nijikansu.html';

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

const KEYS = ['shiki', 'graph', 'heniki', 'henka', 'chokusen', 'riyou', 'oyou'];
/* 図の無い種類（問題文だけで解ける）。表・グラフ・放物線と直線の見取り図・長方形がある種類だけ図を持つ */
const NO_FIG_TAGS = ['2乗に比例するもの', '比例定数を求める', '式を求める', 'x が n 倍のときの y', 'y の値を求める', 'x の値を求める',
  'x 軸について対称なグラフ', 'グラフの特徴', '開き方をくらべる',
  'y の変域から a を求める', 'x の変域が 0 をふくまない', 'x の変域を求める', 'x の変域が 0 をふくむ',
  '変化の割合から a を求める', '変化の割合を求める', '一次関数と同じ変化の割合', '平均の速さ', 'y の増加量',
  '落下・転がる運動', 'ボールが追いつく', '制動距離',
  '変域が一致する'];

/* ---------- ここから下の関数はブラウザの中で動く（page.evaluate） ---------- */

function checkGens({ tags, attrs, n, noFig }) {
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
  const errs = [], kinds = {};
  let total = 0;
  for (const key of Object.keys(window.GENS)) {
    kinds[key] = {};
    for (let i = 0; i < n; i++) {
      const seed = (i * 2654435761 + 12345) >>> 0 || 1;
      window.rngSeed(seed);
      const q = window.GENS[key]();
      const at = key + ' seed=' + seed + ' ' + (q && q.tag);
      if (!q) { errs.push(at + ': null'); continue; }
      total++;
      kinds[key][q.tag] = 1;
      if (q.key !== key) errs.push(at + ': question_key ' + q.key);
      const len = q.options.length;
      if (len !== 4) errs.push(at + ': options ' + len);
      const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key), htmls = q.options.map(o => o.html);
      if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
      if (new Set(keys).size !== len) errs.push(at + ': duplicate key (same value) ' + plains.join('/'));
      if (new Set(htmls).size !== len) errs.push(at + ': duplicate html ' + plains.join('/'));
      if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
      q.options.forEach(o => {
        if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
        if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + o.plain);
        if (/NaN|undefined|Infinity/.test(o.html + o.plain)) errs.push(at + ': NaN option');
      });
      if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
      const c = q.chk || {};
      if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
      if (c.corOk === false) errs.push(at + ': 正解が選択肢の条件に合わない ' + q.ansText);
      (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/')); });
      if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
      /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f） */
      const rec = q.plainQ + q.ansText + plains.join('');
      if (/[{}\\^_<@]/.test(rec)) errs.push(at + ': TeX char, < or @ in plain ' + rec);
      if (!q.fig) {
        if (noFig.indexOf(q.tag) < 0) errs.push(at + ': no figure ' + q.tag);
      } else {
        if (noFig.indexOf(q.tag) >= 0) errs.push(at + ': unexpected figure ' + q.tag);
        const bad = figBad(q.fig);
        if (bad) errs.push(at + ': FIGURE ' + bad);
      }
      /* 選択肢が問題の中身の問題は選択肢も question_choices として送る（300バイト・生の「<」なし） */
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
}

/* 問題文（question_text）だけを読んで、分数のまま計算しなおす */
function recompute() {
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; };
  const R = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
  const add = (a, b) => R(a.n * b.d + b.n * a.d, a.d * b.d);
  const sub = (a, b) => R(a.n * b.d - b.n * a.d, a.d * b.d);
  const mul = (a, b) => R(a.n * b.n, a.d * b.d);
  const div = (a, b) => R(a.n * b.d, a.d * b.n);
  const neg = (a) => R(-a.n, a.d);
  const abs = (a) => R(Math.abs(a.n), a.d);
  const lt = (a, b) => a.n * b.d < b.n * a.d;
  const eq = (a, b) => a.n === b.n && a.d === b.d;
  const sq = (a) => mul(a, a);
  /* 記録の書式：分数は F(分子/分母)、負の符号は外（-F(3/2)） */
  const N = '-?(?:F\\(\\d+/\\d+\\)|\\d+)';
  const num = (s) => {
    const m = s.match(/^(-?)(?:F\((\d+)\/(\d+)\)|(\d+))$/);
    if (!m) throw new Error('num ' + s);
    const r = m[4] != null ? R(+m[4]) : R(+m[2], +m[3]);
    return m[1] ? neg(r) : r;
  };
  const str = (r) => (r.d === 1 ? String(r.n) : (r.n < 0 ? '-' : '') + 'F(' + Math.abs(r.n) + '/' + r.d + ')');
  /* y=ax² の a */
  const coef2 = (s) => {
    const m = s.match(/^y=(-?)(F\(\d+\/\d+\)|\d+)?x²$/);
    if (!m) throw new Error('eq2 ' + s);
    const r = m[2] ? num(m[2]) : R(1);
    return m[1] ? neg(r) : r;
  };
  /* y=mx+n の m, n */
  const lin = (s) => {
    const m = s.match(/^y=(-?)(F\(\d+\/\d+\)|\d+)?x(?:([+-])(F\(\d+\/\d+\)|\d+))?$/);
    if (!m) throw new Error('lin ' + s);
    let k = m[2] ? num(m[2]) : R(1);
    if (m[1]) k = neg(k);
    let c = m[4] ? num(m[4]) : R(0);
    if (m[3] === '-') c = neg(c);
    return { m: k, n: c };
  };
  const errs = [], cnt = {};
  const rules = [
    { tag: '変化の割合を求める',
      re: new RegExp('^関数(y=.+?x²)で、xの値が(' + N + ')から(' + N + ')まで増加するときの変化の割合を求めよ。$'),
      f: (m) => str(mul(coef2(m[1]), add(num(m[2]), num(m[3])))) },
    { tag: 'y の増加量',
      re: new RegExp('^関数(y=.+?x²)で、xの値が(' + N + ')から(' + N + ')まで増加するときのyの増加量を求めよ。$'),
      f: (m) => str(mul(coef2(m[1]), sub(sq(num(m[3])), sq(num(m[2]))))) },
    { tag: '変化の割合から a を求める',
      re: new RegExp('^関数y=ax²で、xの値が(' + N + ')から(' + N + ')まで増加するときの変化の割合が(' + N + ')である。aの値を求めよ。$'),
      f: (m) => str(div(num(m[3]), add(num(m[1]), num(m[2])))) },
    { tag: '一次関数と同じ変化の割合',
      re: new RegExp('^関数y=ax²で、xが(' + N + ')から(' + N + ')まで増加するときの変化の割合は、一次関数(y=.+?)の変化の割合と等しい。aの値を求めよ。$'),
      f: (m) => str(div(lin(m[3]).m, add(num(m[1]), num(m[2])))) },
    { tag: ['x の変域が 0 をふくまない', 'x の変域が 0 をふくむ'],
      re: new RegExp('^関数(y=.+?x²)で、xの変域が(' + N + ')≦x≦(' + N + ')のときのyの変域を求めよ。$'),
      f: (m) => {
        const a = coef2(m[1]), p = num(m[2]), q = num(m[3]);
        const ys = [mul(a, sq(p)), mul(a, sq(q))];
        if (lt(p, R(0)) && lt(R(0), q)) ys.push(R(0));
        ys.sort((u, v) => (lt(u, v) ? -1 : lt(v, u) ? 1 : 0));
        return str(ys[0]) + '≦y≦' + str(ys[ys.length - 1]);
      } },
    { tag: 'y の変域から a を求める',
      re: new RegExp('^関数y=ax²で、xの変域が(' + N + ')≦x≦(' + N + ')のとき、yの変域は(' + N + ')≦y≦(' + N + ')である。aの値を求めよ。$'),
      f: (m) => {
        const p = num(m[1]), q = num(m[2]), lo = num(m[3]), hi = num(m[4]);
        const far = lt(sq(p), sq(q)) ? sq(q) : sq(p);
        return str(div(lo.n !== 0 ? lo : hi, far));
      } },
    { tag: 'x の変域を求める',
      re: new RegExp('^関数(y=.+?x²)で、xの変域が(' + N + '|a)≦x≦(' + N + '|a)のとき、yの変域は(' + N + ')≦y≦(' + N + ')である。aの値を求めよ。$'),
      f: (m) => {
        /* 0 をふくむ変域で、y のはし（0 でないほう）は a のほうのはしで決まる。a が右なら正、左なら負 */
        const k = coef2(m[1]), right = m[3] === 'a', given = num(right ? m[2] : m[3]);
        const lo = num(m[4]), hi = num(m[5]);
        const y = lo.n !== 0 ? lo : hi, a2 = div(y, k);
        const r = Math.round(Math.sqrt(a2.n / a2.d));
        if (r * r * a2.d !== a2.n) throw new Error('a² が平方数でない ' + str(a2));
        if (!(r > Math.abs(given.n / given.d))) throw new Error('もう一方のはしのほうが遠い');
        return String(right ? r : -r);
      } },
    { tag: 'y の値を求める',
      re: new RegExp('^yはxの2乗に比例し、x=(' + N + ')のときy=(' + N + ')である。x=(' + N + ')のときのyの値を求めよ。$'),
      f: (m) => str(mul(div(num(m[2]), sq(num(m[1]))), sq(num(m[3])))) },
    { tag: 'y の値を求める',
      re: new RegExp('^関数(y=.+?x²)で、x=(' + N + ')のときのyの値を求めよ。$'),
      f: (m) => str(mul(coef2(m[1]), sq(num(m[2])))) },
    { tag: '直線の式',
      re: new RegExp('^放物線(y=.+?x²)上に2点A,Bがあり、x座標はそれぞれ(' + N + '),(' + N + ')である。直線ABの式を求めよ。$'),
      f: (m, q) => {
        const a = coef2(m[1]), s = num(m[2]), t = num(m[3]), L = lin(q.ansText);
        const ok = eq(L.m, mul(a, add(s, t))) && eq(L.n, neg(mul(a, mul(s, t))));
        return ok ? q.ansText : 'm=' + str(mul(a, add(s, t))) + ' n=' + str(neg(mul(a, mul(s, t))));
      } },
    { tag: '三角形の面積',
      re: new RegExp('^放物線(y=.+?x²)上に2点A,Bがあり、x座標はそれぞれ(' + N + '),(' + N + ')である。原点をOとするとき、△AOBの面積を求めよ。$'),
      f: (m) => {
        const a = coef2(m[1]), s = num(m[2]), t = num(m[3]);
        return str(mul(R(1, 2), mul(abs(mul(a, mul(s, t))), abs(sub(t, s)))));
      } },
    { tag: '面積を2等分する直線',
      re: new RegExp('^放物線(y=.+?x²)上に2点A,Bがあり、x座標はそれぞれ(' + N + '),(' + N + ')である。原点Oを通り△AOBの面積を2等分する直線の式を求めよ。$'),
      f: (m, q) => {
        const a = coef2(m[1]), s = num(m[2]), t = num(m[3]);
        const k = div(mul(a, add(sq(s), sq(t))), add(s, t));     /* AB の中点 ÷ その x 座標 */
        const L = lin(q.ansText);
        return eq(L.m, k) && L.n.n === 0 ? q.ansText : 'm=' + str(k);
      } },
    { tag: '面積が等しくなる点',
      re: new RegExp('^放物線(y=.+?x²)上に2点A,Bがあり、x座標はそれぞれ(' + N + '),(' + N + ')である。y軸上の点Pで△APBの面積が△AOBの面積と等しいとき、点Pの座標を求めよ（Pのy座標は正）。$'),
      f: (m) => {
        const a = coef2(m[1]), s = num(m[2]), t = num(m[3]);
        return '(0,' + str(mul(R(2), neg(mul(a, mul(s, t))))) + ')';
      } },
    { tag: '交点の座標',
      re: new RegExp('^放物線(y=.+?x²)と直線(y=.+?)の交点をA,B（Aのx座標は負、Bは正）とする。点([AB])の座標を求めよ。$'),
      f: (m) => {
        const a = coef2(m[1]), L = lin(m[2]);
        /* a x² − m x − n ＝ 0 を解く（答えは整数になるように作ってある） */
        const A = a.n / a.d, B = -L.m.n / L.m.d, C = -L.n.n / L.n.d, D = Math.sqrt(B * B - 4 * A * C);
        const xs = [(-B - D) / (2 * A), (-B + D) / (2 * A)].sort((u, v) => u - v);
        const x = Math.round(m[3] === 'A' ? xs[0] : xs[1]);
        return '(' + x + ',' + str(mul(a, R(x * x))) + ')';
      } },
    { tag: '交点から a を求める',
      re: new RegExp('^放物線y=ax²と直線(y=.+?)が点Aで交わり、点Aのx座標は(' + N + ')である。aの値を求めよ。$'),
      f: (m) => {
        const L = lin(m[1]), x = num(m[2]);
        return str(div(add(mul(L.m, x), L.n), sq(x)));
      } },
    { tag: 'ボールが追いつく',
      re: new RegExp('ym転がり(y=.+?x²)。同時に真横を秒速(\\d+)mの自転車が同じ向きに通過した。ボールが自転車に追いつくのは(何秒後|何m先)か。$'),
      f: (m) => {
        const a = coef2(m[1]), v = R(+m[2]), T = div(v, a);
        return m[3] === '何秒後' ? str(T) + '秒後' : str(mul(v, T)) + 'm';
      } },
    { tag: '平均の速さ',
      re: new RegExp('(y=.+?x²)である。(?:転がりはじめ|落ちはじめ|出発し)(?:て(\\d+)秒後から|てから)(\\d+)秒後までの平均の速さは秒速何mか。$'),
      f: (m) => {
        const a = coef2(m[1]), p = R(m[2] ? +m[2] : 0), q = R(+m[3]);
        return '秒速' + str(mul(a, add(p, q))) + 'm';
      } },
  ];
  for (const key of Object.keys(window.GENS)) {
    for (let i = 0; i < 1500; i++) {
      const seed = (i * 2246822519 + 31) >>> 0 || 1;
      window.rngSeed(seed);
      const q = window.GENS[key]();
      for (const r of rules) {
        if ([].concat(r.tag).indexOf(q.tag) < 0) continue;
        const m = q.plainQ.match(r.re);
        if (!m) continue;
        const tg = [].concat(r.tag)[0];
        cnt[tg] = (cnt[tg] || 0) + 1;
        let want;
        try { want = r.f(m, q); } catch (e) { errs.push(key + ' seed=' + seed + ' ' + q.tag + ': ' + e.message + ' / ' + q.plainQ); break; }
        if (want !== q.ansText) errs.push(key + ' seed=' + seed + ' ' + q.tag + ': ' + q.ansText + ' != ' + want + ' / ' + q.plainQ);
        break;
      }
    }
  }
  /* 読めなかった問題文（書式が変わった）も見張る：対象の種類で1つも数えていなければ失敗 */
  return { errs: errs.slice(0, 20), total: errs.length, cnt };
}

/* 図から読みとる：グラフから式を読む（点 P の座標）・グラフを選ぶ（記号の近くの放物線） */
function readFigures() {
  const errs = [], cnt = { read: 0, pick: 0 };
  const parse = (fig) => { const d = document.createElement('div'); d.innerHTML = fig; return d; };
  /* y=ax² の a（分数のまま）を小数に */
  const aOf = (s) => {
    const m = s.match(/y=(-?)(?:F\((\d+)\/(\d+)\)|(\d+))?x²/);
    const v = m[4] ? +m[4] : m[2] ? m[2] / m[3] : 1;
    return m[1] ? -v : v;
  };
  const aOfAns = (s) => {
    if (/^y=/.test(s)) return aOf(s);
    const m = s.match(/^(-?)(?:F\((\d+)\/(\d+)\)|(\d+))$/);
    const v = m[4] ? +m[4] : m[2] / m[3];
    return m[1] ? -v : v;
  };
  for (let i = 0; i < 3000 && (cnt.read < 200 || cnt.pick < 200); i++) {
    const seed = (i * 2654435761 + 4242) >>> 0 || 1;
    window.rngSeed(seed);
    const q = window.GENS.graph();
    const at = 'seed=' + seed + ' ' + q.tag;
    if (q.tag === 'グラフから式を読む') {
      /* 赤い点 P の位置を、軸の目もりの数（x 軸・y 軸の数字）で読む */
      cnt.read++;
      const d = parse(q.fig);
      const P = d.querySelector('circle[fill="#C73E2E"]');
      const T = [...d.querySelectorAll('text[fill="#8B877C"]')];
      const xs = T.filter(e => e.getAttribute('text-anchor') === 'middle'), ys = T.filter(e => e.getAttribute('text-anchor') === 'end');
      const vx = xs.find(e => Math.abs(+e.getAttribute('x') - +P.getAttribute('cx')) < 0.01);
      const vy = ys.find(e => Math.abs(+e.getAttribute('y') - +P.getAttribute('cy')) < 0.01);
      if (!P || !vx || !vy) { errs.push(at + ': 点 P が目もりの上に無い'); continue; }
      const px = +vx.textContent.replace('−', '-'), py = +vy.textContent.replace('−', '-');
      const a = aOfAns(q.ansText);
      if (Math.abs(py - a * px * px) > 1e-9) errs.push(at + ': P(' + px + ',' + py + ') と答え ' + q.ansText + ' が合わない');
      /* 放物線（青い線）が P を通る：線の点はぜんぶ y＝ax² の上 */
      const pl = d.querySelector('polyline[stroke="#2C5F8A"]');
      const u = Math.abs(+vx.getAttribute('x') / px);
      const pts = pl.getAttribute('points').trim().split(/\s+/).map(s => s.split(',').map(Number));
      if (pts.some(p => Math.abs(-p[1] / u - a * (p[0] / u) * (p[0] / u)) > 0.03)) errs.push(at + ': 放物線が答えの式とちがう');
    } else if (q.tag === 'グラフを選ぶ') {
      /* 正解の記号のいちばん近くにある放物線の a が、たずねている式の a */
      cnt.pick++;
      const d = parse(q.fig), u = 20;
      const curves = [...d.querySelectorAll('polyline[stroke="#33312B"]')].map(pl => {
        const pts = pl.getAttribute('points').trim().split(/\s+/).map(s => s.split(',').map(Number));
        const far = pts[0];
        return { a: (-far[1] / u) / ((far[0] / u) * (far[0] / u)), ends: [pts[0], pts[pts.length - 1]] };
      });
      const labels = [...d.querySelectorAll('text[fill="#2C5F8A"]')].map(e => ({ s: e.textContent, x: +e.getAttribute('x'), y: +e.getAttribute('y') }));
      if (curves.length !== 4 || labels.length !== 4) { errs.push(at + ': 放物線 ' + curves.length + ' 本・記号 ' + labels.length + ' 個'); continue; }
      const nearest = (L) => {
        let best = null, bd = 1e9;
        curves.forEach(c => c.ends.forEach(e => { const dd = Math.hypot(e[0] - L.x, e[1] - L.y); if (dd < bd) { bd = dd; best = c; } }));
        return best;
      };
      /* 記号と放物線が1対1 */
      if (new Set(labels.map(nearest)).size !== 4) errs.push(at + ': 2つの記号が同じ放物線の近くにある');
      const target = aOf(q.plainQ.split('。')[1]);
      const L = labels.find(l => l.s === q.ansText);
      const c = L && nearest(L);
      if (!c || Math.abs(c.a - target) > 0.02) errs.push(at + ': ' + q.ansText + ' の近くの放物線は a=' + (c && c.a.toFixed(3)) + '（たずねているのは ' + target + '）');
    }
  }
  return { errs: errs.slice(0, 20), total: errs.length, cnt };
}

/* 図の文字の位置（実際に描いて測る） */
function measureFigText() {
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:0;top:0;width:300px';
  document.body.appendChild(host);
  const errs = [], laps = [];
  let checked = 0;
  for (const key of Object.keys(window.GENS)) {
    for (let i = 0; i < 200; i++) {
      const seed = (i * 2246822519 + 7) >>> 0 || 1;
      window.rngSeed(seed);
      const q = window.GENS[key]();
      if (!q.fig) continue;
      host.innerHTML = q.fig;
      const svg = host.querySelector('svg');
      svg.style.width = '300px';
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
}

function correctPositions() {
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
}

function printHeights() {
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
}

/* ---------- テスト ---------- */

test('7種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(checkGens, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600, noFig: NO_FIG_TAGS });
  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ shiki: 7, graph: 5, heniki: 4, henka: 5, chokusen: 5, riyou: 5, oyou: 5 });
});

test('問題文だけから計算しなおすと、正解と一致する', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(recompute);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* どの種類も問題文が読めている（書式を変えて読めなくなったら、ここで気づく） */
  for (const tag of ['変化の割合を求める', 'y の増加量', '変化の割合から a を求める', '一次関数と同じ変化の割合',
    'x の変域が 0 をふくまない', 'y の変域から a を求める', 'x の変域を求める', 'y の値を求める', '直線の式', '三角形の面積',
    '面積を2等分する直線', '面積が等しくなる点', '交点の座標', '交点から a を求める', 'ボールが追いつく', '平均の速さ']) {
    expect(res.cnt[tag] || 0, tag + ' ' + JSON.stringify(res.cnt)).toBeGreaterThanOrEqual(30);
  }
});

test('図から読みとると答えになる（グラフから式を読む・グラフを選ぶ）', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(readFigures);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  expect(res.cnt.read).toBeGreaterThanOrEqual(200);
  expect(res.cnt.pick).toBeGreaterThanOrEqual(200);
});

test('正解の選択肢のかたよりが無い（4択は4つの場所にちらばる）', async ({ page }) => {
  await page.goto(URL);
  const pos = await page.evaluate(correctPositions);
  for (const key of Object.keys(pos)) {
    pos[key].forEach(c => expect(c, key + ' ' + pos[key].join(',')).toBeGreaterThan(50));
  }
});

test('図の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(measureFigText);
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
  await page.click('.m-card[data-mode="shiki"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの8枚＋体験の1枚と、ランダムがぜんぶの種類を出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card[data-mode]').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...KEYS, 'mix']);
  await expect(page.locator('.m-card.sim')).toHaveCount(1);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...KEYS].sort());
  /* 印刷も全モードぶん */
  const pk = await page.evaluate(() => Object.keys(window.PRINT_KEYS));
  expect(pk.sort()).toEqual([...KEYS, 'mix'].sort());
  await expect(page.locator('.m-print-btns button')).toHaveCount(8);
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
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
  expect(errors).toEqual([]);
});

test('選択肢の x² は上付きで、式のあいだの空白も消えない（ボタンの flex に分解されない）', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="graph"]');
  /* 式で答える問題が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 200 && !/x²$/.test(window.cur.ansText); i++) window.newQuestion(); });
  const r = await page.evaluate(() => {
    const b = document.querySelector('.optBtn[data-idx="' + window.cur.correct + '"]');
    const sup = b.querySelector('sup'), x = sup.previousElementSibling || sup.parentNode;
    return { kids: b.children.length, supTop: sup.getBoundingClientRect().top, xTop: x.getBoundingClientRect().top, text: b.textContent };
  });
  expect(r.kids).toBe(1);                       /* 中身は1つの span（.ov）に包まれている */
  expect(r.supTop).toBeLessThan(r.xTop);        /* ² は x より上 */
  expect(r.text).toContain('y ＝ ');
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="chokusen"]');
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(shown.fig).toContain('<svg');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('chokusen');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_choices).toBeNull();          /* 数・式で答える問題は選択肢を送らない */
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

test('選択肢が問題の中身の問題は 選択肢（question_choices）も記録に送る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="graph"]');
  /* 「グラフの特徴」「開き方をくらべる」が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 200 && !window.cur.printOpts; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('graph');
  expect(p.question_choices).toEqual(shown.map(v => ({ t: 'tex', v })));
  expect(p.correct_answer).toBe(shown[ci]);
  expect(p.wrong_answer).toBe(shown[(ci + 1) % 4]);
});

test('体験「グラフを動かしてみよう」が動き、学習記録は送らない', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card.sim');
  await expect(page.locator('#simScreen')).toBeVisible();
  await expect(page.locator('.mode-screen')).toBeHidden();
  await expect(page.locator('#simA button')).toHaveCount(10);
  await expect(page.locator('#simP button')).toHaveCount(7);
  await expect(page.locator('#simQ button')).toHaveCount(7);
  /* a＝2、p＝−1、q＝3 → 変化の割合は 2×(−1＋3)＝4。表は y＝2x² */
  await page.click('#simA button[data-i="8"]');
  await page.click('#simP button[data-x="-1"]');
  await page.click('#simQ button[data-x="3"]');
  await expect(page.locator('#simEq')).toContainText('2');
  await expect(page.locator('#simRate b')).toHaveText('4');
  await expect(page.locator('#simTbl td').last()).toHaveText('18');
  /* グラフ：放物線2本（点線の y＝x² と y＝ax²）と、P・Q を結ぶ赤い直線 */
  await expect(page.locator('#simPlot svg polyline')).toHaveCount(2);
  await expect(page.locator('#simPlot svg line[stroke="#C73E2E"]')).toHaveCount(1);
  /* p と q が同じなら直線は引かない */
  await page.click('#simQ button[data-x="-1"]');
  await expect(page.locator('#simRate')).toContainText('ちがう数');
  await expect(page.locator('#simPlot svg line[stroke="#C73E2E"]')).toHaveCount(0);
  await page.click('#simHome');
  await expect(page.locator('.mode-screen')).toBeVisible();
  expect(await page.evaluate(() => window._sent)).toEqual([]);
  expect(errors).toEqual([]);
});

test('印刷シートが 問題・答え とも A4 1枚におさまる', async ({ page }) => {
  /* 紙の中身のはば：210mm − 左右 11mm ＝ 188mm ≒ 711px、高さ 297 − 20 ＝ 277mm ≒ 1047px */
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(printHeights);
  for (const mode of Object.keys(res)) {
    expect(res[mode].q, mode + ' 問題 ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
    expect(res[mode].a, mode + ' 答え ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
  }
});
