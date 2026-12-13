-- ------------------------------------------------------------
-- 角度マスター（数学・中2 / unit_key = math_js2_kakudo）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この6行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（heikou 等）のままになる）。
--
-- question_key は math_js2_kakudo.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js2_kakudo', 'heikou',   '平行線と角',                     1),
  ('math_js2_kakudo', 'oresen',   '平行線と折れ線',                 1),
  ('math_js2_kakudo', 'sankaku',  '三角形の内角と外角',             1),
  ('math_js2_kakudo', 'takakkei', '多角形の内角と外角',             1),
  ('math_js2_kakudo', 'nitouhen', '二等辺三角形・平行四辺形の角',   1),
  ('math_js2_kakudo', 'oyou',     'いろいろな図形の角（チャレンジ）', 1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
