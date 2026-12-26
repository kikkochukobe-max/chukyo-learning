-- ------------------------------------------------------------
-- 親族の呼び名マスター（国語・小5〜中学 / unit_key = japanese_esjs_shinzoku）
-- question_catalog への追加シードだけを行う増分スクリプト。
-- 講師・保護者画面の単元カルテを日本語で出すために、この7行を phpMyAdmin で実行する。
-- （未登録だとカルテのラベルが question_key の生値（ローマ字）のままになる）
--
-- question_key は japanese_esjs_shinzoku.html の MODES のキーと一致。
-- 「ミックス」で解いた問題も、出た問題の種類の question_key で記録される。
--
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。base_xp=1 で統一（CLAUDE.md 方針）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('japanese_esjs_shinzoku', 'kakeizu', '家系図を見て呼び名を答える',     1),
  ('japanese_esjs_shinzoku', 'sagasu',  '呼び名の人を家系図からさがす',   1),
  ('japanese_esjs_shinzoku', 'tadoru',  'ことばで関係をたどる',           1),
  ('japanese_esjs_shinzoku', 'gyaku',   '相手から見た呼び名',             1),
  ('japanese_esjs_shinzoku', 'oji',     '伯父と叔父の使い分け',           1),
  ('japanese_esjs_shinzoku', 'kanji',   '親族の漢字の読み書き',           1),
  ('japanese_esjs_shinzoku', 'kotoba',  '人に話すときの言い方（敬語）',   1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
