-- ------------------------------------------------------------
-- 平面図形マスター（数学・中1 / unit_key = math_js1_heimen_zukei）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この10行を
-- phpMyAdmin で実行する（2026-12 に おうぎ形を しぼった4行 ougi_ko〜ougi_kaku を足した。
-- 未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（chokusen 等）のままになる）。
--
-- question_key は math_js1_heimen_zukei.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js1_heimen_zukei', 'chokusen',   '直線と角',                         1),
  ('math_js1_heimen_zukei', 'idou',       '図形の移動',                       1),
  ('math_js1_heimen_zukei', 'sakuzu',     '作図',                             1),
  ('math_js1_heimen_zukei', 'en',         '円と接線',                         1),
  ('math_js1_heimen_zukei', 'ougi',       'おうぎ形の弧の長さと面積',         1),
  ('math_js1_heimen_zukei', 'ougi_riyou', 'いろいろな図形の面積と周（チャレンジ）', 1),
  ('math_js1_heimen_zukei', 'ougi_ko',      'おうぎ形の弧の長さ',     1),
  ('math_js1_heimen_zukei', 'ougi_menseki', 'おうぎ形の面積',         1),
  ('math_js1_heimen_zukei', 'ougi_shuu',    'おうぎ形の周の長さ',     1),
  ('math_js1_heimen_zukei', 'ougi_kaku',    'おうぎ形の中心角',       1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
