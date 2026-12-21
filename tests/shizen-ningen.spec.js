// @ts-check
// 自然と人間マスター（science_js3_shizen_ningen）の回帰テスト。
// ①静的問題: 正解が選択肢にある・選択肢の重複なし・id の重複なし・講師画面を壊す文字（{ } \ ^ _ < >）なし
// ②生成問題: 全生成関数を300回ずつ回して ①と同じ検査＋図が save_answer.php の figure_is_safe() を通る
//   ＋ params から作り直した問題（解き直し ?retry=1）が元と同じ
// ③答え（100バイト）・問題文（255バイト）が記録の上限に収まる
//   （食物連鎖の外来生物の問いは生物名が長いとこえやすい。前置きを足すとここで落ちる）
// ④7モードとも記述式10問の練習プリントが作れ、選択肢が無いと解けない問い方が残らない
// ⑤図の中身: 食物連鎖（外来生物）・数量ピラミッド・水質階級・標本調査・気孔・プラスチックの浮き沈みが正しい
const { test, expect } = require('@playwright/test');

const URL = '/learning/science/science_js3_shizen_ningen.html';
const MODES = ['tsuriai', 'bunkai', 'junkan', 'sozai', 'gijutsu', 'kankyo', 'jizoku'];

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
    for (const q of BANK) perMode[CAT_MODE[q.cat]] = (perMode[CAT_MODE[q.cat]] || 0) + 1;
    return { err: Array.from(new Set(err)).slice(0, 30), warn: warn.slice(0, 10), n, bank: BANK.length, perMode };
  }, { TAGS: FIG_TAGS, ATTRS: FIG_ATTRS });
  expect(res.err).toEqual([]);
  expect(res.warn).toEqual([]);
  expect(res.bank).toBeGreaterThan(250);
  for (const m of MODES) expect(res.perMode[m], m).toBeGreaterThanOrEqual(15);
});

test('図の生成問題の答えが理科として正しい', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => ({
    // 食物連鎖（0＝生産者 … 3＝いちばん上）。外来生物が k を食べると、k とその上は減り、下は増・減が交互
    alien0: alienChange(0).join(), alien1: alienChange(1).join(),
    alien2: alienChange(2).join(), alien3: alienChange(3).join(),
    alienK2: buildChain({ gen: 'chain', ch: 0, ask: 'alien', k: 2 }).a,
    prod: buildChain({ gen: 'chain', ch: 1, ask: 'prod', k: 0 }).a,
    least: buildChain({ gen: 'chain', ch: 2, ask: 'least', k: 0 }).a,
    // 数量ピラミッド（A＝いちばん上）。B がふえると A（食べる側）はふえ、C（食べられる側）はへる
    pyrB: buildPyr({ gen: 'pyr', ask: 'chg', x: 1, d: 1 }).a,
    pyrCdown: buildPyr({ gen: 'pyr', ask: 'chg', x: 2, d: -1 }).a,
    pyrD: buildPyr({ gen: 'pyr', ask: 'role', x: 3, d: 1 }).a,
    // 水質：X＝Ⅲ・Y＝Ⅰ・Z＝Ⅳ
    wqClean: buildWq({ gen: 'wq', c: '203', r: '000', ask: 'clean', s: 0 }).a,
    wqDirty: buildWq({ gen: 'wq', c: '203', r: '000', ask: 'dirty', s: 0 }).a,
    wqLv: buildWq({ gen: 'wq', c: '203', r: '000', ask: 'lv', s: 1 }).a,
    // 標本調査 100×50÷2、気孔 8÷50
    mark: buildMark({ gen: 'mark', a: 0, M: 100, n: 50, m: 2 }).a,
    kikou: buildKikou({ gen: 'kikou', T: 50, d: 8 }).a,
    // 密度：ポリスチレン1.06は水に沈み飽和食塩水（約1.2）に浮く、ポリ塩化ビニルはどちらにも沈む
    plaPS: buildPla({ gen: 'pla', k: 2, v: 5, ask: 'float' }).a,
    plaPVC: buildPla({ gen: 'pla', k: 4, v: 4, ask: 'float' }).a,
    plaPE: buildPla({ gen: 'pla', k: 0, v: 10, ask: 'float' }).a,
    // 水力発電：ダムの水がもつのは位置エネルギー
    conv: buildConv({ gen: 'conv', h: 2, b: 0 }).a,
  }));
  expect(r).toEqual({
    alien0: '減少,減少,減少,減少', alien1: '増加,減少,減少,減少',
    alien2: '減少,増加,減少,減少', alien3: '増加,減少,増加,減少',
    alienK2: 'カエル', prod: '植物プランクトン', least: 'タカ',
    pyrB: 'Aは増加し、Cは減少する', pyrCdown: 'Bは減少し、Dは増加する', pyrD: '生産者（植物）',
    wqClean: '地点Y', wqDirty: '地点Z', wqLv: '水質階級Ⅰ（きれいな水）',
    mark: '2500匹', kikou: '16%',
    plaPS: '水には沈み、飽和食塩水には浮く', plaPVC: '水にも飽和食塩水にも沈む', plaPE: '水にも飽和食塩水にも浮く',
    conv: '位置エネルギー',
  });
});

test('7モードとも記述式10問の練習プリントが開く', async ({ page, context }) => {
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
    for (const t of info.text) expect(t, m + ': ' + t).not.toMatch(/正しい|まちがって|あてはまるもの|組み合わせ|undefined|NaN/);
    await popup.close();
  }
});
