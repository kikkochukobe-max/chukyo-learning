-- ============================================================
-- 「絶対値 練習道場」（math_js1_zettaichi）を廃止したあとの、解き直しの片づけ
--   実行: phpMyAdmin の「SQL」タブに ①→② の順で貼って実行
--         （本番へは配信しない。db/ はソース管理のみ）
--
-- なぜ必要か
--   2026-12 に絶対値 練習道場（learning/math/math_js1_absolutevalue.html）を廃止し、
--   5種類の問題は正負の数マスター（math_js1_seihunokazu）の「絶対値と数の大小」に移した。
--   ページが無くなるので、練習道場でまちがえてたまっている pending 行は
--   **もう二度と解き直せない**＝マイページの「解き直し」の件数が減らないまま残る。これを畳む。
--
--   ⚠ 学習記録(answer_logs)は一切さわらない。マイページ・講師画面のカルテには
--     「絶対値 練習道場」の解答数・正答率がそのまま残る（api/units.php の台帳に名前を残してある）。
--   ⚠ DELETE ではなく status を mastered に倒す（purge_stale_seed_retries.sql と同じ考え方。
--     「この問題を過去にまちがえた」という履歴＝wrong_count を残すため）。
--   ⚠ 正負の数マスターとは unit_key も question_params の形もちがうので、
--     練習道場の pending をマスター側へ引き継ぐことはできない。
-- ============================================================


-- ------------------------------------------------------------
-- ① まず何件あるか見る（ここで0なら②は流さなくてよい）
-- ------------------------------------------------------------
SELECT COUNT(*)                      AS 畳むpending,
       COUNT(DISTINCT rq.student_id) AS 生徒数,
       MIN(rq.updated_at)            AS いちばん古い,
       MAX(rq.updated_at)            AS いちばん新しい
FROM retry_queue rq
WHERE rq.status = 'pending'
  AND rq.unit_key = 'math_js1_zettaichi';


-- ------------------------------------------------------------
-- ② 実行（pending を mastered に畳む）
-- ------------------------------------------------------------
UPDATE retry_queue
   SET status = 'mastered'
 WHERE status = 'pending'
   AND unit_key = 'math_js1_zettaichi';
