-- ------------------------------------------------------------
-- 展開と因数分解マスター（数学・中3 / unit_key = math_js3_tenkai_inbunkai）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この8行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（koushiki 等）のままになる）。
--
-- question_key は math_js3_tenkai_inbunkai.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 目次の「展開因数分解対策」（外部サイトへの手動リンク）とは別物。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js3_tenkai_inbunkai', 'tankou',      '単項式と多項式の乗法・除法', 1),
  ('math_js3_tenkai_inbunkai', 'tenkai',      '多項式の乗法',               1),
  ('math_js3_tenkai_inbunkai', 'koushiki',    '乗法公式',                   1),
  ('math_js3_tenkai_inbunkai', 'tenkai_oyou', '乗法公式の利用',             1),
  ('math_js3_tenkai_inbunkai', 'kukuri',      '共通因数をくくり出す',       1),
  ('math_js3_tenkai_inbunkai', 'inbun',       '公式を使う因数分解',         1),
  ('math_js3_tenkai_inbunkai', 'inbun_oyou',  'いろいろな因数分解',         1),
  ('math_js3_tenkai_inbunkai', 'riyou',       '式の計算の利用',             1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
