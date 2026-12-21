-- ------------------------------------------------------------
-- 展開と因数分解マスター（数学Ⅰ）（数学・高校 / unit_key = math_hs_tenkai_inbunkai）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この8行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（tasuki 等）のままになる）。
--
-- question_key は math_hs_tenkai_inbunkai.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- inbun_hatten・sanjou は2026-12に足した「発展」の2モード（足すときはこのファイルをもう一度流せばよい）。
-- 中3の展開と因数分解マスター（math_js3_tenkai_inbunkai）とは別の単元キー。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_hs_tenkai_inbunkai', 'seiri',        '整式の整理と計算', 1),
  ('math_hs_tenkai_inbunkai', 'tenkai',       '展開の公式',       1),
  ('math_hs_tenkai_inbunkai', 'tenkai_kufuu', '展開の工夫',       1),
  ('math_hs_tenkai_inbunkai', 'inbun_kihon',  '因数分解の基本',   1),
  ('math_hs_tenkai_inbunkai', 'tasuki',       'たすきがけ',       1),
  ('math_hs_tenkai_inbunkai', 'inbun_kufuu',  '因数分解の工夫',   1),
  ('math_hs_tenkai_inbunkai', 'inbun_hatten', '複雑な因数分解',   1),
  ('math_hs_tenkai_inbunkai', 'sanjou',       '3乗の公式（発展）', 1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
