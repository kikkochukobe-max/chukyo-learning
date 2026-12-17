-- ============================================================
-- 塾の公式LINEから生徒へのおしらせ（過去問の記録の催促。週1回）
-- Heteml(MySQL)。phpMyAdmin でDBを選び「SQL」にこの中身を貼って「実行」。
--
--  ・line_links      : 生徒 ↔ LINE の userId のひもづけ（1生徒1行）。
--                      生徒が /kakomon.php で出した連携コードを公式LINEに送ると、
--                      api/line_webhook.php がこの表に入れる。ブロックされたら行を消す。
--  ・line_link_codes : 連携コード（6桁・30分で切れる・1回かぎり）
--  ・line_push_logs  : 送ったおしらせの記録（同じ週に二重に送らないため＋送れなかった理由を残す）
--  ・line_link_fails : 連携コードのまちがい（LINE の userId ごと。総当たりを止めるため。1日たったら消す）
--                      ⚠ 2026-12 に足した表。前の版を流し済みの環境も、このファイルをもう一度流せば足りる
--                      （無いあいだも連携は動くが、まちがいの回数を数えない＝総当たりを止められない）
-- ※何度流してもよい（CREATE TABLE IF NOT EXISTS。できている表は飛ばす）。
-- ※流す前に PHP だけ上がっても壊れない（過去問ページに連携の欄が出ないだけ。line_ready()）。
-- ============================================================

CREATE TABLE IF NOT EXISTS line_links (
  student_id   INT UNSIGNED NOT NULL,
  line_user_id VARCHAR(64)  NOT NULL,                    -- LINE の userId（U + 32桁の16進）
  linked_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id),
  KEY idx_ll_user (line_user_id),
  CONSTRAINT fk_ll_student FOREIGN KEY (student_id) REFERENCES students (student_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS line_link_codes (
  code       CHAR(6)      NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  expires_at DATETIME     NOT NULL,
  PRIMARY KEY (code),
  KEY idx_llc_student (student_id),
  CONSTRAINT fk_llc_student FOREIGN KEY (student_id) REFERENCES students (student_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS line_push_logs (
  push_id    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  kind       VARCHAR(32)  NOT NULL,                      -- kakomon_weekly = 過去問の記録の催促
  ok         TINYINT(1)   NOT NULL,
  error      VARCHAR(255) DEFAULT NULL,                  -- 送れなかったときの LINE の応答
  sent_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (push_id),
  KEY idx_lpl_student_kind (student_id, kind, sent_at),
  CONSTRAINT fk_lpl_student FOREIGN KEY (student_id) REFERENCES students (student_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS line_link_fails (
  fail_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  line_user_id VARCHAR(64)  NOT NULL,                    -- まちがったコードを送ってきた LINE の userId
  failed_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (fail_id),
  KEY idx_llf_user (line_user_id, failed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
