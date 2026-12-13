-- ------------------------------------------------------------
-- データ活用マスター（数学・中1 / unit_key = math_js1_data_katsuyou）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この6行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（dosuu 等）のままになる）。
--
-- question_key は math_js1_data_katsuyou.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js1_data_katsuyou', 'dosuu',     '度数分布表',                 1),
  ('math_js1_data_katsuyou', 'hist',      'ヒストグラムと度数折れ線',   1),
  ('math_js1_data_katsuyou', 'soutai',    '相対度数',                   1),
  ('math_js1_data_katsuyou', 'ruiseki',   '累積度数と累積相対度数',     1),
  ('math_js1_data_katsuyou', 'daihyou',   '代表値と範囲',               1),
  ('math_js1_data_katsuyou', 'kakuritsu', 'データにもとづく確率',       1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
