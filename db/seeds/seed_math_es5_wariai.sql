-- ------------------------------------------------------------
-- 割合マスター（算数・小5 / unit_key = math_es5_wariai）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この8行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（wariai_hikaku 等）のままになる）。
--
-- question_key は math_es5_wariai.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は
-- 存在しない（カルテが種類別に割れるようにするため）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_es5_wariai', 'wariai',        '割合を求める',             1),
  ('math_es5_wariai', 'wariai_hikaku', '割合でくらべる',           1),
  ('math_es5_wariai', 'hyakubun',      '小数と百分率',             1),
  ('math_es5_wariai', 'buai',          '歩合',                     1),
  ('math_es5_wariai', 'kuraberu',      'くらべる量を求める',       1),
  ('math_es5_wariai', 'moto',          'もとにする量を求める',     1),
  ('math_es5_wariai', 'waribiki',      '割引き・増量',             1),
  ('math_es5_wariai', 'graph',         '帯グラフと円グラフ',       1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
