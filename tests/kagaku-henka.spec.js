// @ts-check
// 化学変化マスター（science_js2_kagaku_henka）の回帰テスト。
// ①静的問題: 正解が選択肢にある・選択肢の重複なし・id の重複なし・講師画面を壊す文字（{ } \ ^ _ < >）なし
// ②生成問題: 全生成関数を300回ずつ回して ①と同じ検査＋図が save_answer.php の figure_is_safe() を通る
//   ＋ params から作り直した問題（解き直し ?retry=1）が元と同じ
// ③答え（100バイト）・問題文（255バイト）が記録の上限に収まる
//   （グラフ・加熱の回数の問いは前置きが長い。前置きを足すとここで落ちる）
// ④化学反応式: EQ の全式で左右の原子の数がつり合う（ツールとは別に書いた数え方で照合）。
//   係数の□は 1〜4 のうちつり合うのが答えの1つだけ。「正しい反応式を選ぶ」のまちがい版は、
//   つり合わないか・分子を原子のまま書いたか・左右が逆のどれか
// ⑤計算の答え: 金属と酸素（銅4：1・マグネシウム3：2）・加熱の回数・酸化銅の還元・炭酸カルシウムと塩酸
//   （表から読み直す）・グラフ・電気分解・粒子の数を、問題の params から別の式で計算しなおして照合
// ⑥9モードとも記述式10問の練習プリントが作れ、選択肢が無いと解けない問い方が残らない
const { test, expect } = require('@playwright/test');

const URL = '/learning/science/science_js2_kagaku_henka.html';
const MODES = ['bunkai', 'ryuushi', 'kigou', 'hannou', 'musubi', 'sanka', 'netsu', 'hozon', 'wariai'];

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

test('静的問題・生成問題・図・解き直しの作り直しに矛盾がない', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ TAGS, ATTRS }) => {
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
        if (/[{}\\^_<>]/.test(String(t))) err.push(w + ': forbidden char ' + String(t).slice(0, 30));
        if (/NaN|undefined|Infinity/.test(String(t))) err.push(w + ': bad value ' + String(t).slice(0, 30));
      }
      if (bytes(q.a) > 100) err.push(w + ': answer over 100B');
      if (bytes(q.q) > 255) warn.push(w + ': q over 255B');
      if (q.tbl) { const f = figSafe(q.tbl); if (f) err.push(w + ': figure ' + f); }
    }
    const ids = new Set();
    for (const q of BANK) {
      if (ids.has(q.id)) err.push('dup id ' + q.id); ids.add(q.id);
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
          if (!r || r.q !== q.q || r.a !== q.a || (r.tbl || '') !== (q.tbl || '') ||
              r.c.slice().sort().join('|') !== q.c.slice().sort().join('|')) err.push(w + ': rebuild differs');
        }
      });
    }
    const perMode = {};
    for (const m of Object.keys(MODES)) perMode[m] = countMode(m);
    return { err: Array.from(new Set(err)).slice(0, 30), warn: warn.slice(0, 10), n, bank: BANK.length, perMode };
  }, { TAGS: FIG_TAGS, ATTRS: FIG_ATTRS });
  expect(res.err).toEqual([]);
  expect(res.warn).toEqual([]);
  expect(res.bank).toBeGreaterThan(200);
  for (const m of MODES) expect(res.perMode[m], m).toBeGreaterThanOrEqual(14);
});

test('化学反応式がつり合い、係数・正しい反応式の選択肢に紛れがない', async ({ page }) => {
  await page.goto(URL);
  const err = await page.evaluate(() => {
    const err = [];
    // ツールの atomsOf を使わずに数える
    const cnt = (f) => { const o = {}; f.replace(/([A-Z][a-z]?)(\d*)/g, (_, e, d) => { o[e] = (o[e] || 0) + (d ? +d : 1); return ''; }); return o; };
    const side = (ts) => { const o = {}; for (const t of ts) { const a = cnt(t[1]); for (const k in a) o[k] = (o[k] || 0) + a[k] * t[0]; } return o; };
    const same = (a, b) => [...Object.keys(a), ...Object.keys(b)].every((k) => a[k] === b[k]);
    EQ.forEach((e) => { if (!same(side(e.L), side(e.R))) err.push('unbalanced ' + e.n); });
    EQ.forEach((e, i) => {
      e.L.concat(e.R).forEach((_, t) => {
        const q = buildCoef({ gen: 'coef', e: i, t });
        const ok = [1, 2, 3, 4].filter((v) => {
          const L = e.L.map((x) => x.slice()), R = e.R.map((x) => x.slice());
          (t < L.length ? L[t] : R[t - L.length])[0] = v;
          return same(side(L), side(R));
        }).map(String);
        if (ok.length !== 1 || ok[0] !== q.a) err.push('coef ' + e.n + ' t' + t + ' ok=' + ok + ' a=' + q.a);
      });
    });
    const SUBN = '₀₁₂₃₄₅₆₇₈₉';
    const parse = (x) => x.split(' + ').map((t) => {
      const m = /^(\d*)(.*)$/.exec(t);
      return [m[1] ? +m[1] : 1, m[2].replace(/[₀-₉]/g, (c) => String(SUBN.indexOf(c)))];
    });
    EQ.forEach((e, i) => {
      const good = eqOf(i), rev = eqStr(e.R, e.L);
      for (const s of eqWrongs(i)) {
        if (s === good) err.push('wrong==good ' + e.n);
        const [l, r] = s.split(' → ');
        const L = parse(l), R = parse(r);
        const atomized = L.concat(R).some((t) => /^(H|O|N|Cl)$/.test(t[1]));
        if (same(side(L), side(R)) && !atomized && s !== rev) err.push('balanced distractor ' + e.n + ': ' + s);
      }
    });
    return err;
  });
  expect(err).toEqual([]);
});

test('計算問題の答えが params から別に計算した値と一致する', async ({ page }) => {
  await page.goto(URL);
  const err = await page.evaluate(() => {
    const err = [];
    const gs = (h) => (Math.round(h) / 100).toFixed(2).replace(/0$/, '') + 'g';
    for (let t = 0; t < 1000; t++) {
      // 金属と酸素
      const q = genMass(), p = q.params, a = p.mt === 'cu' ? 4 : 3, b = p.mt === 'cu' ? 1 : 2;
      let exp;
      if (p.ask === 'left') {
        const nums = q.q.match(/[\d.]+(?=g)/g).map(Number);   // 問題文の「はじめの質量」「加熱後の質量」
        exp = gs(Math.round((nums[0] - (nums[1] - nums[0]) * a / b) * 100));
      } else {
        const m = (p.mt === 'cu' ? 20 : 30) * p.k;
        exp = gs({ ox: m * (a + b) / a, o2: m * b / a, mfromox: m, o2fromox: m * b / a }[p.ask]);
      }
      if (q.a !== exp) err.push('mass ' + JSON.stringify(p) + ' ' + q.a + ' ' + exp);
      // 加熱の回数（3回目から一定）
      const k = genKs(), kp = k.params, A = kp.mt === 'cu' ? 4 : 3, B = kp.mt === 'cu' ? 1 : 2, m2 = (kp.mt === 'cu' ? 40 : 30) * kp.k;
      const e2 = { max: gs(m2 * B / A), ratio: kp.mt === 'cu' ? '4：1' : '3：2', left1: gs(m2 - kp.o1 * A / B) }[kp.ask];
      if (k.a !== e2) err.push('ks ' + JSON.stringify(kp) + ' ' + k.a + ' ' + e2);
      if (!(kp.o1 < kp.o2 && kp.o2 < m2 * B / A)) err.push('ks order ' + JSON.stringify(kp));
      // 酸化銅の還元 酸化銅：炭素：銅：二酸化炭素＝40：3：32：11
      const kk = genKk(), pp = kk.params, cuo = 80 * pp.t;
      const e3 = { cu: gs(cuo * 32 / 40), c: gs(cuo * 3 / 40), co2: gs(cuo * 11 / 40), o: gs(cuo * 8 / 40) }[pp.ask];
      if (kk.a !== e3) err.push('kk ' + JSON.stringify(pp) + ' ' + kk.a + ' ' + e3);
      // 炭酸カルシウムと塩酸：表の数だけから読み直す
      const st = genSt(), sp = st.params;
      const cells = st.tbl.match(/<td[^>]*>([\d.]+)<\/td>/g).map((x) => parseFloat(x.replace(/<[^>]*>/g, '')));
      const bef = cells.slice(0, 5), aft = cells.slice(5, 10), diff = bef.map((v, i) => Math.round((v - aft[i]) * 100));
      const Lr = Math.round(Math.max(...diff) / 0.44);
      const e4 = { gas: gs(diff[sp.x - 1]), just: gs(Lr), left: gs(500 - Lr), dbl: gs(Math.min(500, 2 * Lr) * 0.44) }[sp.ask];
      if (st.a !== e4) err.push('st ' + JSON.stringify(sp) + ' ' + st.a + ' ' + e4);
      // グラフ
      const gq = genGraph(), gp = gq.params;
      if (gp.ask === 'calc') {
        const gm = (gp.mt === 'cu' ? 20 : 30) * gp.k, ga = gp.mt === 'cu' ? 4 : 3, gb = gp.mt === 'cu' ? 1 : 2;
        const e5 = gs(gp.y === 'o2' ? gm * gb / ga : gm * (ga + gb) / ga);
        if (gq.a !== e5) err.push('graph ' + JSON.stringify(gp) + ' ' + gq.a + ' ' + e5);
      }
      // 水の電気分解：陰極（－極）側が水素
      const dq = genDk(), dp = dq.params;
      if (dp.ask === 'gas' && dq.a !== (dp.s === dp.neg ? '水素' : '酸素')) err.push('dk ' + JSON.stringify(dp));
      if (dp.ask === 'vol' && dq.a !== (dp.s === dp.neg ? dp.v / 2 : dp.v * 2) + '目盛り') err.push('dk vol ' + JSON.stringify(dp));
      // 粒子の数：係数の比
      const cq = genCnt(), cp = cq.params, all = EQ[cp.e].L.concat(EQ[cp.e].R);
      if (cq.a !== (all[cp.b][0] * cp.t) + '個') err.push('cnt ' + JSON.stringify(cp));
    }
    return Array.from(new Set(err)).slice(0, 30);
  });
  expect(err).toEqual([]);
});

test('9モードとも記述式10問の練習プリントが開く', async ({ page, context }) => {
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
