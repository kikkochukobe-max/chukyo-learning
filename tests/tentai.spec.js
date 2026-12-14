// @ts-check
// 天体マスター（science_js3_tentai）の回帰テスト。
// ①静的問題: 正解が選択肢にある・選択肢の重複なし・id の重複なし・講師画面を壊す文字（{ } \ ^ _ < >）なし
// ②生成問題: 全生成関数を300回ずつ回して ①と同じ検査＋図が save_answer.php の figure_is_safe() を通る
//   ＋ params から作り直した問題（解き直し ?retry=1）が元と同じ
// ③答え（100バイト）・問題文（255バイト）が記録の上限に収まる
//   （図の問題は前置き「図は、…である。」が長く、こえると講師画面で問いの部分が切れる）
// ④7モードとも記述式10問の練習プリントが作れ、選択肢が無いと解けない問い方が残らない
// ⑤図の中身: 月の南中時刻と方位・金星のよい/明けの明星・季節の星座・南中高度・紙テープ・影の形が天文として正しい
const { test, expect } = require('@playwright/test');

const URL = '/learning/science/science_js3_tentai.html';
const MODES = ['uchuu', 'nisshu', 'nenshu', 'kisetsu', 'tsuki', 'kinsei', 'keisan'];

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
  expect(res.bank).toBeGreaterThan(240);
  for (const m of MODES.filter((x) => x !== 'keisan')) expect(res.perMode[m], m).toBeGreaterThanOrEqual(20);
});

test('図の向き（月・金星・季節・自転）と計算が天文として正しい', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    // 月：A＝新月の位置から反時計回りに A,B,C…（st:0,cw:0）。右から太陽の光
    const M = (o) => buildMoon(Object.assign({ side: 'R', st: 0, cw: 0, t: 0, ex: 0, k: 0 }, o));
    const S = (o) => buildSeason(Object.assign({ lean: 'R', st: 0, cw: 0, i: 2, x: 0 }, o));
    return {
      moonTime2: M({ ask: 'time', i: 2 }).a, moonTime6: M({ ask: 'time', i: 6 }).a,
      moonSouth18: M({ ask: 'south', t: 18, i: 2 }).a,
      dir4at18: M({ ask: 'dir', i: 4, t: 18 }).a, dir2at0: M({ ask: 'dir', i: 2, t: 0 }).a,
      dir6at18: M({ ask: 'dir', i: 6, t: 18 }).a,
      // 左から光が来る図でも同じ答え（図の向きによらない）
      leftTime2: M({ side: 'L', ask: 'time', i: 2 }).a,
      eclSun: M({ ask: 'eclipse', i: 0 }).a, eclMoon: M({ ask: 'eclipse', i: 4 }).a,
      // 上弦（i=2）は右半分、下弦（i=6）は左半分が光る
      look2: moonLook(2).right, look6: moonLook(6).right,
      // 金星：地球は下。太陽の左（180°）＝よいの明星で右側が光る、右（0°）＝明けの明星
      v180: venusLook(2).vis + '/' + venusLook(2).right, v0: venusLook(6).vis + '/' + venusLook(6).right,
      vBehind: venusLook(0).vis, vFront: venusLook(4).vis,
      vNearIsBigAndThin: venusLook(3).dist < venusLook(1).dist && venusLook(3).k < venusLook(1).k,
      // 季節：左の地球（180°）が夏至。真夜中＝外向き、明け方＝+90°、夕方＝+270°
      midSummer: S({ ask: 'mid' }).a, dawnSummer: S({ ask: 'dwS' }).a, eveSummer: S({ ask: 'evS' }).a,
      hidSummer: S({ ask: 'hid' }).a, midWinterL: S({ lean: 'L', ask: 'mid' }).a,
      // 自転（0:右＝日の出 2:左＝日の入り 3:下＝真夜中）
      rot0: buildRot({ perm: 0, ask: 'time', i: 0 }).a, rot2: buildRot({ perm: 0, ask: 'time', i: 2 }).a,
      rotSun3: buildRot({ perm: 0, ask: 'sun', i: 3 }).a,
      // 南中高度・板のかたむき・北極星
      altSum35: buildNanchu({ lat: 35, s: 0, ask: 'alt' }).a, altWin35: buildNanchu({ lat: 35, s: 2, ask: 'alt' }).a,
      panel35: buildPanel({ lat: 35, s: 1 }).a, pol40: buildNanchu({ lat: 40, s: 0, ask: 'pol' }).a,
      // 星：北の空は反時計回り 6時間＝90°、南の空は2か月で同じ位置が4時間早い
      north6h: buildNorth({ s: 0, ask: 'h', t0: 20, h: 6, m: 0, nm: 0 }).a === northLabels(0)[3],
      south2m: buildSouth({ s: 0, ask: 'same', t0: 22, h: 0, m: 2, nm: 0 }).a,
      nanchu1m: buildStarCalc({ ask: 'nanchu', v: 1, t0: 24 }).a,
      // 紙テープ：1時間2.4cm、6時〜17時、日の出5時20分・日の入り18時30分
      tapeRise: buildTape({ d: 2.4, t0: 6, n: 12, rise: 320, set: 1110, ask: 'rise', g: 3 }).a,
      tapeSet: buildTape({ d: 2.4, t0: 6, n: 12, rise: 320, set: 1110, ask: 'set', g: 3 }).a,
      tapeLen: buildTape({ d: 2.4, t0: 6, n: 12, rise: 320, set: 1110, ask: 'len', g: 3 }).a,
      // 黒点：像10.9cmで黒点2mm＝地球2個ぶん
      koku: buildKokuten({ D: 10.9, d: 2, ask: 'bai' }).a,
      // 棒の影（真上から見て上が北）：夏至は両はしが南、冬至は1日中北、春分・秋分は東西の直線
      kageSummerEndsSouth: (() => { const s = kagePts('S'); return s[0][0][1] > 46 && s[s.length - 1].slice(-1)[0][1] > 46; })(),
      kageWinterAllNorth: kagePts('W').every((seg) => seg.every((p) => p[1] < 46)),
      kageEquinoxStraight: (() => { const y0 = kagePts('E')[0][0][1]; return kagePts('E').every((seg) => seg.every((p) => Math.abs(p[1] - y0) < 0.6)); })(),
      // 透明半球：夏至の日の出は真東より北寄り、冬至は南寄り
      riseSummerNorth: (() => { const t = sunRiseSet(35, 23.4)[0], v = sunXYZ(35, 23.4, t); return v[0] > 0 && v[1] > 0; })(),
      riseWinterSouth: (() => { const t = sunRiseSet(35, -23.4)[0], v = sunXYZ(35, -23.4, t); return v[0] > 0 && v[1] < 0; })(),
    };
  });
  expect(r).toEqual({
    moonTime2: '夕方（18時）ごろ', moonTime6: '明け方（6時）ごろ', moonSouth18: 'C',
    dir4at18: '東の空', dir2at0: '西の空', dir6at18: '見えない（地平線の下）',
    leftTime2: '夕方（18時）ごろ', eclSun: 'A', eclMoon: 'E', look2: true, look6: false,
    v180: 'evening/true', v0: 'morning/false', vBehind: 'none', vFront: 'none', vNearIsBigAndThin: true,
    midSummer: 'さそり座', dawnSummer: 'ペガスス座', eveSummer: 'しし座', hidSummer: 'オリオン座', midWinterL: 'オリオン座',
    rot0: '日の出（6時）ごろ', rot2: '日の入り（18時）ごろ', rotSun3: '見えない',
    altSum35: '78.4°', altWin35: '31.6°', panel35: '35°', pol40: '40°',
    north6h: true, south2m: '18時', nanchu1m: '22時',
    tapeRise: '5時20分', tapeSet: '18時30分', tapeLen: '13時間10分', koku: '2倍',
    kageSummerEndsSouth: true, kageWinterAllNorth: true, kageEquinoxStraight: true,
    riseSummerNorth: true, riseWinterSouth: true,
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
