-- ------------------------------------------------------------
-- 天体マスター（理科・中3 / unit_key = science_js3_tentai）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のラベル表示のために、この7行だけ phpMyAdmin で実行する。
-- （未登録でも save_answer.php が既定XP=1を付与するのでXP自体は動くが、
--  　ラベルが question_key の生値のままになるため必ず登録しておく）
--
-- question_key は science_js3_tentai.html の「モード」と一致
-- （CAT_MODE で分野→モードに集約）：
--   uchuu   … 太陽と宇宙（太陽・太陽系の惑星・小惑星やすい星など・恒星と銀河）
--   nisshu  … 日周運動（天球と地球の自転・太陽の1日の動き・星の1日の動き）
--   nenshu  … 年周運動（星座の年周運動・黄道と季節の星座）
--   kisetsu … 季節の変化（地軸のかたむきと季節・南中高度と昼の長さ・光の当たり方と日かげ）
--   tsuki   … 月の動きと見え方（月の満ち欠け・見える時刻と動き・日食と月食）
--   kinsei  … 金星と惑星（金星の見え方・惑星の見え方）
--   keisan  … 計算特集（透明半球と紙テープ・南中高度と北極星の高度・星の動く角度と時刻・黒点の大きさ）
--
-- ※ツール内の細かい分野別の正答率は結果画面でその場表示する。DBにはモード単位で集計する。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('science_js3_tentai', 'uchuu',   '太陽と宇宙',       1),
  ('science_js3_tentai', 'nisshu',  '日周運動',         1),
  ('science_js3_tentai', 'nenshu',  '年周運動',         1),
  ('science_js3_tentai', 'kisetsu', '季節の変化',       1),
  ('science_js3_tentai', 'tsuki',   '月の動きと見え方', 1),
  ('science_js3_tentai', 'kinsei',  '金星と惑星',       1),
  ('science_js3_tentai', 'keisan',  '計算特集',         1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
