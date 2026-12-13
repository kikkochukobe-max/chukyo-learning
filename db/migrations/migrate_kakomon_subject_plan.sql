-- ============================================================
-- 私立高校 過去問の記録: 受ける科目（5科／3科＝推薦）
-- Heteml(MySQL)。phpMyAdmin でDBを選び「SQL」にこの中身を貼って「実行」。
--
-- 全体の進捗(%) = 解いた科目数 ÷（登録した高校の数 × 受ける科目の数 × 5年分 × 3周）の「受ける科目の数」を
-- 生徒ごとに変えるための表。推薦の生徒は国数英の3科で数える。
-- 講師が /kakomon_teacher.php?student_id= の「全体」で切りかえる（生徒は変えられない。見るだけ）。
--  ・subject_plan: five=5科（国数英理社） / three=3科（国数英。推薦）
--  ・行が無い生徒は 5科（api/kakomon_common.php の KAKOMON_SUBJECT_PLAN_DEFAULT）
--  ・updated_by: 切りかえた講師（teachers.teacher_id）
-- ※何度流してもよい（CREATE TABLE IF NOT EXISTS。できている表は飛ばす）。
-- ※流す前に PHP だけ上がっても壊れない（全員 5科 で数え、講師画面の切りかえが出ないだけ。
--   kakomon_subject_plan_ready()）。
-- ============================================================

CREATE TABLE IF NOT EXISTS kakomon_subject_plan (
  student_id   INT UNSIGNED NOT NULL,
  subject_plan VARCHAR(8)   NOT NULL,                    -- five=5科 / three=3科（推薦）
  updated_by   INT UNSIGNED DEFAULT NULL,                -- 切りかえた講師
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id),
  CONSTRAINT fk_ksp_student FOREIGN KEY (student_id) REFERENCES students (student_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
