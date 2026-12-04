// @ts-check
// 電流・磁界マスター（science_js2_denryu_jikai）の回帰テスト。
// ①静的問題: 正解が選択肢にある・選択肢の重複なし・id の重複なし・講師画面を壊す文字（{ } \ ^ _ < >）なし
// ②生成問題: 全生成関数を300回ずつ回して ①と同じ検査＋図が save_answer.php の figure_is_safe() を通る
//   ＋ params から作り直した問題（解き直し ?retry=1）が元と同じ
// ③答え（100バイト）・問題文（255バイト）が記録の上限に収まる
// ④7モードとも記述式10問の練習プリントが作れ、選択肢が無いと解けない問い方が残らない
// ⑤図の中身: 方位磁針の向き・コイルの極・検流計のふれ・磁界の中の導線の向きが物理として正しい
const { test, expect } = require('@playwright/test');

const URL = '/learning/science/science_js2_denryu_jikai.html';
const MODES = ['kairo', 'teikou', 'energy', 'seiden', 'jikai', 'yuudou', 'keisan'];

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
    return { err: Array.from(new Set(err)).slice(0, 30), warn: warn.length, n, bank: BANK.length, perMode };
  }, { TAGS: FIG_TAGS, ATTRS: FIG_ATTRS });
  expect(res.err).toEqual([]);
  expect(res.warn).toBe(0);
  expect(res.bank).toBeGreaterThan(250);
  for (const m of MODES.filter((x) => x !== 'keisan')) expect(res.perMode[m], m).toBeGreaterThan(30);
});

test('図の向き（右ねじ・コイル・電磁誘導・磁界の中の導線）が物理として正しい', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => ({
    // 上から見て、電流が奥へ（⊗）なら時計回り：北の点では東向き、東の点では南向き
    inA: buildWireField({ cur: 'in', at: 'A' }).a, inB: buildWireField({ cur: 'in', at: 'B' }).a,
    outA: buildWireField({ cur: 'out', at: 'A' }).a, outD: buildWireField({ cur: 'out', at: 'D' }).a,
    // 左の導線から入る（前側を上から下へ）＝右はしがN極。コイルの上の外側は内側と逆向き
    coilL: buildCoilField({ enter: 'L', ask: 'end' }).a, coilLQ: buildCoilField({ enter: 'L', ask: 'Q' }).a,
    coilLS: buildCoilField({ enter: 'L', ask: 'S' }).a, coilRP: buildCoilField({ enter: 'R', ask: 'P' }).a,
    // 基準: N極を近づけると右
    indSout: buildInduce({ pole: 'S', move: 'out' }).a, indNout: buildInduce({ pole: 'N', move: 'out' }).a,
    indSin: buildInduce({ pole: 'S', move: 'in' }).a, indStop: buildInduce({ pole: 'N', move: 'stop' }).a,
    // 基準: N極が上・⊙ でイ
    fSout: buildForce({ top: 'S', cur: 'out' }).a, fNin: buildForce({ top: 'N', cur: 'in' }).a,
    fSin: buildForce({ top: 'S', cur: 'in' }).a,
  }));
  expect(r).toEqual({
    inA: '東', inB: '南', outA: '西', outD: '南',
    coilL: '左はしがS極、右はしがN極', coilLQ: '右向き', coilLS: '左向き', coilRP: '左向き',
    indSout: '右にふれる', indNout: '左にふれる', indSin: '左にふれる', indStop: 'ふれない',
    fSout: 'ア', fNin: 'ア', fSin: 'イ',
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
