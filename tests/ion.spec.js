// @ts-check
// イオンマスター（science_js3_ion）の回帰テスト。
// ①静的問題: 正解が選択肢にある・選択肢の重複なし・id の重複なし・講師画面を壊す文字（{ } \ ^ _ < >）なし
// ②生成問題: 全生成関数を300回ずつ回して ①と同じ検査＋図が save_answer.php の figure_is_safe() を通る
//   ＋ params から作り直した問題（解き直し ?retry=1）が元と同じ
// ③答え（100バイト）・問題文（255バイト）が記録の上限に収まる
// ④式: 電離を表す式・イオンと電子の式・化学反応式の「正解」は、左右で原子の数と電気の量がつり合う
//   （ツールとは別に書いた読み方で、画面に出る Unicode の式 Cu²⁺ ＋ 2e⁻ → Cu を読み直して数える）。
//   電離の式のまちがい版は「つり合わない」か「右辺がイオンの形になっていない（Cl₂⁻・電荷なし）」のどれか
// ⑤図から解き直す: 原子核と電子の図（陽子と電子の数）・ビーカーのイオン（図の文字を数えて物質・水の数・残るイオン）・
//   金属の組み合わせの表（○の数）・電池の図（板の位置と名前）・pH試験紙の図（－極の側）・pHの表・中和の表（BTBの色）、
//   中和の計算は params から別の式で計算しなおして照合
// ⑥8モードとも記述式10問の練習プリントが作れ、選択肢が無いと解けない問い方が残らない
const { test, expect } = require('@playwright/test');

const URL = '/learning/science/science_js3_ion.html';
const MODES = ['denkai', 'ion', 'denri', 'naru', 'denchi', 'seishitsu', 'shoutai', 'chuwa'];

// api/save_answer.php の FIG_TAGS / FIG_ATTRS の写し。PHP側を変えたらここも合わせる
const FIG_TAGS = ['svg','g','line','polyline','polygon','rect','circle','ellipse','path','text','tspan',
  'defs','lineargradient','radialgradient','stop','table','thead','tbody','tr','th','td','caption','div','span','br',
  'b','strong','i','em','u','small','sub','sup'];
const FIG_ATTRS = ['x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','width','height',
  'viewbox','xmlns','preserveaspectratio','fill','stroke','stroke-width','stroke-dasharray',
  'stroke-linecap','stroke-linejoin','font-size','font-family','font-weight','font-style','text-anchor',
  'dominant-baseline','transform','opacity','fill-opacity','class','style','colspan','rowspan',
  'id','offset','stop-color','stop-opacity','gradientunits','gradienttransform','spreadmethod',
  'role','aria-label','paint-order'];

// ---- ページの中で動かす検査（ここから。tests の外でも同じ関数をそのまま読めるよう、関数だけを置く） ----
/* 画面に出る Unicode の式を読む（ツールの F()/atomsOf() は使わない） */
function ionTools() {
  const SUBN = '₀₁₂₃₄₅₆₇₈₉', SUPN = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const cnt = (f) => {
    const o = {};
    const add = (e, n) => { o[e] = (o[e] || 0) + n; };
    f.replace(/\(([^)]*)\)(\d*)|([A-Z][a-z]?)(\d*)/g, (_, g, gk, e, d) => {
      if (g !== undefined) g.replace(/([A-Z][a-z]?)(\d*)/g, (__, e2, d2) => { add(e2, (d2 ? +d2 : 1) * (gk ? +gk : 1)); return ''; });
      else add(e, d ? +d : 1);
      return '';
    });
    return o;
  };
  const term = (t) => {
    const m = /^(\d*)([A-Za-z()₀-₉]+)([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*)$/.exec(t);
    if (!m) return null;
    const body = m[2].replace(/[₀-₉]/g, (c) => String(SUBN.indexOf(c)));
    let z = 0;
    if (m[3]) {
      const n = m[3].slice(0, -1).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => String(SUPN.indexOf(c)));
      z = (n ? +n : 1) * (m[3].slice(-1) === '⁺' ? 1 : -1);
    }
    return { k: m[1] ? +m[1] : 1, body, z, atoms: body === 'e' ? {} : cnt(body) };
  };
  const side = (s) => { const ts = s.split(' ＋ ').map((x) => term(x.trim())); return ts.some((x) => !x) ? null : ts; };
  const eq = (s) => { const p = s.split(' → '); if (p.length !== 2) return null; const L = side(p[0]), R = side(p[1]); return L && R ? { L, R } : null; };
  const sum = (ts) => { const a = {}; let z = 0; for (const t of ts) { for (const k in t.atoms) a[k] = (a[k] || 0) + t.atoms[k] * t.k; z += t.z * t.k; } return { a, z }; };
  const balanced = (e) => {
    const A = sum(e.L), B = sum(e.R);
    return [...Object.keys(A.a), ...Object.keys(B.a)].every((k) => A.a[k] === B.a[k]) && A.z === B.z;
  };
  // 教科書の表のイオン（ツールの IONS とは別に書く）
  const ION_OK = ['H⁺', 'Li⁺', 'Na⁺', 'K⁺', 'Ag⁺', 'NH₄⁺', 'Cu²⁺', 'Mg²⁺', 'Zn²⁺', 'Fe²⁺', 'Ca²⁺', 'Ba²⁺',
    'Cl⁻', 'OH⁻', 'NO₃⁻', 'S²⁻', 'SO₄²⁻', 'CO₃²⁻'];
  return { term, side, eq, balanced, sum, ION_OK };
}

function checkAll({ TAGS, ATTRS }) {
  const err = [], warn = [];
  const bytes = (s) => new TextEncoder().encode(String(s)).length;
  function figSafe(s) {
    if (bytes(s) > 20000) return 'too big';
    const tags = s.match(/<[^>]*>/g); if (!tags) return 'no tags';
    for (const tag of tags) {
      const m = tag.match(/^<\s*\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/); if (!m) return 'bad tag';
      if (!TAGS.includes(m[1].toLowerCase())) return 'tag ' + m[1];
      let inner = tag.substr(m[0].length).replace(/\/?\s*>$/, '').trim();
      while (inner !== '') {
        const a = inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/); if (!a) return 'attr syntax';
        if (!ATTRS.includes(a[1].toLowerCase())) return 'attr ' + a[1];
        if (/NaN|undefined|Infinity/.test(a[2])) return 'bad value ' + a[1];
        inner = inner.substr(a[0].length);
      }
    }
    if (s.replace(/<[^>]*>/g, '').includes('<')) return 'raw <';
    return '';
  }
  function chk(q, w) {
    if (!CATS[q.cat]) err.push(w + ': cat ' + q.cat);
    if (!q.c || q.c.length < 4 || q.c.length > 6) err.push(w + ': choices ' + (q.c && q.c.length));
    if (!q.c.includes(q.a)) err.push(w + ': answer not in choices');
    if (new Set(q.c).size !== q.c.length) err.push(w + ': dup choice');
    if (!q.exp) err.push(w + ': no exp');
    for (const t of [q.q, q.a, q.exp, q.kq, q.ka, ...q.c]) {
      if (t == null) continue;
      if (/[{}\\^_<>]|F\(|SYS\(/.test(String(t))) err.push(w + ': forbidden char ' + String(t).slice(0, 30));
      if (/NaN|undefined|Infinity|null/.test(String(t))) err.push(w + ': bad value ' + String(t).slice(0, 30));
    }
    if (bytes(q.a) > 100) err.push(w + ': answer over 100B');
    if (q.ka && bytes(q.ka) > 100) err.push(w + ': ka over 100B');
    if (bytes(q.q) > 255) err.push(w + ': q over 255B');
    if (q.tbl) { const f = figSafe(q.tbl); if (f) err.push(w + ': figure ' + f); }
  }
  const ids = new Set();
  for (const q of BANK) {
    if (ids.has(q.id)) err.push('dup id ' + q.id); ids.add(q.id);
    if (q.id.indexOf(q.cat + '_') !== 0) err.push('id/cat ' + q.id);
    chk(q, q.id);
  }
  let n = 0;
  for (const c of Object.keys(GENERATORS)) {
    GENERATORS[c].forEach((fn, k) => {
      for (let t = 0; t < 300; t++) {
        const q = fn(); n++;
        const w = 'gen ' + c + '#' + k + ' ' + JSON.stringify(q.params);
        if (q.cat !== c) err.push(w + ': cat');
        chk(q, w);
        const r = rebuildFromParams(JSON.parse(JSON.stringify(q.params)));
        if (!r || r.q !== q.q || r.a !== q.a || (r.tbl || '') !== (q.tbl || '') || r.exp !== q.exp ||
            JSON.stringify(r.c) !== JSON.stringify(q.c) || !!r.keep !== !!q.keep) err.push(w + ': rebuild differs');
      }
    });
  }
  const perMode = {};
  for (const m of Object.keys(MODES)) perMode[m] = countMode(m);
  return { err: Array.from(new Set(err)).slice(0, 30), warn: warn.slice(0, 10), n, bank: BANK.length, perMode };
}

function checkEquations() {
  const T = ionTools(), err = [];
  const isEqLike = (s) => / → /.test(s) && !/[ぁ-んァ-ヶ一-龠]/.test(s);
  const answers = [];
  for (const q of BANK) answers.push([q.id, q]);
  for (const c of Object.keys(GENERATORS)) GENERATORS[c].forEach((fn) => { for (let t = 0; t < 200; t++) { const q = fn(); answers.push([JSON.stringify(q.params), q]); } });
  for (const [w, q] of answers) {
    for (const s of [q.a, q.ka]) {
      if (!s || !isEqLike(s)) continue;
      const e = T.eq(s);
      if (!e) { err.push('unreadable ' + w + ' ' + s); continue; }
      if (!T.balanced(e)) err.push('unbalanced ' + w + ' ' + s);
    }
  }
  // 電離の式：正解は右辺がすべて表のイオン。まちがい版は「つり合わない」か「右辺がイオンの形でない」
  DEN.forEach((D, i) => {
    const good = T.eq(denriStr(i));
    if (!good || !T.balanced(good) || !good.R.every((t) => T.ION_OK.includes(t.body.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'.charAt(+d)) + supOf(t.z))))
      err.push('denri good ' + D.n);
    for (const s of denriWrongs(i)) {
      const e = T.eq(s);
      if (!e) { err.push('unreadable wrong ' + s); continue; }
      const ionForm = e.R.every((t) => T.ION_OK.includes(t.body.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'.charAt(+d)) + supOf(t.z)));
      if (T.balanced(e) && ionForm) err.push('denri wrong is also right ' + D.n + ': ' + s);
    }
  });
  function supOf(z) { if (!z) return ''; const a = Math.abs(z); return (a > 1 ? '⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt(a) : '') + (z > 0 ? '⁺' : '⁻'); }
  // 電子をやりとりする式の向き：－極・陽極・入れた金属は電子を失う（e⁻ が右）、＋極・陰極・水溶液のイオンは受けとる（e⁻ が左）
  const eSide = (s) => { const e = T.eq(s); return e.L.some((t) => t.body === 'e') ? 'L' : e.R.some((t) => t.body === 'e') ? 'R' : ''; };
  for (let t = 0; t < 300; t++) {
    const k = genEkCu(), h = genEkH(), c = genCell(), s = genNs();
    for (const q of [k, h]) if (q.params.ask === 'eq' && eSide(q.a) !== (q.params.s === q.params.neg ? 'L' : 'R')) err.push('ek dir ' + JSON.stringify(q.params));
    if (c.params.ask === 'eq' && eSide(c.a) !== (c.params.s === 0 ? 'R' : 'L')) err.push('cell dir ' + JSON.stringify(c.params));
    if (s.params.ask === 'metal' && eSide(s.a) !== 'R') err.push('ns metal ' + JSON.stringify(s.params));
    if (s.params.ask === 'ion' && eSide(s.a) !== 'L') err.push('ns ion ' + JSON.stringify(s.params));
    if (s.params.ask === 'all' && eSide(s.a) !== '') err.push('ns all ' + JSON.stringify(s.params));
  }
  return Array.from(new Set(err)).slice(0, 30);
}

function checkFromFigures() {
  const err = [];
  const ORDER = ['マグネシウム', '亜鉛', '鉄', '銅', '銀'];   // イオンになりやすい順（ツールとは別に書く）
  const div = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d; };
  const texts = (d) => Array.from(d.querySelectorAll('text')).map((e) => ({ t: e.textContent, x: +e.getAttribute('x') }));
  const count = (d) => { const o = {}; texts(d).forEach((e) => { o[e.t] = (o[e.t] || 0) + 1; }); return o; };
  for (let t = 0; t < 400; t++) {
    // 原子核と電子：図の「17+」と電子（小さい丸）の数から粒子を決める
    const b = genBohr(), bd = div(b.tbl), Z = parseInt(texts(bd).find((e) => /\+$/.test(e.t)).t, 10);
    const E = Array.from(bd.querySelectorAll('circle')).filter((c) => +c.getAttribute('r') < 6).length;
    if (Z !== b.params.z || E !== b.params.e) err.push('bohr fig ' + JSON.stringify(b.params));
    if (b.params.ask === 'what') {
      const SYM = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];
      const d = Z - E, a = Math.abs(d), exp = SYM[Z] + (d ? (a > 1 ? '⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt(a) : '') + (d > 0 ? '⁺' : '⁻') : '');
      if (b.a !== exp) err.push('bohr what ' + JSON.stringify(b.params) + ' ' + b.a + ' ' + exp);
    }
    // ビーカーのイオン（1つ）：図の文字を数えて、陽イオンと陰イオンの比が合う物質を答えにしているか
    const m = genBm(), mc = count(div(m.tbl));
    const D = DEN[m.params.d];
    const want = {}; D.R.forEach((x) => { want[F(x[1])] = x[0] * m.params.k; });
    if (JSON.stringify(Object.keys(mc).sort().map((k) => [k, mc[k]])) !== JSON.stringify(Object.keys(want).sort().map((k) => [k, want[k]])))
      err.push('bm fig ' + JSON.stringify(m.params));
    if (m.params.ask === 'what' && m.a !== D.n) err.push('bm what');
    // 混ぜる前の2つのビーカー：図の文字だけを数えて解き直す
    const c = genIc(), cc = count(div(c.tbl)), p = c.params;
    const H = cc['H⁺'] || 0, OH = cc['OH⁻'] || 0, Ba = cc['Ba²⁺'] || 0, SO = cc['SO₄²⁻'] || 0, Na = cc['Na⁺'] || 0, Cl = cc['Cl⁻'] || 0;
    const w = Math.min(H, OH), pp = Math.min(Ba, SO);
    const left = p.sys === 'hcl' ? [H - w, OH - w, Na, Cl] : [H - w, OH - w, Ba - pp, SO - pp];
    const ce = { water: w + '個', ppt: pp + '個', left: left[p.x] + '個', nature: H > OH ? '酸性で、黄色' : H === OH ? '中性で、緑色' : 'アルカリ性で、青色' }[p.ask];
    if (c.a !== ce) err.push('ic ' + JSON.stringify(p) + ' ' + c.a + ' ' + ce);
    // 金属の組み合わせの表：○の多い順がイオンになりやすい順
    const j = genNj(), rows = Array.from(div(j.tbl).querySelectorAll('tr')).slice(1).map((r) => (r.textContent.match(/○/g) || []).length);
    const ord = [0, 1, 2].sort((x, y) => rows[y] - rows[x]).map((i) => 'ABC'.charAt(i)).join('＞');
    if (new Set(rows).size !== 3) err.push('nj ties');
    if (j.params.ask === 'order' && j.a !== ord) err.push('nj order ' + JSON.stringify(j.params) + ' ' + j.a + ' ' + ord);
    if (j.params.ask === 'which') {
      const names = j.q.match(/A〜Cは(.*)のいずれか/)[1].split('・').sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y));
      const rank = ord.split('＞').indexOf('ABC'.charAt(j.params.t));
      if (j.a !== names[rank]) err.push('nj which ' + JSON.stringify(j.params));
    }
    // 電池の図：左右の板の名前から－極（なりやすい方）と電子の向き（ア＝左→右）を決める
    const ce2 = genCell(), plates = texts(div(ce2.tbl)).filter((e) => /板$/.test(e.t)).sort((x, y) => x.x - y.x).map((e) => e.t.replace(/板$/, ''));
    const negLeft = ORDER.indexOf(plates[0]) < ORDER.indexOf(plates[1]), negName = negLeft ? plates[0] : plates[1], posName = negLeft ? plates[1] : plates[0];
    const eDir = negLeft ? 'ア' : 'イ', iDir = negLeft ? 'イ' : 'ア';
    const cellExp = { pole: negName + '板が－極で、電子の向きは' + eDir, cur: posName + '板が＋極で、電流の向きは' + iDir }[ce2.params.ask];
    if (cellExp && ce2.a !== cellExp) err.push('cell ' + JSON.stringify(ce2.params) + ' ' + ce2.a);
    if (ce2.params.ask === 'thin' && ce2.a.indexOf(negName + '板：') !== 0) err.push('cell thin');
    // pH試験紙：－極へつないだ側（陰極）に H⁺、＋極側に OH⁻
    const s = genStrip(), st = texts(div(s.tbl)), negX = st.find((e) => /－極へ/.test(e.t)).x;
    const negSide = negX < 170 ? 'ア' : 'イ', posSide = negSide === 'ア' ? 'イ' : 'ア', acid = /塩酸|硫酸/.test(s.q);
    if (s.params.ask === 'dir' && s.a !== (acid ? negSide + '側に赤色' : posSide + '側に青色') + 'が広がる') err.push('strip ' + JSON.stringify(s.params));
    const cu = genCuStrip(), cneg = texts(div(cu.tbl)).find((e) => /－極へ/.test(e.t)).x < 170 ? 'ア' : 'イ';
    if (cu.a.indexOf(cneg + 'の向き') !== 0) err.push('custrip');
    // pH の表
    const ph = genPh(), v = Array.from(div(ph.tbl).querySelectorAll('td')).map((e) => +e.textContent);
    const set = (f) => v.map((x, i) => (f(x) ? 'ABCD'.charAt(i) : '')).filter(Boolean).join('と');
    const phe = { acid: 'ABCD'.charAt(v.indexOf(Math.min(...v))), alk: 'ABCD'.charAt(v.indexOf(Math.max(...v))), pp: set((x) => x > 7), mg: set((x) => x < 7) }[ph.params.ask];
    if (ph.a !== phe) err.push('ph ' + JSON.stringify(ph.params));
    // 中和の表：BTB溶液の色だけから読む
    const ct = genCt(), tr = Array.from(div(ct.tbl).querySelectorAll('tr'));
    const cols = Array.from(tr[3].querySelectorAll('td')).map((e) => e.textContent), na = Array.from(tr[2].querySelectorAll('td')).map((e) => +e.textContent);
    const hcl = +tr[1].querySelector('td').textContent, g = cols.indexOf('緑色');
    const pick = (f) => cols.map((x, i) => (f(x) ? 'ABCDE'.charAt(i) : '')).filter(Boolean).join('と');
    const cte = ct.params.ask === 'dbl' ? na[g] * (+ct.q.match(/同じ塩酸(\d+)cm³/)[1]) / hcl + 'cm³'
      : { h: pick((x) => x === '黄色'), mg: pick((x) => x === '黄色'), oh: pick((x) => x === '青色') }[ct.params.ask];
    if (ct.a !== cte) err.push('ct ' + JSON.stringify(ct.params) + ' ' + ct.a + ' ' + cte);
  }
  // 中和の計算：問題文の数だけから比例で解き直す
  for (let t = 0; t < 1000; t++) {
    const q = genCk(), nums = q.q.match(/(\d+)cm³/g).map((x) => parseInt(x, 10)), a = nums[0], b = nums[1];
    let exp;
    if (q.params.ask === 'need') exp = nums[2] * b / a + 'cm³';
    else if (q.params.ask === 'need2') exp = nums[2] * a / b + 'cm³';
    else if (q.params.ask === 'add') exp = nums[2] * b / a - nums[3] + 'cm³';
    else if (q.params.ask === 'btb') { const need = nums[2] * b / a, y = nums[3]; exp = y < need ? '黄色' : y === need ? '緑色' : '青色'; }
    else exp = (/水酸化ナトリウム水溶液の濃度だけ/.test(q.q) ? b / 2 : b * 2) + 'cm³';
    if (q.a !== exp) err.push('ck ' + JSON.stringify(q.params) + ' ' + q.a + ' ' + exp);
    if (!/^\d+cm³$|色$/.test(q.a)) err.push('ck not integer ' + q.a);
  }
  return Array.from(new Set(err)).slice(0, 30);
}
// ---- ページの中で動かす検査（ここまで） ----

test('静的問題・生成問題・図・解き直しの作り直しに矛盾がない', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(checkAll, { TAGS: FIG_TAGS, ATTRS: FIG_ATTRS });
  expect(res.err).toEqual([]);
  expect(res.bank).toBeGreaterThan(200);
  for (const m of MODES) expect(res.perMode[m], m).toBeGreaterThanOrEqual(14);
});

test('式がつり合い、電子のやりとりの向きと電離の式のまちがい版に紛れがない', async ({ page }) => {
  await page.goto(URL);
  await page.addScriptTag({ content: ionTools.toString() });
  const err = await page.evaluate(checkEquations);
  expect(err).toEqual([]);
});

test('図・表から読みとった値で解き直すと答えになる（計算は問題文の数から）', async ({ page }) => {
  await page.goto(URL);
  const err = await page.evaluate(checkFromFigures);
  expect(err).toEqual([]);
});

test('8モードとも記述式10問の練習プリントが開く', async ({ page, context }) => {
  await page.goto(URL);
  for (const m of MODES) {
    await page.locator('.mode-card[data-mode="' + m + '"]').click();
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.locator('#printMode').click(),
    ]);
    await popup.waitForLoadState();
    const info = await popup.evaluate(() => ({
      probs: document.querySelectorAll('.p').length,
      answers: document.querySelectorAll('.a').length,
      text: Array.from(document.querySelectorAll('.p .q')).map((e) => e.textContent),
    }));
    expect(info.probs, m).toBe(10);
    expect(info.answers, m).toBe(10);
    for (const t of info.text) expect(t, m + ': ' + t).not.toMatch(/正しい|まちがって|あてはまるもの|組み合わせ|次のうち|undefined|NaN/);
    await popup.close();
  }
});
