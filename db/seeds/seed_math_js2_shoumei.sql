-- ------------------------------------------------------------
-- 証明マスター（数学・中2 / unit_key = math_js2_shoumei）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この7行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（goudou 等）のままになる）。
--
-- question_key は math_js2_shoumei.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js2_shoumei', 'goudou',    '三角形の合同条件',         1),
  ('math_js2_shoumei', 'kakikata',  '証明の書き方',             1),
  ('math_js2_shoumei', 'nitouhen',  '二等辺三角形',             1),
  ('math_js2_shoumei', 'chokkaku',  '直角三角形の合同',         1),
  ('math_js2_shoumei', 'heikou4',   '平行四辺形',               1),
  ('math_js2_shoumei', 'tokubetsu', '長方形・ひし形・正方形',   1),
  ('math_js2_shoumei', 'menseki',   '平行線と面積',             1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
