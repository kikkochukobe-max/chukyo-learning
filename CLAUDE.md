# CLAUDE.md

中京個別指導学院（chukyokobetsu.com / Heteml共有サーバー）の学習ツール群リポジトリ。

## 構成（Hetemlの公開フォルダと1:1で対応）

```
assets/                共通モジュール（全ツールがscriptタグで読み込む）
  divp-header.js        共通ヘッダー（ロゴ・校名・Zen Maru Gothic）
                        **@media print で自分を display:none にする**（紙に共通ヘッダーは出さない）。
                        ツール側の印刷CSSが `.wrap`/`.app` だけを消していると、
                        兄弟として注入されたヘッダーが紙の1枚目上部に残るため、
                        モジュール側で一律に消している。ツール側にも同じ1行を入れてあるので
                        （HTMLだけ先に上げても紙に出ない）、印刷シートを新設するときは
                        `.divp-header{display:none!important}` を印刷CSSに書くこと。
                        ⚠ **script タグは必ず `<body>` 開始直後に置く**。ヘッダーは
                        `document.currentScript` の位置に挿すので、`<head>` に書くと
                        （defer 付きでも）`<head>` の中に入って**画面に一切出ない**。
                        エラーが出ないので「ヘッダーだけ付かない」という気づきにくい
                        壊れ方をする（4ツールで発生: romaji_master /
                        japanese_esjs_goi_crossword / math_js1_mojishiki_keisan /
                        social_es4_todofuken）。2026-08にモジュール側で受け止める
                        よう修正済み（body の中から読まれた時だけその場に挿し、
                        それ以外は body 先頭へ）＝assets を上げれば置き場所を
                        間違えているツールも直る。とはいえ新規ツールは body 直後に置くこと。
                        ⚠ **ツール側の `body` を flex/grid にしない**。ヘッダーは本体
                        （`.wrap` 等）の兄弟として body に挿されるので、body が flex だと
                        **横に並んで画面左端に縦長の紺色の帯**になり、本体も潰れる。
                        中央寄せは本体側の `margin:0 auto` で行う
                        （math_js1_kankeishiki が `body{display:flex}` でこうなった）。
                        ログイン中は名前の下に「今日の正解 N問・教室 K位/T人」
                        「正答率 M%・教室 K位/T人」の2行を出す
                        （**今日・このツール(unit_key)だけ**の数。順位はどちらも教室内順位で、
                        mypage.php の教室内じゅんいと同じ ranking_rows / ranking_ranked。
                        正解0なら正解数の順位は出ず、正答率の順位は RANK_MIN_SOLVED(10)問
                        までは「あと N問で順位」。テスト生は除外＝本人がテスト生なら含める）。
                        スマホ幅(560px以下)は名前の下だと校名にかぶるので、同じ中身を
                        ヘッダー下段の帯(.divp-stats-bar)に出す。divp-core.js が Divp.init 時に
                        api/today_stats.php を読み、保存が成功するたびにその場で数え足し、
                        最後に解いてから1.5秒後に読み直す（順位は他の生徒しだいで動くため）。
                        知らせは `divp:todaystats` イベント＝
                        divp-core を読まないツール(一般常識バトル等)では出ない。
                        ⚠ assets 2本と api/today_stats.php をそろえて上げること
                        （API が無いと数が読めず、行ごと出ない＝壊れはしない）。
  divp-correct.js        小学生用 正解エフェクト（星＋「正解！」演出）
  divp-correct-firework.js  小学生用 正解エフェクト「花火」（絵文字が360度に弾けて落下＋
                         「せいかい！」が1文字ずつ散って戻る＋落ちた記号が画面下に積もる）。
                         divp-correct.js とは排他で、<body data-effect="firework"> の
                         ときだけ Divp.correct を差し替える。単体でも
                         window.DivpFirework() で呼べる（既定値は読み込み前に
                         window.DIVP_FIREWORK_OPTS で上書き）。divp-core.js より後ろに置くこと。
                         ⚠️積もる山(pile)は z-index:5 の固定レイヤーで、pileRaiseUI が
                         :where(button,h1,…) を z-index:10 に持ち上げて埋没を防ぐ。
                         この :where() は詳細度0なので**セレクタから漏れた要素は
                         ツール側CSSで前面に出すこと**（div/span だけで組んだ
                         ふきだし・ヘッダーが埋もれる。DivpFirework.clearPile() で消せる）
  divp-correct-kirakira.js  小学生用 正解エフェクト「キラキラが積もる」。
                         都道府県マスター(divp-correct.js)と同じ9色の星バースト＋金の
                         「正解！」に、その星が画面下に積もる(pile)機能を足したもの。
                         `<body data-effect="kirakira">` のときだけ Divp.correct を
                         差し替える（単体では window.DivpKirakira()。既定値は読み込み前に
                         window.DIVP_KIRAKIRA_OPTS で上書き）。divp-core.js より後ろに置くこと。
                         ⚠ 星バーストの部分は divp-correct.js の写し（「都道府県と同じ見た目」が
                         前提のモジュールなので、あちらの見た目を調整したらこちらもそろえる）。
                         積もる山の置きかたは divp-correct-firework.js と同じ考え方だが、
                         当たり(特大)の抽選は持たない＝canvasは1枚。
                         ⚠ **画面の下に固定した帯があるツールは `pileBottom` を渡すこと**。
                         山は1回の正解で「画面の高さ÷pileFull」しか育たない
                         （900pxの画面で9px）ので、不透明な帯（「こたえあわせ」の
                         ボタン列など74px）が積もりはじめを丸ごと隠し、9問正解するまで
                         **「積もらない」ように見える**（実際にそう見えた）。
                         `Divp.correct({pileBottom:"#bottom"})` のようにセレクタを渡すと
                         その帯の高さを毎回測って床にする（数値pxでも可。
                         隠れている帯は0とみなす＝モード選択画面でも破綻しない）。
                         ⚠ pile は z-index:5 の固定レイヤーで、pileRaiseUI が
                         :where(button,h1,…) を z-index:10 に持ち上げて埋没を防ぐ。
                         この :where() は詳細度0なので**セレクタから漏れた要素は
                         ツール側CSSで前面に出すこと**（`.app > *` のようにまとめて
                         上げておくのが安全。DivpKirakira.clearPile() で消せる）
                         組み込み済み10本: math_es6_rittai_taiseki / math_es5_menseki / math_es6_hi / math_es5_heikin / math_es6_kakudai_shukuzu / math_es6_hirei_hanpirei / math_es5_tanniryou / math_es5_hayasa / math_es6_taisho_zukei / math_es5_wariai
  divp-correct-jh.js     中学・高校用 正解スタンプエフェクト（es用Divp.correctとは別物）
  divp-choice-mark.js    選択肢の「答え合わせ表示」。正解=緑 / 選んだ誤答=朱 /
                         選ばなかった正解=緑＋「正解」バッジ / 残り=薄く。
                         ⚠ divp-correct系(正解した瞬間のお祝い演出)とは別の関心事で、
                         誤答時こそ必要なもの。Divp.correct を差し替えないので併用可。
                         Divp.markChoices(list,{correct,selected,dimOthers,label})
                         または Divp.markChoice(el,"correct|answer|wrong|dim")。
                         クラス名ではなく data-divp-mark 属性で状態を持つので、
                         ツール側の既存クラス(.hit/.sel-ok/.judge-ok/.is-correct と
                         5流派に分裂している)を消さずに1本ずつ移行できる。
                         **正解の緑は #3E8E5A に統一**（既定値）。以前はツールごとに
                         #3E8E5A/#3E7A4E/#2e7d4f/#5E7B4E と4種類に散っていて
                         「大問1以外が暗い」状態になったので、原則そろえる。
                         例外は暗背景の science_js3_ionlab のみ(#7ee0a0)。
                         色は var() のフォールバックで既定値を持つ＝ツールが :root で
                         --divp-mark-ok / -ok-bg / -ok-bg-soft / -ng / -ng-bg /
                         -dim-opacity を差せば読み込み順に関係なく勝つ。
                         --divp-mark-ok-text は「正解」の文字色だけを分けたいとき用
                         (既定は枠と同色。イオンのしくみラボのような暗い背景の
                         ツールで、枠は明るい緑・文字は読める薄い色にするために使う)。
                         組み込み済み52本: 一次関数・愛知県大問1・方程式マスター・方程式の利用・
                         連立方程式の利用・一次関数の利用・計算特集(中2)・二次方程式・
                         二次方程式の利用・イオンのしくみラボ・光と音と力・
                         立体の体積マスター・図形の面積マスター・倍数約数マスター・数列完全マスター・
                         漸化式マスター・円と方程式マスター・2次関数マスター・
                         2次不等式マスター・世界の諸地域マスター・気象マスター・
                         現代文 文法四択問題・歴史一問一答マスター・英単語練習・日本の主要都市マスター・比マスター・平均マスター・拡大図と縮図マスター・比例と反比例マスター・「座標・比例・反比例マスター」・単位量あたりマスター・速さマスター・円周角マスター・線対称・点対称マスター・相似マスター・三平方の定理マスター・「電流・磁界マスター」・標本調査マスター・関数y=ax²マスター・角度マスター・正負の数マスター・文字式マスター（中1）・関係を表す式マスター・平面図形マスター・データ活用マスター・証明マスター・展開と因数分解マスター・展開と因数分解マスター（数学Ⅰ）・確率マスター・天体マスター・箱ひげ図マスター・割合マスター
                         （ほかに一般常識バトルも読むが、学習記録の外のツール）
                         （`grep -rln markChoice learning/` が正。数え直したら増えていた）。
                         回帰テスト tests/choice-mark.spec.js(仕様) と
                         tests/choice-mark-tools.spec.js(各ツールの配線)
                         ⚠ HTMLだけ先に上げるとツール側の採点CSSはもう無いので
                         色が一切つかない(エラーも出ない)。assets を先に上げること
  divp-result.js         「10問ごとの評価」＝RESULT画面（ランクSSS〜D＋正解数＋次の行き先）。
                         ひな型は平方根マスターの renderResult() で、そこの実装
                         （ランクの段階・文言・「10問未満はランクを付けない」判断）を
                         そのまま共通化した。平方根は同じ画面を8モード分コピーして
                         持っているので、移行すると文言修正が1箇所で済む。
                         Divp.resultInit({total,questionKey,masterLabel,onNext,
                         onRetryWrong,onModes,home,mount}) → 判定直後に
                         Divp.resultPush(ok, item) を1行。1セット終わると結果画面が出る。
                         解き直しラウンドは Divp.resultStart({total:n,retry:true})。
                         ボタンは「つぎの10問へ」「間違えた N 問を解き直す」
                         「モード選択にもどる」「ホームへ」の4つ（渡した分だけ出る）。
                         mount を省略すると画面中央のオーバーレイで出るので、
                         既存ツールにレイアウトを変えずに後付けできる。
                         連続全問正解カウントは questionKey(モード)ごとに持つ
                         （平方根はツール全体で1変数を共有しており、モードを
                         渡り歩くと連続が繋がっていた。そこだけ直してある）。
                         色は var() のフォールバックで既定値を持つ＝ツールが :root で
                         --divp-result-bg / -ink / -sub / -accent / -accent-ink /
                         -ok / -ok-bg / -ng / -ng-bg を差せば読み込み順に関係なく勝つ。
                         ランクの色(--divp-result-grade-sss 〜 -d)は既定で平方根の配色。
                         ⚠ 小学生(es)ツールは対象外。ひらがな主体の文言にするか、
                         そもそもランクを出すかが未決なので、別モジュールにする。
                         ⚠ 4点セット(記録・正解エフェクト・解き直し・図)とは別の
                         任意機能。セット制で出題するツールだけが読めばよい。
                         組み込み済み8本: math_js3_aichi_daimon1 / math_js2_ichijikansu /
                         math_hs_suuretsu / math_hs_zenkashiki / math_hs_en_houteishiki /
                         math_hs_nijikansu / math_hs_niji_futoushiki / math_hs_tenkai_inbunkai
                         （`grep -rln resultInit learning/` が正）。
                         ⚠ **終わりのない練習モードにも入れること**。大問1は最初
                         「本番セット10問」だけに入れたが、生徒が触るのは
                         タイプ別トレーニング（無限に出続ける方）で、そこでは
                         10問解いても何も出なかった。「10問ごとの評価」は
                         元々この無限モードのための機能なので、セット制の画面が
                         あるツールでも練習モード側を先に確認する。
                         大問1は今どちらも10問で1ラウンド（練習モードは
                         問題番号を (3/10) と出し、10問目のボタンが「採点結果へ」）。
                         cap:'─ 採点結果 ─' と extra でタイム・○✕一覧を残し、
                         「まちがえた N 問をもう一度」は同じ問題オブジェクトを
                         使い回す(params_hash が変わらない＝2連続正解でmasteredになる)。
                         ⚠ そのミニセットは saveTime を飛ばす。本番10問のタイムと
                         同列に time_records へ入れると速さの比較が壊れるため。
                         ⚠ ツール側は「共通モジュールが無ければ従来の静的
                         #scr-result が出る」形にしてある。assets を先に上げること。
  print-watermark.js     印刷シート用透かしモジュール
  menseki-fig.js         円の面積(math_es6_en_menseki)の問題図SVG。単元専用だが
                         ツール本体と teacher.php の解き直しプリントの両方が読むため
                         assets に置く（図の実装を1箇所に保ち、画面と印刷を一致させる）
  .htaccess              ETagベースのキャッシュ制御（URL固定で更新を届ける）
learning/
  index.php              学習ツール目次ページ（配下の*.htmlを毎リクエスト自動スキャン。
                         titleタグから表示名取得。ファイルをアップするだけで一覧に反映）
                         学年バッジ・学年タブはファイル名（es5 等）から作る。**対象が複数学年の
                         ツールは `<meta name="divp-grade" content="小5,小6">`** を書くと、バッジが
                         「小5・小6」になり両方の学年タブに出る（ファイル名は unit_key と一緒に
                         変えられないので、あとから対象を広げるときもこちらで足す。
                         組み込み済み: math_es5_keisan_kufuu）。
                         **並び順は index.php の `$unitOrder`（教科書の単元順の台帳）**。
                         教科→校種（小/中/高）→台帳の順。ファイル名（.html抜き）か手動リンクの title で書く。
                         台帳に無いツールは同じ校種の最後に学年順→ファイル名順で並ぶ（消えはしない）
                         ＝**新しいツールを足したら単元の位置に1行はさむ**。
                         **カードに注意書きを出したいときは `<meta name="divp-note" content="…">`**
                         （タイトルの下に「※ …」で1行。例: 計算の工夫の「小5は約分を習ってから」）
  math/                  教科ごとのフォルダ（学校種・学年はファイル名側で表現）
  english/
  science/
  japanese/
  allgrade/
  game/
db/                    DB用SQL（phpMyAdminで手動実行。本番へは配信しない）
  schema_full.sql       マスタ定義（16テーブル・検証済み）
  migrations/           適用済みスキーマ変更の履歴
  seeds/                question_catalog等のシード（ミラー環境の再構築で再利用）
  maintenance/          運用SQL（生徒1人の記録だけ消す等。テストデータ掃除用）
  reports/              集計SQL（教室別稼働率など。phpMyAdminで実行して読む参照専用）
handouts/              生徒向け配布資料の単独HTML（A4縦で印刷＋マイページから閲覧）。
                       kakomon_shiritsu.html＝私立過去問取り扱い説明書（mypage.php の過去問カードの下からリンク。
                       ロゴは data URI で埋め込み＝ローカルの file:// でもそのまま印刷できる）。
                       .htaccess は learning/ と同じ no-cache（上書きした修正が iPhone に届くように）
others/                塾内業務用の単独HTML（月次報告書の入力フォームなど）。
                       学習ツールではないので learning/ には置かない（＝index.php の一覧にも出ない）
print/                 講師が紙に刷る印刷シート・テキスト（print_*.html / qr_print_a4.html）。
                       **本番には公開していない**（ローカルで開いて印刷する）。
                       解説ページと問題データを共用するものは `../handouts/…_data.js` を読む
                       （紙のQRの飛び先は https://chukyokobetsu.com/handouts/… の絶対URL）
素材/                  本番に上げない作業用の素材（チラシ・ツールの出典PDF・tex・元画像）。
                       コードのコメントに「出典: 素材/…」と書いてあるのはここ
資料/                  教科書スキャン等の参照用PDF・提案資料（**git管理外**＝.gitignore 済み）。
                       ルート直下に置いた PDF も /*.pdf で無視されるが、置き場はここに寄せる
```

ファイル名規則: `教科_校種学年_単元(_製作者コード).html`
例: `math_js3_heihokonmaster.html` = 数学・中学3年・平方根

## デプロイ

Gitはソース管理のみ。本番反映は変更ファイルをHetemlへFTPアップロード（別工程）。
`assets/` 配下はURLを固定したまま上書きするだけで、読み込んでいる全ツールに反映される。

## 持ち込み厳禁

- `api/config.php`（DB接続情報）は `.gitignore` 済み。絶対にコミットしない。

---

# 学習記録システム DB設計〜運用（進行中プロジェクト）

生徒の学習記録機能を追加するプロジェクト。設計詳細は `db/schema_full.sql`（16テーブル・検証済み）を参照。
マイページのデザインは実装済みの `mypage.php` が正（元モックの mypage_mock.html は実装完了に伴い削除済み）。
詳細な引き継ぎ経緯は `docs/HANDOFF.md` にも記載。

## 前提知識

- 学習ツールは単一HTMLファイル群（85本以上）。共通基盤は divp-core
  （`assets/divp-core.js` / `divp-header.js` / `divp-correct.js`）
- `unit_key` = コンテンツの論理ID（例 `math_js3_heihokon`）。ファイルパスや
  製作者コードから自動生成してはならない（進捗が分断されるため）
- `question_key` = ツール内の問題タイプ（モード名をそのまま使う）
- **ツールを組み込むときの「共通処理」は4点セット**。①学習記録が飛ぶ
  ②正解エフェクトが出る（**共通モジュールを読む**。ツール自前の演出で代替しない）
  ③**解き直しができる**（`?retry=1` で同一問題が再出題され、2連続正解でリストから消える。
  `api/units.php` に `url` を載せる）④**図が表示される**（図が無いと解けない問題は
  誤答時に図を保存し、解き直し画面と解き直しプリントの両方に出る）。
  ③④も共通処理であり、欠けていたら組み込みは未完了とみなす
  （「記録は入っているが解き直せない」状態だと、生徒のリストが永久に減らずに溜まり続ける）
- 物理教室は8つ: 焼山・吉根・長久手・神丘・高針台・一社・貴船・有松
  （植田・志段味はSEO用地名。表記は「神丘」が正、「神岡」は誤り）
- 正解エフェクトは es（小学生）ツールのみ `divp-correct.js`、jh は
  `divp-correct-jh.js`（スタンプ）。js/jh に星エフェクトは付けない
- **正解エフェクトのファイルは「エフェクト名」で分ける**（`divp-correct-〇〇.js`）。
  学年や連番で分けない（`divp-correct-es2.js` は「es向け2番目」の意味だったが
  ファイル名規則の `es2`＝小2 と読めたため `divp-correct-firework.js` に改名した）。
  新エフェクトは自分を `window.DivpEffects.〇〇` に登録し、`<body data-effect="〇〇">`
  のときだけ `Divp.correct` を差し替える。**1ファイルに詰め込まない**
  （divp-correct.js は9ツール・divp-correct-jh.js は22ツールが読んでいるので、
  統合すると1回の上書きミスの巻き添えがそのままツール数になる。
  「窓口が1つ」は DivpEffects レジストリ側で担保する）

## スキーマ（db/schema_full.sql / 16テーブル）

| 区分 | テーブル | 要点 |
|---|---|---|
| 基盤 | classrooms | 8教室シード済み |
| 基盤 | teachers | role: super_admin(統括・全教室) / classroom_admin(自教室の生徒登録可) / teacher(閲覧のみ) |
| 基盤 | teacher_classrooms | 兼任講師の多対多 |
| 基盤 | students | login_id=生徒コード, password_hash=4桁PINのhash, created_by=登録者監査 |
| 基盤 | devices | UUIDクッキー divp_device(httponly,1年)で端末識別。labelは管理側で後付け |
| 追跡 | login_logs | actor_type(student/teacher/guardian)で3ロール共用 |
| 追跡 | study_sessions | 学習時間。ended_at確定時にduration_sec算出。device_id/ip/ua記録 |
| 追跡 | answer_logs | 1問=1行。question_key(種類別集計の軸), question_params(JSON), params_hash, student_answer(誤解答閲覧用), retry_of |
| 追跡 | retry_queue | 誤答をキュー化。correct_streak 2連続正解で mastered |
| 保護者 | guardians / guardian_students | 兄弟対応の多対多。**専用ログイン・保護者ページ(/guardian.php)実装済み**。**保護者は自前のパスワードを持たず、ひもづくお子さまの生徒PIN(4桁)でログインする**(auth.php が guardian の入力PINを生徒側 password_hash と照合。兄弟のうち誰かのPINが合えば成立)。guardians.password_hash / must_change_password 列は残置だが未使用(登録時は password_hash に未使用ダミーhashを入れるだけ。must_change_password 列は後付けマイグレーションで未適用環境がありうるため INSERT で触れない)。change_password / reset_guardian_password は保護者対象外(前者は講師専用、後者は廃止=410) |
| 確認テスト | paper_tests / paper_test_results | アナログ確認テスト。attempt_no=1が本試、2以降が追試。合格率・追試数は集計で算出 |
| XP | xp_events / xp_logs | イベント期間の倍率。**XPは付与時点で確定値を記録**(再計算禁止)。レベルはカラムに持たず累計XPから式で算出: floor(sqrt(totalXp/100))+1 |
| カタログ | question_catalog | (unit_key,question_key)→日本語ラベル+base_xp。平方根8モードシード済み。当面は難易度を分けずbase_xp=1で統一 |
| コンテンツ | vocab_words / vocab_hints | 語彙クロスワード(japanese_goi_crossword)の語3350件と段階ヒント。**schema_full.sql には無い**（db/migrations/migrate_vocab_crossword.sql + db/seeds/seed_japanese_goi_crossword.sql を phpMyAdmin で実行）。重複判定は `(level, yomi, hyoki)` の UNIQUE で、**漢字表記が同音異義語（ホショウ＝保証／保障／補償）の唯一の区別材料**（旧 `(level,yomi)` だと同じレベルに1語しか置けなかった。既存DBは db/migrations/migrate_vocab_homonym.sql を実行）。**問題データをDBに置く最初のツール**で、先生が /vocab_admin.php から語とヒントを増やせる（API=api/vocab_admin.php）。正誤は既存 answer_logs に集約＝専用ログ表は作らない |
| 自習 | self_study_logs | 生徒が自分で書く「家でやった自習」の記録（日付・教科・教材・範囲・時間・手ごたえ・メモ）＋講師の確認印(checked_at)とコメント。**schema_full.sql には無い**（db/migrations/migrate_self_study.sql を実行）。自己申告なので**XPも学習時間集計も付けない**（ロードマップ 5g） |
| 過去問 | kakomon_schools / kakomon_logs / kakomon_pace / kakomon_subject_plan | 中3の私立高校 過去問の記録。購入した過去問（高校）・1回ぶんの記録（高校×年度×科目×周目1〜4 に UNIQUE、得点率＋わかれば点数、できたところ／できなかったところ）・全体の進み具合（早い／普通／遅い、1生徒1行）・受ける科目（5科／3科＝推薦、講師が切りかえる、1生徒1行）。**schema_full.sql には無い**（db/migrations/migrate_kakomon.sql と migrate_kakomon_subject_plan.sql を実行）。自己申告なので XP は付けない（ロードマップ 5k） |
| 過去問(公立) | kakomon_public_logs / kakomon_public_pace | 愛知県公立高校入試の過去問の記録。高校は持たない（県内共通問題）。1行 = 年度×A/Bグループ（2022年度まで。以降は ''）×科目×周目、点数は各教科22点満点。**schema_full.sql には無い**（db/migrations/migrate_kakomon_public.sql を実行）（ロードマップ 5k） |

## 主要な設計判断（確定事項）

1. **正誤判定はツール側の責務、判定後の処理を共通化**。divp-core に
   `Divp.answer(ok, {question_key, question_params, question_text, correct_answer, wrong_answer})` を新設し、
   中で log送信 → 正解エフェクト(校種判定) → retry_queue 連携まで一括。
   ツールへの組み込みは「判定関数の直後に1行挿入」のみ。
   未ログイン・ローカル起動時は黙ってスキップする guard を内蔵
   （safeDivpCorrect() と同じ思想。未組み込みツールと混在しても壊れない）。
   ただし**サーバー応答あり＋未ログイン(401)の時だけ**、そのタブで初回1問目に一度だけ
   「ログインすると記録が残る」案内バナーを出す（sessionStorage `divp_login_nudge_shown`
   で抑制、12秒で自動消灯、API未到達=catch時は出さない。しつこくしない思想）。
2. **問題は「機械用」と「人間用」の二重表現で保存する**。
   question_params(JSON) = 再生成用（ランダム問題は生成パラメータ 例 {n:72}、
   固定問題は問題ID 例 {qid:12}）。question_text / correct_answer(文字列) =
   講師・保護者画面の表示用。4値とも出題時点でツールの手元に揃っている変数を
   そのまま渡すだけ。**PHP側でparamsから問題文を復元する実装は禁止**
   （サーバーにツールと同じ数学ロジックを持ち込まない）。
   params_hash が同一問題の判定キーで、retry_queue の再出題と
   2連続正解マスター判定はこのハッシュの同一性で成立する
2a. **question_text の数式マーカーと、それを描く3つのレンダラー**。
   question_text はプレーンテキストなので、縦組みが要るものは決まったマーカーで書き出し、
   閲覧側(PHP)が KaTeX/HTML に変換する。現在の規約:
   - `F(分子/分母)` = 分数（分子・分母に文字式も可。例 `F(2x+3y/12)`、`F(x²/3)`）
   - `SYS(式1|式2)` = 連立方程式（中かっこでまとめて縦2段に表示）
   マーカーを使わずスラッシュ直書きすると「6xy/2x」のような除算表記と区別できないので、
   **分数のつもりの `/` は必ず `F()` で包む**（question_params 側は params_hash に効くので書式を変えない）。
   ⚠ **`SYS()` は question_text の全体が SYS(…) のときしか効かない**（PHP側が `/^SYS\(…\)$/` で見る）。
   「連立方程式 SYS(…) の解が…」のように地の文に埋めても展開されない。そのうえ
   **question_text に `{` `}` `\` `^` `_` が1文字でもあると文字列ぜんぶをTeXとして描く**ので、
   和文がmathモードに入って斜体で崩れる。地の文に式を入れたい
   ときは中かっこを使わず「ax-by=-1、bx-ay=13」のように 「」 で囲んだ素のテキストで書くこと
   （連立の利用の `moji1`/`moji2` がこの形。画面はKaTeXで中かっこ付きに描き、記録用の1行だけ
   別に持つ＝ツール側の `q.plain` を `Divp.answer` の question_text に渡している）。
   ⚠️ **この変換を行う `renderMathToHTML` は mypage.php / retry.php / teacher.php の
   3ファイルに同じものがコピーされている**（teacher.php のみ純粋数式をKaTeXへ寄せる分岐が追加）。
   さらに teacher.php は解き直しプリント用に別ウィンドウのCSSを組み立てるため、
   `.sysbrace`/`.sysrows` 等のCSSは**ページ用と印刷シート用の2箇所**にある。
   ツール側で question_text の表記を変えたら、**3ファイルすべて**を更新すること
   （1つ漏らすとその画面だけマーカーが生文字で出る。実際に3回やらかしている）
   ⚠ **画面側（ツールの KaTeX）にも同じ線引きがある**: `katex.render()` に渡す文字列に
   和文を混ぜない。KaTeX は「軸」「原点」のような文字を知らず、`throwOnError:false` でも
   **赤字のエラー表示**になる（2次関数マスターで踏んだ）。軸の文字だけ TeX で描き、
   和文はその外に置く（`T("x")+" 軸"`）。点の並びも `T("(1,2)")+"、"+T("(3,4)")` と
   区切りの「、」を TeX の外に出す。回帰テストは「`.katex-error` が1つも無いこと」で見張れる。
2b. **図が無いと解けない問題は question_figure で図そのものを保存する**。
   `Divp.answer(ok,{… question_figure:<画面に出したSVG/表のHTML>})` と渡すと、
   **誤答のときだけ** answer_logs.question_figure に入り、teacher.php の解き直し
   プリントに出る（正解分は保存しない＝容量の無駄）。question_text と同じ「人間用の
   表現」で、**question_params から図を復元する実装をPHPに持たせない**という
   2. の原則をそのまま守る形。組み込み済み: math_js3_aichi_daimon1（`q.tableHtml`）/
   理科4本（`q.tbl`）/ science_js2_denryu_jikai（回路図・電流計と電圧計の目盛り・導線とコイルの磁界・磁界の中の導線・電磁誘導・電圧と電流のグラフ `q.tbl`。回路図は circuitSVG() が「直列の区間と並列の枝」の組から描く）/ science_js3_tentai（天体マスター。北極側から見た月・金星・地球の公転と四季の星座・自転と時刻・透明半球（1本／季節ごとの3本）・紙テープ・北と南の空の星・東西南北の星の動き・棒の影の先端の図 `q.tbl`。形を選ぶ問題は候補ア〜カも図に入れる。月・金星・季節は「北極側から見て反時計回り」を保ったまま図の向きと記号の振り方を毎回変えるので、tests/tentai.spec.js が南中時刻・方位・よいの明星・季節の星座・影の形を値で照合する。⚠ 図の前置き文が長いので問題文は255バイトに収めてある＝前置きを足すとテストが落ちる）/ math_es6_rittai_taiseki（`q.fig`）/ math_es5_menseki（`q.fig`）/ math_es6_kakudai_shukuzu（`q.fig`。縮尺の文章題だけ図なし）/ math_es6_hirei_hanpirei（表・グラフ・てこの `q.fig`。表もSVGで描く）/ math_es6_taisho_zukei（`q.fig`。多角形の名前を選ぶ問題だけ図なし）/ math_es5_wariai（割合マスター。帯グラフ・円グラフの種類（graph）だけ `q.fig`・`class="divp-graph"`。5%きざみで大きい順・「その他」は最後。tests/wariai.spec.js が**図の長方形のはば・扇形の角度だけから割合を読んで**解き直し、図がホワイトリストのタグ・属性だけでできていることも見る。⚠ 扇形は `M150 124 L… A90 90 …` の path・帯は rect のはば 320 が全体＝**中心・半径・はばを変えるとテストが読めなくなる**）/ math_js1_hirei_hanpirei（座標平面・表・グラフ・動く点・てこの `q.fig`。座標平面は目もり22px＝19pxだと原点そばの「−1」どうしが重なる）/
   math_js1_kankeishiki（規則性の図 `q.fig`）/
   math_js3_enshuukaku（全種類の円の図 `q.fig`。点を円周上の角度で置いて描くので図の角は正確で、
   tests/enshuukaku.spec.js が「図に書いた角＝図の上の実際の角」まで見張る）/
   math_js3_souji（三角形・台形・平行線・円すいの図 `q.fig`。点を長さ(cm)の座標で置いてから縮小して
   描くので、図に書いた長さ・角・x は図の上の実際の値と一致し、tests/souji.spec.js が長さ・角・平行・
   中点・直角の印まで照合する。図が無いのは「面積比→相似比」などの比の読みかえだけ。
   文字の置き場所は「頂点・線分から文字までの間に別の線をはさまない」を守り、守れなかった図の数を
   `chk.warn` に数えてテストで 1% 未満に見張っている）/
   math_js3_sanheihou（直角三角形・円・座標平面・直方体・円すい・正四角すいの図 `q.fig`。相似マスターの
   geoFig に円・だ円・寸法線を足したもの。平面の図は長さ(cm)の座標で描くので tests/sanheihou.spec.js が
   長さ・角・直角の印・円の上の点まで照合する。立体を斜めから見た図（`F.d3`）は長さが本物とちがうので、
   点が辺の上にあることだけを見る。**辺の途中に点 H がある辺の全体の長さは寸法線（`F.dims`）で書く**
   （辺のわきに書くと「H 25」と H からの長さに読める。弦 AB は寸法線も引けないので図に書かず問題文で示す）。
   図が無いのは三平方の定理の逆（図があると直角かどうかが見える）・座標を求める・グラフ上の2点）/
   math_js3_hyouhon_chousa（数を読む図だけ `q.fig`：乱数表・標本のデータを並べた表・度数分布表・
   取り出した碁石・くり返した結果の表・ヒストグラム。図の無い種類は問題文に数が全部書いてあるもの。
   tests/hyouhon-chousa.spec.js が「図から読みとった数だけで解き直すと答えになる」を乱数表・碁石・
   ヒストグラムで照合する。文で答える問題（全数調査と標本調査・標本の取り出し方）は 2f の
   question_choices も送る。ただし全数調査の「標本の大きさ」だけは数で答える）/
   math_js3_nijikansu（関数y=ax²マスター。表・座標平面のグラフ・放物線と直線の見取り図・動く点の長方形・
   料金表の `q.fig`。**目もりを読むグラフ（グラフから式を読む・グラフを選ぶ）だけ `class="divp-graph"`** で
   印刷を大きく（46mm。50mm だと「グラフ」の印刷で3段とも図のとき A4 をこえた）、放物線と直線の
   見取り図（chokFig）は座標を問題文に書くので付けない。tests/js3-nijikansu.spec.js が
   「点 P を目もりの数字で読むと答えの式になる」「正解の記号のいちばん近くの放物線がたずねている式」を照合し、
   ほかの種類は**問題文（question_text）だけから分数のまま計算しなおして**正解と比べる。
   選択肢が問題の中身の「グラフの特徴」「開き方をくらべる」「2乗に比例するもの」は 2f の question_choices も送る。
   ⚠ 選択肢ボタンは flex なので、中身を `<span class="ov">` で包んでから入れる（包まないと x・²・分数が
   ばらばらの flex アイテムになり、² が上付きにならず空白も消える。テストで見張っている）/
   math_js2_kakudo（角度マスター。平行線と角・折れ線・三角形・多角形・二等辺三角形と平行四辺形・
   ブーメラン型や星形や紙テープの折り返しの図 `q.fig`。相似マスターの geoFig を写したもので、
   **名前が「_」で始まる点は図に名前も黒丸も出さない補助の点**（直線のはし・延長した先など）。
   点を座標で置いてから描くので、tests/kakudo.spec.js が図に書いた角（○°・x）・等しい角の印・
   平行の印・等しい長さの印・直角の印・一直線の上の点まで図の上の実際の値と照合し、
   文字が線にかかった図（`chk.warn`）を 1% 未満に見張る。図が無いのは「内角の和」「何角形か」
   「三角形の種類」のように問題文だけで解ける種類。文で答える「平行な直線を見分ける」
   「三角形の種類」は 2f の question_choices も送る）/
   math_js2_shoumei（証明マスター。2つの三角形をならべた合同条件の図・二等辺三角形・直角三角形・平行四辺形・
   長方形とひし形・台形と等積変形の図 `q.fig`。角度マスターの geoFig に辺の長さの文字（`F.lens`）を足したもの。
   **証明の穴埋めは「図＋穴（？）のあいた証明」を question_figure に入れる**（`q.recFig`＝図の SVG のうしろに
   style 属性だけで書いた証明の HTML。文法四択の文章問題と同じやり方。画面の証明は CSS クラスで描く `q.proof` で別物）。
   証明は1本ずつ「行と穴にできる所（スロット）」で書き（PROOF_TPL・25本）、**作るときに図の上で
   正解の式が成り立ち、まちがいの選択肢がはっきり成り立たないことを確かめ、だめなら図を作り直す**（buildTpl）。
   tests/shoumei.spec.js がそれを**別に書いた計算**（式・共通な辺・合同の頂点の順・面積の引き算と足し算・
   どの三角形が合同か・面積が等しい三角形）で照合する。根拠のことば（「対頂角は等しい」など）は照合できないので、
   **まちがいの選択肢に「正しいが、その行の根拠ではない」ものを入れない**こと。
   ⚠ ひし形・平行四辺形は点対称なので △ABC≡△CDA も成り立つ（頂点の順のまちがいに自動で入れると作り直しが終わらない）。
   図が無いのは用語・定義・逆と反例・条件の文の問題。文で答える種類（ほぼ全部）は 2f の question_choices も送る。
   印刷は証明を横はばいっぱい（`.p-item.wide`）に使うので、1枚に「証明2問＋ほかの2問」（`PRINT_WIDE`））/
   math_js1_seihunokazu（正負の数マスター。数直線の図（点の名前を目もりの上に置く）と、利用モードの
   「基準との差」の表 `q.fig`。表は標本調査マスターの tableFig を写したもの。tests/seihunokazu.spec.js が
   **問題文・図・表から読みとった数だけで答えを計算しなおして**正解と比べる（数直線は図の点の位置から読む）。
   文で答える種類（正負の数が表すこと・言いかえ・距離が○の数・自然数/整数の見分け・いつでもできる計算など）は
   2f の question_choices も送る）/
   math_js1_mojishiki（文字式マスター（中1）。規則性（マッチ棒の正方形・三角形、碁石の正方形）の図だけ `q.fig`。
   ほかの種類は問題文だけで解ける。文で答える種類（表し方のきまり・一次式の見分け方・項と係数の組・式の意味を読む）は
   2f の question_choices も送る）/
   math_js1_heimen_zukei（平面図形マスター。直線と角・方眼の図形の移動・作図（コンパスの弧つき）・円と接線・
   おうぎ形・組み合わせた図形の `q.fig`。角度マスターの geoFig に円・弧・色をつけた部分（`F.shade`）・
   180°をこえる中心角（`F.cang`）を足したもので、おうぎ形と組み合わせた図形は **1cm＝1 の本当の大きさ**で描く。
   tests/heimen-zukei.spec.js が図に書いた長さ・角に加えて、**色をつけた部分の面積・周の長さ、赤い太線（弧）の長さを
   ブラウザで実際に測って**答えと照合し、方眼の移動は「正解の三角形だけがその移動で重なる」まで見る。
   色の部分は fill="#F6CFC7"、答えの弧は stroke="#C73E2E" stroke-width="3" の path＝**この2つの色・太さを変えるとテストが測れなくなる**。
   「点と直線の距離」は1点から扇形に出る4本の線分に長さを書くと読めないので、長さは問題文に書く（`F.chkLen` で図と照合）。
   方眼の三角形を「イ〜オ」で選ぶ問題は図に記号があるので question_choices を送らず、文で答える種類（用語・記号・
   どの作図か・どの移動か・平行と垂直）だけ送る。図が無いのは用語・性質・作図の選び方・作図でできる角・中心角の比）/
   math_js1_data_katsuyou（データ活用マスター。度数分布表・相対度数や累積度数の表・データを並べた表・ヒストグラム・
   度数折れ線・実験の結果の表の `q.fig`。**ヒストグラムと度数折れ線だけ `class="divp-graph"`**（棒の高さを目もりで読む図）。
   tests/data-katsuyou.spec.js が**図（表のマス・棒の高さ・折れ線の点の高さ）と問題文から読みとった数だけで解きなおして**
   正解と比べる。図が無いのは「どの階級に入るか」「階級値」「相対度数から度数」のように問題文に数が全部ある種類と、
   データを問題文にならべる代表値（平均値・中央値・最頻値・範囲）。文で答える種類（どの階級に入るか・ヒストグラムから
   わかること・人数のちがう集団を比べる・中央値がふくまれる階級・代表値の大小・確率の意味・どちらが起こりやすいか）は
   2f の question_choices も送る）/
   math_js3_tenkai_inbunkai（展開と因数分解マスター。「式の計算の利用」の道の面積だけ `q.fig`＝長方形の土地・円形の池の
   まわりの道と、道のまん中を通る線（朱の点線）。ほかの種類は問題文の式だけで解ける。
   tests/tenkai-inbunkai.spec.js が「問題文の長さから計算しなおすと答えの面積になる」を照合する）/
   math_js2_kakuritsu（確率マスター。図があるのは「ルーレット」（等分した円盤の数字）と「点の移動」（正方形・正五角形・
   正六角形の頂点と矢印の向き）の2種類だけ `q.fig`。ほかは問題文だけで解ける。解き方に出す2つのさいころの表（diceTbl）は
   記録に送らない。tests/kakuritsu.spec.js が**図の数字を読んで数えなおす・図の矢印の向きから頂点の順を読む**ところまで照合する。
   ルーレットの扇形は `path`（d の A コマンド）、矢印は fill="#2C5F8A" の polygon＝**この色を変えるとテストが矢印を読めなくなる**）/
   math_js2_hakohige（箱ひげ図マスター。箱ひげ図・ドットプロット・ヒストグラムの `q.fig`。ア〜エの箱ひげ図から
   選ぶ問題は候補の箱ひげ図も図に入れ、ボタンは記号だけ。図が無いのはデータの数を問題文に書く種類
   （四分位数を求める・ならべかえて求める・範囲と四分位範囲・四分位数の組・応用の3種）。四分位数は中学の決め方
   （データの数が奇数なら中央値を除いて前半・後半に分ける）。tests/hakohige.spec.js が**図の SVG だけを読んで**
   （目もりの文字から縮尺→箱・ひげ・中央値の位置）値・名前・正しい箱ひげ図・比べる文の正誤を解き直して照合する。
   「正しいといえるもの」の箱ひげ図はデータの数を 4で割って3余る数（31・35・39人）に限っている＝第1四分位数・
   中央値・第3四分位数がちょうど1人の値になり、「半数以上」「4分の1以上」が箱ひげ図から言い切れる
   （ほかの人数だと2人の平均になり、言い切れない文が混ざる）。文で答える問題（各部分の名前・正しいといえるもの・
   四分位数の組・階級）は 2f の question_choices も送る。印刷は箱ひげ図が4本ならぶ図だけ `tall`（42mm。
   50mm だと「かく」「比べる」「ヒストグラム」の印刷が A4 をこえた）、番号と種類名は問題文の1行目に入れてある）/
   math_js3_heihokon の利用モード（かざりの図 `prob.fig`）/
   math_js2_ichijikansu_riyou（`表`・動く点の`長方形`・`座標平面`・`ダイヤグラム`
   すべて `q.fig`。グラフは目もりの数字を読んで解く図なので、紙で小さいと解けない＝
   svg に `class="divp-graph"` を付けて印刷CSSだけ大きさを変えている
   （色・線は属性が持つので、クラスが効かない解き直しプリントでも図は成立する））。
   ⚠ **図の色・線はCSSクラスにせずSVGの属性で書く**。解き直しプリントは
   ツール側のCSSが無い状態で図を描くので、`class="stick"` のように
   クラスで stroke を当てていると**線が1本も見えない紙**になる
   （エラーは出ず、図の枠だけが出る）。math_js1_kankeishiki は組み込みのときに
   クラス指定だった図を属性に書き直してある。
   列の追加は db/migrations/migrate_question_figure.sql。
   ⚠ 講師画面に生HTMLとして描くので、save_answer.php の `figure_is_safe()` が
   タグ・属性のホワイトリストで検証し、**想定外なら図を丸ごと捨てる**（掃除はしない）。
   新しい図でタグ・属性を増やしたら FIG_TAGS / FIG_ATTRS にも足すこと。
   足し忘れても記録自体は普通に残り、図だけが落ちる（＝気づきにくい）。
   2026-09に `paint-order`（文字の下に紙色のふちを敷いて線の上でも読めるようにする。
   立体の体積マスターの寸法ラベル）を追加した。**assets/HTMLだけ上げて
   api/save_answer.php を上げ忘れると、その単元の図だけが全部落ちる**。
   tests/rittai-taiseki.spec.js に同じホワイトリストの写しがあるので、
   PHP側を増やしたらテスト側も合わせること（合っていないと
   「テストは通るが本番で図だけ落ちる」状態になる）。
   `fill="url(#…)"` は同じ図の中の defs 参照だけ許可。id は印刷シート側の
   `scopeFigIds()` が問題番号で名前空間化する（同じ図が2問並ぶと id が衝突するため）
2c. **params から問題を復元できないツールは question_replay で「問題そのもの」を保存する**。
   `Divp.answer(ok,{… question_replay:{key,typeId,multi,correct,parts,choices,expl,tableHtml}})`
   と渡すと、**誤答のときだけ** retry_queue.replay_json に入り、`?retry=1` で
   `Divp.getRetries()` の `item.replay` として返る。ツールはそれを描画関数へ
   そのまま渡す＝**復元ではなく再表示**で同一問題を出す（列の追加は
   db/migrations/migrate_retry_replay.sql）。
   平方根マスターのように params（例 `{n:72}`）から生成関数が作り直せる単元は
   従来どおりでよく、こちらは**生成関数が多すぎて復元経路を持てないツール用**
   （math_js3_aichi_daimon1 = 生成関数20種類以上。これが無いと params_hash が
   一致せず「2連続正解でmastered」が永久に成立せず、解き直しリストが減らない）。
   ⚠ 置き場所は answer_logs ではなく retry_queue（誤答1問=1行なので、
   同じ問題を何回まちがえても1行。answer_logs だと1解答ごとに図が複製される）。
   ⚠ **params_hash は変わらない**。再表示した問題で `Divp.answer` を呼ぶとき
   同じハッシュになるよう、ツール側で question_params 由来の値（typeId・_meta）を
   問題オブジェクトに戻すこと（ここがずれると永久に mastered にならない）。
   ⚠ tableHtml と svg 選択肢はツール側で innerHTML に入るので
   `figure_is_safe()`、tex/text は長さとタグらしさだけ見る `replay_text_ok()` で検証し、
   **想定外なら replay を丸ごと捨てる**（記録自体は残るので気づきにくい。
   数式の生の `<`「3a+2b<1200」「x<y」は通す作りにしてある）
2d. **乱数を種(seed)から作るツールは、種を保存すれば復元も再表示も要らない**。
   出題のたびに種を1つ引き、`question_params:{m:モード, s:種}` だけを保存する。
   `?retry=1` では同じ種で生成関数を回すだけで**まったく同じ問題**が出るので、
   2c の replay_json（画面に出した問題そのもの）も、生成関数ごとの復元経路も不要。
   条件は**ツール内の乱数が1か所に集まっていること**（`ri()` だけが乱数を使う形。
   `Math.random()` を各所で直接呼んでいると種で再現できない）。
   組み込み済み: math_js2_ichijikansu（生成関数50個以上・モード13種）/
   math_es5_keisan_kufuu（`{m:しゅるい, v:枠(a/b), s:種}`。タイムアタックの1問も同じ形で記録する）/
   math_es5_baisu_yakusu / math_es5_tsuubun_kagen / math_es6_rittai_taiseki / math_es5_menseki / math_es6_hi / math_es5_heikin / math_es5_tanniryou / math_es5_hayasa / math_es5_wariai / math_es6_kakudai_shukuzu / math_es6_hirei_hanpirei / math_es6_taisho_zukei / math_js1_hirei_hanpirei /
   math_js1_kankeishiki（`{g:生成関数のid, s:種}`。モードではなく**生成関数そのもの**を
   保存する形＝「カテゴリ×等式/不等式」で選ぶツールでも、実際に出た1本を復元できる。
   id は「カテゴリ＋通し番号」を読み込み時に自動で振るので、**新しい生成関数は
   各カテゴリの末尾に足すこと**。途中に挿入すると id がずれて既存 pending から
   別の問題が出る。
   2026-12 に正負の数マスターの画面で**6択**にした（それまでは式をキーで打ちこむ形）。
   選択肢は問題を作ったあとの同じ種の続きの乱数で作る＝params は {g,s} のままで、6択前の pending も同じ問題が出る。
   まちがいの選択肢は `buildChoices()` が正解の式の木を1か所ずつ変えて作り（＋と−・×と÷・ひく順・かっこ・2乗と2倍・
   割合の 0.2/0.8/1.2・文字の入れかえ・移項の符号）、正解と同じ関係になる式は `judge()` で落とす。
   不等式は「正解の形×記号3つ／まちがいの形×記号2つ／別のまちがいの形1つ」。tests/kankeishiki.spec.js が全生成関数×60の種で照合）/
   math_js2_renritsu_riyou（`{m:STEPキー, s:種}`。二次方程式 文章題編と同じ形）/
   social_js_jisa（`{p:出題面, m:モード, s:種}`。基本・応用・確認テストで出題条件が
   違うので、その分岐を `genSeeded()` 1本に集約してある。**解き直しは3つの面の
   pending を基本篇の画面にまとめて出す**ので、`question_key` は画面ではなく
   保存してある出題面から作ること）/
   math_js1_seihunohugohantei（`{n:項の数, s:種}`。n は question_key(terms2/terms3)
   にも効くので、解き直しでは生成の前に termCount を戻す）/
   math_es6_mojishiki（`{c:しゅるい, s:種}`）/
   math_js2_ichijikansu_riyou（`{m:STEPキー, s:種}`。連立の文章題編と同じ形。
   答えが「式(y=ax+b)」の種類と「数値」の種類が混ざるので、選択肢づくりだけ
   `buildChoices()` で1か所に寄せてある）/
   math_js3_enshuukaku（`{m:モード, s:種}`。6モード）/
   math_js3_souji（`{m:モード, s:種}`。7モード）/
   math_js3_sanheihou（`{m:モード, s:種}`。7モード。答えは「c√r」を {c,r,pi} で持ち、記録は「2√5」「12π」の
   素の文字＝講師画面が √ の記号で描く。画面は平方根マスターと同じく **√・分数・(2√3)² の部分だけ KaTeX**
   （`K()`／TeX は `tR()`・`tV()`。選択肢の数は整数もふくめてぜんぶ KaTeX）で、ほかの数・和文はふつうの文字。
   KaTeX が読めないときだけ `t2h()` が `.rd` の罫線で √ を描く。図（SVG）の中は素の「2√5」）/
   math_js3_hyouhon_chousa（`{m:モード, s:種}`。6モード。KaTeX は使わず、分数は HTML の `.fr`。
   メニューの「体験：標本をとってみよう」（1000個の玉から取り出して推定のちらばりを見る）は
   `Math.random` を使い、**学習記録に一切書かない**＝種方式の対象外）/
   math_js3_nijikansu（`{m:モード, s:種}`。7モード。KaTeX は使わず、分数は HTML の `.fr`（標本調査と同じ）。
   記録の文字は「y=-F(1/2)x²」「-2≦y≦0」（負の符号は F() の外・² は素の文字）。
   メニューの「体験：グラフを動かしてみよう」（a を変えた放物線と、2点を結ぶ直線＝変化の割合）は
   乱数を使わず、**学習記録に一切書かない**）/
   math_js2_kakudo（`{m:モード, s:種}`。6モード。KaTeX は使わず、答えはすべて「65°」「正十二角形」
   「ℓとm」のような素の文字）/
   math_js2_shoumei（証明マスター。`{m:モード, s:種}`。7モード＝goudou・kakikata・nitouhen・chokkaku・heikou4・
   tokubetsu・menseki。KaTeX は使わず、式は「AB=DC」「∠ABC=∠DCB」「△ABO≡△DCO」の素の文字（不等号は出さない）。
   ⚠ PROOF_TPL に証明を足すと（末尾でも）`pick()` の割り当てが変わり、既存 pending の種から別の問題が出る
   （params_hash は同じなので解き直し自体は成立する＝下の「生成関数の中身を変えると」と同じ）/
   math_js1_seihunokazu（`{m:モード, s:種}`。6モード。正負の数の**計算はしない**＝計算は
   正負の計算マスター（math_js1_seihu）の受け持ちで、メニューからリンクだけ張ってある。
   **2026-12 に廃止した「絶対値 練習道場」（math_js1_zettaichi）の5種類は daishou に4択で入れた**
   （数の絶対値・絶対値の順にならべる・あてはまる整数を選ぶ・あてはまる整数の個数）。
   練習道場の pending は引き継げないので db/maintenance/retire_math_js1_zettaichi.sql で mastered に畳む。KaTeX は使わず、
   分数は HTML の `.fr`。記録の文字は負の符号「−」(U+2212)・分数は「−F(2/3)」（符号は F() の外）・
   指数は「2³×13」の素の文字、不等号は全角「＜」（2f の生の `<` を避ける））/
   math_js1_mojishiki（文字式マスター（中1）。`{m:モード, s:種}`。7モード＝表し方・数量・式の値・項と係数・
   加法減法・乗法除法・いろいろな計算。既存の「文字式マスター（計算集中トレーニング）」（math_js1_mojishiki_keisan）とは別の単元キーで、
   等式・不等式は math_js1_kankeishiki の受け持ち。KaTeX は使わず、式は**「式の書き方の文字列（spec）」1本**
   （`"1000-5a"` `"[a+b+c|3]"` `"a*a*b"`＝`[分子|分母]`・`*`＝×・`:`＝÷・`^2`）から画面の HTML・記録の文字・値の3つを作る。
   **選択肢は値で比べて重ねない**（2(x+y) と 2x+2y が並んで正解が2つになるのを防ぐ）。表し方の問題だけは書き方で比べる。
   記録の文字のマイナスは半角「-」、分数は「F(5x-3/6)」（中身にかっこを入れない＝講師画面の正規表現が拾えなくなる）。
   tests/mojishiki.spec.js が計算・式の値の答えを**テストの中の別の計算器で計算しなおし**、まちがいの選択肢が答えと
   同じ値でないことまで照合する）/
   math_js1_heimen_zukei（平面図形マスター。`{m:モード, s:種}`。6モード＝chokusen・idou・sakuzu・en・ougi・ougi_riyou。
   KaTeX は使わず、分数は HTML の `.fr`。π をふくむ答えは「π の係数（有理数）＋定数（有理数）」の組で持ち、
   記録の文字は「F(40/3)πcm」「(8π−16)cm²」「(16−4π)cm²」（π の項が負なら定数を先に書く・マイナスは全角「−」）。
   図の中の弧の長さの文字は F() を使わない（係数が整数になる種類だけ図に書く）。
   **選択肢は「π の係数と定数」の組で重ねない**（π は無理数なので、組がちがえば値もちがう。テストは値でも照合する））/
   math_js1_data_katsuyou（データ活用マスター。`{m:モード, s:種}`。6モード＝dosuu・hist・soutai・ruiseki・daihyou・kakuritsu。
   KaTeX は使わない。相対度数・確率は**小数第2位でちょうど割り切れる値だけ**を出す（人数は 20・25・40・50 人、
   実験の回数は 100 の倍数で、起こった回数は整数％から作る）＝記録の文字は「0.30」のように2けたそろえ。度数分布表は6階級）/
   math_js3_tenkai_inbunkai（展開と因数分解マスター。`{m:モード, s:種}`。8モード＝tankou・tenkai・koushiki・tenkai_oyou・
   kukuri・inbun・inbun_oyou・riyou。目次の「展開因数分解対策」（外部サイトへの手動リンク）とは別物。KaTeX は使わず、
   式は**多項式（項の配列）で計算して、画面の HTML・記録の文字・検算用の書き方の3つを同じ1本から作る**（pH / P / pS）。
   因数分解の答えは「数×文字×(多項式)^n の積」（FF）で持つ。選択肢は展開した値で重ねない。
   ⚠ **因数分解では「まだ因数分解できる形」（2(x²−4)・(2x+4)(x−2)・x(6x−9)）をわざと1つまちがいに入れることがある**
   （値は正解と同じ。`inc` の印つき）。tests/tenkai-inbunkai.spec.js が「値が正解と同じまちがいは inc だけ・inc は本当に
   因数分解が終わっていない・正解のかっこの中は1次式で係数の最大公約数が1」を**テストの中の別の計算器**で照合し、
   解き方の途中式も「＝」の両側が同じ値になるかを見る。文で答える種類（整数の性質の証明の結論・文字での表し方・S＝aℓ）は
   2f の question_choices も送る）/
   math_js2_kakuritsu（確率マスター。`{m:モード, s:種}`。6モード＝kihon・jukeizu・saikoro・toridasu・okoranai・riyou。
   KaTeX は使わず、分数は HTML の `.fr`。記録の文字は確率が「F(5/36)」（いつも約分した形）、場合の数が「12通り」。
   **答えは公式で計算せず、起こりうる場合をループで書き出して数える**（perms / combs / prods / cnt2）。解き方にもその書き出し
   （`.olist`）か2つのさいころの表を出し、あてはまるものを朱で囲む。選択肢は約分した値で重ねない（6/36 と 1/6 は同じ）。
   tests/kakuritsu.spec.js は逆に**問題文だけから公式（C(n,k)・P(n,k)・場合の数のかけ算）で解きなおして**照合する
   （「確率の正しい説明」の文だけは照合できない）。文で答える種類（確率の正しい説明・同様に確からしい・確率のとりうる値の範囲・
   くじの先と後・どちらが有利か・あたりやすい箱）は 2f の question_choices も送る。
   多数回の実験による確率（相対度数）は中1のデータ活用マスターの受け持ちで、ここでは出さない）/
   math_js2_hakohige（`{m:モード, s:種}`。6モード（shibun/yomu/kaku/hikaku/hist/oyou）。KaTeX は使わない。
   メニューの「体験：箱ひげ図を動かしてみよう」（数直線をタップしてデータを足す・消すと箱ひげ図と四分位数が動く）は
   **学習記録に一切書かない**＝種方式の対象外）/
   math_hs_tenkai_inbunkai（展開と因数分解マスター（数学Ⅰ）。`{m:モード, s:種}`。6モード＝seiri・tenkai・tenkai_kufuu・
   inbun_kihon・tasuki・inbun_kufuu。中3版（math_js3_tenkai_inbunkai）の多項式エンジン（pH / P / pS・FF・inc）を写して広げたもの。
   **たすきがけの解説は4つの方法のタブ**（たすきがけ＝日本／AC法／ボックス法／スライド＆ディバイド。methodsHtml()。
   AC法の2数は たすきがけのななめの積 ad・bc と同じ数で、どの方法も同じ (a,b,c,d) から描く）。図は解説の中だけ＝
   question_figure は送らない（どの問題も式だけで解ける）。3次式の公式は数学Ⅱなので出さない。
   まちがいの選択肢にはそれぞれ「どうまちがえたか」（W(値, 説明)）を持たせ、誤答時に選んだ式を展開して
   問題の式と項ごとに比べる（diagHtml）。印刷は全モード1枚10問＝5問ずつ2列（左が1〜5・右が6〜10）で、
   問題のページは `.sheet.qs` を高さ270mm に固定して5段を均等割り（答えの線は各段の下）。短い選択肢は2列（`.p-opts.two`）に
   しないと整式の整理が5段に収まらなかった）/
   math_hs_zenkashiki・math_hs_en_houteishiki・math_hs_nijikansu・
   math_hs_niji_futoushiki（どれも
   `{m:タイプ, lv:レベル, s:種}`。レベルは question_key を増やさず params に持つ
   ＝カルテはタイプ単位で読める。⚠ 2次関数マスターは**タイプごとにレベルの数が違う**
   （発展を持たないタイプは2つまで）ので、出題時に `lv > lvCount(m)` なら
   そのタイプの最上位レベルへ寄せる＝ミックスで「発展」を選んでも破綻しない）。
   ⚠ **種は問題オブジェクトに持たせる**（`q.seed`）。「いま出ている問題の種」を
   グローバル1個で持つと、他の経路が生成関数を呼んだ瞬間に画面と記録がずれる。
   ⚠ **`sort()` に乱数の比較関数を渡す並べ替えは種で再現できない**
   （比較の呼ばれ方がブラウザの sort 実装しだいなので、同じ種でも別の問題になる）。
   フィッシャー・イェーツで書き直すこと（符号判定クイズで踏んだ）。
   ⚠ 生成関数の中身を変えると、既存 pending の種から出る問題が変わる
   （params_hash は同じままなので解き直し自体は成立するが、出る問題は別物になる）。
   ⚠ 種は question_params に入る＝params_hash に効くので、
   「同じ問題」の単位は種そのもの。同じ問題を2回出したいなら種を使い回す。
2e. **問題データそのものがDBにあるツールは、そのIDだけを question_params に入れる**。
   語彙クロスワード(japanese_goi_crossword)は語を vocab_words に持つので
   `question_params:{word_id:123}` の1項目だけ。読み・語釈・レベル・分野は**入れない**
   （先生が /vocab_admin.php で語を直したとたん params_hash が変わって、
   その語は永久に mastered にならなくなる）。復元も再表示も要らず、
   `?retry=1` では word_id を api/vocab_words.php の `ids=` に渡して
   「pending の語を必ず盤面に載せる」だけで解き直しが成立する。
   ⚠ 出題プールはAPIが決めるので、**プールを広げると1盤面に載る pending 語が減る**
   （盤面は語を混ぜて作るため）。解き直し時だけ limit を絞ってある。
   ⚠ 1語=1レコード。ヒントでマスを開けた語は正解でも**誤答で記録する**
   （そうしないとヒント連打で全問正解になり、解き直しリストが減らない）
2e2. **固定問題に id が振られていないツールは、問題の中身のハッシュを qid にする**。
   現代文 文法四択問題（japanese_js_bunpou_yontaku。問題約2200問）は問題データに id を持たないので、
   読み込み時に「単元＋問題文＋対象の文＋正解の選択肢」（文章問題は文章名＋傍線番号＋問題文＋正解）から
   53bitハッシュを作り `question_params:{qid}` にする。**並び順に依存しない**ので、問題を途中に
   足しても既存 pending はずれない（通し番号だと1問挿入しただけで以降が全部別の問題になる）。
   ⚠ 問題文・対象の文・**正解の選択肢の文言**を直すと、その1問の qid が変わって pending が引けなくなる
   （まちがいの選択肢・解説の修正、選択肢の並べかえは影響しない）。問題文だけだと
   「文節の区切り方が正しくないものはどれですか。」のような同じ文面が56問あるので正解の文言まで含めている。
   question_key は文法の単元 u1〜u14 で、単元別・総合問題編・ミックスのどこで解いても同じ単元に数える。
   文章問題と長い「対象の文」は style 属性だけで書いた HTML を question_figure に入れる（傍線は text-decoration）。
   **原本は「単元別」「総合問題編」の2本で届き、ツールへは データ（UNITS・PSG・PASSAGES）だけを差しかえて統合する**
   （3つとも原本の同名ブロックをそのまま写す。画面・記録の処理はツール側のもの）。
   2026-12-16 の更新で**選択肢が2つの問題（二択）が入った**（「連体修飾語・連用修飾語のどちらですか」など44問）＝
   出題は `q.c.length` で回す。総合問題編の出題中・結果では単元のタグを出さない（答えのヒントになる。原本の判断）。
   このとき qid が変わった7問の pending は db/maintenance/retire_bunpou_yontaku_rewritten_20261216.sql で畳んだ（2026-12-16 本番で実行済み）
2f. **選択式の `question_choices` に生の `<` を書かない**。
   「問題文＋図だけでは紙で解き直せない」型のツールは
   `Divp.answer(ok,{… question_choices:[{t:'tex'|'svg', v:'…'},…]})` で選択肢も送るが、
   api/save_answer.php は `t:'tex'` の値に `<` が**1文字でもあると選択肢を丸ごと捨てる**
   （長さと「生の < が無いこと」だけで弾く作り。記録自体は普通に残るので気づきにくい）。
   不等号を選択肢に出すツール（「2点で交わる k の範囲」など）は
   TeX の `\lt` / `\gt` で書くこと（KaTeX はそのまま不等号に描き、講師画面も
   バックスラッシュを見て KaTeX に回すので見た目は同じ）。
   ⚠ **和文を含む選択肢に TeX を混ぜない**（「中心 (2, -1)、半径 2√5」「外接する」など）。
   `\` や `{}` が1つでもあると講師画面が文字列ぜんぶを TeX として描いて和文が崩れる。
   和文の選択肢は 2乗=「²」・ルート=「√」の素の文字で書き、**画面側も KaTeX に通さない**
   （円と方程式マスターは `ans.plain=true` で出し分けている）。
   回帰テストは tests/en-houteishiki.spec.js の「選択肢に生の「<」が入らない」。
   ⚠ **question_text は255バイト、correct_answer / student_answer は100バイトで切られる**
   （save_answer.php がバイト単位の substr で切る。日本語は1文字3バイトなので問題文は約85字・答えは約33字）。
   場合分けの答え（「a＜1 のとき …、a=1 のとき …」）は100バイトを超えやすく、文字の途中で
   切れると不正なUTF-8になる。2次不等式マスターは `capBytes()` で文字の境目に合わせて切ってから送り、
   回帰テストで「正解・選択肢が100バイト以内」を見張っている（作るときに文言を短くそろえた）。
   ⚠ **練習プリントの選択肢の CSS は `.ch>span{display:flex}`（子セレクタ）にする**。
   `.ch span` だと KaTeX が出す内側の span まで flex になり、紙の上で分数・不等号が縦に
   ばらばらに崩れる（画面では起きないので気づきにくい）。2次関数マスター・円と方程式マスターは
   `.ch span` のまま（2026-10 時点）。
   ⚠ **印刷のア〜エ（`.sit`）はぶら下げのため text-indent が負なので、分数の箱（`.fr` = inline-flex）には
   `.sit .fr{ text-indent:0; }` を足す**。足さないと分子・分母の数字が左へずれて「−3/4」が「3/4−」に見える
   （正負の数マスターで踏んで直した。tests/seihunokazu.spec.js が数字の位置で見張る。
   2026-12 時点で座標・比例・反比例マスター math_js1_hirei_hanpirei が同じ状態のまま）。
3. **question_key はツールのモード変数をそのまま使う**。命名ブレ防止のため
   question_catalog が台帳を兼ね、カタログに無い question_key が飛んできたら
   save_answer.php が警告ログを出す
4. **教室は常に students 経由でJOIN**（ログ側に classroom_id を非正規化しない）
5. **保護者は当面、生徒アカウントのマイページを親子共用**。マイページは
   保護者向け仕様（学習時間・種類別の解答数/正解数/正答率）で作り、
   誤解答詳細・端末情報は出さない（それらは講師画面専用）。
   guardian 専用ログイン＋保護者ページ(/guardian.php)はリリース済み
   （子ども全員のサマリー表示。誤解答詳細・端末情報は出さない）
6. **ランキングは全てスキーマ変更なしの集計**。権限フィルタ
   （super_admin=全教室 / それ以外=teacher_classrooms でJOIN）を共通関数化
7. **正答率ランキングには最低問題数の足切りを入れる**（3問全問正解が1位になる事故防止）
8. XPの不正対策方針: 正解のみ付与、同一question_keyの大量連打は減衰、1日上限
   （実装済み: save_answer.php の XP_DECAY_RATE=0.7 と DAILY_XP_CAP=300）
8a. **不正対策の構え: 「あり得ない値は弾く／グレーは講師に印」の2段**。
   正誤判定はツール側（クライアント）の責務なので、**画面の答えを見て解く不正は
   サーバーでは原理的に防げない**。防げるのは「値そのものがあり得ない」ものだけで、
   そこは必ずサーバーで止める（クライアントのガードは詐称できるので歯止めにならない）。
   - 弾く: タイムの min_ms（5a2）/ miss_count が満点を超える / time_taken_sec の範囲外。
     拒否したものは error_log に生徒IDごと残す。
   - 印を出す: suspect_ms より速い記録に teacher.php で「速すぎ」バッジ（`.t-susp`）。
     **生徒のマイページには出さない**＝疑いを本人に突きつけない。先生が見て判断する。
   - **クライアントが時刻そのものを送る経路は作らない**。日付・時刻はすべて
     サーバーの NOW()／CURDATE()（自習記録の study_date も入力欄の上下限を
     PHP が埋め、保存時にサーバー日付で再判定する）。経過時間の計測は
     `performance.now()`（5a3）。
   - **解答数・正答率ランキングの数え方は変えていない**（同じ問題の解き直しも
     1件ずつ数える）。連打で数を稼ぐ余地は残るが、記録の素直さを優先した判断
     （2026-09）。変えるなら params_hash で重複を除くか1日の上限を入れる。
9. **ログインは divp-header のログイン窓に一本化する**（実装済み）。各ツールに
   ログイン画面は作らない。ヘッダーJSが読み込み時に whoami.php を fetch して
   ログイン状態を取得し、未ログインなら生徒コード+PIN入力窓、ログイン済みなら
   「◯◯さん／ログアウト」を描画する。ログインは fetch で auth.php にPOST、
   維持はPHPセッション(クッキー、同一ドメイン)。入力欄は inputmode="numeric"、
   PINは type="password"。**auth.php にPIN試行制限実装済み**
   (同一アカウントで直近10分に5回失敗→10分ロック=HTTP 429。
   失敗も login_logs に success=0 で記録)。
   **自動ログイン実装済み**: 生徒ログイン時に divp_remember クッキー
   (selector:validator方式、180日) を発行し auth_tokens テーブルに保存。
   セッション切れ時は whoami/require_login が自動復元。ログアウトで失効。
   LINE内ブラウザとSafari等はクッキーが別＝ブラウザごとに初回1回ログイン（仕様）

## ロードマップ

1. ~~**DB構築**: db/schema_full.sql を phpMyAdmin で実行~~ **→ 完了（Hetemlに適用済み）**
   → 次は setup_first_admin.php で統括管理者作成(実行後削除) →
   register_teacher.php / register_student.php でアカウント発行
2. **API疎通（最優先・詰まりやすい）**: auth.php / start_session.php /
   save_answer.php / end_session.php を Heteml に置き、手動POSTで
   answer_logs に1行入るまで確認。save_answer.php は
   question_catalog をJOINして base_xp×イベント倍率で xp_logs にも書く
3. ~~**Divp.answer() 実装**（divp-core.js に追加）~~ **→ 完了**
4. ~~**平方根マスター組み込み**: math_js3_heihokon の8モード
   （truefalse/simplify/addsub/muldiv/mixed/approx/intval/subst）の判定直後に Divp.answer() 挿入~~ **→ 完了**
   （intvalは2種類の出題形式(gradeIntMulti/selectIntAnswer)があるが、question_keyは両方とも`intval`に統一）
5. ~~**マイページ1枚**: 生徒ログイン→学習時間・種類別集計の表示。
   ラベルは question_catalog から取得。親子で見る前提のデザイン~~ **→ 完了（/mypage.php）**
   未ログイン時はdivp-headerのログイン窓を出す。期間タブ（今週/先週/今月/全期間）で
   がんばりカード・単元カルテの集計範囲を切替（足あとは週表示時のみ）。
   レベル/XPは常に全期間累計。花丸SVGは削除済み。
   解き直しボタン（pending>0の時のみ表示）→ /retry.php: pending問題の復習リスト
   （問題文はKaTeXで整形、正解は見せない）+「?retry=1」付きツールリンク。
   **単元名・ツールURLの台帳は api/units.php**（新単元を組み込んだら1行追加）。
   **同一問題の再出題は実装済み**: question_params に問題の完全な生成情報を保存し、
   ツールを ?retry=1 で開くと api/list_retries.php から pending を取得して
   モード別の既存リトライキュー(_xxRetryQueue)に流し込み全く同じ問題を再出題。
   同じparams_hashに2連続正解でmastered。
   ※question_params のJSON形式を変えると既存pending行のハッシュと合わなくなる点に注意
   復元経路を持てないツール（愛知県公立入試 大問1）は question_replay の再表示方式（2c参照）。
   retry.php は units.php に `url` の無い単元では「同じ問題をもう一度出す機能に未対応」と
   その場に書く（ボタンが無いだけだと壊れて見えるため）
5a. **学習時間は活動ベースの積算方式**: 壁時計(開始〜終了)ではなく、
   解答(save_answer)・1分ごとのハートビート(api/heartbeat.php、タブ表示中のみ)・
   終了(end_session)のたびに「前回活動からの経過(上限5分)」をduration_secに加算。
   study_sessions.ended_at は「最後に活動した時刻」の意味（NULLチェック廃止）。
   放置時間は最大5分しか数えず、ページ強制終了でも誤差は1分強。
   講師ページのセッション一覧は解答0件かつ1分未満の空セッションを非表示。
   ⚠ **加算処理は helpers.php の `touch_session_activity()` 1本**（解答・ハートビート・
   タイム保存・終了の4か所が呼ぶ。以前は同じSQLが4本に写っていた）。
   起点は「そのセッションの前回活動」ではなく**その生徒の前回活動**
   （同じ生徒の他セッションの最終活動より後のぶんしか足さない）。
   セッションごとに独立で数えると、**ツールを2窓で開いて放置するだけで
   学習時間が2倍になる**＝水増しできてしまう（悪意が無くても二重計上した）。
   何タブ開いても合計は実時間を超えない代わりに、**単元別の時間は
   最後に活動した方に寄る**（同時に2ツールを開いた場合）
5a2. **「1回のプレイにかかった時間」は time_records に1プレイ=1行**（学習時間 duration_sec とは別物）。
   ツールが `Divp.saveTime({question_key, time_ms, miss_count, meta})` を呼ぶだけ。
   **見せる単元の台帳は api/time_ranking.php の `time_units()`**（ここに無い unit_key は
   time_records に溜まっていてもどの画面にも出ない＝記録されていないと誤読しやすい）。
   台帳の項目: `ranking`(true のときだけ教室内の速さランキングに載せる。**速さを競わせると
   急いでミスする方向に働くので、本番形式の演習は false にしてタイムだけ見せる**) /
   `order`('time'=速い順 / 'recent'=新しい順) / `total`(1プレイの問題数。miss_count から
   得点を出す) / `miss_label` / `precision`('sec'なら「8分12秒」表記) / `question_key` /
   `min_ms`(これより速いタイムは save_time.php が**保存しない**) /
   `suspect_ms`(これより速いと講師ページに「速すぎ」の印。保存はする)。
   表示は mypage.php（カード）と teacher.php の生徒詳細（表）の2箇所。
   `ranking` が true の単元は teacher.php のランキングビューにも**単元ごとに1枚**表が出る
   （以前は100マス直書きだった。今は time_rank_units() をループ）。
   組み込み済み: math_es_hyakumasu(100マス・ランキング有) /
   math_es5_keisan_kufuu(計算の工夫deタイムアタック・14問・ランキング有。question_key='set') /
   math_js3_aichi_daimon1(本番セット10問・ランキング無・得点10点満点・出題範囲をmetaに)。
   ⚠ **「まちがえたら正解するまで同じ問題」型は `total` を書かない**（ミスを1問で何回も数えるので
   miss_count が問題数を超えるので、save_time.php が「あり得ない」として拒否する）。
   ⚠ タイムを順位で比べる単元は**毎回の難しさをそろえる**こと。計算の工夫は
   「7しゅるい×枠a・b＝14問を毎回1問ずつ」で組んでいる（buildSet()）。枠の数のはんいを
   広げると過去のタイムと比べられなくなる。
   1問ごとの所要時間は別で、`Divp.answer` に `time_taken_sec` を渡すと answer_logs に入る
   （大問1は組み込み済み。離席ぶんを混ぜないよう10分超は記録しない。
   サーバー側も 0以下・1時間超は null にして保存する＝列が signed INT なので
   弾かないとマイナスがそのまま入る）
5a3. **タイムの計測に `Date.now()` を使わない**（`performance.now()` で測る）。
   `Date.now()` は端末の時計なので、**プレイの途中で時計を巻き戻すとタイムが縮む**
   ＝速さランキングを不正に取れる。`performance.now()` はページを開いてからの
   経過msなので端末の日付・時刻を変えても動かない。各ツールに
   `nowMs()`（performance.now が無い環境向けのフォールバック付き）を1つ置いて、
   経過時間はすべてそれで測る。**「いつ解いたか」はサーバーの NOW() が持つ**ので、
   ツール側が時刻そのものを送る経路は作らない。
   直した2本: math_es_hyakumasu / math_js3_aichi_daimon1（saveTime を呼ぶツール）。
   ⚠ クライアントの計測値はいくらでも詐称できるので、これは「うっかり・手軽な不正」の
   封じ込め。**最後の歯止めは台帳の min_ms によるサーバー側の拒否**（5a2）。
   ⚠ `time_taken_sec` を送るだけのツールは `(sec>0 && sec<600)` のガードを持つ
   （どこにも表示しない値なので、詐称しても得るものが無い）
5b. **講師確認ページ → 完了（/teacher.php）**: 講師ログインフォーム内蔵。
   生徒一覧（期間タブ+教室タブ+教科タブ、学習時間/解答数/正答率/解き直し数/最終学習）→
   生徒名クリックで詳細（教科別にグループ化した単元カルテ・直近の誤答30件・学習セッション20件+端末）。
   教科は unit_key の先頭要素（math/english/…）で判定。
   **自習報告ビュー（?view=selfstudy）**: 担当教室の生徒が書いた自習記録を
   **生徒名だけの一覧**にして、押した生徒の記録だけを開く（details/summary、既定は全部閉じる）。
   記録を全部フラットに並べると読めないため。生徒を1人ずつ詳細ページで開かなくても
   確認印とひとことを返せる（期間/教室/教科タブ＋「未確認だけ」トグル。新しい順に200件まで）。
   未確認がある生徒は見出しに金の帯と「未確認 N」が出る＝開かなくても押すべき相手が分かる。
   並び順はSQLの「未確認→日付の新しい順」をそのままグループ化するので、
   未確認を持つ生徒が自然に上に来る。
   生徒一覧の「自習報告」タブ（緑・未確認があれば件数つき）から入る。
   ⚠ **教科タブはここだけ自習用の一覧**（SELF_STUDY_SUBJECTS＝社会・その他を含む）で、
   生徒一覧の教科タブ（unit_key の先頭）とは別物。行き来するリンクでは subject を落とす。
   ⚠ 1行のHTMLは **ssl_row_html()** が生徒詳細の「自習の記録」カードと共用する
   （確認印のJS paint() が .ssl-state / .ssl-body を書き替えるので構造をそろえる必要がある）。
   生徒名は行に出さない＝畳んだ見出し(summary)側にあるため。
   ランキングビュー（?view=ranking）: 解答数/正答率/XPの3表、教室チェックボックスで
   教室別・複数教室混合のどちらも可。権限: super_admin=全教室 / それ以外=teacher_classroomsの担当教室のみ。
   基調色は藍(#2C5F8A)。誤答詳細・端末情報はこのページのみ（マイページには出さない）。
   テスト生（名前に「テスト」を含む生徒）は**生徒一覧・ランキングとも既定で非表示**、
   「テスト生を表示」タブ（?showtest=1）で表示する（api/ranking.php / api/time_ranking.php の
   $includeTest も既定 false）。テスト生の解答自体は普通に記録されているので、
   「一覧に出ない＝記録されていない」と誤読しないこと。
   誤答一覧のフィルタは「単元でしぼる」＋「種類でしぼる」の2段で、
   種類キーは `unit_key|ラベル` と単元で名前空間を分ける
   （理科の「計算特集」のように単元をまたぐ同名モードがあるため）。解き直しプリントも両方の絞り込みに従う
5c. **ランキング → 完了**: 共通集計は api/ranking.php（正答率はRANK_MIN_SOLVED=10問の足切り、
   同値同順位、実績0は非掲載）。マイページには教室内の自分の順位のみ表示。
   教室混合の順位は api/ranking_events.php の期間台帳（例: 夏休み）に載っている間だけ
   マイページに出る（集計もイベント期間の実績、from/toは両端を含む）。
   イベント期間中は teacher.php のランキングビューにもイベント名のタブ（金色）が出て、
   台帳で決めた教室混合を**権限に関係なく全講師が見られる**（生徒に見せている順位と同じ集計。
   担当外教室の生徒は名前のみ表示で詳細リンクなし）。台帳の行に classroom_ids => [1,3] を
   付けるとその教室だけの混合（省略時=全教室混合。絞る場合はマイページの
   「ぜんきょうしつでの じゅんい」文言に注意）
5d. **アカウント管理ページ → 完了（/admin.php）**: 生徒登録/生徒一括登録(Excel貼り付け・CSV)/
   保護者登録/講師登録(統括のみ)/登録一覧 をタブで切替。
   **生徒登録（単独・一括とも）で保護者アカウントを同一トランザクションで自動発行**
   （ID=g+生徒コード、表示名=生徒名+保護者様。**保護者はお子さまと同じPINでログイン**するため
   パスワードは発行しない。register_student.php が guardian_login_id を返す）。
   登録後にご家庭向け案内文（生徒コード/PIN・保護者ID+URL入り。保護者のパスワード欄は
   「お子さまのPIN」と表記）を生成・コピーできる（単独=自動表示、一括=「案内文をまとめて生成」ボタン）。
   保護者は氏名もパスワードも入力しない（表示名は自動。
   代表の子を api/update_student.php で改名すると
   guardians.guardian_name も連動更新＝リアルタイム追従）。
   保護者登録タブは保護者未発行の既存生徒への後追い発行用
   （単独=register_guardian.php / 一括=bulk_register_guardians.php、1行=1家庭・
   6桁の数字トークン=生徒コード、それ以外の文字は無視。PIN自動生成で結果一覧にのみ表示
   →Excelコピー配布・案内文生成も可。
   兄弟の誰かが既に保護者に紐づく行は already_has_guardian で弾く）。
   兄弟の後付けは api/add_guardian_student.php（保護者ID g〜 または既存の子の生徒コードで指定、
   登録一覧の保護者行「兄弟追加」ボタンからフォームに流し込み可。
   別々に登録済みの兄弟の統合にも対応: 別保護者に紐づく子は needs_move(409)→画面で確認→
   move=true 再送で付け替え、空になった元の保護者は自動 is_active=0）。登録一覧は開くたび再取得、
   同一ページ内で登録・変更した行は金色+NEWで先頭表示、教室フィルタあり(生徒)。
   **生徒一覧の「保護者・兄弟」列で兄弟登録済みの家庭が分かる**（保護者ID＋「兄弟N人」バッジ＋
   兄弟の生徒コード/氏名。保護者が未発行なら朱色で「保護者未発行」＝ご家庭向け案内文を
   渡す前に気づける）。値は api/list_students.php が相関サブクエリで付ける
   guardian_login_id / siblings で、並び替え用の sibling_state（兄弟あり/兄弟なし/保護者未発行）は
   admin.php 側で組む＝列見出しクリックで兄弟ありをまとめて先頭に出せる。
   削除は is_active 切替（api/set_active.php、講師は統括のみ・自分自身は不可）。
   生徒の完全物理削除は統括のみ（api/delete_student.php、生徒コード打ち直し確認つき。
   CASCADE+login_logs/auth_tokens明示削除。子がいなくなった保護者のみ道連れ、兄弟がいれば保護者は残る）。
   保護者の完全物理削除も統括のみ（api/delete_guardian.php。生徒・学習記録は残る。
   無効化と違いIDが空くので同じ代表の子で登録し直せる＝テスト掃除用）
   生徒の「記録リセット」も統括のみ（api/reset_student_records.php、生徒コード打ち直し確認つき）。
   アカウント（生徒コード・PIN・保護者ひもづけ・志望校）は残し、
   answer_logs / study_sessions / retry_queue / xp_logs / time_records / paper_test_results の
   その生徒の行だけを消す＝テストデータの掃除用。**xp_logs も一緒に消す**
   （レベルは累計XPから算出するので残すと「解答0なのにレベルだけ高い」状態になる）。
   login_logs / auth_tokens は残す（生徒がログインし直さずに済むように）。
   question_catalog の stat_total/stat_correct は update_xp.php が全件再集計するので手当て不要。
   phpMyAdmin から直接やる同内容のSQLが db/maintenance/reset_student_records.sql にある。
   **退会の予約（自動無効化）→ 完了**: 退会が月の途中で決まったとき、その場で
   「最終利用日」を入れておくと**その翌日から自動で is_active=0** になる
   （月末に無効化操作をする必要が無い＝操作忘れの防止）。
   列は students.deactivate_on（db/migrations/migrate_student_deactivate_schedule.sql を
   phpMyAdmin で1回実行。schema_full.sql にも反映済み）。
   予約・取り消しは api/schedule_deactivate.php（権限は set_active.php と同じ）、
   admin.php の生徒一覧に「退会予約」ボタン（日付＋「今月末」「翌月末」のワンタップ）と
   「9/30で退会予定」バッジ。**予約日は無効化後も残す**（一覧で退会日が分かる）。
   実際に落とすのは api/run_deactivation.php（Hetemlのcronで1日1回。update_xp.php と
   同じトークン方式で、config の `batch_token`、無ければ `xp_batch_token` を見る）。
   ⚠ **cron が止まっていても締まるよう二重にしてある**: helpers.php の
   `sweep_due_deactivations()` が api/auth.php（PIN入力・自動ログインの両方）と
   admin.php / teacher.php の表示時にも走る。cron は「一覧やレポートの人数も当日中に
   正しくする」ためのもの。
   ⚠ **「有効に戻す」は予約も一緒に取り消す**（set_active.php が deactivate_on を NULL に。
   残したままだと戻した翌日にまた無効になる）。
   ⚠ 学習記録は一切消えない（is_active を落とすだけ。解答数・正答率もそのまま残り、
   完全削除 delete_student.php とは別物）。
   ⚠ ALTER 未実行のまま PHP だけ上げても壊れない作りにしてある
   （sweep は try/catch で黙って skip、一覧は table_has_column() で列を出し分け、
   予約APIは schema_not_ready を返す）。とはいえ**先にSQLを流すこと**。
5e. **講師パスワード → 完了**: password.php + api/change_password.php（現PW照合必須・**講師専用**）。
   must_change_password=1 の講師は teacher.php/admin.php から password.php へ強制リダイレクト。
   統括は登録一覧の「PW初期化」で仮PWを自動生成発行（api/reset_teacher_password.php、自分自身は不可）。
   **保護者はお子さまのPINでログインする方式のためパスワード変更・初期化は無い**
   （change_password は講師専用に変更、reset_guardian_password.php は廃止=410、
   admin.php の保護者行「PW初期化」ボタンも撤去済み。保護者がログインできない＝
   お子さまのPINが不明な場合は生徒PIN側で対応する）
5f. **TZ診断**: api/timecheck.php（講師ログイン必須）で php_now/db_now/session_tz を確認できる。
   2026-07-03 に旧db.phpで入ったUTC行(+9時間ずれ)は修正済み
5g. **自習の記録 → 完了（self_study_logs）**: 生徒が「家で何を自習したか」を自分で書き残し、
   講師が確認印とひとことを返す。テーブルは db/migrations/migrate_self_study.sql
   （schema_full.sql には無い。phpMyAdmin で1回実行する）。
   ラベル・権限判定の共通定義は **api/self_study_common.php**（SELF_STUDY_SUBJECTS /
   SELF_STUDY_TYPES / SELF_STUDY_TYPE_DESCS / SELF_STUDY_RETAIN_SPANS /
   SELF_STUDY_RETAIN_SPAN_DESCS / SELF_STUDY_FEELINGS / SELF_STUDY_FEELING_FACES /
   SELF_STUDY_BACKDATE_DAYS / SELF_STUDY_MAX_ITEMS）で、
   生徒側API・講師側API・mypage.php・teacher.php の4か所が読む＝文言を1箇所で直せる。
   **SELECT する列も self_study_select_columns() にまとめてある**
   （list_self_study / check_self_study / teacher.php が同じ形で読むため。
   列を足したときの入れ忘れを防ぐ。表の別名は sslog / t 固定）。
   API: save_self_study.php（生徒・新規/修正）/ list_self_study.php（生徒=自分・
   講師=担当教室の生徒・保護者=ひもづく子）/ delete_self_study.php /
   check_self_study.php（講師の確認印・コメント）。
   **送信された時刻も残る**（self_study_logs.created_at＝テーブル作成時からある列なので
   SQLの追加実行は不要。DBセッションが JST なのでそのまま日本時間）。表示は
   self_study_sent_label() が作り、自習した日と同じ日に送っていれば「21:34 送信」、
   あとから書いたなら「9/18 7:02 送信」と日付付きで出す＝まとめ書きが見分けられる
   （teacher.php の自習報告ビュー・生徒詳細 / mypage.php / guardian.php の3画面に出る）。
   ⚠ **なおした時刻は出さない**。updated_at は講師が確認印を押しただけでも動くので
   「生徒がなおした時刻」としては読めない（出したくなったら専用の列を足すこと）。
   入力項目は 日付・**勉強の種類**・教科・「なにを・どこを」・時間(分)・手ごたえ(1〜5)・メモ。
   **教材名と範囲は1つの欄**（カードが教科ぶん並ぶので手数を減らす）＝新しい入力は
   material 1列に入る。range_text 列は残っているが**新規入力では使わない**
   （欄が分かれていた頃の記録が入っており、一覧は material に続けて薄く表示する。
   なおすときは1欄につないで出すので、保存し直すと material 側に寄る）。
   **勉強の種類は塾で使っている言葉をそのまま出す**（言い換えない）:
   `study_type` = memorize「覚える勉強」(最近習ったこと・思い出したばかりの復習) /
   retain「忘れない勉強」(前に正解した問題の再確認)。retain のときだけ
   `retain_span` = short「短期」(1週間以内に正解した問題) / long「長期」(1か月以内)。
   列は db/migrations/migrate_self_study_type.sql を phpMyAdmin で1回実行
   （**既存行は両方 NULL = 区別を付ける前の記録**。画面はバッジを出さないだけで記録は残る）。
   **入力画面は「覚える勉強」「忘れない勉強」の2欄に分かれ、各欄の教科ボタンを押すと
   その教科の入力カードが1枚増える**（生徒はほとんどの日に複数教科を書くため）。
   何教科ぶんでも1回の送信でまとめて保存するが、**保存は1教科=1行のまま**
   （講師の確認印とコメントを教科ごとに押せる粒度を保つ。1行に複数教科を詰めると
   「英語だけ確認」ができなくなる）。save_self_study.php は
   `{study_date, items:[…]}` を1トランザクションで入れ、1件でも弾かれたら全件保存しない
   （「英語だけ入った」状態にすると生徒が二重に書き直す）。エラーは `index` で
   何件目かを返し、画面はそのカードだけを赤くする。
   ⚠ **「なおす」は1件ずつ**（画面は .editing でカード1枚だけの編集モードに切り替わる）。
   API も log_id 付きの単件パスのままなので、まとめ書きのパスと混ぜないこと。
   ⚠ **XPは付けない。answer_logs / study_sessions / time_records にも一切書かない**
   （自己申告なので水増しできる。がんばりカードの学習時間・正答率とは別枠のまま保つ）。
   ⚠ **確認印が押された記録は生徒側から編集・削除できない**（api が already_checked=409 で弾く）。
   講師のコメントと食い違うため。押しまちがいは講師側の「確認を取り消す」で戻せる
   （そのときコメントも一緒に消す＝「確認していないのにコメントだけ残る」を防ぐ）。
   ⚠ 生徒が書ける日付は今日〜SELF_STUDY_BACKDATE_DAYS(31)日前まで。未来日は不可。
   ⚠ **講師画面の一覧は未確認の記録を期間タブに関係なく必ず出す**
   （確認印は「見たかどうか」のTo-Doなので、期間を切り替えて隠れると押し忘れる）。
   生徒一覧にも「自習 未確認」列があり、こちらも期間フィルタの対象外。
   ⚠ **SQLのテーブル別名に `ssl` を使わない**（`SSL` はMySQLの予約語で、
   `FROM self_study_logs ssl` が構文エラー1064になる。本番で踏んだ）。`sslog` を使う。
   **保護者ページ(guardian.php)にも表示済み**: お子さまごとのカード内、単元カルテの下に
   「自習の記録」を出す（読むだけ＝書く・なおす・けす・確認印は出さない。
   講師の個人名も出さずマイページと同じく「講師から」表記）。
   ⚠ ここは **API(list_self_study.php)を使わずPHPで直接SELECTしている**
   （guardian.php は全部サーバー描画なので、この1枚だけJSにすると描画が2本になる。
   API側は guardian でも読める状態のまま＝別画面から使うなら再利用できる）。
   ⚠ 期間タブぶんの記録に加え、足あとの日付タップ用に直近35日ぶんも
   `hidden` で描いておき、JS は表示の出し分けだけをする（`data-date` /
   `data-inperiod` / `data-min`）。**HTMLの組み立てはPHP側の1本きり**にしてある。
   ⚠ migrate_self_study.sql 未適用でもページが落ちないよう try/catch で囲んである
5h. **利用状況レポート → 完了（/report.php）**: 会議・共有用の1枚資料。
   ①教室別利用状況（**1問以上解いた生徒 ÷ 在籍生徒 × 100** を「小」「中」に分けて出す。
   高校生・テスト生・退塾は分母分子とも除外し、除外人数を注記に出す）
   ②人気のサイトランキング（利用生徒数の多い順＋解答数・正答率。小/中のベスト5も）
   ③教室別 保護者ログイン率（**ログインした保護者 ÷ 保護者アカウントを発行した家庭 × 100**。
   期間内ログイン／一度でもログイン／ログイン回数／保護者未発行の生徒数）。
   期間タブ（今週/今月/先月/全期間）＋任意期間、印刷ボタンつき。teacher.php のヘッダーから遷移。
   権限は teacher.php と同じ（super_admin=全教室 / それ以外=担当教室のみ）。
   ⚠ **学校種は students.grade の文字列から判定する**（es4/js1 形式が正だが 小4/中２ も拾う）。
   空欄の生徒は小中どちらの分母にも入らない＝**学年欄が空だと稼働率が実際より高く出る**。
   画面下に「学年未設定 N人」を出してあるので、そこが0でないうちは数字を鵜呑みにしない。
   ⚠ 同じ定義の phpMyAdmin 用SQLが db/reports/kadouritsu_by_classroom.sql にある
   （こちらは高校生・未設定も行として出る）。**定義を変えたら両方直す**。
   ⚠ ツール名は api/units.php の台帳から引くので、台帳に無い unit_key は
   キーのまま出る（＝1行足せば名前が出る。記録が無いわけではない）。
   ⚠ **③だけは学年を問わない**（高校生の保護者も1家庭として数える。①②とは分母が違う）。
   家庭の教室は**代表のお子さま（ひもづく在籍生徒のうち student_id が最小）の教室**に寄せる＝
   兄弟が別教室でも二重計上しない。保護者は自動ログイン(divp_remember)を発行しないので
   login_logs に訪問のたび1行残る＝「ログイン回数」がそのまま「見に来た回数」になる
   （生徒は自動ログインで記録が残らない回があるため、同じ数え方は生徒に使えない）。
5i. **一般常識バトル（小学校高学年・6択の一斉対戦）**: 講師が /battle_host.php で部屋を作る
   （難易度4段階×出題単元（10単元から複数）×問題数10〜100の5問きざみ）→ 4桁の部屋番号を生徒に伝える →
   生徒は learning/game/game_es_joshiki_battle.html で番号を入れて待合室へ → 講師がスタート →
   全員が同じ問題を同じ並び・同じ時刻に解く（易しい・普通15秒、難しい・超難20秒で**計算が要る問題だけ60秒**。
   締め切りで自動で次へ）→
   1問10点の合計点で順位（同点同順位）。部屋を作れるのは講師だけ、講師は解かずに進行・観戦する。
   **対戦中は生徒に自分の順位を見せない**（点数だけ。api/battle_play.php の reveal は順位を返さない＝
   画面で隠すだけにしない）。順位は終了後の結果画面でだけ出る。
   API: api/battle_host.php（講師）/ api/battle_play.php（生徒）/ 共通 api/battle_common.php。
   テーブル: db/migrations/migrate_joshiki_battle.sql（battle_questions / battle_rooms /
   battle_room_questions / battle_players / battle_answers）。
   問題: db/seeds/joshiki_battle/*.json が原本（10カテゴリ×4難易度×100問）。
   `node db/seeds/joshiki_battle/build_seed.js` で db/seeds/seed_joshiki_battle_lv1〜4.sql を作る
   （**SQLを手で直さない**。JSONを直して作り直す。id＝src_key は一度振ったら変えない。
   まちがった問題は消さずに `"off": true`）。作問の基準と品質ルールは同フォルダの README.md、
   機械チェックは `node validate.js --all`。
   ⚠ **ほかの学習ツールと設計が逆の点が3つある**（点数を競うので、ここだけサーバーが決める）:
   - **正解は画面に送らない**。サーバーが採点し、締め切り＋猶予(1.5秒)を過ぎてからしか正解を返さない
     （1. の「正誤判定はツール側の責務」の例外）。答えた直後も正誤は返さない＝先に答えた子が周りに教えられない。
     締め切りまでは選び直せる（battle_answers を上書き＝最後に届いた答えが有効）。画面は送信を1本ずつにして、
     送信中に選び直した答えは返事を待ってから送る（並べて送ると古い答えがあとから届いて上書きすることがあるため）
   - **制限時間は問題ごと**。問題JSONの `"calc": true`（＝battle_questions.needs_calc）が計算の要る問題で、
     部屋を作るときに BATTLE_LEVELS の sec / calc_sec を battle_room_questions.limit_sec に書く
     （列は db/migrations/migrate_joshiki_battle_calc.sql。流す前は全問 time_limit_sec で動く＝battle_has_calc()）。
     ⚠ **列を足しただけでは60秒にならない**。足した直後は全問 needs_calc=0 なので、そのあと
     seed_joshiki_battle_lv3.sql・lv4.sql を流し直して印を入れる（src_key で上書きするので何度流しても増えない）。
     2026-10 に「超難の計算問題が60秒にならない」で踏んだ。講師画面の「部屋を作る」は難易度ごとに
     「うち計算 N問」を出し、計算の秒数があるのに0問なら赤字で流し直しを促す（リポジトリの印は 難しい103問・超難175問）。
     出題時刻は保存せず battle_schedule() が「前の問題の（制限時間＋正解発表）の合計」で毎回作り、
     画面へも room.schedule で渡す（画面とサーバーが同じ表で何問目かを決める）
   - **進行はサーバーの時刻だけで決まる**。start_ms + 進行表の offset が出題時刻で、
     状態を進める cron も講師の画面も要らない（講師が画面を閉じても対戦は続く）。時刻は **PHP の
     microtime（UNIXミリ秒）だけ**で比べ、DB の NOW() と混ぜない（Heteml は PHP と MySQL が別マシン）。
     画面は応答の now_ms と performance.now() の差で時計を合わせる（5a3 と同じく端末の時計は使わない）
   - **学習記録に一切書かない**（answer_logs / XP / 解き直し / 学習時間。divp-core.js も読まない）。
     ユーザーの判断で「バトルだけで完結」。4点セットの対象外
   ⚠ **失格**: 1問目が出たあと（カウントダウンは含まない）に画面を離れたら失格＝順位なし。
   画面側で visibilitychange(hidden)・pagehide・フォーカスが1秒外れたまま（PCの別ウィンドウ）を見て
   sendBeacon で知らせる。届かなくても、サーバーが「20秒通信が無い」「対戦中にページを開き直した
   （action=mine が来た）」で失格にする（battle_tick がアクセスのたびに判定）。
   フォーカスの見張りは **document.hasFocus() が一度でも true になった端末だけ**
   （常に false を返すアプリ内ブラウザで全員が失格になるのを防ぐ）。待合室では失格にしない。
   ⚠ **タッチ端末（スマホ・タブレット）ではフォーカスの見張りをしない**（maxTouchPoints>0 等で判定。
   iPadOS は UA が Mac なので UA では見ない）。画面を見たままでも hasFocus() が false になり、
   生徒全員がスタートと同時に「別のウィンドウに切りかえた」で失格になった（2026-10）。
   タッチ端末のアプリ・タブ切りかえは visibilitychange で拾えるので抜け穴にはならない。
   画面の外のカンニング（別の端末・本・となりの人）は防げない。電話の着信・画面の自動ロックでも
   失格になる（Wake Lock で画面を消さないようにしてあるが、iOS 16.4 未満は効かない）。
   ⚠ **iPhone の Safari は Wake Lock の最初の1回を「タップしたその場」でしか許さない**。
   「部屋に入る」を押さずに待合室へ来た生徒（再読み込み・開き直し）は取れておらず、
   30秒の自動ロックでカウントダウン中に画面が消えて失格になった（2026-10）。
   いまは待合室で pointerdown のたびに取り直し、取れるまで「いちど画面をタップしてね」を出す。
   ⚠ **対戦中も、生存確認のたび（4〜6秒ごと）に Wake Lock が外れていれば取り直す**（ping()）。
   以前はタップするまで取り直さず、途中で外れると、計算問題（60秒）で30秒さわらずに考えている間に
   自動ロックで画面が消えた。そのとき iPhone は「画面が消えた」の知らせ（sendBeacon）を取りこぼすことがあり、
   サーバーには **「通信が途絶えた（最後の通信から20秒）」** と残る（2026-10 に39問目で発生）。
   取れていない端末（未対応・断られた・外れた）では対戦画面の下に「ときどき画面にさわってね」を出す（#pl-wake）。
   ⚠ 「最後の通信から20秒」ちょうどの lost は、端末から20秒間1本も届かなかった＝画面が消えていたか、
   Wi-Fi が本当に切れていた。新しい画面は失敗すると1〜1.5秒で送り直すので、つながっていれば20秒は空かない。
   ⚠ **iPhone は画面が消える・別アプリへ移る時に pagehide を visibilitychange より先に出す**ので、
   その失格は理由が pagehide（「画面を閉じた・画面が消えた」）になる。
   ⚠ **カウントダウン中（start_ms より前）は失格にしない**（2026-10 ユーザーの判断で変更。それまでは
   カウントダウンも失格の対象だった）。iPhone でスタートと同時の失格が直らず続いたため。問題が見えて
   いない間に離れても調べられるものが無い＝カンニング防止は弱まらない。画面側は disqualify() の
   入口で、サーバー側は action=dq と action=mine（開き直し）で start_ms と比べる。カウントダウン中に
   裏へ回ったまま1問目が出たら、画面側の loop() が失格にする（裏でも動く PC のタブ）。
   iPhone のように裏で止まる端末は、戻らなければ20秒後に「通信が途絶えた」で失格になる。
   ⚠ **「通信が途絶えた」（lost）の誤判定対策**（2026-10。端末はつながっているのに失格になる経路が3つあった）:
   - **画面の通信には上限6秒（REQ_TIMEOUT_MS、AbortController）**。上限が無いと、Wi-Fi の一瞬の切れで死んだ
     接続に通信が詰まって何十秒も待ち続け、生存確認が1本も届かずに失格になる。画面は進行表どおりに進むので
     本人も気づけなかった。サーバーのエラー（500番台・JSONでない応答）も失敗として数え「通信が不安定です」を出す
     （以前は「応答あり」で黙っていた）。
   - **生存確認は 4〜6秒のばらばら・1本ずつ・失敗したら1〜1.5秒で送り直す**（schedulePing()）。きっかり5秒だと
     1問の周期（20秒）の倍数になり、全員の生存確認が毎回「問題が出る瞬間」「正解発表の瞬間」の混雑に重なっていた。
     正解発表を取りに行く時刻も人ごとに0〜0.5秒ずらす（cur.revealAt）。
   - **部屋の全員から10秒以上通信が無いときは失格にしない**（BATTLE_ROOM_QUIET_MS。battle_tick が全員の
     last_seen_ms を「いま」に寄せる）。サーバーの停止・混雑や教室の Wi-Fi 断で、復帰した瞬間にほぼ全員が
     失格になるのを防ぐ。1人だけ途絶えた子は、ほかの子の通信が続いているので今までどおり20秒で失格。
   - lost の失格は DB に 'lost:秒数' で残し、講師画面に「通信が途絶えた（最後の通信から23秒）」と出す
     （battle_dq_label()）。error_log にも部屋・生徒・途絶えた時間・部屋の最新の通信からの時間を残す。
     **何人も同じ問題で lost ならサーバー側、1人ずつばらばらなら端末側**の目安。
   回帰テストは「生存確認がエラーなら1〜1.5秒で送り直す」「応答しない通信は6秒で打ち切る」
   「エラーが続くと通信が不安定ですを出す」（偽サーバーの trouble で失敗を起こす）。
   ⚠ スタートの瞬間に待合室の画面を開いていない（10秒通信が無い）生徒は参加させない
   （戻ってきたら途中から始まっていて即失格、を避ける）。
   - **チーム戦**: 部屋を作るときにチーム数（2〜6。0=個人戦）を決める＝battle_rooms.team_count。
     生徒は待合室でチームを選ぶ（action=team、スタートまで選び直せる＝battle_players.team）。
     **スタートの時に選んでいない生徒は battle_fill_teams() が人数の少ないチームへ入れる**。
     チームの順位は battle_team_standings() が battle_standings() を足して作る:
     **順位は平均点（合計点 ÷ 人数）で決める**（2026-10 ユーザーの判断で合計点から変更。合計点だと
     人数の多いチームが必ず1位になる）。順位付けは battle_rank_teams() 1本（1回ぶん・合算・賞状の共通）で、
     平均点は表示と同じ小数1けたで比べる＝同じ平均点に見えるチームは同じ順位。合計点も並べて出す。
     失格した生徒も人数に入る（失格するまでに取った点は合計に入る）。
     **失格した生徒の点は失格するまでのぶんを合計に数える**（失格後の解答は受け付けないので、取れた点は正当）。
     対戦中のチーム順位は講師画面だけ（生徒には個人の順位と同じく見せない。結果画面で出す）。
     チーム名は BATTLE_TEAMS（赤・青・黄・緑・むらさき・オレンジ）。
     列は db/migrations/migrate_joshiki_battle_team.sql。流す前は battle_has_team()=false で個人戦だけ動く
     （講師画面のチーム戦ボタンが押せない）。
   - **合算**（「20問を何回かやって、あとで足す」）: 講師画面の「合算」カードで、終了した本番の回に
     チェックを入れて足す（api/battle_host.php の action=total_rooms / total、集計は battle_total_standings()）。
     **回はあとから選ぶ**＝大会・シリーズのような「まとめる単位」をDBに持たない（やる前に回数を決めなくてよい）。
     選べるのは**自分が作った部屋**（統括も一覧は自分の部屋。URLの ?total= なら他の講師の部屋も足せる）、1回20部屋まで。
     順位は**合計点**（同点同順位）。出ていない回は0点で、参加回数と正答率（正解÷出た回の問題数）も並べる。
     **失格した回も失格するまでの点を数える**（チーム戦の合計と同じ考え方。回ごとのセルに「失格」の印）。
     チームの合算は**選んだ回がすべてチーム戦のときだけ**、チーム番号（色）で足す（回ごとの顔ぶれは問わない）。
     チームの合算の順位も平均点（1人1回あたり＝全回の合計点 ÷ のべ人数）。
     合算は保存しない（毎回 battle_standings() から作り直す）。URLに ?total=3,5,8 を残すので開き直しても同じ表が出る。
   - **練習モード**: 部屋を作るときに本番／練習を選ぶ（battle_rooms.is_practice）。**練習の回は合算の一覧に出ない＝
     合算に入らない**。対戦のしかた（失格・順位・結果）は本番と同じで、生徒の画面に「れんしゅう」と出る。
     付けまちがいは「これまでの部屋」の区分の列で本番⇔練習を切りかえられる（action=practice）。
     列は db/migrations/migrate_joshiki_battle_practice.sql。流す前は battle_has_practice()=false で
     全部の部屋が本番あつかい（練習ボタンが押せないだけで、対戦と合算は動く）。
   - **部屋を消す**: 「これまでの部屋」で終わった部屋・中止した部屋にチェックを入れて「選んだ N 件を消す」
     （action=delete、複数まとめて）。**参加者・解答ごと DELETE する＝元に戻せない**（論理削除の列は持たない。
     SQL の追加も要らない）。確認ダイアログに消す部屋を並べ、終わった部屋が入っていれば
     「点数も消え、合算・賞状に使えなくなる」と出す。待合室・対戦中の部屋は消せない（room_active。先に閉じる）。
     子の表（battle_answers → battle_players → battle_room_questions）から順に明示的に消す（CASCADE に任せない）。
     消した回が入った合算の表・?room= で開いている結果は画面から片付け、URL からも外す。
     一覧はふだん新しい15件、「もっと前の部屋も表示」で100件まで（BATTLE_HIST_RECENT / BATTLE_HIST_ALL）。
   - **出題単元**: 部屋を作るときに10単元（BATTLE_CATEGORIES）から複数選べる（既定は全部）。
     **しぼった部屋は選んだ単元から同じくらいずつ**出す（2単元で10問なら5問ずつ。足りない単元はほかで埋め、
     最後に並びを混ぜる）。**全単元の部屋は従来どおり難易度の中から ORDER BY RAND()**（単元の数はそろえない）。
     battle_rooms.categories に単元キーをカンマ区切りで残す（NULL＝全単元。全部選んだ時も NULL）。
     待合室・講師画面の札・「これまでの部屋」・合算の一覧に単元名が出る。
     列は db/migrations/migrate_joshiki_battle_category.sql。流す前は battle_has_categories()=false で
     単元ボタンが押せず、全単元の部屋だけ作れる（どの単元の回か残せないので、しぼった部屋は作らせない）。
   - **賞状（A4縦・縦書き）**: /battle_award.php?room=ID または ?total=3,5,8（講師画面の結果・合算の
     「賞状を印刷」ボタンが別タブで開く）。**優勝チーム（平均点で rank=1。同じ平均点なら全チーム）のメンバー全員**と
     **個人の1〜3位（同点は全員）**に1枚ずつ。順位は battle_standings / battle_team_standings /
     battle_total_standings をそのまま使う（講師画面の表と食い違わない）。失格した生徒は個人の部に入らず、
     優勝チームのメンバーには並ぶが**最初はチェックを外してある**。合算のチームは「そのチームで1回以上出た生徒」。
     文面は「賞状／チーム対抗の部 優勝・個人の部 第一位／名前 殿／あなたは〇〇で…という
     すばらしい結果をおさめました よってここに賞します／令和の日付／中京個別指導学院」。
     大会名・日付・敬称（殿/さん）・枠・印刷する人は画面の上の欄で変える（保存しない）。
     枠は「金の飾り枠（既定）／太い金の線／なし」。飾り枠は**ユーザーが示した市販テンプレートの見本の枠**に
     寄せた細い金の二重線＋唐草つきの四隅（SVG の DECO_SVG。線だけなので「背景のグラフィック」オフでも刷れる）。
     ⚠ **ピンクのリボンを紙の周りに回す案を作ったが、ユーザーの希望で外した**（2026-10）。
     作るときに踏んだこと: 紙の外まで流すと印刷機が刷れないふちで切れる（ふち7mm以内に収める）／
     ねじれ・V字の端は線の太さでは作れない（中心線に沿って幅を付けた多角形にする）。
     **水玉もよう**（既定でオン・画面の上で消せる。DOTS_SVG）: 淡い3色（シャンパン・うすいピンク・うすい水色）で
     大きさの差を極端に。大きな玉（半径9〜44mm）は文字の無い四隅とふちに置き、**枠の内側の線で切る**
     （紙のふちで切ると刷れない白いふちが出る）。小さな玉（半径0.5〜4mm）は種つき乱数（mulberry32）で散らす
     ＝印刷のたびに同じ模様。**文字の列の位置（DOTS_KEEP）には小さな玉を置かない**（文字の下に入るとうるさい）。
     DOTS_KEEP は .content の文字の位置から測った mm なので、文字の大きさ・位置を変えたら測り直すこと。
     枠つきの市販の賞状用紙に刷るときは枠を「なし」。数字は縦書き用に漢数字（kan()/wareki()）。
     ⚠ .sheet は 291mm（紙297mmより6mm小さい）＋印刷時 margin-top 3mm。最後の1枚だけ改ページを切る
     （.lastp）。ヘッドレスChromeの --print-to-pdf で5枚→/Count 5（白紙なし）を確認済み。
     書体は Google Fonts の Zen Old Mincho（届く前に印刷しないよう document.fonts.ready を待つ）。
   回帰テストは tests/joshiki-battle.spec.js（偽サーバーは tests/fixtures/battle-fake.js。
   PHP と同じ約束で動かしているので、API の応答を変えたらこちらも合わせる）。
5j. **ご家庭向け案内の印刷 → 完了（/guide_print.php）**: teacher.php ヘッダーの「ご家庭向け案内の印刷」から。
   教室タブ→生徒にチェック→印刷で「中京個別AI学習ツールのご案内」を1人A4縦1枚で出す
   （登録時の案内文＝admin.php とは別に、いつでも何度でも出せる）。権限は teacher.php と同じ。
   生徒コード・保護者ID（guardians.login_id をそのまま。兄弟の2人目以降は g＋自分のコードにならないので注記が出る）・
   教室・学年・氏名は自動、時候の挨拶は発行月で入れ替わる（SEASON_GREETINGS）。
   ⚠ **PIN はハッシュしか持っていないので印字できない**＝PW欄は手書きの□□□□（ユーザーの判断。再発行して印字する案は
   保護者のPINまで変わるのでとらなかった）。
   ⚠ QR（右上=/learning/、保護者欄=/guardian.php）は qrcode-generator 1.4.4（print/qr_print_a4.html と同じ）で作った
   モジュールを SVG path の定数で埋め込んである＝印刷時にJS・CDNに頼らない。**URL を変えたら path を作り直す**。
5k. **過去問の記録（私立・公立。生徒が入力 → 講師が進捗を見る）**: テーブルは私立 db/migrations/migrate_kakomon.sql、
   公立 db/migrations/migrate_kakomon_public.sql（どちらも schema_full.sql には無い。phpMyAdmin で1回実行）。
   定義・文言は **api/kakomon_common.php**
   （KAKOMON_SUBJECTS＝国数英理社 / KAKOMON_LAPS＝4周目まで / KAKOMON_PACES＝早い・普通・遅い）。
   **年度はどの画面も西暦だけ（「2026年度」）**。和暦は併記しない（ユーザーの判断で統一した）。
   生徒ページ・講師ページとも**「私立」「公立」のタブ**で切りかえる（生徒は最後に開いたタブを localStorage で覚える）。
   - **公立（愛知県公立高校入試）**: **受ける公立高校は2校まで登録する**（kakomon_public_schools。KAKOMON_PUBLIC_MAX_SCHOOLS。
     選択肢は志望校マスターの「公立」＋手入力。私立と同じく登録するまで進み具合は出さない。
     尾張学区の普通科68校は db/seeds/seed_target_schools_public_owari.sql で、region=owari1a/1b/2a/2b（群・グループ）。
     **1・2群共通校は1校として登録し region=owari12a/12b**、プルダウンでは SCHOOL_REGION_ALSO で1群・2群の両方の見出しに出す。
     学科の分かれる惟信・美和は「惟信高等学校（未来探究）」のように別の学校として登録。
     専門学科18は db/seeds/seed_target_schools_public_owari_senmon.sql（region=owarisp「尾張学区 専門学科」。
     普通科もある学校の学科は「旭丘高等学校（美術科）」、学校まるごと専門学科は学校名だけ）。ただし学力検査は県内共通なので
     **記録は高校にひもづけない**（ユーザーの判断「A」＝同じ問題を高校ごとに二重に書かせない。高校はいつでも外せる）。
     1回ぶん = 年度・問題（A/B）・科目・周目・
     点数（**各教科22点満点**＝KAKOMON_PUBLIC_MAX。得点率は表示時に計算し列は持たない）・できた／できなかった。
     **2022年度まではAグループ・Bグループの2回**だったので、その年度だけ A/B を選ばせる（KAKOMON_PUBLIC_AB_LAST_YEAR。
     2023年度からは exam_group=''。NULL にしないのは UNIQUE を効かせるため）。進み具合も私立とは別に持つ（kakomon_public_pace）。
     進捗表は 年度（グループ）× 5科目 ＋ 周目ごとの5科合計（そろっていない周は「（2科）」のように添える）。
     講師の一覧（?kind=public）は 記録の回数・平均点（22点満点）・科目ごとの平均点（国〜社）。
     API は save_kakomon.php の public_pace / public_save_log / public_delete_log。
     公立のテーブルが無い環境では公立タブだけ「準備中」（kakomon_public_ready()）。
   - 生徒 **/kakomon.php**: 全体の進み具合（**購入した過去問を1校以上登録すると出る**。押すと即保存。
     同じものを押し直しても日付は更新＝「この日の時点で普通」）・
     購入した過去問（高校）の登録（**3校まで**＝KAKOMON_MAX_SCHOOLS。生徒が受けられる私立は最大3校。
     3校そろうと「＋ 高校を追加」を隠す）・1回ぶんの記録（高校／年度／科目／何周目／得点＝点数(得点と満点)か得点率(%)／
     できたところ／できなかったところ）・高校ごとの進捗表（年度×科目に ①72% のように周目と得点率）と記録の一覧（なおす・けす）。
     入口はマイページのリンクカードで、**中3（grade が js3/中3）か、もう私立の高校を登録した・公立の記録がある生徒だけ**に出す
     （テーブルが無い環境では出さない）。保存は api/save_kakomon.php（action で分岐、成功すると state を丸ごと返す）。
   - 講師 **/kakomon_teacher.php**: 一覧＝担当教室の生徒全体（中3か、何か入力のある生徒。テスト生は ?showtest=1）。
     進み具合の人数・購入した過去問（校名と回数）・記録の回数・平均得点率・最高周目・最後に記録した日。列見出しで並べ替え。
     個人＝?student_id=（私立は高校ごと、公立は1枚の進捗表＋1回ずつの記録の表。印刷可）。
     **私立の記録の表には「解答用紙 □回収」のチェック欄**（講師だけ。押すとすぐ保存＝api/kakomon_collect.php、
     列は kakomon_logs.sheet_collected_at / _by＝db/migrations/migrate_kakomon_sheet_collected.sql。
     流す前はチェック欄が出ないだけ＝kakomon_collect_ready()）。解答用紙は回収して、まちがえた問題は講師が把握し
     類題・別解を渡す運用（2026-11 ユーザーの判断。生徒に問題ごとの復習を入力させる案はモチベの低い生徒が続かないので取らなかった）。
     生徒の画面には出さない。チェックしても updated_at は動かさない。
     teacher.php のヘッダー「過去問の進捗」と、中3の生徒詳細からリンク。
   - **高校は志望校マスター target_schools（私立・有効）から選ぶ**＝講師の一覧で同じ学校が同じ名前で並ぶ。
     リストに無い学校だけ手入力（school_name に入り target_school_id は NULL）。手入力でもマスターと同名なら
     マスターの学校として登録する。表示名はマスター優先（改名に追従）。**私立校が足りなければ admin.php の志望校タブで足す**。
     **プルダウンは地区ごとに見出しで区切る**（target_schools.region＝nagoya/owari/mikawa、ラベルは SCHOOL_REGIONS。
     列は db/migrations/migrate_target_school_region.sql、愛知の私立56校は db/seeds/seed_target_schools_private_aichi.sql
     ＝何度流しても増えず、「高校」「高等学校」の書き方違いは同じ学校として地区を付ける。略称の二重登録は判定できない）。
     ⚠ admin.php の志望校タブには地区の入力欄が無い＝**画面から足した学校は地区なし（プルダウンの最後の「その他」）**。
     region 列が無い環境では区切らずに並べる。
   - 同じ「高校×年度×科目×周目」は1行だけ（UNIQUE uq_kl_attempt。二重に送ると 409 duplicate_log）。
     画面は 年度・科目を選ぶと**まだ記録の無い一番若い周目を自動で選び**、前の周の「できなかったところ」を出す。
     記録が1件でもある高校は外せない（school_has_logs）。得点率は整数％で持ち、点数で入れたときはサーバーが計算する。
   - **数学だけ「計算問題だけの正答率(%)」を書ける**（私立・公立とも。任意の欄＝空なら NULL）。列は両方の表の
     `calc_rate`（db/migrations/migrate_kakomon_calc.sql。migrate_kakomon.sql / migrate_kakomon_public.sql の CREATE にも
     入れてある＝新しく表を作る環境では流さない）。どの科目に出すかは KAKOMON_CALC_SUBJECT、列の有無は
     kakomon_calc_ready()。**列が無いうちは欄を出さず、保存のSQLにも書かない**（PHPだけ先に上げても落ちない）。
     数学以外の科目で送られた値はサーバーが捨てる。空欄は送らない＝「なおす」で消すと NULL に戻る。
     表示は 生徒＝進捗表のマス（得点の下に小さく「計算80%」）・くわしい記録のバッジ・前の周の案内・見出しの平均、
     講師＝一覧の「数学の計算」（公立は「計算」）列＝書いた回だけの平均・個人の進捗表のマス・1回ずつの記録の得点欄。
     公立の5科合計には混ぜない。
   - **全体の進捗(%)（私立）＝解いた科目数 ÷（登録した高校の数 × 受ける科目の数 × 5年分 × 3周）**（2026-12 ユーザーの定義）。切り捨て。
     「解いた科目」は 高校×年度×科目×周目 の記録1つで1＝**周目ごとに数える**。数えるのは3周目まで（4周目は数えない）。
     1つの高校×科目で数えるのは 5年×3周＝15 まで（6年度解いても100%を超えない）。KAKOMON_TARGET_YEARS / KAKOMON_TARGET_LAPS。
     **計算は kakomon_progress() の1本だけ**（kakomon_state の `progress` に入る＝生徒ページ・保存APIの返り値・講師の個人ページ。
     講師の一覧は高校×科目ごとの記録数を集めて同じ関数に渡す）。テストの偽物 progressOf() も同じ約束。
     表示は 生徒＝私立タブのいちばん上のカード（高校を登録すると出る。2校以上なら高校ごとの内わけも）、
     講師＝一覧の「全体の進捗」列（私立タブだけ。**学年の列をやめてその位置に出す**＝生徒名のすぐ右。
     公立タブは学年のまま。並べ替え可。3科の生徒には「3科（推薦）」の印）・個人ページの「全体」と高校ごとの見出し。
     **受ける科目は生徒ごと**: 5科（既定）／3科（推薦＝国数英。理科・社会の記録は数えない）。KAKOMON_SUBJECT_PLANS。
     **切りかえるのは講師だけ**（個人ページ「全体」のボタン → api/kakomon_subject_plan.php。生徒は見るだけ）。
     表は kakomon_subject_plan（db/migrations/migrate_kakomon_subject_plan.sql。行が無い生徒は5科）。
     流す前は全員5科で数え、講師の個人ページに「実行すると使えます」と出るだけ（kakomon_subject_plan_ready()）。
     公立には進捗(%)は無い（高校にひもづかない記録なので、この式が当てはまらない）。
   - 年度の選択肢は「4月になったらその年」から6年度ぶん（KAKOMON_YEAR_SPAN。それより古い記録をなおすときはその年度を選択肢に足す。kakomon_year_max()。入試は1〜2月なので、1月はまだ前の年が最新）。
   - ⚠ **XPは付けない。answer_logs / study_sessions にも書かない**（自己申告。自習の記録と同じ考え方）。
     記録リセット（reset_student_records.php）の対象にも入れていない。生徒の完全削除では CASCADE で消える。
   - ⚠ kakomon.php は**画面をすべてJSで組み立て、PHPからは #kk-boot のJSON 1つだけ**を渡す。
     tests/kakomon.spec.js がファイル後半のHTMLをそのまま読み、JSONを差し替えて動かす（保存APIは同じ約束の偽物）。
     **後半のHTMLに PHP の式を足すとテストが読めなくなる**ので、出したい値は $boot に足すこと。
     API の応答・検証を変えたら、テストの偽物（makeFake）も合わせる。
   - 未適用でも落ちない: kakomon_ready() が false なら生徒は「準備中」、講師は「migrate_kakomon.sql を実行して」、
     API は schema_not_ready(503)、マイページは入口を出さない。
5l. **公式LINEから生徒へ過去問の記録の催促（週1回・自動）**: 送るのは**生徒だけ**（保護者には送らない。2026-12 ユーザーの判断）。
   LINE Messaging API の push。表は db/migrations/migrate_line_link.sql（line_links / line_link_codes / line_push_logs。
   schema_full.sql には無い）。共通部分は api/line_common.php（文面 LINE_KAKOMON_TEXT もここ）。
   config.php に `line_channel_secret` / `line_channel_access_token` / `line_basic_id`（@から）を書く。
   **表と config がそろうまで過去問ページに欄を出さない**（line_enabled()）。
   - 連携: 生徒が /kakomon.php の「LINEでおしらせを受けとる」で①友だち追加 ②連携コード（6桁・30分・1回かぎり）を出す →
     「LINEを開いて送る」で公式LINEに「連携コード 123456」を送る → api/line_webhook.php（署名を確かめる）が userId を
     line_links に入れて返信する。③「連携できたか確かめる」。生徒API は api/line_link.php（status / issue / unlink）。
     **webhook はコードだけのメッセージにしか反応しない**＝塾の1対1のチャットはこれまでどおり管理画面で続けられる。
     ブロック（unfollow）されたらひもづけを消す。
   - 送信: api/run_line_kakomon_reminder.php を Heteml の cron で週1回（トークンは run_deactivation.php と同じ）。
     相手は LINE連携ずみ・在籍中・中3（kakomon_is_js3）の全員。6日以内に送れた生徒は飛ばす（cron が2回動いても1通）。
     429（月の通数の上限）が返ったらそこで止める。送った結果は line_push_logs。
   - ⚠ **push は1人1通ずつ月の通数を使う**（無料プランは月200通で、塾の一斉配信と同じ枠）。webhook の返信は数えない。
     LINE から送ったメッセージは、塾の管理画面のチャット履歴には出ない（生徒のトーク画面には出る）。
   回帰テストは tests/kakomon.spec.js の「LINE:」2本（偽の api/line_link.php で受ける）。
6. **実機で1周**: ログイン→解く→answer_logs→マイページ反映まで確認
7. 平方根が1周通っていれば「計算どぅする？」
   (math_es_keisan_dousuru、13カテゴリのIDをquestion_keyに)も横展開

## 検証済み事項

db/schema_full.sql は MariaDB 10.11 で実行検証済み: 16テーブル作成、
FK整合、7教室+カタログ5行のシード、実データINSERT一式、
種類別正答率の GROUP BY 集計、確認テストの一発合格率・追試数集計まで動作確認済み。

## 種類別集計の基本クエリ（マイページ用）

```sql
SELECT COALESCE(qc.label, al.question_key) AS label,
       COUNT(*) AS solved, SUM(al.is_correct) AS correct,
       ROUND(100*SUM(al.is_correct)/COUNT(*),1) AS rate
FROM answer_logs al
LEFT JOIN question_catalog qc
  ON qc.unit_key = al.unit_key AND qc.question_key = al.question_key
WHERE al.student_id = ? AND al.unit_key = ?
GROUP BY al.question_key;
```

## デザイン仕様（マイページ・管理画面 共通）

実装済みの `mypage.php` が生徒マイページの確定デザイン
（元になった mypage_mock.html は削除済み。見た目を変える時は mypage.php を直接編集する）。

コンセプト: 塾の「丸つけ」文化。方眼ノートの紙面 + 朱色の採点ペン + 花丸。
管理画面然とさせない「がんばりの記録帳」。

デザイントークン（CSS変数として定義済み）:
- 紙 #FBFAF6 / 方眼 #ECE9E0 / 墨 #33312B / 薄墨 #8B877C
- 朱色 #C73E2E（丸つけ・アクセント。ロゴの実色と合わせて微調整可）
- 藍 #2C5F8A（リンク・講師画面の基調色）/ 金 #C9A227（XP・レベル）
- フォント: 見出し = Zen Maru Gothic（丸ゴ）/ 本文 = Zen Kaku Gothic New
  **本番はHetemlに自前ホスティング+サブセット必須**
  （mypage.php / teacher.php / admin.php / password.php は現状CDN参照のままなので本番運用までに差し替える）
- ロゴ: `https://chukyokobetsu.com/manage/wp-content/themes/chukyo/images/common/logo_chukyo.png`
  （本サイト共通ロゴ。同一ドメインなので相対パス化してもよい）

デザインルール:
- 正答率90%以上のバーには「◎」の丸つけマークを付ける
- 60%未満は橙 #D89A45（「がんばりどころ」。赤で責めない）
- 保護者と一緒に見る前提: 誤解答の詳細・端末情報はマイページに出さない
- 講師画面も同じトークンで作るが、基調を朱→藍に反転し、
  情報密度を上げてよい（テーブル可）。世界観は共通、役割で色が変わる

## 注意（Heteml固有）

- Heteml はリモートMySQL接続不可 → ローカル開発はMySQLミラーで
- **日本語の「読み」にUNIQUEを張る列は `COLLATE utf8mb4_bin` にする**。既定の
  `utf8mb4_unicode_ci` は主レベルの重みだけで比較する＝**濁点・半濁点・小書きの差を無視**し、
  「ニシ＝ニジ」「キケン＝キゲン」「規制(キセイ)＝犠牲(ギセイ)」が同じ文字列になる。
  vocab_words.yomi でこれを踏み、seed投入が #1062（44組が衝突）で止まった。
  検索窓のLIKEだけは `列 COLLATE utf8mb4_unicode_ci LIKE ?` と寄せると
  かな・濁点の揺れを吸収できる（UNIQUE制約は列の照合順序のままなので厳密）
- HetemlのMySQL/PHPはUTC → `api/db.php` で `date_default_timezone_set('Asia/Tokyo')` と
  接続時 `SET time_zone = '+09:00'` を必ず通す（NOW()/CURDATE()が9時間ずれるため）
- **`SHOW COLUMNS ... LIKE ?` のようにSHOW文へプレースホルダを渡さない**。`api/db.php` は
  `PDO::ATTR_EMULATE_PREPARES => false`（ネイティブのプリペアド）なので環境によっては例外になる。
  列の有無は `SELECT 列 FROM 表 LIMIT 0`（実際に読んでみる）で判定する＝helpers.php の
  `table_has_column()`。本番で踏んだ（列はあるのに「無い」と誤判定した）
- .html はPHPを実行しない → ヘッダーはJS注入方式（divp-header.js）
- キャッシュは ?v= ではなく .htaccess の ETag 固定URL方式
  （assets/.htaccess = js/css、learning/.htaccess = 学習ツールの .html。後者が無いと
  iPhone の Safari が古いHTMLを数時間使い続け、上書きした修正が生徒に届かない）
- フォントはCDN不可、自前ホスティング必須
- `config.php`（DB接続情報）は第一候補として公開ルート直下（`learning/`と同階層）
  に配置する。`api/db.php` の `config_path()` が自動でそちらを優先的に見に行く。
  置けない場合のみ `api/config.php` に置く（`api/.htaccess` で直アクセス拒否済み）
- 公開ルート直下の [.htaccess](.htaccess) は保守会社管理の本番ファイル（WordPress /
  Wordfence WAF / SiteGuard 設定込み）を丸ごと反映済み。末尾の
  `BEGIN/END chukyo-learning config.php protection` が今回追加した分。
  本番へは既存ファイルを日付付きでバックアップ（保守会社の慣習: `.htaccess_20220707`
  のような命名）してから、このファイルで上書きアップロードする。
  **WordPressの`BEGIN/END WordPress`ブロックはWP側で自動再生成されるため、
  以後もし本番側でその区間が変わっていたら、この git 側のファイルも同期し直すこと**
  （`api/.htaccess` はapi/が新規フォルダで衝突しないため通常通りアップロード可）

## 生徒コード採番ルール（確定）

6桁の数字のみ: **[入塾年度下2桁][全教室通し連番4桁]**（例: 2026年度38人目 → 260038）
- register_student.php が自動採番する（同年度の最大連番+1。同時登録の重複はDBのUNIQUE制約とリトライで担保）
- 教室番号・学年はコードに入れない（転籍・進級で変わる情報のため）。教室はDBの所属欄が正
- コードは卒塾まで不変。数字のみなのでテンキー入力で完結（PIN 4桁も数字）

**保護者ログインID（確定）**: `g` + 代表のお子さま（登録時に最初に指定した生徒）の生徒コード（例 260038 → `g260038`）。
register_guardian.php が student_codes[0] から自動生成。兄弟は guardian_students で複数ひもづけ（IDは1つ）。
**パスワードは持たず、ひもづくお子さまの生徒PIN(4桁)でログインする**（兄弟がいれば誰のPINでも可。
生徒ログインと同じPINで、専用パスワードは無い）。同じ代表の子で二重登録すると login_id 衝突で409（＝その家庭は登録済み）。
保護者テーブルは別なので生徒コードと文字列衝突しない（`g`接頭辞で数字の生徒コードとも明確に区別）。
