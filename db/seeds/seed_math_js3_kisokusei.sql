-- ------------------------------------------------------------
-- 規則性マスター（数学・高校入試 / unit_key = math_js3_kisokusei）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この6行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（kazu 等）のままになる）。
--
-- question_key は math_js3_kisokusei.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js3_kisokusei', 'kazu',    '数の並び',             1),
  ('math_js3_kisokusei', 'zukei',   '図形の並び',           1),
  ('math_js3_kisokusei', 'shiki',   'n番目を式で表す',      1),
  ('math_js3_kisokusei', 'hyou',    '数の表・カレンダー',   1),
  ('math_js3_kisokusei', 'nijou',   '2乗の規則',            1),
  ('math_js3_kisokusei', 'nyuushi', '入試問題に挑戦',       1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
