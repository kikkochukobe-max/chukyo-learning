-- ============================================================
-- 過去問の進捗: 講師だけが見られるメモ（生徒1人に1つ。講師どうしで共有）
-- Heteml(MySQL)。phpMyAdmin でDBを選び「SQL」にこの中身を貼って「実行」。
--
-- 講師が /kakomon_teacher.php?student_id= の「講師メモ」に書く。生徒・保護者の画面には出さない。
--  ・memo: 本文（1000字まで。api/kakomon_common.php の KAKOMON_MEMO_MAX）。空にして保存した行は '' で残る
--  ・updated_by: 最後に書いた講師（teachers.teacher_id）
-- ※何度流してもよい（CREATE TABLE IF NOT EXISTS。できている表は飛ばす）。
-- ※流す前に PHP だけ上がっても壊れない（メモ欄の代わりに案内が出るだけ。kakomon_memo_ready()）。
-- ============================================================

CREATE TABLE IF NOT EXISTS kakomon_teacher_memo (
  student_id   INT UNSIGNED  NOT NULL,
  memo         VARCHAR(1000) NOT NULL,
  updated_by   INT UNSIGNED  DEFAULT NULL,               -- 最後に書いた講師
  updated_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id),
  CONSTRAINT fk_ktm_student FOREIGN KEY (student_id) REFERENCES students (student_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
