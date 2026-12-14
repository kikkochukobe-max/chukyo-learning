-- ------------------------------------------------------------
-- 箱ひげ図マスター（数学・中2 データの分布 / unit_key = math_js2_hakohige）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この6行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（shibun 等）のままになる）。
--
-- question_key は math_js2_hakohige.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 体験「箱ひげ図を動かしてみよう」は記録しないので、カタログにも載せない。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js2_hakohige', 'shibun', '四分位数を求める',             1),
  ('math_js2_hakohige', 'yomu',   '箱ひげ図を読む',               1),
  ('math_js2_hakohige', 'kaku',   '箱ひげ図をかく',               1),
  ('math_js2_hakohige', 'hikaku', '箱ひげ図を比べる',             1),
  ('math_js2_hakohige', 'hist',   'ヒストグラムと箱ひげ図',       1),
  ('math_js2_hakohige', 'oyou',   '箱ひげ図の応用（チャレンジ）', 1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
