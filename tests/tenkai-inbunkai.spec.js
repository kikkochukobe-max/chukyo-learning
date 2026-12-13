/* 展開と因数分解マスター（math_js3_tenkai_inbunkai）の回帰テスト
   ・8種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず、正解が ansText と一致する（式は値で比べる＝同じ式の書きかえが2つ並ばない）
       - 答えは生成時の答え(chk.ans)・解説の最後の太字と一致する
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る。図があるのは道の面積だけ
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」が無い。
         分数は F(分子/分母) の形だけ（講師画面の約束）
   ・このテストの中の別の計算器（式の読み取りから自前）で
       - 展開・計算：問題の式（画面に出した式の文字）と正解の式が同じ値、まちがいはどれも別の値
       - 因数分解：正解は展開すると問題の式になり、かっこの中がもう因数分解できない（1次式で、係数の最大公約数が1）。
         まちがいの中で値が正解と同じものは「まだ因数分解できる形」の印（inc）があるものだけで、
         しかもそれは本当に因数分解が終わっていない
       - 数の答え：問題文の数・式から計算しなおすと答えになる（くふうした計算・式の値・道の面積）
       - 整数の性質の証明：結論の選択肢（○の倍数・つねに○・偶数/奇数）が、式に整数を入れて確かめると正しい
       - 道の面積：S＝aℓ が長方形でも円でも成り立ち、ほかの式は成り立たない
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・選択肢の式がボタンから、問題の式がカードからはみ出さない（iPhone の幅でも）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。文で答える問題は選択肢（question_choices）も送る
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                           */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js3_tenkai_inbunkai.html';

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

const KEYS = ['tankou', 'tenkai', 'koushiki', 'tenkai_oyou', 'kukuri', 'inbun', 'inbun_oyou', 'riyou'];

/* このテストの中だけの計算器。ツールの多項式エンジンとは別に、式の文字を読んで計算する。
   読める書き方：数（小数可）・文字 a〜z と M・ℓ・π・+ − * :（÷）× ÷・^n・( )・{ }（見えないかっこ）・
   [分子|分母]、記録の文字の ² ³・F(分子/分母)。数や文字が並んでいたらかけ算、−x^2 は −(x^2) */
const CALC = `function toSpec(s) {
  return String(s).replace(/F\\(([^()\\/]+)\\/([^()\\/]+)\\)/g, '[$1|$2]')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/×/g, '*').replace(/÷/g, ':')
    .replace(/−/g, '-').replace(/＝/g, '=').replace(/\\s+/g, '');
}
function ev(src, env) {
  const s = toSpec(src); let i = 0;
  const peek = () => s[i];
  const startsPrimary = (c) => c !== undefined && /[0-9.a-zA-Zπℓ(\\[{]/.test(c);
  function expr() {
    let v = unary();
    while (peek() === '+' || peek() === '-') { const o = s[i++]; const w = unary(); v = o === '+' ? v + w : v - w; }
    return v;
  }
  function unary() {
    if (peek() === '-') { i++; return -unary(); }
    if (peek() === '+') { i++; return unary(); }
    return term();
  }
  function term() {
    let v = prod();
    while (peek() === '*' || peek() === ':') {
      const o = s[i++];
      const w = peek() === '-' ? (i++, -prod()) : prod();
      v = o === '*' ? v * w : v / w;
    }
    return v;
  }
  function prod() {
    let v = power();
    while (startsPrimary(peek())) v *= power();
    return v;
  }
  function power() {
    let v = primary();
    if (peek() === '^') { i++; let d = ''; while (/[0-9]/.test(peek() || '')) d += s[i++]; v = Math.pow(v, parseInt(d, 10)); }
    return v;
  }
  function primary() {
    const c = peek();
    if (c === '(' || c === '{') { i++; const v = expr(); i++; return v; }
    if (c === '[') {
      i++; const a = expr(); if (s[i] !== '|') throw new Error('no | in ' + s); i++;
      const b = expr(); if (s[i] !== ']') throw new Error('no ] in ' + s); i++; return a / b;
    }
    if (/[0-9.]/.test(c)) { let d = ''; while (/[0-9.]/.test(peek() || '')) d += s[i++]; return parseFloat(d); }
    if (c === 'π') { i++; return Math.PI; }
    if (/[a-zA-Zℓ]/.test(c)) { i++; if (!(c in env)) throw new Error('no value for ' + c + ' in ' + s); return env[c]; }
    throw new Error('cannot read "' + s + '" at ' + i);
  }
  const v = expr();
  if (i !== s.length) throw new Error('left "' + s.slice(i) + '" in ' + s);
  return v;
}
/* 因数分解の形 k e (p1)(p2)^n を読む。かっこの中は「項の並び」 */
function factorParts(src) {
  const s = toSpec(src), groups = []; let i = 0, head = '';
  while (i < s.length && s[i] !== '(') head += s[i++];
  while (i < s.length) {
    if (s[i] !== '(') return null;
    let d = 0, j = i;
    for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') { d--; if (!d) break; } }
    const inner = s.slice(i + 1, j); i = j + 1; let n = 1;
    if (s[i] === '^') { n = parseInt(s[i + 1], 10); i += 2; }
    groups.push({ inner, n });
  }
  return { head, groups };
}
function terms(inner) {
  const out = []; const re = /([+-]?)(\\d*)([a-zA-Z]*)(\\^(\\d))?/g; let m;
  while ((m = re.exec(inner)) && m[0] !== '') {
    const c = (m[1] === '-' ? -1 : 1) * (m[2] ? parseInt(m[2], 10) : 1);
    let dg = m[3].length; if (m[5]) dg += parseInt(m[5], 10) - 1;
    out.push({ c, deg: m[3] ? dg : 0 });
  }
  return out;
}
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
/* かっこの中がもう因数分解できないか：1次式（すべての文字の項が1次）で、係数の最大公約数が1 */
function fullyFactored(src) {
  const f = factorParts(src);
  if (!f || !f.groups.length) return false;
  return f.groups.every(g => {
    const t = terms(g.inner);
    if (t.length < 2) return false;
    if (t.some(x => x.deg > 1)) return false;
    return t.reduce((a, x) => gcd(a, x.c), 0) === 1;
  });
}`;

test('8種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs, n }) => {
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
    let total = 0, fb = 0;
    for (const key of Object.keys(window.GENS)) {
      kinds[key] = {};
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 12345) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' [' + (q && q.tag) + ']';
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
        if (q.options.some(o => o.fb)) fb++;
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + o.plain);
          if (/NaN|undefined|Infinity/.test(o.html + o.plain)) errs.push(at + ': NaN option');
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        const c = q.chk || {};
        if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
        /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f） */
        const rec = q.plainQ + q.ansText + plains.join('');
        if (/[{}\\^_<@#]/.test(rec)) errs.push(at + ': TeX char or < in plain ' + rec);
        if (/[{}\\^_@#|]/.test(text(q.qHtml))) errs.push(at + ': TeX char in question ' + q.qHtml);
        if (/−/.test(rec)) errs.push(at + ': full-width minus in record ' + rec);
        /* 分数は F(分子/分母) の形だけ。中身にかっこ・スラッシュを入れない（講師画面の正規表現） */
        if (/\//.test(rec.replace(/F\([^()\/]+\/[^()\/]+\)/g, ''))) errs.push(at + ': bare slash or ( ) in F() ' + rec);
        if (c.key) {
          if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
        } else if (typeof c.ans === 'string') {
          if (c.corOk === false) errs.push(at + ': answer not ok ' + c.ans);
          if (q.ansText !== c.ans) errs.push(at + ': ans ' + q.ansText + ' != ' + c.ans);
          const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
          if (!b.length) errs.push(at + ': no bold answer');
          else if (b[b.length - 1].replace(/^<b>|<\/b>$/g, '') !== c.ansH) errs.push(at + ': expl ' + b[b.length - 1] + ' != ' + c.ansH);
          (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/')); });
        } else errs.push(at + ': no chk');
        if (!q.fig) {
          if (q.tag === '道の面積') errs.push(at + ': no figure');
        } else {
          if (q.tag !== '道の面積') errs.push(at + ': unexpected figure');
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
        if (q2.fig !== q.fig || q2.ansText !== q.ansText || q2.plainQ !== q.plainQ || q2.qHtml !== q.qHtml ||
            q2.options.map(o => o.plain).join('|') !== plains.join('|') || q2.correct !== q.correct)
          errs.push(at + ': not reproducible from the same seed');
      }
    }
    const tagCount = {};
    Object.keys(kinds).forEach(k => { tagCount[k] = Object.keys(kinds[k]).length; });
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount, count: total, fb };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600 });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ tankou: 4, tenkai: 4, koushiki: 3, tenkai_oyou: 4, kukuri: 3, inbun: 3, inbun_oyou: 3, riyou: 4 });
  /* ねらったまちがいで4択がうまる（足りないときの「近くの式」でうめるのは3%未満） */
  expect(res.fb / res.count).toBeLessThan(0.03);
});

test('展開・因数分解・数の答えを、別の計算器で計算しなおすと正解と一致し、まちがいは一致しない', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((calcSrc) => {
    eval(calcSrc);   /* toSpec() ev() fullyFactored() を作る */
    const errs = [], cnt = {}, incCnt = { all: 0 };
    const envs = [
      { x: 1.37, y: -0.81, a: 2.23, b: 0.59, n: 1.91, p: 3.07, q: -1.43, M: 0.77 },
      { x: -2.11, y: 1.63, a: -0.47, b: 2.71, n: -0.93, p: 1.29, q: 2.37, M: -1.51 }
    ];
    const same = (A, B) => envs.every(e => { const u = ev(A, e), v = ev(B, e); return Math.abs(u - v) < 1e-7 * Math.max(1, Math.abs(u)); });
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 500; i++) {
        const seed = (i * 2654435761 + 40503) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' [' + q.tag + ']';
        const c = q.chk;
        try {
          if (c.kind === 'poly' || c.kind === 'fac') {
            /* 画面に出した問題の式（記録の文字）＝検算用の式 */
            if (c.qex != null && !same(c.qex, c.exp)) errs.push(at + ': shown ' + c.qex + ' != ' + c.exp);
            q.chk.optSpecs.forEach((s, k) => {
              const eq = same(s, c.exp);
              /* 記録の文字（plain）も同じ式 */
              if (!same(q.options[k].plain, s)) errs.push(at + ': plain ' + q.options[k].plain + ' != spec ' + s);
              if (k === q.correct && !eq) errs.push(at + ': WRONG ' + c.exp + ' -> ' + s);
              if (k !== q.correct && eq) {
                if (c.kind === 'fac' && q.chk.optInc[k]) {
                  incCnt.all++;
                  if (fullyFactored(s)) errs.push(at + ': inc but fully factored ' + s);
                } else errs.push(at + ': distractor equals answer ' + c.exp + ' -> ' + s);
              }
              if (k !== q.correct && !eq && q.chk.optInc[k]) errs.push(at + ': inc but other value ' + s);
            });
            if (c.kind === 'fac' && !fullyFactored(q.chk.optSpecs[q.correct])) errs.push(at + ': answer not fully factored ' + q.ansText);
          } else if (c.kind === 'num') {
            const env = c.env || {};
            const want = ev(c.exp, env);
            q.chk.optSpecs.forEach((s, k) => {
              const v = ev(s, {});
              const eq = Math.abs(v - want) < 1e-7 * Math.max(1, Math.abs(want));
              if (k === q.correct && !eq) errs.push(at + ': WRONG ' + c.exp + ' ' + JSON.stringify(env) + ' = ' + want + ' but ' + s);
              if (k !== q.correct && eq) errs.push(at + ': distractor equals answer ' + s);
            });
            if (c.qex != null && !same(c.qex, c.exp)) {
              /* 式の値：問題の式（文字）と検算用の式は文字のまま一致する */
              errs.push(at + ': shown ' + c.qex + ' != ' + c.exp);
            }
            /* 問題文に書いた値（x=1.5、a=F(21/2) など）が検算に使った値と同じ */
            const m = [...q.plainQ.matchAll(/([a-z])=(-?(?:F\(\d+\/\d+\)|[\d.]+))/g)];
            m.forEach(mm => {
              if (!(mm[1] in env)) errs.push(at + ': value of ' + mm[1] + ' not used');
              else if (Math.abs(ev(mm[2], {}) - env[mm[1]]) > 1e-9) errs.push(at + ': ' + mm[0] + ' but env ' + env[mm[1]]);
            });
            if (Object.keys(env).length !== m.length) errs.push(at + ': env ' + JSON.stringify(env) + ' / text ' + q.plainQ);
            /* 道の面積は問題文の長さから計算しなおす */
            if (q.tag === '道の面積') {
              const num = (re) => { const r = q.plainQ.match(re); return r ? parseFloat(r[1]) : NaN; };
              const a = num(/はば (\d+) m/);
              let S;
              if (/半径/.test(q.plainQ)) { const r = num(/半径 (\d+) m/); S = Math.PI * ((r + a) ** 2 - r ** 2); }
              else { const p = num(/縦 (\d+) m/), qq = num(/横 (\d+) m/); S = (p + 2 * a) * (qq + 2 * a) - p * qq; }
              if (Math.abs(S - want) > 1e-7) errs.push(at + ': road ' + S + ' != ' + want + ' ' + q.plainQ);
            }
          }
        } catch (e) { errs.push(at + ': ' + e.message); }
        cnt[q.tag] = (cnt[q.tag] || 0) + 1;
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, cnt, incCnt };
  }, CALC);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  expect(Object.keys(res.cnt).length).toBe(27);   /* 「式の置きかえ」は展開と因数分解の両方にあるので名前では27 */
  Object.keys(res.cnt).forEach(k => expect(res.cnt[k], k).toBeGreaterThanOrEqual(25));
  /* 「まだ因数分解できる形」はときどき出る */
  expect(res.incCnt.all).toBeGreaterThan(50);
});

test('解き方の途中式（式だけの行）は、どの「＝」の両側も同じ値になる', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((calcSrc) => {
    eval(calcSrc);
    const errs = [], envs = [
      { x: 1.37, y: -0.81, a: 2.23, b: 0.59, n: 1.91, p: 3.07, q: -1.43 },
      { x: -2.11, y: 1.63, a: -0.47, b: 2.71, n: -0.93, p: 1.29, q: 2.37 }
    ];
    let lines = 0;
    const box = document.createElement('div');
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 300; i++) {
        const seed = (i * 2246822519 + 77) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        box.innerHTML = q.expl;
        let prev = null;
        box.querySelectorAll('.step').forEach(st => {
          const t = window.P(st.innerHTML).trim();
          /* 和文の行・置きかえの M・S や ℓ の行は数の式ではないので見ない */
          if (!/^[0-9a-zA-Z+\-*×÷=().\s²³F\/]+$/.test(t) || /[MSℓ]/.test(t)) { prev = null; return; }
          let seg = t.split('=').map(s => s.trim());
          if (seg[0] === '') { if (prev == null) return; seg[0] = prev; }
          seg = seg.filter(s => s !== '');
          prev = seg[seg.length - 1];
          lines++;
          try {
            for (let k = 1; k < seg.length; k++) {
              /* 式の値の問題は、文字に問題の値を入れる行があるので問題の値で比べる */
              (q.chk.env ? [q.chk.env] : envs).forEach(e => {
                const u = ev(seg[0], e), v = ev(seg[k], e);
                if (Math.abs(u - v) > 1e-7 * Math.max(1, Math.abs(u))) errs.push(key + ' [' + q.tag + '] ' + seg[0] + ' != ' + seg[k] + '  （' + t + '）');
              });
            }
          } catch (e) { errs.push(key + ' [' + q.tag + '] cannot read ' + t + ' ' + e.message); }
        });
      }
    }
    return { errs: [...new Set(errs)].slice(0, 20), lines };
  }, CALC);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.lines).toBeGreaterThan(2000);
});

test('整数の性質の証明の結論と、道の面積の S＝aℓ が数で確かめると正しい', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((calcSrc) => {
    eval(calcSrc);
    const errs = [], seen = {};
    /* 結論の文のうち、数で確かめられるもの。値の並びに対して true/false */
    function judge(t, vals) {
      let m;
      if ((m = t.match(/^(?:つねに)?(\d+)の倍数になる$/))) return vals.every(v => v % Number(m[1]) === 0);
      if ((m = t.match(/^つねに(-?\d+)になる$/))) return vals.every(v => v === Number(m[1]));
      if (t === 'つねに偶数になる') return vals.every(v => v % 2 === 0);
      if (t === 'つねに奇数になる') return vals.every(v => Math.abs(v % 2) === 1);
      return null;
    }
    for (let i = 0; i < 1500; i++) {
      window.rngSeed((i * 2246822519 + 3) >>> 0 || 1);
      const q = window.GENS.riyou();
      if (!q.printOpts) continue;
      const plains = q.options.map(o => o.plain);
      if (q.tag === '整数の性質の証明' && /いえること/.test(q.plainQ)) {
        const ex = q.plainQ.slice(q.plainQ.indexOf('は ') + 2).split(' = ')[0];
        const two = /けた/.test(q.plainQ);
        const vals = [];
        if (two) { for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) vals.push(Math.round(ev(ex, { a, b }))); }
        else for (let n = -6; n <= 30; n++) vals.push(Math.round(ev(ex, { n })));
        plains.forEach((t, k) => {
          const j = judge(t.replace(/−/g, '-'), vals);
          if (j === null) return;
          seen[t] = 1;
          if (k === q.correct && !j) errs.push('結論がちがう: ' + ex + ' → ' + t);
          if (k !== q.correct && j) errs.push('まちがいの結論が成り立つ: ' + ex + ' → ' + t);
        });
      }
      if (q.tag === '道の面積') {
        const circ = /円形/.test(q.plainQ);
        const tests = [[3, 7, 1.5], [5.5, 9, 0.8], [2, 4, 2.6]];
        plains.forEach((t, k) => {
          const ok = tests.every(([p, qq, a]) => {
            let S, L;
            if (circ) { S = Math.PI * ((p + a) ** 2 - p ** 2); L = 2 * Math.PI * (p + a / 2); }
            else { S = (p + 2 * a) * (qq + 2 * a) - p * qq; L = 2 * (p + a) + 2 * (qq + a); }
            const rhs = ev(t.split('=')[1], { a, 'ℓ': L });
            return Math.abs(rhs - S) < 1e-7;
          });
          if (k === q.correct && !ok) errs.push('S=aℓ が成り立たない: ' + t);
          if (k !== q.correct && ok) errs.push('まちがいの式が成り立つ: ' + t);
          seen[(circ ? '円 ' : '長方形 ') + 'S'] = 1;
        });
      }
    }
    return { errs: errs.slice(0, 20), seen: Object.keys(seen).sort() };
  }, CALC);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  /* 倍数・つねに○・偶数奇数の結論と、長方形・円の両方を確かめた */
  expect(res.seen).toEqual(expect.arrayContaining(['99の倍数になる', '8の倍数になる', 'つねに1になる', 'つねに偶数になる', 'つねに奇数になる', '円 S', '長方形 S']));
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

test('道の面積の図の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(() => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:340px';
    document.body.appendChild(host);
    const errs = [], laps = [];
    let checked = 0;
    const figs = [
      window.roadRectFig({ p: '10 m', q: '16 m', a: '3 m' }),
      window.roadRectFig({ p: 'p m', q: 'q m', a: 'a m', ell: true }),
      window.roadCircFig({ r: '9 m', a: '3 m' }),
      window.roadCircFig({ r: 'r m', a: 'a m', ell: true })
    ];
    for (const fig of figs) {
      host.innerHTML = fig;
      const svg = host.querySelector('svg');
      svg.style.width = '340px';
      const R = svg.getBoundingClientRect();
      const boxes = [];
      host.querySelectorAll('text').forEach(t => {
        const r = t.getBoundingClientRect();
        checked++;
        if (r.left < R.left - 0.5 || r.right > R.right + 0.5 || r.top < R.top - 0.5 || r.bottom > R.bottom + 0.5)
          errs.push('"' + t.textContent + '"');
        boxes.push({ r, s: t.textContent });
      });
      for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
        const A = boxes[a].r, B = boxes[b].r;
        const w = Math.min(A.right, B.right) - Math.max(A.left, B.left);
        const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
        if (w > 0 && h > 0) laps.push('"' + boxes[a].s + '" × "' + boxes[b].s + '"');
      }
    }
    host.remove();
    return { errs, laps, checked };
  });
  expect(out.checked).toBe(3 + 4 + 2 + 3);
  expect(out.errs).toEqual([]);
  expect(out.laps).toEqual([]);
});

test('選択肢の式がボタンから、問題の式がカードからはみ出さない', async ({ page }) => {
  await page.goto(URL);
  const errs = [];
  for (const mode of KEYS) {
    await page.click('.m-card[data-mode="' + mode + '"]');
    const e = await page.evaluate(() => {
      const out = [];
      for (let i = 0; i < 60; i++) {
        window.newQuestion();
        document.querySelectorAll('.optBtn').forEach(b => {
          const s = b.firstChild.getBoundingClientRect().width;
          if (s > b.clientWidth - 20 + 1) out.push(window.cur.tag + ': ' + b.textContent + ' ' + Math.round(s) + '/' + b.clientWidth);
        });
        const qx = document.querySelector('#qText .qex');
        if (qx) {
          const ex = qx.querySelector('.ex').getBoundingClientRect().width;
          if (ex > qx.clientWidth + 1) out.push(window.cur.tag + ': qex ' + qx.textContent + ' ' + Math.round(ex) + '/' + qx.clientWidth);
        }
        if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push(window.cur.tag + ': page scrolls sideways');
      }
      return out;
    });
    errs.push(...e);
    await page.click('#homeBtn');
  }
  expect(errs.slice(0, 15), errs.slice(0, 15).join('\n')).toEqual([]);
});

test('中学用の「正解」はんこが結線され、次の問題で消える', async ({ page }) => {
  await page.goto(URL);
  const wired = await page.evaluate(() => ({
    jh: !!window.__divpCorrectJHLoaded,
    kirakira: typeof window.DivpKirakira === 'function',
  }));
  expect(wired).toEqual({ jh: true, kirakira: false });
  await page.click('.m-card[data-mode="koushiki"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの9枚と、ランダム・印刷がぜんぶの種類を出すこと', async ({ page }) => {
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

test('選択肢の分数・指数がボタンの中でくずれない（span 1つに包む）', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="koushiki"]');
  /* 分数をふくむ (x±a)² の展開が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 400 && !(window.cur.tag === '(x±a)²' && /F\(/.test(window.cur.ansText)); i++) window.newQuestion(); });
  const kids = await page.locator('.optBtn').evaluateAll(els => els.map(e => e.children.length));
  expect(kids).toEqual([1, 1, 1, 1]);
  /* 分数は分子が上・分母が下（縦にならぶ） */
  const fr = await page.locator('.optBtn .fr').first().evaluate(e => {
    const s = e.children; return s[0].getBoundingClientRect().bottom <= s[1].getBoundingClientRect().top + 1;
  });
  expect(fr).toBe(true);
  /* x² の ² は上付き */
  await expect(page.locator('.optBtn sup').first()).toBeVisible();
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="riyou"]');
  await page.evaluate(() => { for (let i = 0; i < 400 && !(window.cur.tag === '道の面積' && window.cur.fig && !window.cur.printOpts); i++) window.newQuestion(); });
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

test('文で答える問題は 選択肢（question_choices）も記録に送る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="riyou"]');
  await page.evaluate(() => { for (let i = 0; i < 400 && !(window.cur.tag === '整数の性質の証明' && window.cur.printOpts); i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('riyou');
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
