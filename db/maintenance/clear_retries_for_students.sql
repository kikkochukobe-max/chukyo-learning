-- ============================================================
-- 指定した生徒の「解き直し」(retry_queue の pending) を 0 にする
--   実行: phpMyAdmin の「SQL」タブに ①→②→③ の順で貼って実行
--         （本番へは配信しない。db/ はソース管理のみ）
--
-- なぜ必要か
--   昔のバグ（params の形を変える前の行・復元経路が無かったころの行など）で、
--   何回解き直しても mastered にならない pending が残っている生徒がいる。
--   単元ごとに畳む purge_stale_seed_retries.sql / purge_replayless_retries.sql とちがい、
--   こちらは**生徒を指定してその生徒の pending を全部**畳む。
--
--   ⚠ 学習記録(answer_logs)・XP・学習時間は一切さわらない。消えるのは「解き直しの宿題」だけ。
--   ⚠ DELETE ではなく status を mastered に倒す（wrong_count＝まちがえた履歴を残すため）。
--   ⚠ 生徒は名前で指定する。名前の空白（半角・全角）は無視して比べる。
--     対象を変えるときは ①②③ の IN (...) を3か所とも書きかえること。
--   2026-12: 森琴那・中駄凛嘉 の2人に使用。
-- ============================================================


-- ------------------------------------------------------------
-- ① 対象の生徒を確かめる（ちょうど2行出ること。同姓同名・テスト生が混ざっていないか見る）
-- ------------------------------------------------------------
SELECT s.student_id,
       s.login_id        AS 生徒コード,
       s.student_name    AS 名前,
       c.classroom_name  AS 教室,
       s.grade           AS 学年,
       s.is_active       AS 有効,
       (SELECT COUNT(*) FROM retry_queue rq
         WHERE rq.student_id = s.student_id AND rq.status = 'pending') AS 解き直し件数
FROM students s
JOIN classrooms c ON c.classroom_id = s.classroom_id
WHERE REPLACE(REPLACE(s.student_name, ' ', ''), '　', '') IN ('森琴那', '中駄凛嘉');


-- ------------------------------------------------------------
-- ② 内わけ（どの単元の pending が残っているか。参考）
-- ------------------------------------------------------------
SELECT s.student_name       AS 名前,
       rq.unit_key,
       COUNT(*)             AS pending,
       MIN(rq.updated_at)   AS いちばん古い,
       MAX(rq.updated_at)   AS いちばん新しい
FROM retry_queue rq
JOIN students s ON s.student_id = rq.student_id
WHERE rq.status = 'pending'
  AND REPLACE(REPLACE(s.student_name, ' ', ''), '　', '') IN ('森琴那', '中駄凛嘉')
GROUP BY s.student_name, rq.unit_key
ORDER BY s.student_name, rq.unit_key;


-- ------------------------------------------------------------
-- ③ 実行（pending を mastered に畳む）→ そのあと①をもう一度流して 解き直し件数=0 を確認
-- ------------------------------------------------------------
UPDATE retry_queue rq
JOIN students s ON s.student_id = rq.student_id
   SET rq.status = 'mastered'
 WHERE rq.status = 'pending'
   AND REPLACE(REPLACE(s.student_name, ' ', ''), '　', '') IN ('森琴那', '中駄凛嘉');
