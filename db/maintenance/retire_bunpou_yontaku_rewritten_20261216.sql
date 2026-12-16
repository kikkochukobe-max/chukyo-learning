-- ============================================================
-- 現代文 文法四択問題（japanese_js_bunpou_yontaku）の問題データ更新（2026-12-16）で
-- 書きかわった7問の、解き直し(pending)の片づけ
--   実行: phpMyAdmin の「SQL」タブに ①→② の順で貼って実行
--         （本番へは配信しない。db/ はソース管理のみ）
--   ⚠ learning/japanese/japanese_js_bunpou_yontaku.html を本番へ上げたあとに実行すること
--     （先に流すと、古いツールがまた同じ qid の pending を作る）
--
-- なぜ必要か
--   このツールの qid は「単元＋問題文＋対象の文＋正解の選択肢」のハッシュ（CLAUDE.md 2e2）。
--   原本2本（単元別・総合問題編）の更新で、下の7問は問題文・対象の文・正解の文言が変わったため
--   qid も変わった。古い qid の pending はツールが引けない＝
--   **何回解き直しても減らない数字**としてマイページに残り続ける。これを畳む。
--
--     21g4vggmpzw  u11 「暖かければ」はどの文の成分か（→「暖かい」述語 に差しかえ）
--     20hcu1db9gm  u11 「早ければ」はどの文の成分か（→「早い」修飾語 に差しかえ）
--     1zup5129axf  u11 「早い」を活用させて（対象の文を差しかえ）
--     2kzhmn9s2c   u11 形容動詞はどれか（正解「ソフトだ」→「健康だ」）
--     23yrto35qc8  u1  いくつの文からできているか（文章を差しかえ）
--     guim82897j   u1  いくつの段落からできているか（文章を差しかえ）
--     12dlkh6bvvz  u2  文章問題「星空」の述語（傍線番号 ③→②）
--
--   ほかの問題（選択肢を4つ→2つにした44問・解説の書きかえ）は qid が変わらないので、
--   pending はそのまま解き直せる。
--   ⚠ 学習記録(answer_logs)は一切さわらない。
--   ⚠ DELETE ではなく status を mastered に倒す（retire_math_js1_zettaichi.sql と同じ。wrong_count を残すため）。
--   ⚠ qid は値の文字列だけで照合する（MySQL の JSON 型は {"qid": "…"} とコロンのあとに空白を入れて返すため）。
-- ============================================================


-- ------------------------------------------------------------
-- ① まず何件あるか見る（ここで0なら②は流さなくてよい）
-- ------------------------------------------------------------
SELECT COUNT(*)                      AS 畳むpending,
       COUNT(DISTINCT rq.student_id) AS 生徒数
FROM retry_queue rq
WHERE rq.status = 'pending'
  AND rq.unit_key = 'japanese_js_bunpou_yontaku'
  AND (   rq.question_params LIKE '%"21g4vggmpzw"%'
       OR rq.question_params LIKE '%"20hcu1db9gm"%'
       OR rq.question_params LIKE '%"1zup5129axf"%'
       OR rq.question_params LIKE '%"2kzhmn9s2c"%'
       OR rq.question_params LIKE '%"23yrto35qc8"%'
       OR rq.question_params LIKE '%"guim82897j"%'
       OR rq.question_params LIKE '%"12dlkh6bvvz"%');


-- ------------------------------------------------------------
-- ② 実行（pending を mastered に畳む）
-- ------------------------------------------------------------
UPDATE retry_queue
   SET status = 'mastered'
 WHERE status = 'pending'
   AND unit_key = 'japanese_js_bunpou_yontaku'
   AND (   question_params LIKE '%"21g4vggmpzw"%'
        OR question_params LIKE '%"20hcu1db9gm"%'
        OR question_params LIKE '%"1zup5129axf"%'
        OR question_params LIKE '%"2kzhmn9s2c"%'
        OR question_params LIKE '%"23yrto35qc8"%'
        OR question_params LIKE '%"guim82897j"%'
        OR question_params LIKE '%"12dlkh6bvvz"%');
