-- ------------------------------------------------------------
-- 三平方の定理マスター（数学・中3 / unit_key = math_js3_sanheihou）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この7行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（teiri 等）のままになる）。
--
-- question_key は math_js3_sanheihou.html の GENS のキーと一致。
-- 「ランダム」は実際に出た種類を記録するので mix という question_key は存在しない。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_js3_sanheihou', 'teiri',     '三平方の定理',                     1),
  ('math_js3_sanheihou', 'gyaku',     '三平方の定理の逆',                 1),
  ('math_js3_sanheihou', 'tokubetsu', '特別な直角三角形',                 1),
  ('math_js3_sanheihou', 'heimen',    '平面図形への利用',                 1),
  ('math_js3_sanheihou', 'zahyou',    '座標と2点間の距離',                1),
  ('math_js3_sanheihou', 'kuukan',    '空間図形への利用',                 1),
  ('math_js3_sanheihou', 'oyou',      '三平方の定理の応用（チャレンジ）', 1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
