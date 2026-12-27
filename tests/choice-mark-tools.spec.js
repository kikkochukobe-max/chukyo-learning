// @ts-check
// divp-choice-mark.js を組み込んだ各ツールの「配線」が生きていることの回帰テスト。
//
// 正解がどれかはツールごとに画面から読み取り方が違うので、ここでは
// 正解そのものではなく「採点表示の不変条件」を見張る:
//   ・すべての選択肢に data-divp-mark が付く（付け漏れ＝配線ミス）
//   ・correct と answer は合わせてちょうど1つ（単一正解のツールなので）
//   ・押した選択肢は correct か wrong のどちらか
//   ・「正解」バッジは answer にだけ出る
// これが通れば「モジュールが呼ばれていて、選択状態が正しく渡っている」ことは担保できる。
// 表示そのものの仕様は tests/choice-mark.spec.js 側で検証している。
const { test, expect } = require('@playwright/test');

const READ = (s) =>
  Array.from(document.querySelectorAll(s)).map((el) => ({
    mark: el.getAttribute('data-divp-mark'),
    badge: getComputedStyle(el, '::after').content,
  }));

const TOOLS = [
  {
    name: '方程式の利用',
    url: '/learning/math/math_js1_houteishiki_riyou.html',
    start: async (page) => {
      await page.locator('#catGrid button').first().click();
      await page.locator('#stepGrid button').first().click();
    },
    choices: '#choiceGrid .choice',
    grade: null,             // 選択肢を押した時点で採点される
    next: '#btnNext',
  },
  {
    name: '連立方程式の利用',
    url: '/learning/math/math_js2_renritsu_riyou.html',
    start: async (page) => {
      await page.locator('#catGrid button').first().click();
      await page.locator('#stepGrid button').first().click();
    },
    choices: '#choiceGrid .choice',
    grade: null,
    next: '#btnNext',
  },
  {
    name: '一次関数の利用',
    url: '/learning/math/math_js2_ichijikansu_riyou.html',
    start: async (page) => {
      await page.locator('#catGrid button').first().click();
      await page.locator('#stepGrid button').first().click();
    },
    choices: '#choiceGrid .choice',
    grade: null,
    next: '#btnNext',
  },
  {
    name: '二次方程式の利用',
    url: '/learning/math/math_js3_nijihoteishiki_riyou.html',
    start: async (page) => {
      await page.locator('#catGrid button').first().click();
      await page.locator('#stepGrid button').first().click();
    },
    choices: '#choiceGrid .choice',
    grade: null,
    next: '#btnNext',
  },
  {
    name: '計算特集(中2)',
    url: '/learning/math/math_js2_keisan.html',
    start: async (page) => {
      await page.locator('#unitList button').first().click();
      await page.locator('#lvPick button').first().click();
    },
    choices: '#choices .choice',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '二次方程式',
    url: '/learning/math/math_js3_nijihoteishiki.html',
    start: async (page) => {
      // モード一覧は初期から開いている。閉じているときだけ開く
      const list = page.locator('#mode-list button').first();
      if (!(await list.isVisible())) await page.locator('#mode-toggle').click();
      await list.click();   // モードを選ぶとセットが始まる
    },
    choices: '#choices .choice',
    grade: '#check-btn',
    next: '#next-btn',
  },
  {
    name: '一次関数',
    url: '/learning/math/math_js2_ichijikansu.html',
    start: async (page) => {
      // 交点モードは必ず6択（○×・並べかえ・作図の出題形式にならない）
      await page.locator('.chip[data-mode="koten"]').click();
    },
    choices: '#ansArea .choiceBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: 'イオンのしくみラボ',
    url: '/learning/science/science_js3_ionlab.html',
    start: async (page) => {
      await page.locator('#tabbtn-quiz').click();
      await page.locator('#quizStart button').first().click();
    },
    choices: '#quizChoices .choice',
    // 単一選択は押した時点で採点。複数選択のときだけ「答え合わせ」ボタンが出る
    grade: '#quizCheckBtn',
    next: '#quizNextBtn',
    multiAnswer: true,   // 「あてはまるものを全部えらんでね」があるので正解は複数ありうる
  },
  {
    name: '立体の体積マスター',
    url: '/learning/math/math_es6_rittai_taiseki.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="kakuchu"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '比マスター',
    url: '/learning/math/math_es6_hi.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '平均マスター',
    url: '/learning/math/math_es5_heikin.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '単位量あたりマスター',
    url: '/learning/math/math_es5_tanniryou.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '速さマスター',
    url: '/learning/math/math_es5_hayasa.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '割合マスター',
    url: '/learning/math/math_es5_wariai.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '拡大図と縮図マスター',
    url: '/learning/math/math_es6_kakudai_shukuzu.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '比例と反比例マスター',
    url: '/learning/math/math_es6_hirei_hanpirei.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '線対称・点対称マスター',
    url: '/learning/math/math_es6_taisho_zukei.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '座標・比例・反比例マスター',
    url: '/learning/math/math_js1_hirei_hanpirei.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '相似マスター',
    url: '/learning/math/math_js3_souji.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '三平方の定理マスター',
    url: '/learning/math/math_js3_sanheihou.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '標本調査マスター',
    url: '/learning/math/math_js3_hyouhon_chousa.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '箱ひげ図マスター',
    url: '/learning/math/math_js2_hakohige.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '関数y=ax²マスター',
    url: '/learning/math/math_js3_nijikansu.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '円周角マスター',
    url: '/learning/math/math_js3_enshuukaku.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '角度マスター',
    url: '/learning/math/math_js2_kakudo.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '証明マスター',
    url: '/learning/math/math_js2_shoumei.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '平面図形マスター',
    url: '/learning/math/math_js1_heimen_zukei.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '正負の数マスター',
    url: '/learning/math/math_js1_seihunokazu.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '正負の計算マスター',
    url: '/learning/math/math_js1_seihukeisanmaster.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="shisoku34"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: 'データ活用マスター',
    url: '/learning/math/math_js1_data_katsuyou.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '文字式マスター',
    url: '/learning/math/math_js1_mojishiki.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '展開と因数分解マスター',
    url: '/learning/math/math_js3_tenkai_inbunkai.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '規則性マスター',
    url: '/learning/math/math_js3_kisokusei.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '確率マスター',
    url: '/learning/math/math_js2_kakuritsu.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '場合の数マスター（数学A）',
    url: '/learning/math/math_hs_baai_no_kazu.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '関係を表す式マスター',
    url: '/learning/math/math_js1_kankeishiki.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="all"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '図形の面積マスター',
    url: '/learning/math/math_es5_menseki.html',
    start: async (page) => {
      await page.locator('.m-card[data-mode="mix"]').click();
    },
    choices: '.optBtn',
    grade: '#checkBtn',
    next: '#nextBtn',
  },
  {
    name: '世界の諸地域マスター',
    url: '/learning/social/social_js1_sekai_chiri.html',
    start: async (page) => {
      await page.locator('#startMix').click();
    },
    choices: '#choices .ch',
    grade: '#grade',         // 選んでから「答え合わせ」で採点する
    next: '#next',
  },
  {
    name: '歴史一問一答マスター',
    url: '/learning/social/social_js_rekishi_ichimon.html',
    start: async (page) => {
      await page.locator('#startMix').click();
    },
    choices: '#choices .ch',
    grade: '#grade',
    next: '#next',
  },
  {
    name: '気象マスター',
    url: '/learning/science/science_js2_kishou.html',
    start: async (page) => { await page.locator('#startMix').click(); },
    choices: '#choices .ch',
    grade: '#grade',
    next: '#next',
  },
  {
    name: '電流・磁界マスター',
    url: '/learning/science/science_js2_denryu_jikai.html',
    start: async (page) => { await page.locator('#startMix').click(); },
    choices: '#choices .ch',
    grade: '#grade',
    next: '#next',
  },
  {
    name: '天体マスター',
    url: '/learning/science/science_js3_tentai.html',
    start: async (page) => { await page.locator('#startMix').click(); },
    choices: '#choices .ch',
    grade: '#grade',
    next: '#next',
  },
  {
    name: '自然と人間マスター',
    url: '/learning/science/science_js3_shizen_ningen.html',
    start: async (page) => { await page.locator('#startMix').click(); },
    choices: '#choices .ch',
    grade: '#grade',
    next: '#next',
  },
  {
    name: '化学変化マスター',
    url: '/learning/science/science_js2_kagaku_henka.html',
    start: async (page) => { await page.locator('#startMix').click(); },
    choices: '#choices .ch',
    grade: '#grade',
    next: '#next',
  },
  {
    name: 'イオンマスター',
    url: '/learning/science/science_js3_ion.html',
    start: async (page) => { await page.locator('#startMix').click(); },
    choices: '#choices .ch',
    grade: '#grade',
    next: '#next',
  },
  {
    name: '運動とエネルギーマスター',
    url: '/learning/science/science_js3_undou_energy.html',
    start: async (page) => { await page.locator('#startMix').click(); },
    choices: '#choices .ch',
    grade: '#grade',
    next: '#next',
  },
  {
    name: '現代文 文法四択問題',
    url: '/learning/japanese/japanese_js_bunpou_yontaku.html',
    start: async (page) => {
      await page.locator('#goUnits').click();        // はじめの画面で「単元別トレーニング」
      await page.locator('#unitList .unit-btn').first().click();
      await page.locator('#startRand').click();
    },
    choices: '#opts .opt',
    grade: null,             // 選択肢を押した時点で採点される
    next: '#next',
  },
];

for (const t of TOOLS) {
  test(`${t.name}: 採点表示の配線が生きている`, async ({ page }) => {
    await page.goto(t.url);
    await t.start(page);
    const choices = page.locator(t.choices);
    await expect(choices.first()).toBeVisible();

    let sawWrong = 0, sawCorrect = 0;
    for (let n = 0; n < 25 && (sawWrong === 0 || sawCorrect === 0); n++) {
      // 選択肢が出ていない出題形式（記述など）はとばす
      if (await choices.count() < 2) { await page.locator(t.next).click(); continue; }

      await choices.first().click();
      // 採点ボタンがある出題形式のときだけ押す(押した時点で採点されるツールもある)
      if (t.grade) {
        const g = page.locator(t.grade);
        if (await g.isVisible()) await g.click();
      }

      const marks = await page.evaluate(READ, t.choices);
      expect(marks.length, '選択肢が取れていない').toBeGreaterThanOrEqual(2);
      // 付け漏れがない
      expect(marks.filter((m) => m.mark === null), 'data-divp-mark の付け漏れ').toHaveLength(0);
      // 正解はちょうど1つ
      const answers = marks.filter((m) => m.mark === 'correct' || m.mark === 'answer');
      if (t.multiAnswer) expect(answers.length, '正解が1つも無い').toBeGreaterThanOrEqual(1);
      else expect(answers, '正解が1つでない').toHaveLength(1);
      // 押したのは先頭。correct か wrong のどちらかでなければ選択状態が渡っていない
      expect(['correct', 'wrong'], '押した選択肢の状態がおかしい').toContain(marks[0].mark);
      // バッジは answer だけ
      marks.forEach((m, i) => {
        expect(m.badge, `${i}番目のバッジ (${m.mark})`).toBe(m.mark === 'answer' ? '"正解"' : 'none');
      });

      if (marks[0].mark === 'correct') sawCorrect++; else sawWrong++;

      // セットに問題数の上限があるツールは、最後の1問のあと結果画面に切り替わる。
      // その場合は最初からやり直して次のセットに入る。
      const next = page.locator(t.next);
      if (await next.isVisible()) await next.click();
      if (!(await choices.first().isVisible())) {
        await page.goto(t.url);
        await t.start(page);
      }
      await expect(choices.first()).toBeVisible();
    }
    expect(sawWrong, '誤答のケースを踏めなかった').toBeGreaterThan(0);
    expect(sawCorrect, '正解のケースを踏めなかった').toBeGreaterThan(0);
  });
}
