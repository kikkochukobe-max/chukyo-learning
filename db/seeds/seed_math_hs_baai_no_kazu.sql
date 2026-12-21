-- ------------------------------------------------------------
-- 場合の数マスター（数学A）（数学・高校 / unit_key = math_hs_baai_no_kazu）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この8行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（junretsu_iroiro 等）のままになる）。
--
-- question_key は math_hs_baai_no_kazu.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- chofuku・hatten は「発展」の2モード（ランダムには入らない）。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_hs_baai_no_kazu', 'shuugou',         '集合と要素の個数',             1),
  ('math_hs_baai_no_kazu', 'baai',            '場合の数（和の法則・積の法則）', 1),
  ('math_hs_baai_no_kazu', 'junretsu',        '順列',                         1),
  ('math_hs_baai_no_kazu', 'junretsu_iroiro', '円順列・重複順列',             1),
  ('math_hs_baai_no_kazu', 'kumiawase',       '組合せ',                       1),
  ('math_hs_baai_no_kazu', 'onaji',           '同じものを含む順列',           1),
  ('math_hs_baai_no_kazu', 'chofuku',         '重複組合せ（発展）',           1),
  ('math_hs_baai_no_kazu', 'hatten',          '場合の数の応用（発展）',       1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
