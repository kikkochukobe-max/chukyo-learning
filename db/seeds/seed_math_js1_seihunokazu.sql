-- ------------------------------------------------------------
-- 正負の数マスター（数学・中1 / unit_key = math_js1_seihunokazu）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この6行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（hyouji 等）のままになる）。
--
-- question_key は math_js1_seihunokazu.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 正負の数の計算は別ツール（正負の計算マスター = math_js1_seihu）の受け持ち。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js1_seihunokazu', 'hyouji',      '正負の数の表し方', 1),
  ('math_js1_seihunokazu', 'suuchokusen', '数直線',           1),
  ('math_js1_seihunokazu', 'daishou',     '絶対値と数の大小', 1),
  ('math_js1_seihunokazu', 'soinsuu',     '素数と素因数分解', 1),
  ('math_js1_seihunokazu', 'hanni',       '数の範囲と逆数',   1),
  ('math_js1_seihunokazu', 'riyou',       '正負の数の利用',   1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
