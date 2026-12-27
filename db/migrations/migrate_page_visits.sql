-- ============================================================
-- ツールを開いた記録（アクセスカウンター）。ログインしていない人の分も残す
-- Heteml(MySQL)。phpMyAdmin でDBを選び「SQL」にこの中身を貼って「実行」。
--
-- 学習記録を付けないツール（いまは親族の呼び名マスターだけ）が、開いたときに api/log_visit.php を1回呼ぶ。
-- 講師の利用状況レポート（report.php の④）で「のべ回数・ログインした生徒」を見る。
--  ・actor_type: guest（ログインしていない）/ student / teacher / guardian
--  ・actor_id  : ログインしていればその人のID（guest は NULL）。種類ごとに表が違うので外部キーは張らない（login_logs と同じ）
--  ・device_id : 端末のクッキー（divp_device）を**もう持っている**ときだけ入る。持っていない人に新しく発行はしない
--  ・同じ端末（クッキーが無ければ同じ IP＋ブラウザ）で10分以内に開き直した分は1回として数える（api/log_visit.php が判定）
-- 解答・学習時間・XP・解き直しとは関係ない（answer_logs / study_sessions には書かない）。
-- ※何度流してもよい（CREATE TABLE IF NOT EXISTS。できている表は飛ばす）。
-- ※流す前に PHP・ツールだけ上がっても壊れない（記録されないだけ。report.php の④に案内が出る）。
-- ============================================================

CREATE TABLE IF NOT EXISTS page_visits (
  visit_id    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  unit_key    VARCHAR(64)  NOT NULL,
  actor_type  VARCHAR(10)  NOT NULL DEFAULT 'guest',     -- guest / student / teacher / guardian
  actor_id    INT UNSIGNED DEFAULT NULL,
  device_id   CHAR(36)     DEFAULT NULL,
  ip          VARCHAR(45)  DEFAULT NULL,
  user_agent  VARCHAR(255) DEFAULT NULL,
  visited_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (visit_id),
  KEY idx_pv_unit_time (unit_key, visited_at),
  KEY idx_pv_actor (actor_type, actor_id),
  CONSTRAINT fk_pv_device FOREIGN KEY (device_id) REFERENCES devices (device_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
