-- ------------------------------------------------------------
-- 関数y=ax²マスター（数学・中3「2乗に比例する関数」/ unit_key = math_js3_nijikansu）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この7行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（shiki 等）のままになる）。
--
-- question_key は math_js3_nijikansu.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 体験「グラフを動かしてみよう」は記録しないので、カタログにも載せない。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js3_nijikansu', 'shiki',    '2乗に比例する関数',               1),
  ('math_js3_nijikansu', 'graph',    'y=ax²のグラフ',                   1),
  ('math_js3_nijikansu', 'heniki',   '変域',                            1),
  ('math_js3_nijikansu', 'henka',    '変化の割合',                      1),
  ('math_js3_nijikansu', 'chokusen', '放物線と直線',                    1),
  ('math_js3_nijikansu', 'riyou',    '関数の利用',                      1),
  ('math_js3_nijikansu', 'oyou',     '関数y=ax²の応用（チャレンジ）',   1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
