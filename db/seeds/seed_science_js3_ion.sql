-- ------------------------------------------------------------
-- イオンマスター（理科・中3 / unit_key = science_js3_ion）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のラベル表示のために、この8行だけ phpMyAdmin で実行する。
-- （未登録でも save_answer.php が既定XP=1を付与するのでXP自体は動くが、
--  　ラベルが question_key の生値のままになるため必ず登録しておく）
--
-- question_key は science_js3_ion.html の「モード」と一致
-- （CAT_MODE で分野→モードに集約）：
--   denkai    … 電解質と電気分解（電流が流れる水溶液・電解質と非電解質・塩化銅水溶液と塩酸の電気分解）
--   ion       … 原子の構造とイオン（原子核・陽子・中性子・電子・同位体・陽イオンと陰イオン・イオンの化学式・電子配置）
--   denri     … 電離（電離・電離を表す式・水溶液中のイオンのモデル）
--   naru      … 金属のイオンへのなりやすさ（硝酸銀水溶液と銅・金属の組み合わせの実験・電子のやりとりの式）
--   denchi    … 電池のしくみ（ダニエル電池・電池のモデル図・いろいろな電池・燃料電池）
--   seishitsu … 酸性・アルカリ性（指示薬・酸性とアルカリ性の水溶液・pH）
--   shoutai   … 酸とアルカリの正体（pH試験紙に電圧を加える実験・酸・アルカリ）
--   chuwa     … 中和と塩（中和・塩・中和とイオンの数・中和の計算）
--
-- ※ツール内の細かい分野別の正答率は結果画面でその場表示する。DBにはモード単位で集計する。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('science_js3_ion', 'denkai',    '電解質と電気分解',           1),
  ('science_js3_ion', 'ion',       '原子の構造とイオン',         1),
  ('science_js3_ion', 'denri',     '電離',                       1),
  ('science_js3_ion', 'naru',      '金属のイオンへのなりやすさ', 1),
  ('science_js3_ion', 'denchi',    '電池のしくみ',               1),
  ('science_js3_ion', 'seishitsu', '酸性・アルカリ性',           1),
  ('science_js3_ion', 'shoutai',   '酸とアルカリの正体',         1),
  ('science_js3_ion', 'chuwa',     '中和と塩',                   1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
