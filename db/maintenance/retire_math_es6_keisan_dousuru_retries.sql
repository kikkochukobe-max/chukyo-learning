-- ============================================================
-- 「計算どぅする？」（math_es6_keisan_dousuru）を解き直しの対象から外したあとの片づけ
--   実行: phpMyAdmin の「SQL」タブに ①→② の順で貼って実行
--         （本番へは配信しない。db/ はソース管理のみ）
--
-- なぜ必要か
--   計算どぅする？は問題を乱数で作るが種を保存しておらず、同じ問題を作り直せない
--   （?retry=1 にも対応していない）。それなのに誤答が retry_queue に pending で入っていたので、
--   2連続正解の機会が来ず、マイページの「解き直し」の件数が永久に減らなかった。
--   2026-12 に api/units.php へ 'retry' => false を付け、save_answer.php が
--   この単元の retry_queue に触らないようにした。これは「すでにたまった分」を畳むSQL。
--
--   ⚠ 先に api/units.php と api/save_answer.php を上げること（逆だと畳んだあとにまた溜まる）。
--   ⚠ 学習記録(answer_logs)は一切さわらない。解答数・正答率・講師画面の誤答一覧と
--     解き直しプリントはそのまま残る。
--   ⚠ DELETE ではなく status を mastered に倒す（retire_math_js1_zettaichi.sql と同じ考え方。
--     wrong_count の履歴を残すため）。
-- ============================================================


-- ------------------------------------------------------------
-- ① まず何件あるか見る（ここで0なら②は流さなくてよい）
-- ------------------------------------------------------------
SELECT COUNT(*)                      AS 畳むpending,
       COUNT(DISTINCT rq.student_id) AS 生徒数
FROM retry_queue rq
WHERE rq.status = 'pending'
  AND rq.unit_key = 'math_es6_keisan_dousuru';


-- ------------------------------------------------------------
-- ② 実行（pending を mastered に畳む）
-- ------------------------------------------------------------
UPDATE retry_queue
   SET status = 'mastered'
 WHERE status = 'pending'
   AND unit_key = 'math_es6_keisan_dousuru';
