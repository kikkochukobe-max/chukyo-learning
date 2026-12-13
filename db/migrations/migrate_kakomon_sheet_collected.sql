-- ============================================================
-- 私立高校 過去問の記録: 「解答用紙を回収したか」のチェック欄
-- Heteml(MySQL)。phpMyAdmin でDBを選び「SQL」にこの中身を貼って「実行」。1回だけ流す。
--
-- 講師が /kakomon_teacher.php?student_id= の記録の表でチェックを付ける（講師だけ。生徒の画面には出さない）。
-- 解答用紙（コピー）を回収して、まちがえた問題は講師側で把握する運用のため。
--  ・sheet_collected_at = 回収のチェックを付けた日時（NULL = 未回収）
--  ・sheet_collected_by = チェックを付けた講師（teachers.teacher_id）
-- ※MySQL は ALTER の "IF NOT EXISTS" を受け付けない。2回流すと #1060（列が重複）で止まるだけで壊れはしない。
-- ※流す前に PHP だけ上がっても壊れない（チェック欄が出ないだけ。kakomon_collect_ready()）。
-- ============================================================

ALTER TABLE kakomon_logs
  ADD COLUMN sheet_collected_at DATETIME     DEFAULT NULL AFTER bad_text,
  ADD COLUMN sheet_collected_by INT UNSIGNED DEFAULT NULL AFTER sheet_collected_at;
