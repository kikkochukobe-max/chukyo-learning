-- ------------------------------------------------------------
-- 標本調査マスター（数学・中3 / unit_key = math_js3_hyouhon_chousa）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この6行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（zensuu 等）のままになる）。
--
-- question_key は math_js3_hyouhon_chousa.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 体験「標本をとってみよう」は記録しないので、カタログにも載せない。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js3_hyouhon_chousa', 'zensuu',     '全数調査と標本調査',           1),
  ('math_js3_hyouhon_chousa', 'chuushutsu', '標本の取り出し方',             1),
  ('math_js3_hyouhon_chousa', 'heikin',     '平均値の推定',                 1),
  ('math_js3_hyouhon_chousa', 'wariai',     '割合の推定',                   1),
  ('math_js3_hyouhon_chousa', 'hokaku',     '全体の数の推定',               1),
  ('math_js3_hyouhon_chousa', 'oyou',       '標本調査の応用（チャレンジ）', 1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
