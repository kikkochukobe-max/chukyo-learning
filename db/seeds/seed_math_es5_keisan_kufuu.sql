-- ------------------------------------------------------------
-- 計算の工夫deタイムアタック（算数・小5・小6 / unit_key = math_es5_keisan_kufuu）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のカルテを日本語ラベルで出すために、この7行を
-- phpMyAdmin で実行する（未登録でもXPは既定1で付くが、ラベルが
-- question_key の生値（kakewaru 等）のままになる）。
--
-- question_key は math_es5_keisan_kufuu.html の TYPES[].key と一致。
-- タイムアタック・れんしゅう・解き直しのどこで解いても、しゅるいごとに数える。
-- タイム（1セット14問）は answer_logs ではなく time_records に question_key='set' で入る
-- （カタログ不要。表示の台帳は api/time_ranking.php の time_units()）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('math_es5_keisan_kufuu', 'p25',      '25×4・125×8をつくる',          1),
  ('math_es5_keisan_kufuu', 'kakewaru', 'かけて・わって整数に',         1),
  ('math_es5_keisan_kufuu', 'yakubun',  'わり算は約分で',               1),
  ('math_es5_keisan_kufuu', 'chousei',  '小数点をうごかす',             1),
  ('math_es5_keisan_kufuu', 'hiku',     '100−□で分配',                 1),
  ('math_es5_keisan_kufuu', 'tasu',     '10＋□で分配（小数）',          1),
  ('math_es5_keisan_kufuu', 'tashizan', '切りのいい数をつくるたし算',   1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
