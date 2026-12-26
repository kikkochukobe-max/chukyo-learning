/* 親族の呼び名マスター（japanese_esjs_shinzoku）の回帰テスト
   ・呼び名の照合：家系図の夫婦・親子・性別・年上年下**だけ**から呼び名と「伯・叔」を求め直し、台帳（term / kj）と一致するか
   ・問題データ：id が重ならない／選択肢が4つで重ならない／記録の約束（255・100バイト、生の < や { を入れない）
   ・家系図：save_answer.php の figure_is_safe() を通る／文字どうし・文字と線が重ならない
   ・答える → 記録 → 結果、誤答の {id} から ?retry=1 で同じ問題、家系図をさわる画面
   ⚠ ページ内の検査（checkAll）は「ここから〜ここまで」に関数だけで置いてある
     ＝node の無い環境でも、ツールのコピーに貼ってヘッドレスブラウザで回せる */
const { test, expect } = require('@playwright/test');
const URL = '/learning/japanese/japanese_esjs_shinzoku.html';

/* ここから */
function checkAll() {
  const err = [], bytes = (s) => new TextEncoder().encode(String(s)).length;
  // api/save_answer.php の FIG_TAGS / FIG_ATTRS のうち、このツールが使うぶん
  const TAGS = ['svg', 'g', 'line', 'rect', 'circle', 'ellipse', 'path', 'text'];
  const ATTRS = ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'width', 'height', 'viewbox', 'xmlns', 'fill', 'stroke',
    'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'font-size', 'font-family', 'font-weight', 'text-anchor', 'role', 'aria-label'];
  function figWhy(s) {
    if (bytes(s) > 20000) return 'too big ' + bytes(s);
    for (const tag of s.match(/<[^>]*>/g)) {
      const m = tag.match(/^<\s*\/?\s*([a-zA-Z]+)/);
      if (!TAGS.includes(m[1].toLowerCase())) return 'tag ' + m[1];
      let inner = tag.slice(m[0].length).replace(/\/?\s*>$/, '').trim();
      while (inner) {
        const a = inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/);
        if (!a) return 'attr syntax ' + inner.slice(0, 40);
        if (!ATTRS.includes(a[1].toLowerCase())) return 'attr ' + a[1];
        if (/NaN|undefined|url|&#/.test(a[2])) return 'value ' + a[2];
        inner = inner.slice(a[0].length);
      }
    }
    return /undefined|NaN/.test(s) ? 'undefined' : '';
  }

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
    if (bytes(plainQ(it)) > 255) bad('question over 255B ' + bytes(plainQ(it)));
    if (bytes(it.ans) > 100 || it.dl.some((d) => bytes(d) > 100)) bad('answer over 100B');
    if (it.sc && (!SCENES[it.sc] || !SCENES[it.sc].by[it.p] || (it.from && !SCENES[it.sc].by[it.from]))) bad('scene');
    if (it.m === 'tadoru' && SCENES[it.sc].by[it.p].term !== it.term) bad('tadoru: 図の人の呼び名とちがう');
    if (it.m === 'kotoba' && it.q.split('（　）').length !== 2) bad('kotoba: 空らんが1つでない');
    for (let t = 0; t < 12; t++) {
      const c = buildQ(it);
      if (c.opts.length !== 4 || new Set(c.opts).size !== 4) { bad('choices ' + c.opts.join('/')); break; }
      if (it.m === 'sagasu') {
        if (new Set(c.people).size !== 4 || c.people.filter((p) => p.term === it.term).length !== 1 || c.people[c.ci].id !== it.p) { bad('sagasu candidates'); break; }
      } else if (c.opts[c.ci] !== it.ans || c.opts.filter((o) => o === it.ans).length !== 1) { bad('answer index'); break; }
      if (c.fig && figWhy(c.fig)) { bad('figure ' + figWhy(c.fig)); break; }
      if (it.m === 'kakeizu' && (c.fig.match(/>？</g) || []).length !== 1) { bad('？が1つでない'); break; }
    }
  }

  /* 3. 図の文字：重なり・線との交わり・はみ出し（実際に描いて測る） */
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;width:360px;visibility:hidden'; document.body.appendChild(box);
  for (const key of Object.keys(SCENES)) {
    box.innerHTML = treeSvg(key, { label: (p) => ({ t: nameOf(p) }) });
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

async function stub(page) {
  await page.evaluate(() => {
    window._sent = []; window._fx = 0;
    window.Divp.answer = (ok, p) => window._sent.push({ ok, p: JSON.parse(JSON.stringify(p)) });
    window.Divp.correct = () => { window._fx++; };
  });
}

test('ミックス10問：記録・正解エフェクト・結果', async ({ page }) => {
  await page.goto(URL);
  await stub(page);
  await page.click('#modes [data-m="mix"]');
  for (let i = 0; i < 10; i++) {
    const c = await page.evaluate(() => ({ id: state.cur.it.id, m: state.cur.it.m, ci: state.cur.ci }));
    const pick = i < 3 ? (c.ci + 1) % 4 : c.ci;
    await page.locator('#choices .ch').nth(pick).click();
    await expect(page.locator('#explain')).toBeVisible();
    await expect(page.locator('#choices .ch').nth(c.ci)).toHaveAttribute('data-divp-mark', /correct|answer/);
    const s = (await page.evaluate(() => window._sent)).at(-1);
    expect(s.ok).toBe(pick === c.ci);
    expect(s.p.question_key).toBe(c.m);
    expect(s.p.question_params).toEqual({ id: c.id });
    if (c.m === 'kakeizu' || c.m === 'sagasu') expect(s.p.question_figure).toMatch(/^<svg /);
    if (c.m !== 'sagasu') expect(s.p.question_choices).toHaveLength(4);
    await page.click('#next');
  }
  await expect(page.locator('#resOk')).toHaveText('7');
  await expect(page.locator('#missList .miss')).toHaveCount(3);
  expect(await page.evaluate(() => window._fx)).toBe(7);
  await page.click('#missBtn');
  await expect(page.locator('#qTot')).toHaveText('3');
});

test('解き直し：{id} から同じ問題が出て、同じ params を送り返す', async ({ page }) => {
  await page.goto(URL);
  await stub(page);
  await page.evaluate(() => {
    window.Divp.getRetries = () => Promise.resolve([
      { question_key: 'sagasu', question_params: { id: 'sg_tooi_ha' } },
      { question_key: 'sagasu', question_params: JSON.stringify({ id: 'sg_tooi_ha' }) },
      { question_key: 'x', question_params: { id: 'nai' } },
    ]);
    return initRetry();
  });
  await expect(page.locator('#retryBanner')).toBeVisible();
  await expect(page.locator('#qTot')).toHaveText('1');
  await page.locator('#choices .ch').nth(await page.evaluate(() => state.cur.ci)).click();
  const s = (await page.evaluate(() => window._sent))[0];
  expect(s.ok).toBe(true);
  expect(s.p.question_key).toBe('sagasu');
  expect(s.p.question_params).toEqual({ id: 'sg_tooi_ha' });
});

test('家系図をさわる：タップで説明が出る・呼び名をかくせる・記録は送らない', async ({ page }) => {
  await page.goto(URL);
  await stub(page);
  await page.click('#openMap');
  await page.click('#mapTabs [data-s="haha"]');
  await page.click('#mapTree [data-p="b1"]');
  await expect(page.locator('#card')).toContainText('母の弟');
  await expect(page.locator('#card')).toContainText('叔父');
  await page.check('#hideNames');
  await expect(page.locator('#mapTree [data-p="s1"]')).not.toContainText('おば');
  await expect(page.locator('#mapTree [data-p="b1"]')).toContainText('おじ');
  expect(await page.evaluate(() => window._sent.length)).toBe(0);
});
