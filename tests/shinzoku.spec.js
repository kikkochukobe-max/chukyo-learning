/* 親族の呼び名マスター（japanese_esjs_shinzoku）の回帰テスト
   ・呼び名の照合：家系図の夫婦・親子・性別・年上年下**だけ**から呼び名と「伯・叔」を求め直し、台帳（term / kj）と一致するか
   ・問題データ：id が重ならない／選択肢が4つで重ならない／生の < や { を入れない
   ・家系図：文字どうし・文字と線が重ならない
   ・答える → 結果 → まちがえた問題をもう一度、家系図をさわる画面
   ・学習記録を付けない（遊びの一環。divp-core.js を読まず、api への保存も無い）
   ⚠ ページ内の検査（checkAll）は「ここから〜ここまで」に関数だけで置いてある
     ＝node の無い環境でも、ツールのコピーに貼ってヘッドレスブラウザで回せる */
const { test, expect } = require('@playwright/test');
const URL = '/learning/japanese/japanese_esjs_shinzoku.html';

/* ここから */
function checkAll() {
  const err = [];

  /* 1. 家系図のつながりだけから呼び名を求める（ツールの台帳は見ない） */
  for (const key of Object.keys(SCENES)) {
    const sc = SCENES[key], by = sc.by;
    const parents = (i) => { const c = sc.cp.find((c) => c[2].includes(i)); return c ? [c[0], c[1]] : []; };
    const kids = (i) => sc.cp.filter((c) => c[0] === i || c[1] === i).flatMap((c) => c[2]);
    const spouse = (i) => { const c = sc.cp.find((c) => c[0] === i || c[1] === i); return c ? (c[0] === i ? c[1] : c[0]) : null; };
    const sibs = (i) => { const c = sc.cp.find((c) => c[2].includes(i)); return c ? c[2].filter((k) => k !== i) : []; };
    const G = (i, m, f) => (by[i].sex === 'm' ? m : f);
    const older = (i) => /年上/.test(by[i].tag || ''), hasAge = (i) => /年上|年下/.test(by[i].tag || '');
    const found = {}, kj = {};
    const put = (i, t) => { if (!found[i]) found[i] = t; };
    const me = 'me', ps = parents(me), sp = spouse(me);
    ps.forEach((p) => put(p, G(p, 'chichi', 'haha')));
    kids(me).forEach((k) => { put(k, G(k, 'musuko', 'musume')); const s = spouse(k); if (s) put(s, G(s, 'muko', 'yome')); kids(k).forEach((g) => { put(g, 'mago'); kids(g).forEach((h) => put(h, 'himago')); }); });
    sibs(me).forEach((b) => {
      put(b, older(b) ? G(b, 'ani', 'ane') : G(b, 'otouto', 'imouto'));
      const s = spouse(b); if (s) put(s, older(b) ? G(s, 'gikei', 'gishi') : G(s, 'gitei', 'gimai'));
      kids(b).forEach((c) => put(c, G(c, 'oi', 'mei')));
    });
    if (sp) { parents(sp).forEach((p) => put(p, G(p, 'gifu', 'gibo'))); sibs(sp).forEach((b) => put(b, older(b) ? G(b, 'gikei', 'gishi') : G(b, 'gitei', 'gimai'))); }
    ps.forEach((p) => {
      sibs(p).forEach((b) => {
        put(b, G(b, 'oji', 'oba')); const h = older(b) ? '伯' : '叔'; kj[b] = h + G(b, '父', '母');
        const s = spouse(b); if (s) { put(s, G(s, 'oji', 'oba')); kj[s] = h + G(s, '父', '母'); }
        kids(b).forEach((c) => put(c, 'itoko'));
      });
      parents(p).forEach((g) => {
        put(g, G(g, 'sofu', 'sobo')); parents(g).forEach((q) => put(q, G(q, 'sousofu', 'sousobo')));
        sibs(g).forEach((b) => {
          put(b, G(b, 'ooji', 'ooba')); const h = older(b) ? '大伯' : '大叔'; kj[b] = h + G(b, '父', '母');
          const s = spouse(b); if (s) { put(s, G(s, 'ooji', 'ooba')); kj[s] = h + G(s, '父', '母'); }
          kids(b).forEach((c) => kids(c).forEach((d) => put(d, 'hatoko')));
        });
      });
    });
    for (const p of sc.ppl) {
      if ((p.term || undefined) !== found[p.id]) err.push(`${key}.${p.id}: term ${p.term} / 図から ${found[p.id]}`);
      if ((p.kj || undefined) !== kj[p.id]) err.push(`${key}.${p.id}: kj ${p.kj} / 図から ${kj[p.id]}`);
      if (/^(ani|ane|otouto|imouto)$/.test(p.term) && !hasAge(p.id)) err.push(key + '.' + p.id + ': 年上年下が無い');
      (p.path || []).forEach((q) => { if (!by[q]) err.push(key + '.' + p.id + ': path ' + q); });
    }
    for (const c of sc.cp) for (const i of [c[0], c[1], ...c[2]]) if (!by[i]) err.push(key + ': cp ' + i);
  }

  /* 2. 問題データ */
  for (const it of ITEMS) {
    const bad = (w) => err.push(it.id + ': ' + w);
    if (!/^[a-z0-9_]+$/.test(it.id)) bad('id');
    if (!MODES[it.m]) bad('mode');
    if (!it.ex || /undefined/.test(it.ex + it.q + it.ans)) bad('text');
    if (/[<>{}\\^]/.test(it.q + it.ans + it.dl.join('') + it.ex)) bad('forbidden char');
    if (it.sc && (!SCENES[it.sc] || !SCENES[it.sc].by[it.p] || (it.from && !SCENES[it.sc].by[it.from]))) bad('scene');
    if (it.m === 'tadoru' && SCENES[it.sc].by[it.p].term !== it.term) bad('tadoru: 図の人の呼び名とちがう');
    if (it.m === 'kotoba' && it.q.split('（　）').length !== 2) bad('kotoba: 空らんが1つでない');
    // おじ・おばは、伯（年上）・叔（年下）まで答え分ける。年上年下は家系図の印だけから求め直す
    let want = null;
    if (/^o?o(ji|ba)$/.test(it.term || '')) {
      const S = SCENES[it.sc], by = S.by;
      if (it.m === 'gyaku') {
        // 見る人の父か母のうち、答えの人のきょうだいである方 P。P が年上なら答えの人は「叔」
        const sib = S.cp.find((c) => c[2].includes(it.p))[2];
        const P = S.cp.find((c) => c[2].includes(it.from)).slice(0, 2).find((i) => sib.includes(i));
        if (!/年上|年下/.test(by[P].tag || '')) bad('年上年下の印が無い');
        want = (/年上/.test(by[P].tag) ? '叔' : '伯') + (it.term === 'oji' ? '父' : '母');
      } else want = by[it.p].kj; // kj が図のつながりと合うことは 1. で照合ずみ
      if (it.kj !== want || it.ans.split('（')[0] !== want) bad('伯叔 ' + it.ans + ' / 図から ' + want);
    } else if (it.kj) bad('kj がいらない問題にある');
    for (let t = 0; t < 12; t++) {
      const c = buildQ(it);
      if (c.opts.length !== 4 || new Set(c.opts).size !== 4) { bad('choices ' + c.opts.join('/')); break; }
      if (it.m === 'sagasu') {
        if (new Set(c.people).size !== 4 || c.people.filter((p) => p.term === it.term && p.kj === it.kj).length !== 1 || c.people[c.ci].id !== it.p) { bad('sagasu candidates'); break; }
      } else if (c.opts[c.ci] !== it.ans || c.opts.filter((o) => o === it.ans).length !== 1) { bad('answer index'); break; }
      if (want) {
        const other = want.replace(/[伯叔]/, (x) => (x === '伯' ? '叔' : '伯'));
        const has = it.m === 'sagasu' ? it.sc === 'tooi' || c.people.some((p) => p.kj === other) : c.opts.some((o) => o.split('（')[0] === other);
        if (!has) { bad('「' + other + '」が選択肢に無い'); break; }
      }
      if (it.m !== 'kotoba' && c.opts.some((o) => /^(大?おじ|大?おば)$/.test(o))) { bad('ひらがなの おじ・おば が選択肢にある'); break; }
      if (/undefined|NaN/.test(c.fig)) { bad('figure'); break; }
      if (it.m === 'kakeizu' && (c.fig.match(/>？</g) || []).length !== 1) { bad('？が1つでない'); break; }
    }
  }

  /* 3. 図の文字：重なり・線との交わり・はみ出し（実際に描いて測る） */
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;width:360px;visibility:hidden'; document.body.appendChild(box);
  // 名前つきの図と、「？」の図（年上・年下の印に「？」がかかると伯・叔を選べない）
  const views = Object.keys(SCENES).flatMap((key) => [[key, (p) => ({ t: nameOf(p) })], [key + '？', (p) => (p.term && !p.base ? { q: 1 } : baseLabel(p))]]);
  for (const [key, label] of views) {
    box.innerHTML = treeSvg(key.replace('？', ''), { label });
    const T = [...box.querySelectorAll('text')].map((e) => ({ s: e.textContent, b: e.getBBox() })), L = [...box.querySelectorAll('line')].map((e) => ['x1', 'y1', 'x2', 'y2'].map((a) => +e.getAttribute(a)));
    // getBBox は行の高さぶん大きいので、上下を実際の字の高さまでちぢめる
    T.forEach((t) => { t.x1 = t.b.x; t.x2 = t.b.x + t.b.width; t.y1 = t.b.y + t.b.height * .24; t.y2 = t.b.y + t.b.height * .84; });
    T.forEach((a, i) => {
      if (a.x1 < 0 || a.x2 > 360) err.push(`${key}: 「${a.s}」が図からはみ出す`);
      T.slice(i + 1).forEach((b) => { if (a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2) err.push(`${key}: 「${a.s}」と「${b.s}」が重なる`); });
      L.forEach((l) => { if (Math.min(l[0], l[2]) < a.x2 && Math.max(l[0], l[2]) > a.x1 && Math.min(l[1], l[3]) < a.y2 && Math.max(l[1], l[3]) > a.y1) err.push(`${key}: 「${a.s}」に線がかかる`); });
    });
  }
  box.remove();
  const count = {}; ITEMS.forEach((it) => { count[it.m] = (count[it.m] || 0) + 1; });
  for (const m of Object.keys(MODES)) if ((count[m] || 0) < 10) err.push(m + ': 10問に足りない');
  for (const m of ['mix', ...Object.keys(MODES)]) for (let i = 0; i < 40; i++) { const q = makeQueue(m); if (q.length !== 10 || new Set(q).size !== 10) { err.push(m + ': 出題が重なる'); break; } }
  return { err, count, total: ITEMS.length };
}
/* ここまで */

test('呼び名・問題データ・家系図の検査', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate('(' + checkAll.toString() + ')()');
  expect(r.err).toEqual([]);
});

test('ミックス10問：正解エフェクト・結果・もう一度。学習記録は付けない（開いたことだけ1回送る）', async ({ page }) => {
  const saves = [], opens = [];
  page.on('request', (r) => {
    if (/\/api\/log_visit\.php$/.test(r.url())) opens.push(r.postDataJSON());   // 講師の利用状況レポート④用＝開いたことだけ（アクセスカウンター）
    else if (/\/api\/(start_session|save_answer|heartbeat|end_session|list_retries|today_stats|save_time)/.test(r.url())) saves.push(r.url());
  });
  await page.goto(URL);
  expect(await page.evaluate(() => typeof window.Divp.answer)).toBe('undefined');
  await page.evaluate(() => { window._fx = 0; window.Divp.correct = () => { window._fx++; }; });
  await page.click('#modes [data-m="mix"]');
  for (let i = 0; i < 10; i++) {
    const c = await page.evaluate(() => ({ ci: state.cur.ci }));
    const pick = i < 3 ? (c.ci + 1) % 4 : c.ci;
    await page.locator('#choices .ch').nth(pick).click();
    await expect(page.locator('#explain')).toBeVisible();
    await expect(page.locator('#choices .ch').nth(c.ci)).toHaveAttribute('data-divp-mark', /correct|answer/);
    await page.click('#next');
  }
  await expect(page.locator('#resOk')).toHaveText('7');
  await expect(page.locator('#missList .miss')).toHaveCount(3);
  expect(await page.evaluate(() => window._fx)).toBe(7);
  await page.click('#missBtn');
  await expect(page.locator('#qTot')).toHaveText('3');
  expect(saves).toEqual([]);
  expect(opens).toEqual([{ unit_key: 'japanese_esjs_shinzoku' }]);
});

test('家系図をさわる：タップで説明が出る・呼び名をかくせる', async ({ page }) => {
  await page.goto(URL);
  await page.click('#openMap');
  await page.click('#mapTabs [data-s="haha"]');
  await page.click('#mapTree [data-p="b1"]');
  await expect(page.locator('#card')).toContainText('母の弟');
  await expect(page.locator('#card')).toContainText('叔父');
  await page.check('#hideNames');
  await expect(page.locator('#mapTree [data-p="s1"]')).not.toContainText('叔母');
  await expect(page.locator('#mapTree [data-p="b1"]')).toContainText('叔父');
});
