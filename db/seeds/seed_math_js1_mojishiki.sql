-- ------------------------------------------------------------
-- 文字式マスター（数学・中1 / unit_key = math_js1_mojishiki）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この7行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（hyouki 等）のままになる）。
--
-- question_key は math_js1_mojishiki.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 既存の「文字式マスター（計算集中トレーニング）」（math_js1_mojishiki_keisan）とは別の単元キー。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js1_mojishiki', 'hyouki',  '文字式の表し方',         1),
  ('math_js1_mojishiki', 'suuryou', '数量を文字式で表す',     1),
  ('math_js1_mojishiki', 'atai',    '式の値',                 1),
  ('math_js1_mojishiki', 'kou',     '項と係数',               1),
  ('math_js1_mojishiki', 'kagen',   '一次式の加法・減法',     1),
  ('math_js1_mojishiki', 'jojo',    '一次式と数の乗法・除法', 1),
  ('math_js1_mojishiki', 'kakko',   'いろいろな計算',         1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
