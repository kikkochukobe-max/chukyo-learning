-- ------------------------------------------------------------
-- 空間の位置関係マスター（数学・中1 / unit_key = math_js1_kuukan_ichikankei）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この5行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（chokusen 等）のままになる）。
--
-- question_key は math_js1_kuukan_ichikankei.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- 体験（辺や面をタップ）は記録しないので行は無い。
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js1_kuukan_ichikankei', 'chokusen',  '直線と直線（平行・交わる・ねじれの位置）', 1),
  ('math_js1_kuukan_ichikankei', 'heimen',    '直線と平面（平行・垂直・点と平面の距離）', 1),
  ('math_js1_kuukan_ichikankei', 'menmen',    '平面と平面（平行・垂直・交線）',           1),
  ('math_js1_kuukan_ichikankei', 'seishitsu', '空間の性質（平面の決定・いつでも正しい？）', 1),
  ('math_js1_kuukan_ichikankei', 'tenkai',    '展開図と位置関係（チャレンジ）',           1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
