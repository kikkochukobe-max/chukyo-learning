/* 顔面まとめ（social_js_kaomen）の回帰テスト
   ・人物データ：id が重ならない／時代（question_key）が GROUPS にある／どの時代も4人以上（4択が同じ時代で組める）
     ／like（見まちがえやすい人）が実在する／文字に生の「<」などが無い
   ・顔の図：save_answer.php の figure_is_safe() を通る（タグ・属性のホワイトリスト）。
     名前→顔の「ア〜エの4人の図」も 20KB 以内で通る（いちばん重い4人で確かめる）
   ・同じ顔の絵が2人いない（見分けられない組を作らない）
   ・顔→名前・名前→顔の両方で、答える → 記録（params {id,m}・図・正解）→ はんこ → 次へ → 結果 まで通る
   ・誤答の記録 {id,m} から ?retry=1 で同じ人物・同じ向きが出て、同じ params を送り返す */
const { test, expect } = require('@playwright/test');
const URL = '/learning/social/social_js_kaomen.html';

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

test('人物データと顔の図が記録・解き直しプリントの約束を守る', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ TAGS, ATTRS }) => {
    const err = [];
    const bytes = (s) => new TextEncoder().encode(String(s)).length;
    function figSafe(s) {
      if (bytes(s) > 20000) return 'too big ' + bytes(s);
      if (/<!--|<!\[|<\?/.test(s)) return 'comment';
      const tags = s.match(/<[^>]*>/g); if (!tags) return 'no tags';
      for (const tag of tags) {
        const m = tag.match(/^<\s*\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/); if (!m) return 'bad tag';
        if (!TAGS.includes(m[1].toLowerCase())) return 'tag ' + m[1];
        let inner = tag.substr(m[0].length).replace(/\/?\s*>$/, '').trim();
        while (inner !== '') {
          const a = inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/); if (!a) return 'attr syntax ' + inner.slice(0, 40);
          if (!ATTRS.includes(a[1].toLowerCase())) return 'attr ' + a[1];
          if (/javascript:|data:|url\s*\(|&#/i.test(a[2])) return 'attr value';
          if (/NaN|undefined|Infinity/.test(a[2])) return 'bad number ' + a[1] + '=' + a[2];
          inner = inner.substr(a[0].length);
        }
      }
      if (s.replace(/<[^>]*>/g, '').includes('<')) return 'raw <';
      return '';
    }
    const ids = new Set(), perGroup = {}, faces = new Map(), sizes = [];
    for (const p of PEOPLE) {
      if (!/^[a-z0-9]+$/.test(p.id)) err.push('id ' + p.id);
      if (ids.has(p.id)) err.push('dup id ' + p.id); ids.add(p.id);
      if (!GROUPS[p.g]) err.push(p.id + ': group ' + p.g);
      perGroup[p.g] = (perGroup[p.g] || 0) + 1;
      for (const t of [p.name, p.yomi, p.era, p.pt, p.did]) {
        if (!t) err.push(p.id + ': empty text');
        else if (/[<>{}\\]/.test(t)) err.push(p.id + ': forbidden char');
      }
      if (bytes(p.name) > 100) err.push(p.id + ': name over 100B');
      (p.like || []).forEach((l) => { if (!BY_ID[l] || l === p.id) err.push(p.id + ': like ' + l); });
      const f = faceSvg(p), why = figSafe(f);
      if (why) err.push(p.id + ': figure ' + why);
      if (faces.has(f)) err.push(p.id + ': same face as ' + faces.get(f)); faces.set(f, p.id);
      sizes.push([bytes(KAO.lite(f)), p]);  // 4人の図は軽い版（KAO.lite）で組む
    }
    for (const g of Object.keys(GROUPS)) if ((perGroup[g] || 0) < 4) err.push('group ' + g + ' has ' + (perGroup[g] || 0));
    // まちがいの選択肢はいつも3人・本人と重ならない
    for (const p of PEOPLE) for (let t = 0; t < 30; t++) {
      const d = distractors(p);
      if (d.length !== 3 || d.some((q) => q.id === p.id) || new Set(d.map((q) => q.id)).size !== 3) { err.push(p.id + ': distractors'); break; }
    }
    // 名前→顔の図（4人）：軽い版でいちばん重い4人でも通る
    sizes.sort((a, b) => b[0] - a[0]);
    const f4 = figure4(sizes.slice(0, 4).map((x) => x[1])), w4 = figSafe(f4);
    if (w4) err.push('figure4 ' + w4);
    return { err, n: PEOPLE.length, max: sizes[0][0], f4: bytes(f4) };
  }, { TAGS: FIG_TAGS, ATTRS: FIG_ATTRS });
  expect(res.err).toEqual([]);
  expect(res.n).toBeGreaterThanOrEqual(40);
  expect(res.f4).toBeLessThan(20000);
});

async function stubDivp(page) {
  await page.evaluate(() => {
    window._sent = []; window._hanko = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p: JSON.parse(JSON.stringify(p)) }); };
    window.Divp.correct = (sel) => { window._hanko.push(sel); };
    window.Divp.incorrect = () => {};
  });
}
const cur = (page) => page.evaluate(() => ({ id: state.cur.p.id, m: state.cur.m, ci: state.cur.opts.indexOf(state.cur.p), names: state.cur.opts.map((q) => q.name) }));

test('顔→名前：正解・誤答の記録と結果画面', async ({ page }) => {
  await page.goto(URL);
  await stubDivp(page);
  await page.click('#numRow [data-num="10"]');
  await page.click('#startBtn');
  await expect(page.locator('#quiz')).toBeVisible();
  await expect(page.locator('#faceBig svg')).toBeVisible();
  for (let i = 0; i < 10; i++) {
    const c = await cur(page);
    expect(c.m).toBe('k');
    expect(new Set(c.names).size).toBe(4);
    const pick = i % 3 === 0 ? (c.ci + 1) % 4 : c.ci;     // 3問に1問はまちがえる
    await page.locator('#choices .ch').nth(pick).click();
    await expect(page.locator('#explain')).toHaveClass(/show/);
    await expect(page.locator('#choices .ch').nth(c.ci)).toHaveAttribute('data-divp-mark', /correct|answer/);
    const s = (await page.evaluate(() => window._sent)).at(-1);
    expect(s.ok).toBe(pick === c.ci);
    expect(s.p.question_params).toEqual({ id: c.id, m: 'k' });
    expect(s.p.correct_answer).toBe(c.names[c.ci]);
    expect(s.p.wrong_answer).toBe(c.names[pick]);
    expect(s.p.question_figure).toMatch(/^<svg /);
    expect(s.p.question_choices.map((x) => x.v)).toEqual(c.names);
    await page.click('#next');
  }
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#resCorrect')).toHaveText('6');
  await expect(page.locator('#missList .miss-item')).toHaveCount(4);
  expect(await page.evaluate(() => window._hanko.length)).toBe(6);
  expect(await page.evaluate(() => window._hanko.every((s) => s === '#qcard'))).toBe(true);
});

test('名前→顔：4つの顔から選び、答えたあと全員の名前が出る', async ({ page }) => {
  await page.goto(URL);
  await stubDivp(page);
  await page.click('#dirGrid [data-dir="n"]');
  await page.click('#grpRow [data-grp="sekai"]');           // 全部ONから押す＝世界だけ
  await page.click('#numRow [data-num="0"]');
  await page.click('#startBtn');
  const n = await page.evaluate(() => state.queue.length);
  expect(n).toBe(await page.evaluate(() => PEOPLE.filter((p) => p.g === 'sekai').length));
  const c = await cur(page);
  expect(c.m).toBe('n');
  await expect(page.locator('#qtext .who')).toHaveText(c.names[c.ci]);
  await expect(page.locator('#choices .ch.fc svg')).toHaveCount(4);
  const wrong = (c.ci + 2) % 4;
  await page.locator('#choices .ch').nth(wrong).click();
  for (let i = 0; i < 4; i++) await expect(page.locator('#choices .ch .nmx').nth(i)).toHaveText(c.names[i]);
  const s = (await page.evaluate(() => window._sent))[0];
  expect(s.ok).toBe(false);
  expect(s.p.question_params).toEqual({ id: c.id, m: 'n' });
  expect(s.p.correct_answer).toBe('アイウエ'[c.ci] + '（' + c.names[c.ci] + '）');
  expect((s.p.question_figure.match(/<svg /g) || []).length).toBe(5);   // 外枠＋4人
});

test('誤答の記録 {id,m} から ?retry=1 で同じ人物・同じ向きが出て、同じ params を送り返す', async ({ page }) => {
  await page.goto(URL);
  await stubDivp(page);
  await page.evaluate(() => {
    window.Divp.getRetries = () => Promise.resolve([
      { question_key: 'bakumatsu', question_params: { id: 'saigo', m: 'n' } },
      { question_key: 'bakumatsu', question_params: JSON.stringify({ id: 'saigo', m: 'n' }) },   // 同じものは1回
      { question_key: 'xx', question_params: { id: 'nobody', m: 'k' } },                          // 知らない人物は飛ばす
    ]);
    return window.initRetry();
  });
  await expect(page.locator('#retryBanner')).toBeVisible();
  await expect(page.locator('#qTot')).toHaveText('1');
  const c = await cur(page);
  expect(c).toMatchObject({ id: 'saigo', m: 'n' });
  await page.locator('#choices .ch').nth(c.ci).click();
  const s = (await page.evaluate(() => window._sent))[0];
  expect(s.ok).toBe(true);
  expect(s.p.question_key).toBe('bakumatsu');
  expect(s.p.question_params).toEqual({ id: 'saigo', m: 'n' });
});

test('人物図鑑：全員が出て、名前をかくすとタップで見られる', async ({ page }) => {
  await page.goto(URL);
  await page.click('#openZukan');
  const n = await page.evaluate(() => PEOPLE.length);
  await expect(page.locator('#zukanGrid .zk')).toHaveCount(n);
  await page.click('#zkRow [data-zg="kodai"]');
  await expect(page.locator('#zukanGrid .zk')).toHaveCount(await page.evaluate(() => PEOPLE.filter((p) => p.g === 'kodai').length));
  await page.check('#hideNames');
  const nm = page.locator('#zukanGrid .zk .nm').first();
  await expect(nm).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  await page.locator('#zukanGrid .zk').first().click();
  await expect(nm).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
});
