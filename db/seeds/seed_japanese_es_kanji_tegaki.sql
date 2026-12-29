-- ------------------------------------------------------------
-- 書き順マスター（国語 / unit_key = japanese_es_kanji_tegaki）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- 講師・保護者画面のラベル表示のために phpMyAdmin で実行する（何度流しても増えない）。
-- question_key は japanese_es_kanji_tegaki.html が渡す値と一致：
--   g1〜g6 … その漢字を習う学年（「漢字をえらんでチャレンジ」で出た字も、習う学年に数える）
-- 当面は難易度を分けず base_xp=1 で統一（CLAUDE.md 方針）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('japanese_es_kanji_tegaki', 'g1', '小1の漢字を手書き', 1),
  ('japanese_es_kanji_tegaki', 'g2', '小2の漢字を手書き', 1),
  ('japanese_es_kanji_tegaki', 'g3', '小3の漢字を手書き', 1),
  ('japanese_es_kanji_tegaki', 'g4', '小4の漢字を手書き', 1),
  ('japanese_es_kanji_tegaki', 'g5', '小5の漢字を手書き', 1),
  ('japanese_es_kanji_tegaki', 'g6', '小6の漢字を手書き', 1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
