-- ------------------------------------------------------------
-- 確率マスター（数学・中2 / unit_key = math_js2_kakuritsu）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この6行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（kihon 等）のままになる）。
--
-- question_key は math_js2_kakuritsu.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js2_kakuritsu', 'kihon',    '確率の求め方',                 1),
  ('math_js2_kakuritsu', 'jukeizu',  '樹形図と場合の数',             1),
  ('math_js2_kakuritsu', 'saikoro',  '2つのさいころ',                1),
  ('math_js2_kakuritsu', 'toridasu', '玉・カード・くじを取り出す',   1),
  ('math_js2_kakuritsu', 'okoranai', '起こらない確率・少なくとも',   1),
  ('math_js2_kakuritsu', 'riyou',    '確率の利用',                   1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
