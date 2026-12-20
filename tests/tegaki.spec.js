/* 手書き英単語 中1（english_js1_tegaki）の回帰テスト（ネットにはつながない）
   ・単語データが英単語練習（english_js_eitango）の中1データの「1語の単語」と一致する
   ・線の字（tests/fixtures/tegaki-font.js）で書いた中1の全単語が、1文字＝1かたまりに分かれる
   ・採点：Google が実際に返した候補の形で、正しいつづりは正解・つづりのまちがいは不正解
     （1文字のかたまりの下位の「po」「ai」、2文字のかたまりの入れかわった読みで文字を足せない）
   ・パッドに書く → 読みとり（Google は偽物）→ こたえあわせ → 記録・はんこ まで通る
   ・誤答の記録（{cat,en}）から ?retry=1 で同じ単語が出て、同じ params を送り返す
   ・練習：採点しない（Google に送らない・記録しない）・何回でも書ける・スライダーで見返せる・お手本の見る／かくす
   ※ 本物の Google で534語を読ませる確認は、このテストではしない（ネットと Google しだいになるため）。 */
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const URL = '/learning/english/english_js1_tegaki.html';
const FONT = path.join(__dirname, 'fixtures', 'tegaki-font.js');

// 英単語練習の JHS1_DATA / JHS2_DATA / JHS3_DATA を読む
function eitangoData(name, nextName) {
  const src = fs.readFileSync(path.join(__dirname, '..', 'learning', 'english', '新english_js_eitango.html'), 'utf8');
  const s = src.indexOf('const ' + name + ' = [');
  let block;
  if (nextName) { block = src.slice(s, src.indexOf('const ' + nextName + ' = [')); block = block.slice(0, block.lastIndexOf('];') + 2); }
  else {
    block = src.slice(s); let d = 0, i = block.indexOf('[');
    for (; i < block.length; i++) { const c = block[i]; if (c === '[') d++; else if (c === ']') { d--; if (!d) break; } }
    block = block.slice(0, i + 1) + ';';
  }
  const ctx = {}; vm.runInNewContext(block.replace('const ' + name, name), ctx);
  return ctx[name];
}

test('単語データが英単語練習の中1・中2・中3（1語の単語）と一致する', async ({ page }) => {
  const want = (d) => d.map(g => g.words.filter(w => /^[A-Za-z]+$/.test(w.en)).map(w => [w.en, w.jp])).filter(ws => ws.length);
  await page.goto(URL);
  const got = await page.evaluate(() => [WORD_DATA, WORD_DATA_2, WORD_DATA_3].map(d => d.map(g => g.words.map(w => [w.en, w.jp]))));
  expect(got[0]).toEqual(want(eitangoData('JHS1_DATA', 'JHS2_DATA')));
  expect(got[1]).toEqual(want(eitangoData('JHS2_DATA', 'JHS3_DATA')));
  expect(got[2]).toEqual(want(eitangoData('JHS3_DATA')));
  expect(got.map(d => d.reduce((a, ws) => a + ws.length, 0))).toEqual([534, 424, 349]);
  // 中1の id は組み込みのときのまま（解き直しの {cat} に入っている）・3学年でぶつからない
  const ids = await page.evaluate(() => GROUPS.map(g => g.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.slice(0, 3)).toEqual(['u0', 'u1p1', 'u1p2']);
});

test('中1〜中3の全単語が、線の字で書くと1文字＝1かたまりに分かれる', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await page.goto(URL);
  const bad = await page.evaluate(() => {
    const words = [...new Set(GROUPS.flatMap(g => g.words.map(w => w.en.toLowerCase())))];
    const out = [];
    // 字の間をふつうにあけたとき（せまく書くと、くっついた2文字が1かたまりになる＝それは採点できるので数えない）
    for (const opt of [{ gap: .25 }, { gap: .18, scale: 46 }]) {
      for (const w of words) {
        const n = TG.clusterStrokes(TegakiFont.inkFor(w, opt).strokes).length;
        if (n !== w.length) out.push(JSON.stringify(opt) + ' ' + w + ' ' + n);
      }
    }
    // i・j の点が少し右にずれても棒とくっつく
    const ink = TegakiFont.inkFor('ji').strokes;
    ink[1][0] = ink[1][0].map(x => x + 6); ink[3][0] = ink[3][0].map(x => x + 6);
    if (TG.clusterStrokes(ink).length !== 2) out.push('dot shift');
    return out;
  });
  expect(bad).toEqual([]);
});

/* Google が実際に返した候補（2026-12。線の字で書いたもの） */
const R = {
  f: ['f', 'F', 't', '+', '-', 'f'], r: ['r', 'rr', 'p', 'R', 'r ', 'f'], i: ['i', ';', 'I', '¡', '|', 'il'],
  e: ['e', 'E', 't', '0', 'c', 'l'], n: ['n', 'h', 'm', '1', 'i'], d: ['d', 'l', 'a', 'o', 'od'],
  b: ['b', 'l', '6', 'b', 'o', '1'], c: ['C', 'c', '(', '0', 'o'], o: ['0', 'o', 'O', '°', '0', 'O'],
  a: ['OI', 'o', 'a', 'O', 'ai', 'oi'], u: ['u', 'U', '.', 'w', 'l'], s: ['s', 'S', '5', '8', '9', 'g'],
  p: ['10', 'p', '1', 'P', 'po', 'I'], t: ['t', '[', 'f', 'T', '5', 'l'], h: ['h', 'n', 'H', 'hn', 'nh', 'h '],
  w: ['W', 'w', '.', 'u', 'v', 'U'], l: ['1', '|', 'l', 'I', 'i'], dot: ['.', ',', "'", '`'],
  et: ['et', 'te', 'ef', 'e+'],
  m: ['m', 'n', 'M', 'rn', 'nn'],   // 線の字の m（n が2番目に来る）
};
test('採点：正しいつづりは正解、つづりのまちがいは不正解', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate((R) => {
    const recs = (keys, smallAt) => keys.map((k, i) => ({ raw: R[k], cands: TG.normCands(R[k]), small: i === smallAt }));
    const T = (target, keys, smallAt) => TG.canSpell(target, recs(keys, smallAt));
    return {
      friend: T('friend', ['f', 'r', 'i', 'e', 'n', 'd']),
      frend: T('friend', ['f', 'r', 'e', 'n', 'd']),
      because: T('because', ['b', 'e', 'c', 'a', 'u', 's', 'e']),
      becouse: T('because', ['b', 'e', 'c', 'o', 'u', 's', 'e']),
      becuse: T('because', ['b', 'e', 'c', 'u', 's', 'e']),
      poster: T('poster', ['p', 'o', 's', 't', 'e', 'r']),
      pster: T('poster', ['p', 's', 't', 'e', 'r']),
      hawaii: T('Hawaii', ['h', 'a', 'w', 'a', 'i', 'i']),
      hawai: T('Hawaii', ['h', 'a', 'w', 'a', 'i']),
      school: T('school', ['s', 'c', 'h', 'o', 'o', 'l']),
      tell_et: T('tell', ['t', 'e', 'l', 'l']),
      etll: T('tell', ['et', 'l', 'l']),          // 2文字のかたまり「et」の下位の「te」は使えない
      withDot: T('friend', ['f', 'r', 'i', 'e', 'n', 'd', 'dot'], 6),   // 小さな点は読まなくてよい
      menu: T('menu', ['m', 'e', 'n', 'u']),
      nemu: T('menu', ['n', 'e', 'm', 'u']),      // m と n の入れかえ（govermnent・Demnark と同じ）は正解にしない
      nan: T('man', ['n', 'a', 'n']),             // n と読めた字で m の代わりはしない
      hen: T('hen', ['h', 'e', 'n']),
      nhe: T('hen', ['n', 'e', 'h']),             // n と h の入れかえ（etnhic）も正解にしない
      see: T('set', ['s', 'e', 'e']),       // e と読めた字で t の代わりはしない（字の間がせまいと etacher が正解になった）
      set: T('set', ['s', 'e', 't']),
      lit_a: TG.literalOf(recs(['c', 'a', 't'])),
      lit_p: TG.literalOf(recs(['p', 'e', 'n'])),
    };
  }, R);
  expect(res.friend).toBe(true);
  expect(res.menu).toBe(true);
  expect(res.nemu).toBe(false);
  expect(res.nan).toBe(false);
  expect(res.hen).toBe(true);
  expect(res.nhe).toBe(false);
  expect(res.see).toBe(false);
  expect(res.set).toBe(true);
  expect(res.frend).toBe(false);
  expect(res.because).toBe(true);
  expect(res.becouse).toBe(false);
  expect(res.becuse).toBe(false);
  expect(res.poster).toBe(true);
  expect(res.pster).toBe(false);
  expect(res.hawaii).toBe(true);
  expect(res.hawai).toBe(false);
  expect(res.school).toBe(true);
  expect(res.tell_et).toBe(true);
  expect(res.etll).toBe(false);
  expect(res.withDot).toBe(true);
  // 「OI」「10」のような読みは飛ばして、英字1文字の読みを出す
  expect(res.lit_a).toBe('cot');
  expect(res.lit_p).toBe('pen');
});

/* ---- 画面を通す（Google は偽物） ---- */
// 偽の Google：かたまりごとに、線の形を「線の字」26文字と見くらべて、いちばん近い字を返す
// （どの単語をいつ読ませても、書いた字が返る。続けて書いたとき、前の単語をあとから読ませても合う）
const Font = require('./fixtures/tegaki-font.js');
function segsOf(strokes) {
  let minX = Infinity; strokes.forEach(s => s[0].forEach(x => { if (x < minX) minX = x; }));
  const segs = [], pts = [];
  strokes.forEach(s => {
    const xs = s[0].map(x => x - minX), ys = s[1];
    if (xs.length === 1) { segs.push([xs[0], ys[0], xs[0], ys[0]]); pts.push([xs[0], ys[0]]); }
    for (let i = 1; i < xs.length; i++) {
      const g = [xs[i - 1], ys[i - 1], xs[i], ys[i]]; segs.push(g);
      const n = Math.max(1, Math.ceil(Math.hypot(g[2] - g[0], g[3] - g[1]) / 3));   // 線の上に3pxおきに点を打つ（角だけだと x と z が見分けられない）
      for (let k = 0; k <= n; k++) pts.push([g[0] + (g[2] - g[0]) * k / n, g[1] + (g[3] - g[1]) * k / n]);
    }
  });
  return { segs, pts };
}
function dSeg(p, g) {
  const vx = g[2] - g[0], vy = g[3] - g[1], L = vx * vx + vy * vy;
  let t = L ? ((p[0] - g[0]) * vx + (p[1] - g[1]) * vy) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - g[0] - t * vx, p[1] - g[1] - t * vy);
}
// A の点から B の線までの距離の「平均」と「いちばん遠い所」（a と o は棒1本の差なので、平均だけだと画面の丸めで入れかわる）
function far(A, B) {
  let sum = 0, mx = 0;
  A.pts.forEach(p => { const d = Math.min(...B.segs.map(g => dSeg(p, g))); sum += d; if (d > mx) mx = d; });
  return sum / A.pts.length + mx;
}
const TEMPL = Font.letters.map(L => ({ L, g: segsOf(Font.inkFor(L, { ox: 0 }).strokes) }));
// 書き欄の大きさしだいで線が上下に数px ずれる（l が i の棒と点に重なって読みちがえる）ので、上下にずらして一番合う所でくらべる
function readLetter(ink) {
  let best = null, bd = Infinity;
  for (let dy = -10; dy <= 10; dy += 2) {
    const g = segsOf(ink.map(s => [s[0], s[1].map(y => y + dy), s[2]]));
    TEMPL.forEach(t => { const d = far(g, t.g) + far(t.g, g); if (d < bd) { bd = d; best = t.L; } });
  }
  return best;
}
async function fakeGoogle(page) {
  const seen = [];
  await page.route('https://inputtools.google.com/**', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    seen.push(body.requests.length);
    const out = body.requests.map((r, i) => { const L = readLetter(r.ink); return ['id' + i, [L, L.toUpperCase()], [], {}]; });
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(['SUCCESS', out]) });
  });
  return seen;
}
// パッドに word を書く（線の字の論理座標 → 画面の座標）
async function writeWord(page, word) {
  const strokes = await page.evaluate((w) => {
    window.__letters = w.split('');
    const ink = TegakiFont.inkFor(w).strokes;
    const r = document.getElementById('pad').getBoundingClientRect();
    return ink.map(s => s[0].map((x, i) => [r.left + x / pad.LW * r.width, r.top + s[1][i] / TG.LH * r.height]));
  }, word);
  for (const s of strokes) {
    await page.mouse.move(s[0][0], s[0][1]);
    await page.mouse.down();
    for (let i = 1; i < s.length; i++) await page.mouse.move(s[i][0], s[i][1], { steps: 2 });
    await page.mouse.up();
  }
}
async function stubDivp(page) {
  await page.evaluate(() => {
    window._sent = []; window._hanko = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
    window.Divp.correct = (sel) => { window._hanko.push(sel); };
    window.Divp.incorrect = () => {};
  });
}
async function startGroup(page, gid) {
  await page.click('.grp-card[data-gid="' + gid + '"]');
  await expect(page.locator('#scr-play')).toBeVisible();
}
// いま出ている単語を、つづりを変えて書く
async function curWord(page) { return page.evaluate(() => S.items[S.idx].w.en); }

test('書く → 読みとり → こたえあわせ → 記録・はんこ（正解と誤答）', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  const seen = await fakeGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  await startGroup(page, 'u1p1');

  // 正解
  const w1 = await curWord(page);
  await writeWord(page, w1.toLowerCase());
  await expect(page.locator('#reading-text')).toHaveText(w1.toLowerCase());
  expect(seen[seen.length - 1]).toBe(w1.length);          // 1文字＝1かたまりで送った
  await page.click('#btn-check');
  await expect(page.locator('#judge')).toBeVisible();
  await expect(page.locator('#judge')).toHaveClass(/ok/);
  let sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  expect(sent[0].ok).toBe(true);
  expect(sent[0].p.question_key).toBe('write');
  expect(sent[0].p.question_params).toEqual({ cat: 'u1p1', en: w1 });
  expect(sent[0].p.correct_answer).toBe(w1);
  expect(await page.evaluate(() => window._hanko)).toEqual(['#q-card']);

  // 誤答（最後の1文字をぬかす。1文字の単語なら1文字足す）
  await page.click('#btn-next');
  const w2 = await curWord(page);
  const miss = w2.length > 1 ? w2.toLowerCase().slice(0, -1) : w2.toLowerCase() + 'x';
  await writeWord(page, miss);
  await expect(page.locator('#reading-text')).toHaveText(miss);
  await page.click('#btn-check');
  await expect(page.locator('#judge')).toHaveClass(/ng/);
  await expect(page.locator('#j-word')).toHaveText(w2);
  sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(2);
  expect(sent[1].ok).toBe(false);
  expect(sent[1].p.wrong_answer).toBe(miss);
  expect(sent[1].p.question_params).toEqual({ cat: 'u1p1', en: w2 });

  // わからない＝誤答で記録
  await page.click('#btn-next');
  await page.click('#btn-giveup');
  sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(3);
  expect(sent[2].ok).toBe(false);
});

test('1画もどす・ぜんぶけす で読みとりも消える／書くまでこたえあわせは押せない', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await fakeGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  await startGroup(page, 'u0');
  await expect(page.locator('#btn-check')).toBeDisabled();
  await writeWord(page, 'ab');
  await expect(page.locator('#reading-text')).toHaveText('ab');
  await expect(page.locator('#btn-check')).toBeEnabled();
  await page.click('#btn-clear');
  await expect(page.locator('#reading-text')).toHaveText('');
  await expect(page.locator('#btn-check')).toBeDisabled();
  expect(await page.evaluate(() => pad.strokes.length)).toBe(0);
  await writeWord(page, 'l');
  await page.click('#btn-undo');
  expect(await page.evaluate(() => pad.strokes.length)).toBe(0);
});

test('通信できないときは採点せず、そのことを出す', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await page.route('https://inputtools.google.com/**', route => route.abort());
  await page.goto(URL);
  await stubDivp(page);
  await startGroup(page, 'u0');
  await writeWord(page, 'hi');
  await page.click('#btn-check');
  await expect(page.locator('#reading-status')).toContainText('通信');
  await expect(page.locator('#judge')).toBeHidden();
  expect(await page.evaluate(() => window._sent.length)).toBe(0);
});

test('誤答の記録 {cat,en} から ?retry=1 で同じ単語が出て、同じ params を送り返す', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await fakeGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  const params = { cat: 'u3p3', en: 'library' };
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_key: 'write', question_params: params, params_hash: 'x' }]);
    return window.initRetry();
  }, params);
  await expect(page.locator('#tb-title')).toHaveText('まちがい直し');
  await expect(page.locator('#tb-count')).toHaveText('1 / 1');
  expect(await curWord(page)).toBe('library');
  await writeWord(page, 'library');
  await page.click('#btn-check');
  await expect(page.locator('#judge')).toHaveClass(/ok/);
  const sent = await page.evaluate(() => window._sent);
  expect(sent[0].p.question_params).toEqual(params);
});

test('学年：中2・中3を選べて端末に覚える・記録の question_key は学年ごと（write / write2 / write3）・解き直しも学年の key のまま', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await fakeGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  const on = () => page.evaluate(() => [...document.querySelectorAll('#grade-sw button.on')].map(b => b.textContent));
  expect(await on()).toEqual(['中1']);                      // はじめは中1
  await expect(page.locator('.grp-card[data-gid="u1p1"]')).toHaveCount(1);
  await page.click('#grade-sw button[data-grade="2"]');
  expect(await on()).toEqual(['中2']);
  await expect(page.locator('.grp-card[data-gid="u1p1"]')).toHaveCount(0);
  await expect(page.locator('.grp-card[data-gid="h2u1p1"]')).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem('divp_tegaki_grade'))).toBe('2');
  await page.reload();
  await stubDivp(page);
  expect(await on()).toEqual(['中2']);                      // 開き直しても中2

  await page.click('.grp-card[data-gid="h2u1p1"]');
  await expect(page.locator('#tb-title')).toHaveText('中2 Unit 1 Part 1');
  await page.evaluate(() => { S.items = S.items.filter(x => x.w.en === 'golden'); S.idx = 0; renderQ(); });
  await writeWord(page, 'golden');
  await page.click('#btn-check');
  await expect(page.locator('#judge')).toHaveClass(/ok/);
  let sent = await page.evaluate(() => window._sent);
  expect(sent[0].p.question_key).toBe('write2');
  expect(sent[0].p.question_params).toEqual({ cat: 'h2u1p1', en: 'golden' });

  // 中3の誤答の記録から ?retry=1 → 同じ単語・同じ key と params を送り返す
  const params = { cat: 'h3u1p1', en: 'been' };
  await page.evaluate((params) => {
    window._sent = [];
    window.Divp.getRetries = () => Promise.resolve([
      { question_key: 'write3', question_params: params, params_hash: 'x' },
      { question_key: 'other', question_params: { cat: 'u0', en: 'nice' }, params_hash: 'y' },
    ]);
    return window.initRetry();
  }, params);
  await expect(page.locator('#tb-count')).toHaveText('1 / 1');
  expect(await curWord(page)).toBe('been');
  await writeWord(page, 'been');
  await page.click('#btn-check');
  sent = await page.evaluate(() => window._sent);
  expect(sent[0].p.question_key).toBe('write3');
  expect(sent[0].p.question_params).toEqual(params);
});

test('Google が一部のかたまりを空で返したら送り直し、それでも空なら採点しない', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  let calls = 0, mode = 'once';
  await page.route('https://inputtools.google.com/**', async (route) => {
    calls++;
    const body = JSON.parse(route.request().postData() || '{}');
    const L = await page.evaluate(() => window.__letters || []);
    const empty = mode === 'always' || (mode === 'once' && calls === 1);
    const out = body.requests.map((r, i) => ['id', (empty && i === 1) ? [] : [L[i]], [], {}]);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(['SUCCESS', out]) });
  });
  await page.goto(URL);
  await stubDivp(page);
  await startGroup(page, 'u0');
  await page.evaluate(() => {   // 2文字目を空にするので、2文字以上の単語に固定する
    const g = GROUPS.find(x => x.id === 'u0');
    S.items = ['hello', 'name'].map(en => ({ w: g.words.find(x => x.en === en), g })); S.idx = 0; renderQ();
  });
  // 1回目だけ空 → 自動で送り直して、ふつうに読める
  const w = 'hello';
  await writeWord(page, w);
  await expect(page.locator('#reading-text')).toHaveText(w);
  expect(calls).toBe(2);
  await page.click('#btn-check');
  await expect(page.locator('#judge')).toHaveClass(/ok/);
  // ずっと空 → 「?」を出して採点しない（不正解の記録も付けない）
  await page.click('#btn-next');
  mode = 'always';
  await writeWord(page, 'abc');
  await expect(page.locator('#reading-text')).toHaveText('a?c');
  await page.click('#btn-check');
  await expect(page.locator('#reading-status')).toContainText('読みとれない文字');
  await expect(page.locator('#judge')).toBeHidden();
  expect(await page.evaluate(() => window._sent.length)).toBe(1);
});

/* ---- 練習モード（採点しない・記録しない） ---- */
// 練習の書き欄に word を書く。書く場所は書き欄の上の位置（世界座標）で決める：
// いまの単語の線の右に単語の間をあけて（無ければ書きはじめの線の右）。ox を渡すと、見えている所の左から ox の位置。
// 書く所が見えていなければ、生徒と同じようにスライダーを右はしまで動かしてから書く。
async function writeStrip(page, word, ox, noWait) {
  if (!noWait) await page.waitForTimeout(350);   // 前の流れ（280ms）が終わるのを待つ
  const ink = await page.evaluate(({ w, ox }) => {
    const ink0 = TegakiFont.inkFor(w, { ox: 0 }).strokes;
    let wid = 0; ink0.forEach(s => s[0].forEach(x => { if (x > wid) wid = x; }));
    let x0;
    if (ox != null) x0 = ST.viewX + ox;
    else {
      let right = -Infinity;
      ST.strokes.forEach(o => { if (!o.done && o.x1 > right) right = o.x1; });
      x0 = Math.max(ST.cursorX + 12, right + TG.U * 1.2);
      if (x0 < ST.viewX || x0 + wid > ST.viewX + ST.LW - 4) {
        const sl = document.getElementById('p-scroll');
        sl.value = sl.max; sl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    return TegakiFont.inkFor(w, { ox: x0 }).strokes;
  }, { w: word, ox });
  for (const s of ink) {
    // 書いている途中で流れることがあるので、1画ずつ、流れが止まってから画面の位置に直す
    const pts = await page.evaluate(async (s) => {
      const raf = () => new Promise(r => requestAnimationFrame(r));
      for (let k = 0; k < 40; k++) { const v = ST.viewX; await raf(); await raf(); if (ST.viewX === v) break; }
      const r = document.getElementById('strip').getBoundingClientRect();
      return s[0].map((x, i) => [r.left + (x - ST.viewX) / ST.LW * r.width, r.top + s[1][i] / TG.LH * r.height]);
    }, s);
    await page.mouse.move(pts[0][0], pts[0][1]);
    await page.mouse.down();
    for (let i = 1; i < pts.length; i++) await page.mouse.move(pts[i][0], pts[i][1], { steps: 2 });
    await page.mouse.up();
  }
}
async function startPracticeAt(page, gid) {
  await page.click('#mode-sw button[data-mode="practice"]');
  await page.click('.grp-card[data-gid="' + gid + '"]');
  await expect(page.locator('#scr-practice')).toBeVisible();
}
const prWord = (page) => page.evaluate(() => PR.word.en);
const strokesOf = (w) => require('./fixtures/tegaki-font.js').inkFor(w).strokes.length;
// Google に送ったら数える（練習は1回も送らない）
async function countGoogle(page) {
  const c = { n: 0 };
  await page.route('https://inputtools.google.com/**', async (route) => { c.n++; await route.abort(); });
  return c;
}
const sliderOf = (page) => page.evaluate(() => {
  const sl = document.getElementById('p-scroll');
  return { max: +sl.max, value: +sl.value, viewX: ST.viewX, lw: ST.LW, disabled: sl.disabled };
});

test('練習：採点しない（Google に送らない・◯×なし・記録しない）・同じ単語を何回でも書ける・つぎの単語で次へ', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  const g = await countGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  await startPracticeAt(page, 'u1p1');
  await expect(page.locator('#p-title')).toHaveText('練習：中1 Unit 1 Part 1');
  const total = await page.evaluate(() => PR.group.words.length);
  await expect(page.locator('#p-count')).toHaveText('1 / ' + total + ' 語');
  // 採点の部品は無い
  await expect(page.locator('#scr-practice .reading')).toHaveCount(0);
  await expect(page.locator('#p-check')).toHaveCount(0);
  await expect(page.locator('#p-reps')).toHaveCount(0);
  await expect(page.locator('#strip-hint')).toBeVisible();

  const w1 = await prWord(page);
  const lw = w1.toLowerCase();
  for (let k = 0; k < 6; k++) await writeStrip(page, lw);    // 決まった回数は無い。好きなだけ
  await page.waitForTimeout(1200);
  await expect(page.locator('#strip-hint')).toBeHidden();
  const st = await page.evaluate(() => ({ n: ST.strokes.length, done: ST.strokes.filter(o => o.done).length, w: PR.word.en }));
  expect(st).toEqual({ n: strokesOf(lw) * 6, done: 0, w: w1 });   // 6回ぶんの線が残り、単語は変わらない

  await page.click('#p-next');
  await expect(page.locator('#p-count')).toHaveText('2 / ' + total + ' 語');
  expect(await prWord(page)).not.toBe(w1);                   // 1周するまで同じ単語は出ない
  await page.waitForTimeout(400);
  const nx = await page.evaluate(() => ({
    done: ST.strokes.every(o => o.done), right: Math.max(...ST.strokes.map(o => o.x1)), cursor: ST.cursorX, viewX: ST.viewX, lw: ST.LW,
  }));
  expect(nx.done).toBe(true);                                // 前の単語の字はうすくして残す
  expect(nx.cursor).toBeGreaterThan(nx.right);               // 次の単語はその右から
  expect(nx.cursor - nx.viewX).toBeCloseTo(nx.lw * 0.15, 0); // 書きはじめの線は左から15%
  await writeStrip(page, (await prWord(page)).toLowerCase());
  await page.waitForTimeout(300);
  expect(g.n).toBe(0);
  expect(await page.evaluate(() => window._sent.length)).toBe(0);
});

test('練習：スライダーで左右に動かして見返せる・書くほど右へのびる（どこまでも書ける）', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await countGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  await startPracticeAt(page, 'u1p1');
  expect((await sliderOf(page)).disabled).toBe(true);        // まだ何も書いていない
  const w = (await prWord(page)).toLowerCase();
  for (let k = 0; k < 5; k++) await writeStrip(page, w);
  await page.waitForTimeout(1200);
  const a = await sliderOf(page);
  const right = await page.evaluate(() => Math.max(...ST.strokes.map(o => o.x1)));
  expect(a.disabled).toBe(false);
  expect(a.max).toBeGreaterThan(0);
  expect(a.max).toBeCloseTo(right - a.lw * 0.15, -1);        // 右はし＝いちばん右の字が左から15%
  expect(a.value).toBeCloseTo(a.viewX, -1);

  // つまみを左はしまでドラッグ → 書きはじめが見える
  const box = await page.locator('#p-scroll').boundingBox();
  const tx = box.x + 12 + (box.width - 24) * (a.value / a.max);
  await page.mouse.move(tx, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 20, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  const b = await sliderOf(page);
  expect(b.viewX).toBeLessThan(5);
  expect(b.max).toBe(a.max);
  const firstVisible = await page.evaluate(() => ST.strokes[0].x0 >= ST.viewX && ST.strokes[0].x0 <= ST.viewX + ST.LW);
  expect(firstVisible).toBe(true);

  // 見返している所にも書ける（線が増える。書いた所は動かない）
  const n0 = await page.evaluate(() => ST.strokes.length);
  await writeStrip(page, 'l', b.lw * 0.5);
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => ST.strokes.length)).toBe(n0 + 1);
  expect((await sliderOf(page)).viewX).toBeLessThan(5);

  // 右はしへ → いちばん右の字が左から15%・その右は空いている
  await page.locator('#p-scroll').evaluate(el => { el.value = el.max; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const c = await sliderOf(page);
  expect(c.viewX).toBeCloseTo(a.max, -1);
  // もう1回書くと、右はしがのびる
  await writeStrip(page, w);
  await page.waitForTimeout(1200);
  expect((await sliderOf(page)).max).toBeGreaterThan(a.max + 50);
  // つぎの単語へ進んでも、スライダーで前の単語の字を見返せる
  await page.click('#p-next');
  await page.waitForTimeout(400);
  await page.locator('#p-scroll').evaluate(el => { el.value = 0; el.dispatchEvent(new Event('input', { bubbles: true })); });
  expect((await sliderOf(page)).viewX).toBe(0);
  expect(await page.evaluate(() => ST.strokes[0].done)).toBe(true);
});

test('練習：右はしで書いても単語の途中では流れず、手を止めると流れる（余白が1文字ぶんも無ければすぐ）', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await countGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  await startPracticeAt(page, 'u1p1');
  const lw = await page.evaluate(() => ST.LW);
  // 右はしから2文字ぶん（2U）手前に書く：書く余白はまだあるので、すぐには流さない
  await writeStrip(page, 'l', lw - 40 * 2 - 4);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => ST.viewX)).toBe(0);
  await writeStrip(page, 'l', lw - 40 * 2 + 6, true);        // 0.9秒たつ前に次の線 → まだ流さない
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => ST.viewX)).toBe(0);
  await page.waitForTimeout(900);                            // 手を止めた → 流れる
  expect(await page.evaluate(() => ST.viewX)).toBeGreaterThan(50);

  // 右はしぎりぎり（1文字ぶんの余白も無い）→ すぐ流れる
  await page.locator('#p-scroll').evaluate(el => { el.value = 0; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await writeStrip(page, 'l', lw - 30, true);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => ST.viewX)).toBeGreaterThan(50);
});

test('練習：お手本の見る／かくす（端末に覚える）', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await countGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  await startPracticeAt(page, 'u3p3');
  const w = await prWord(page);
  await expect(page.locator('#p-model')).toHaveText(w);     // 既定は見せる
  await expect(page.locator('#p-toggle')).toHaveText('お手本をかくす');
  await page.click('#p-toggle');
  await expect(page.locator('#p-model')).toHaveText('・ ・ ・');
  await expect(page.locator('#p-toggle')).toHaveText('お手本を見る');
  expect(await page.evaluate(() => localStorage.getItem('divp_tegaki_model'))).toBe('0');
  await page.click('#p-next');
  await expect(page.locator('#p-model')).toHaveText('・ ・ ・');   // 次の単語もかくしたまま
  await page.click('#p-toggle');                             // 自分で見て確かめる
  await expect(page.locator('#p-model')).toHaveText(await prWord(page));
  await page.click('#p-toggle');

  // 開き直してもかくしたまま
  await page.reload();
  await startPracticeAt(page, 'u3p3');
  await expect(page.locator('#p-model')).toHaveText('・ ・ ・');
});

test('練習：1画もどす・けすは いまの単語の線だけ／1語だけの単元でも終わらない', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await countGoogle(page);
  await page.goto(URL);
  await stubDivp(page);
  await startPracticeAt(page, 'rle1');
  await expect(page.locator('#p-count')).toHaveText('1 / 1 語');
  const w = await prWord(page);
  await writeStrip(page, w.toLowerCase());
  await page.click('#p-next');
  await expect(page.locator('#p-count')).toHaveText('1 / 1 語');
  expect(await prWord(page)).toBe(w);                        // 同じ単語がまた出る
  const done = await page.evaluate(() => ST.strokes.length);

  await writeStrip(page, 'zq');
  await page.click('#p-undo');
  expect(await page.evaluate(() => ST.strokes.length)).toBe(done + strokesOf('zq') - 1);
  await page.click('#p-clear');
  expect(await page.evaluate(() => ST.strokes.length)).toBe(done);   // 前の単語の字は残る
  await page.click('#p-undo');
  expect(await page.evaluate(() => ST.strokes.length)).toBe(done);   // 前の単語の字は「もどす」でも消えない
  expect(await page.evaluate(() => window._sent.length)).toBe(0);
});

test('メニュー：「テスト／練習」の帯は、単元の一覧をスクロールしても共通ヘッダーのすぐ下に出ている', async ({ page }) => {
  await page.goto(URL);
  const pos = () => page.evaluate(() => ({
    hdr: document.querySelector('.divp-header').getBoundingClientRect().bottom,
    top: document.getElementById('mode-sw').getBoundingClientRect().top,
  }));
  const a = await pos();
  expect(a.top).toBeGreaterThan(a.hdr + 50);                 // はじめは説明の下
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(100);
  const b = await pos();
  expect(Math.abs(b.top - b.hdr)).toBeLessThan(1.5);         // 一番下までスクロールしても、ヘッダーのすぐ下
  await page.click('#mode-sw button[data-mode="practice"]'); // そのまま押せる
  await expect(page.locator('#mode-sw button[data-mode="practice"]')).toHaveClass('on');
  const bg = await page.locator('#mode-sw').evaluate(el => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(44, 95, 138)');                       // 藍の帯（背景の紙の色とちがう）
  await expect(page.locator('#mode-sw .mode-q')).toHaveText('どっちにする？');
  const bgOf = (m) => page.locator('#mode-sw button[data-mode="' + m + '"]').evaluate(el => getComputedStyle(el).backgroundColor);
  await expect.poll(() => bgOf('practice')).toBe('rgb(255, 244, 191)');   // 選んでいる方は薄い黄色（色は0.15秒で変わる）
  await expect.poll(() => bgOf('test')).toBe('rgba(255, 255, 255, 0.08)');
});
