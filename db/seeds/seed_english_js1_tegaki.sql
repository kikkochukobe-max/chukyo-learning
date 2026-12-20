-- ------------------------------------------------------------
-- 手書き英単語 中1〜中3（英語・中1〜中3 / unit_key = english_js1_tegaki）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- 講師・保護者画面のラベル表示のために phpMyAdmin で実行する（何度流しても増えない）。
-- 2026-12-21 に中2（write2）・中3（write3）を足した＝足す前に流した環境も、もう一度流す。
-- （未登録でも save_answer.php が既定XPを付与するのでXP自体は動くが、
--  　ラベルが question_key の生値 write のままになるため必ず登録しておく）
--
-- question_key は english_js1_tegaki.html の safeDivpAnswer() が渡す値と一致：
--   write  … 中1 日本語を見て英単語を手書き（1文字ずつ読みとって採点）
--   write2 … 中2（同じ）
--   write3 … 中3（同じ）
-- 当面は難易度を分けず base_xp=1 で統一（CLAUDE.md 方針）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('english_js1_tegaki', 'write',  '手書きで英単語 中1（日本語→英語）', 1),
  ('english_js1_tegaki', 'write2', '手書きで英単語 中2（日本語→英語）', 1),
  ('english_js1_tegaki', 'write3', '手書きで英単語 中3（日本語→英語）', 1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
