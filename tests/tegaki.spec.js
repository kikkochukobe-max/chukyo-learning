/* 手書き英単語 中1（english_js1_tegaki）の回帰テスト（ネットにはつながない）
   ・単語データが英単語練習（english_js_eitango）の中1データの「1語の単語」と一致する
   ・線の字（tests/fixtures/tegaki-font.js）で書いた中1の全単語が、1文字＝1かたまりに分かれる
   ・採点：Google が実際に返した候補の形で、正しいつづりは正解・つづりのまちがいは不正解
     （1文字のかたまりの下位の「po」「ai」、2文字のかたまりの入れかわった読みで文字を足せない）
   ・パッドに書く → 読みとり（Google は偽物）→ こたえあわせ → 記録・はんこ まで通る
   ・誤答の記録（{cat,en}）から ?retry=1 で同じ単語が出て、同じ params を送り返す
   ※ 本物の Google で534語を読ませる確認は、このテストではしない（ネットと Google しだいになるため）。 */
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const URL = '/learning/english/english_js1_tegaki.html';
const FONT = path.join(__dirname, 'fixtures', 'tegaki-font.js');

test('単語データが英単語練習の中1（1語の単語）と一致する', async ({ page }) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'learning', 'english', '新english_js_eitango.html'), 'utf8');
  const s = src.indexOf('const JHS1_DATA = ['), e = src.indexOf('const JHS2_DATA = [');
  let block = src.slice(s, e); block = block.slice(0, block.lastIndexOf('];') + 2);
  const ctx = {}; vm.runInNewContext(block.replace('const JHS1_DATA', 'JHS1_DATA'), ctx);
  const want = ctx.JHS1_DATA.map(g => ({ id: g.id, words: g.words.filter(w => /^[A-Za-z]+$/.test(w.en)).map(w => [w.en, w.jp]) }))
    .filter(g => g.words.length);
  await page.goto(URL);
  const got = await page.evaluate(() => WORD_DATA.map(g => ({ id: g.id, words: g.words.map(w => [w.en, w.jp]) })));
  expect(got).toEqual(want);
  const n = got.reduce((a, g) => a + g.words.length, 0);
  expect(n).toBeGreaterThan(500);
});

test('中1の全単語が、線の字で書くと1文字＝1かたまりに分かれる', async ({ page }) => {
  await page.addInitScript({ path: FONT });
  await page.goto(URL);
  const bad = await page.evaluate(() => {
    const words = [...new Set(WORD_DATA.flatMap(g => g.words.map(w => w.en.toLowerCase())))];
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
      lit_a: TG.literalOf(recs(['c', 'a', 't'])),
      lit_p: TG.literalOf(recs(['p', 'e', 'n'])),
    };
  }, R);
  expect(res.friend).toBe(true);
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
// 偽の Google：かたまりごとに、そのかたまりの位置に書いた字を返す（window に積んだ字を順に）
async function fakeGoogle(page) {
  const seen = [];
  await page.route('https://inputtools.google.com/**', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    const letters = await page.evaluate(() => window.__letters || []);
    seen.push(body.requests.length);
    const out = body.requests.map((r, i) => ['id' + i, letters[i] ? [letters[i], letters[i].toUpperCase()] : ['?'], [], {}]);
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
