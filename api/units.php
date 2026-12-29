<?php
// unit_key → 表示名・ツールURL の台帳（mypage.php / retry.php が共用）
// 新しい単元にDB連携を組み込んだら、ここに1行追加する
return [
    'math_js3_heihokon' => [
        'title' => '平方根マスター',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_heihokonmaster.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js3_tenkai_inbunkai' => [
        'title' => '展開と因数分解マスター',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_tenkai_inbunkai.html',
    ],
    'math_js3_nijihoteishiki' => [
        'title' => '二次方程式マスター',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_nijihoteishiki.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js3_enshuukaku' => [
        'title' => '円周角マスター',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_enshuukaku.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js3_souji' => [
        'title' => '相似マスター',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_souji.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js3_sanheihou' => [
        'title' => '三平方の定理マスター',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_sanheihou.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js3_hyouhon_chousa' => [
        'title' => '標本調査マスター',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_hyouhon_chousa.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 図（図形の並び・表・カレンダー・タイル・紙テープ・カード）は question_figure で保存する
    'math_js3_kisokusei' => [
        'title' => '規則性マスター',
        'sub'   => '数学・高校入試',
        'url'   => '/learning/math/math_js3_kisokusei.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js3_nijikansu' => [
        'title' => '関数y=ax²マスター',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_nijikansu.html',
    ],
    // 生成関数からの復元ではなく retry_queue.replay_json の再表示で解き直す
    // （migrate_retry_replay.sql / 詳細はツール内の initRetry のコメント）
    'math_js3_aichi_daimon1' => [
        'title' => '愛知県公立入試 大問1 マーク演習',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_aichi_daimon1.html',
        // 解き直しに replay_json が必須の単元（retry.php がボタンの出し分けに使う）
        'replay' => true,
    ],
    // 解き直しは question_params の {m:タイプ, lv:レベル, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // レベルは question_key を増やさず params に持つ＝カルテはタイプ単位（11行）で読める
    'math_hs_suuretsu' => [
        'title' => '数列完全マスター',
        'sub'   => '数学・高校（数学B 数列）',
        'url'   => '/learning/math/math_hs_suuretsu.html',
    ],
    // 漸化式だけを10タイプに分けた特化ツール。解き直しは数列と同じ種(seed)方式
    'math_hs_zenkashiki' => [
        'title' => '漸化式マスター',
        'sub'   => '数学・高校（数学B 漸化式）',
        'url'   => '/learning/math/math_hs_zenkashiki.html',
    ],
    // 図形と方程式のうち「円」だけを10タイプに分けた特化ツール。解き直しは同じ種(seed)方式
    'math_hs_en_houteishiki' => [
        'title' => '円と方程式マスター',
        'sub'   => '数学・高校（数学II 図形と方程式）',
        'url'   => '/learning/math/math_hs_en_houteishiki.html',
    ],
    // 数学I「数と式」の展開と因数分解（6種類）。たすきがけの解説は日本式＋AC法・ボックス法・スライド法のタブ。
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_hs_tenkai_inbunkai' => [
        'title' => '展開と因数分解マスター（数学Ⅰ）',
        'sub'   => '数学・高校（数学I 数と式）',
        'url'   => '/learning/math/math_hs_tenkai_inbunkai.html',
    ],
    // 数学I「2次関数」の章まるごと（11タイプ・基本/標準/発展）。解き直しは同じ種(seed)方式
    'math_hs_nijikansu' => [
        'title' => '2次関数マスター',
        'sub'   => '数学・高校（数学I 2次関数）',
        'url'   => '/learning/math/math_hs_nijikansu.html',
    ],
    // 数学I「2次不等式」とその応用（判別式の利用・解の配置・文字係数まで11タイプ）。解き直しは同じ種(seed)方式
    'math_hs_niji_futoushiki' => [
        'title' => '2次不等式マスター',
        'sub'   => '数学・高校（数学I 2次不等式）',
        'url'   => '/learning/math/math_hs_niji_futoushiki.html',
    ],
    // 数学A「場合の数」（集合・場合の数・順列・円順列と重複順列・組合せ・同じものを含む順列＋発展の重複組合せ・応用）。
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）。
    // ベン図・最短経路・ぬり分けの図は question_figure に入る
    'math_hs_baai_no_kazu' => [
        'title' => '場合の数マスター（数学A）',
        'sub'   => '数学・高校（数学A 場合の数と確率）',
        'url'   => '/learning/math/math_hs_baai_no_kazu.html',
    ],
    // 解き直しは question_params の {m:サブモード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es5_baisu_yakusu' => [
        'title' => '倍数・約数マスター',
        'sub'   => '算数・小5',
        'url'   => '/learning/math/math_es5_baisu_yakusu.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es5_tsuubun_kagen' => [
        'title' => '通分マスター（分数のたし算・ひき算）',
        'sub'   => '算数・小5',
        'url'   => '/learning/math/math_es5_tsuubun_kagen.html',
    ],
    'math_es5_yakubun' => [
        'title' => '約分練習ドリル',
        'sub'   => '算数・小5',
        'url'   => '/learning/math/math_es5_yakubun.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es5_menseki' => [
        'title' => '図形の面積マスター',
        'sub'   => '算数・小5',
        'url'   => '/learning/math/math_es5_menseki.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es5_heikin' => [
        'title' => '平均マスター',
        'sub'   => '算数・小5',
        'url'   => '/learning/math/math_es5_heikin.html',
    ],
    // 解き直しは question_params の {m:しゅるい, v:枠(a/b), s:種} で同じ問題を作り直す（CLAUDE.md 2d）。
    // タイムアタックのタイムは time_records（api/time_ranking.php の time_units() に台帳）
    'math_es5_keisan_kufuu' => [
        'title' => '計算の工夫deタイムアタック',
        'sub'   => '算数・小5・小6',
        'url'   => '/learning/math/math_es5_keisan_kufuu.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es5_tanniryou' => [
        'title' => '単位量あたりマスター',
        'sub'   => '算数・小5',
        'url'   => '/learning/math/math_es5_tanniryou.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es5_hayasa' => [
        'title' => '速さマスター',
        'sub'   => '算数・小5',
        'url'   => '/learning/math/math_es5_hayasa.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）。
    // 帯グラフ・円グラフ(graph)だけ誤答時に図を question_figure へ保存する（CLAUDE.md 2b）
    'math_es5_wariai' => [
        'title' => '割合マスター',
        'sub'   => '算数・小5',
        'url'   => '/learning/math/math_es5_wariai.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es6_rittai_taiseki' => [
        'title' => '立体の体積マスター',
        'sub'   => '算数・小6',
        'url'   => '/learning/math/math_es6_rittai_taiseki.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es6_hi' => [
        'title' => '比マスター',
        'sub'   => '算数・小6',
        'url'   => '/learning/math/math_es6_hi.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es6_kakudai_shukuzu' => [
        'title' => '拡大図と縮図マスター',
        'sub'   => '算数・小6',
        'url'   => '/learning/math/math_es6_kakudai_shukuzu.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es6_hirei_hanpirei' => [
        'title' => '比例と反比例マスター',
        'sub'   => '算数・小6',
        'url'   => '/learning/math/math_es6_hirei_hanpirei.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es6_taisho_zukei' => [
        'title' => '線対称・点対称マスター',
        'sub'   => '算数・小6',
        'url'   => '/learning/math/math_es6_taisho_zukei.html',
    ],
    'math_es4_warizan_hissan' => [
        'title' => 'わり算のひっ算マスター',
        'sub'   => '算数・小4',
        'url'   => '/learning/math/math_es4_warizan_hissan.html',
    ],
    // 小学校の漢字1026字を手書き。question_key は習う学年（g1〜g6）、解き直しは {k: 漢字} で同じ字を出す
    'japanese_es_kanji_tegaki' => [
        'title' => '書き順マスター',
        'sub'   => '国語・全小学生',
        'url'   => '/learning/japanese/japanese_es_kanji_tegaki.html',
    ],
    'japanese_js1_kaeriten' => [
        'title' => '漢文 返り点ドリル',
        'sub'   => '国語・中1',
        'url'   => '/learning/japanese/japanese_js1_kaeriten.html',
    ],
    'japanese_goi_crossword' => [
        'title' => 'ことばのマスで語彙力マス',
        'sub'   => '国語・小学〜中学（語彙クロスワード）',
        'url'   => '/learning/japanese/japanese_esjs_goi_crossword.html',
    ],
    // 中学国語の文法（単元別トレーニング＋総合問題編を1本に統合）。question_key は文法の単元（u1〜u14）。
    // 解き直しは {qid}（問題文・対象の文・正解の選択肢から作ったハッシュ）でツール内の台帳から引く
    'japanese_js_bunpou_yontaku' => [
        'title' => '現代文 文法四択問題',
        'sub'   => '国語・中学（文法）',
        'url'   => '/learning/japanese/japanese_js_bunpou_yontaku.html',
    ],
    'math_js1_seihu' => [
        'title' => '正負の計算マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_seihukeisanmaster.html',
    ],
    // 正負の数の「計算以外」（表し方・数直線・絶対値と大小・素因数分解・数の範囲と逆数・利用）。
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）。
    // 数直線と利用（表）の問題は図を question_figure に保存する（CLAUDE.md 2b）
    'math_js1_seihunokazu' => [
        'title' => '正負の数マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_seihunokazu.html',
    ],
    'math_js1_seihunomahojin' => [
        'title' => '魔法陣道場（正負の数）',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_seihunomahojin.html',
    ],
    // 解き直しは question_params の {n:項の数, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js1_seihunohugohantei' => [
        'title' => '符号判定クイズ',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_seihunohugohantei.html',
    ],
    // 2026-12 に廃止（問題は正負の数マスターの「絶対値と数の大小」へ移した）。ページが無いので url は持たない。
    // 名前だけ残すのは、これまでの解答記録をカルテ・利用状況レポートに名前つきで出すため。
    // たまっていた pending は db/maintenance/retire_math_js1_zettaichi.sql で畳む
    'math_js1_zettaichi' => [
        'title' => '絶対値 練習道場',
        'sub'   => '数学・中1',
    ],
    'math_js1_kariheikin' => [
        'title' => '仮平均マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_kariheikin.html',
    ],
    // 解き直しは question_params の {c:しゅるい, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_es6_mojishiki' => [
        'title' => '文字式マスター',
        'sub'   => '算数・小6',
        'url'   => '/learning/math/math_es6_mojishiki.html',
    ],
    // 単元「文字の式」の全体（表し方・数量・式の値・項と係数・一次式の計算）を4択で練習する。
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）。
    // 規則性（マッチ棒・碁石）の問題は図を question_figure に保存する（CLAUDE.md 2b）
    'math_js1_mojishiki' => [
        'title' => '文字式マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_mojishiki.html',
    ],
    'math_js1_mojishiki_keisan' => [
        'title' => '文字式マスター（計算集中トレーニング）',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_mojishiki_keisan.html',
    ],
    // 解き直しは question_params の {g:生成関数のid, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 生成関数が71個あるので replay_json は使わない（詳細はツール内の initRetry のコメント）
    'math_js1_kankeishiki' => [
        'title' => '関係を表す式マスター',
        'sub'   => '数学・中1（等式・不等式で表す）',
        'url'   => '/learning/math/math_js1_kankeishiki.html',
    ],
    'math_js1_houteishiki_master' => [
        'title' => '方程式マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_houteishiki_master.html',
    ],
    'math_js1_houteishiki_riyou' => [
        'title' => '方程式マスター 文章題編',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_houteishiki_riyou.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js1_hirei_hanpirei' => [
        'title' => '座標・比例・反比例マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_hirei_hanpirei.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 図は question_figure で保存する（方眼・作図・おうぎ形など図が無いと解けない種類があるため）
    'math_js1_heimen_zukei' => [
        'title' => '平面図形マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_heimen_zukei.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 図は question_figure で保存する（見取り図・展開図が無いと解けないため）
    'math_js1_kuukan_ichikankei' => [
        'title' => '空間の位置関係マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_kuukan_ichikankei.html',
    ],
    'math_js1_hyomenseki_taiseki' => [
        'title' => '立体マスター（表面積・体積）',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_hyomenseki_taiseki.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js1_data_katsuyou' => [
        'title' => 'データ活用マスター',
        'sub'   => '数学・中1',
        'url'   => '/learning/math/math_js1_data_katsuyou.html',
    ],
    'math_es2_all' => [
        'title' => '小2算数まるごとパック',
        'sub'   => '算数・小2',
        'url'   => '/learning/math/math_es2_all.html',
    ],
    'math_es3_all' => [
        'title' => '小3算数まるごとパック',
        'sub'   => '算数・小3',
        'url'   => '/learning/math/math_es3_all.html',
    ],
    'math_es3_warizanwakete' => [
        'title' => 'わり算れんしゅう（分けて計算）',
        'sub'   => '算数・小3',
        'url'   => '/learning/math/math_es3_warizanwakete.html',
    ],
    'math_es3_tokei' => [
        'title' => 'とけいマスター',
        'sub'   => '算数・小3',
        'url'   => '/learning/math/math_es3_tokei.html',
    ],
    // 解き直しは question_params の {g:単元, s:種} で同じ問題を作り直す
    // （小2・小3のまるごとパックと同じ種方式 = CLAUDE.md 2d）
    'math_es4_all' => [
        'title' => '小4算数まるごとパック',
        'sub'   => '算数・小4',
        'url'   => '/learning/math/math_es4_all.html',
    ],
    'math_es_hyakumasu' => [
        'title' => '100マス たし算れんしゅう',
        'sub'   => '算数・小学生',
        'url'   => '/learning/math/math_es_hyakumasu.html',
    ],
    // 'retry' => false ＝ 解き直しの対象にしない（誤答を retry_queue に入れない。save_answer.php が見る）。
    // 計算どぅする？は問題を乱数で作るが種を持たず、同じ問題を作り直す経路が無い
    // （?retry=1 にも対応していない）。入れるとリストが永久に減らないので数えない。
    'math_es6_keisan_dousuru' => [
        'title' => '計算どぅする？',
        'sub'   => '算数・小6',
        'url'   => '/learning/math/math_es6_keisan_dousuru.html',
        'retry' => false,
    ],
    'math_es6_en_menseki' => [
        'title' => '円の面積マスター',
        'sub'   => '算数・小6',
        'url'   => '/learning/math/math_es6_en_menseki.html',
    ],
    'math_js2_keisan' => [
        'title' => '計算完璧マスター',
        'sub'   => '数学・中2',
        'url'   => '/learning/math/math_js2_keisan.html',
    ],
    // 解き直しは question_params の {m:STEPキー, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    'math_js2_renritsu_riyou' => [
        'title' => '連立方程式マスター 文章題編',
        'sub'   => '数学・中2',
        'url'   => '/learning/math/math_js2_renritsu_riyou.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す
    // （連立の文章題編と同じ画面構成だが、乱数を種方式にしてある = CLAUDE.md 2d）
    'math_js3_nijihoteishiki_riyou' => [
        'title' => '二次方程式マスター 文章題編',
        'sub'   => '数学・中3',
        'url'   => '/learning/math/math_js3_nijihoteishiki_riyou.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す
    // （生成関数が50個以上あるので replay_json は使わない。詳細はツール内の initRetry）
    'math_js2_ichijikansu' => [
        'title' => '一次関数マスター',
        'sub'   => '数学・中2',
        'url'   => '/learning/math/math_js2_ichijikansu.html',
    ],
    // 解き直しは question_params の {m:STEPキー, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 表・長方形の図は question_figure で保存する（図が無いと解けない種類があるため）
    'math_js2_ichijikansu_riyou' => [
        'title' => '一次関数マスター 文章題編',
        'sub'   => '数学・中2',
        'url'   => '/learning/math/math_js2_ichijikansu_riyou.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 図は question_figure で保存する（図が無いと解けない種類があるため）
    'math_js2_kakudo' => [
        'title' => '角度マスター',
        'sub'   => '数学・中2',
        'url'   => '/learning/math/math_js2_kakudo.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 図（証明の穴埋めは図＋穴のあいた証明）は question_figure で保存する
    'math_js2_shoumei' => [
        'title' => '証明マスター',
        'sub'   => '数学・中2',
        'url'   => '/learning/math/math_js2_shoumei.html',
    ],
    // 解き直しは question_params の {m:モード, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 図（ルーレット・点の移動）は question_figure で保存する
    'math_js2_kakuritsu' => [
        'title' => '確率マスター',
        'sub'   => '数学・中2',
        'url'   => '/learning/math/math_js2_kakuritsu.html',
    ],
    // 解き直しは question_params の {m:question_key, s:種} で同じ問題を作り直す（CLAUDE.md 2d）
    // 箱ひげ図・ドットプロット・ヒストグラムは question_figure で保存する（図が無いと解けない種類があるため）
    'math_js2_hakohige' => [
        'title' => '箱ひげ図マスター',
        'sub'   => '数学・中2',
        'url'   => '/learning/math/math_js2_hakohige.html',
    ],
    'allgrade_romaji' => [
        'title' => 'ローマ字マスター',
        'sub'   => 'ローマ字・五十音・英単語(おまけ)',
        'url'   => '/learning/allgrade/romaji_master.html',
    ],
    'social_es4_todofuken' => [
        'title' => '都道府県・県庁所在地マスター',
        'sub'   => '社会・小4',
        'url'   => '/learning/social/social_es4_todofuken.html',
    ],
    'english_js_eitango' => [
        'title' => '英単語練習',
        'sub'   => '英語・小学〜中3',
        'url'   => '/learning/english/english_js_eitango.html',
    ],
    'english_js1_tegaki' => [
        'title' => '手書き英単語 中1〜中3',
        'sub'   => '英語・中1〜中3',
        'url'   => '/learning/english/english_js1_tegaki.html',
    ],
    'english_hs_target' => [
        'title' => 'TARGET 1900+',
        'sub'   => '英語・高校',
        'url'   => '/learning/english/english_hs_target.html',
    ],
    'english_js_grammar' => [
        'title' => '中学英文法',
        'sub'   => '英語・中1〜中3',
        'url'   => '/learning/english/english_js_grammar_app.html',
    ],
    // 解き直しは question_params の {p:出題面, m:モード, s:種} で同じ問題を作り直す
    // （3つの面の pending を基本篇の画面にまとめて出す = CLAUDE.md 2d）
    'social_js_jisa' => [
        'title' => '時差計算練習',
        'sub'   => '社会・中学',
        'url'   => '/learning/social/social_js_jisa.html',
    ],
    // 中1地理「世界の諸地域」（第8〜17章・確認問題200問の6択）。question_key は州、解き直しは {id} で BANK から引く
    'social_js1_sekai_chiri' => [
        'title' => '世界の諸地域マスター',
        'sub'   => '社会・中1（地理 世界の諸地域）',
        'url'   => '/learning/social/social_js1_sekai_chiri.html',
    ],
    // 主要都市（雨温図・特産品でよく出る102都市）が何県にあるかの4択。question_key は地方（6区分）、
    // 解き直しは {c:都市id} で CITY_SRC から引く（id は一度振ったら変えない）
    'social_js_shuyou_toshi' => [
        'title' => '日本の主要都市マスター',
        'sub'   => '社会・中学（地理 日本の諸地域）',
        'url'   => '/learning/social/social_js_shuyou_toshi.html',
    ],
    // 中学歴史（古代〜現代・35章×確認問題20問＝700問の6択）。question_key は時代（8区分）、
    // 解き直しは {id} で BANK から引く（世界の諸地域マスターと同じ作り）
    'social_js_rekishi_ichimon' => [
        'title' => '歴史一問一答マスター',
        'sub'   => '社会・中学（歴史 古代〜現代）',
        'url'   => '/learning/social/social_js_rekishi_ichimon.html',
    ],
    // 歴史人物41人の顔（オリジナルイラスト）を見て名前を答える4択／名前から顔を選ぶ4択。question_key は時代（7区分）、
    // 解き直しは {id:人物id, m:'k'(顔→名前)|'n'(名前→顔)} で PEOPLE から引く（id は一度振ったら変えない）
    'social_js_kaomen' => [
        'title' => '顔面まとめ',
        'sub'   => '社会・中学（歴史人物の顔と名前）',
        'url'   => '/learning/social/social_js_kaomen.html',
    ],
    'science_js1_busshitsu' => [
        'title' => '身のまわりの物質マスター',
        'sub'   => '理科・中1',
        'url'   => '/learning/science/science_js1_busshitsu.html',
    ],
    'science_js1_hikari_oto_chikara' => [
        'title' => '光・音・力マスター',
        'sub'   => '理科・中1',
        'url'   => '/learning/science/science_js1_hikari_oto_chikara.html',
    ],
    'science_js1_daichi' => [
        'title' => '大地の変化マスター',
        'sub'   => '理科・中1',
        'url'   => '/learning/science/science_js1_daichi.html',
    ],
    'science_js1_seibutsu' => [
        'title' => '生物の観察と分類マスター',
        'sub'   => '理科・中1',
        'url'   => '/learning/science/science_js1_seibutsu.html',
    ],
    'science_js2_seibutsu' => [
        'title' => '生物の体のつくりとはたらきマスター',
        'sub'   => '理科・中2',
        'url'   => '/learning/science/science_js2_seibutsu.html',
    ],
    // 中2「地球の大気と天気の変化」。question_key はモード（taiki/kansoku/suijouki/zensen/shiki/keisan）。
    // 解き直しは静的問題が {id}、生成問題が {gen,…} で、どちらもツール側で同じ問題を作り直す
    'science_js2_kishou' => [
        'title' => '気象マスター',
        'sub'   => '理科・中2',
        'url'   => '/learning/science/science_js2_kishou.html',
    ],
    // 中2「電流とその利用」。question_key はモード（kairo/teikou/energy/seiden/jikai/yuudou/keisan）。
    // 解き直しは静的問題が {id}、生成問題が {gen,…} で、どちらもツール側で同じ問題を作り直す（気象マスターと同じ作り）
    'science_js2_denryu_jikai' => [
        'title' => '電流・磁界マスター',
        'sub'   => '理科・中2',
        'url'   => '/learning/science/science_js2_denryu_jikai.html',
    ],
    // 中3「地球と宇宙（宇宙を観る）」。question_key はモード（uchuu/nisshu/nenshu/kisetsu/tsuki/kinsei/keisan）。
    // 解き直しは静的問題が {id}、生成問題が {gen,…} で、どちらもツール側で同じ問題を作り直す（電流・磁界マスターと同じ作り）
    'science_js3_tentai' => [
        'title' => '天体マスター',
        'sub'   => '理科・中3',
        'url'   => '/learning/science/science_js3_tentai.html',
    ],
    // 中3「自然と人間」。question_key はモード（tsuriai/bunkai/junkan/sozai/gijutsu/kankyo/jizoku）。
    // 解き直しは静的問題が {id}、生成問題（食物連鎖・数量ピラミッド・炭素の循環・水質・放射線・発電・標本調査・気孔・プラスチック）が
    // {gen,…} で、どちらもツール側で同じ問題を作り直す（天体マスターと同じ作り）
    'science_js3_shizen_ningen' => [
        'title' => '自然と人間マスター',
        'sub'   => '理科・中3',
        'url'   => '/learning/science/science_js3_shizen_ningen.html',
    ],
    // 中2「化学変化と原子・分子」。question_key はモード（bunkai/ryuushi/kigou/hannou/musubi/sanka/netsu/hozon/wariai）。
    // 解き直しは静的問題が {id}、生成問題（電気分解の装置・分子と化学変化のモデル・化学反応式・金属と酸素の質量・グラフ・
    // 加熱の回数・酸化銅の還元・炭酸カルシウムと塩酸）が {gen,…} で、どちらもツール側で同じ問題を作り直す（自然と人間マスターと同じ作り）
    'science_js2_kagaku_henka' => [
        'title' => '化学変化マスター',
        'sub'   => '理科・中2',
        'url'   => '/learning/science/science_js2_kagaku_henka.html',
    ],
    // 中3「化学変化とイオン」。question_key はモード（denkai/ion/denri/naru/denchi/seishitsu/shoutai/chuwa）。
    // 解き直しは静的問題が {id}、生成問題（電気分解の装置・原子核と電子・イオンの化学式・電離の式・ビーカーのイオン・
    // 金属の組み合わせの表・電池のモデル図・pH試験紙・指示薬・pH・中和のグラフとイオンの数・中和の計算）が {gen,…} で、
    // どちらもツール側で同じ問題を作り直す（化学変化マスターと同じ作り）
    'science_js3_ion' => [
        'title' => 'イオンマスター',
        'sub'   => '理科・中3',
        'url'   => '/learning/science/science_js3_ion.html',
    ],
    // 中3「運動とエネルギー」。question_key はモード（suichuu/gousei/hayasa/undou/shigoto/energy/utsuri/shigen）。
    // 解き直しは静的問題が {id}、生成問題（ばねばかりと浮力・方眼の力の合成と分解・記録タイマーのテープ・運動のグラフ・
    // つり合いと作用反作用の図・斜面・滑車と斜面とてこ・仕事率・くいの実験の表・ジェットコースター・変換効率・発電）が
    // {gen,…} で、どちらもツール側で同じ問題を作り直す（イオンマスターと同じ作り）
    'science_js3_undou_energy' => [
        'title' => '運動とエネルギーマスター',
        'sub'   => '理科・中3',
        'url'   => '/learning/science/science_js3_undou_energy.html',
    ],
];
