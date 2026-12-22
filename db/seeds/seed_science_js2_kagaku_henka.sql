-- ------------------------------------------------------------
-- 化学変化マスター（理科・中2 / unit_key = science_js2_kagaku_henka）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のラベル表示のために、この9行だけ phpMyAdmin で実行する。
-- （未登録でも save_answer.php が既定XP=1を付与するのでXP自体は動くが、
--  　ラベルが question_key の生値のままになるため必ず登録しておく）
--
-- question_key は science_js2_kagaku_henka.html の「モード」と一致
-- （CAT_MODE で分野→モードに集約）：
--   bunkai  … 物質の分解（炭酸水素ナトリウム・酸化銀の熱分解／水・塩化銅の電気分解）
--   ryuushi … 原子と分子（原子の性質・分子・分子をつくらない物質・分子のモデル）
--   kigou   … 元素記号と化学式（元素記号・周期表・化学式・単体と化合物と混合物）
--   hannou  … 化学反応式（つくり方・係数・分子や原子の数・モデルと反応式）
--   musubi  … 物質どうしが結びつく変化（鉄と硫黄・銅と硫黄・銅と塩素・水素と酸素）
--   sanka   … 酸化と還元（酸化と酸化物・燃焼・酸化銅の還元・製鉄）
--   netsu   … 化学変化と熱（発熱反応と吸熱反応・化学かいろ・冷却パック）
--   hozon   … 質量保存の法則（沈殿・気体が出る反応・密閉容器・発生した気体の計算）
--   wariai  … 質量の割合（計算）（銅：酸素＝4：1・マグネシウム：酸素＝3：2・加熱の回数・還元の計算）
--
-- ※ツール内の細かい分野別の正答率は結果画面でその場表示する。DBにはモード単位で集計する。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('science_js2_kagaku_henka', 'bunkai',  '物質の分解',               1),
  ('science_js2_kagaku_henka', 'ryuushi', '原子と分子',               1),
  ('science_js2_kagaku_henka', 'kigou',   '元素記号と化学式',         1),
  ('science_js2_kagaku_henka', 'hannou',  '化学反応式',               1),
  ('science_js2_kagaku_henka', 'musubi',  '物質どうしが結びつく変化', 1),
  ('science_js2_kagaku_henka', 'sanka',   '酸化と還元',               1),
  ('science_js2_kagaku_henka', 'netsu',   '化学変化と熱',             1),
  ('science_js2_kagaku_henka', 'hozon',   '質量保存の法則',           1),
  ('science_js2_kagaku_henka', 'wariai',  '質量の割合（計算）',       1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
