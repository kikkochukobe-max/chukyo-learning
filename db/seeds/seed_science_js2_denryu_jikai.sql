-- ------------------------------------------------------------
-- 電流・磁界マスター（理科・中2 / unit_key = science_js2_denryu_jikai）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のラベル表示のために、この7行だけ phpMyAdmin で実行する。
-- （未登録でも save_answer.php が既定XP=1を付与するのでXP自体は動くが、
--  　ラベルが question_key の生値のままになるため必ず登録しておく）
--
-- question_key は science_js2_denryu_jikai.html の「モード」と一致
-- （CAT_MODE で分野→モードに集約）：
--   kairo  … 回路と電流・電圧（回路と電気用図記号・回路を流れる電流・回路に加わる電圧・電流計と電圧計）
--   teikou … 電圧と電流と抵抗（オームの法則と電気抵抗・回路全体の抵抗・物質と電気抵抗）
--   energy … 電気エネルギー（電力・電流による発熱・電力量）
--   seiden … 静電気と電流の正体（静電気・放電と陰極線・電子・放射線）
--   jikai  … 電流と磁界（磁石と磁界・電流がつくる磁界・電流が磁界から受ける力・モーター）
--   yuudou … 電磁誘導と発電（電磁誘導と誘導電流・発電機・直流と交流）
--   keisan … 計算特集（オームの法則・直列並列回路・電力熱量電力量・グラフ）
--
-- ※ツール内の細かい分野別の正答率は結果画面でその場表示する。DBにはモード単位で集計する。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('science_js2_denryu_jikai', 'kairo',  '回路と電流・電圧',   1),
  ('science_js2_denryu_jikai', 'teikou', '電圧と電流と抵抗',   1),
  ('science_js2_denryu_jikai', 'energy', '電気エネルギー',     1),
  ('science_js2_denryu_jikai', 'seiden', '静電気と電流の正体', 1),
  ('science_js2_denryu_jikai', 'jikai',  '電流と磁界',         1),
  ('science_js2_denryu_jikai', 'yuudou', '電磁誘導と発電',     1),
  ('science_js2_denryu_jikai', 'keisan', '計算特集',           1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
