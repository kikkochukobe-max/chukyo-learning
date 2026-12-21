-- ------------------------------------------------------------
-- 自然と人間マスター（理科・中3 / unit_key = science_js3_shizen_ningen）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のラベル表示のために、この7行だけ phpMyAdmin で実行する。
-- （未登録でも save_answer.php が既定XP=1を付与するのでXP自体は動くが、
--  　ラベルが question_key の生値のままになるため必ず登録しておく）
--
-- question_key は science_js3_shizen_ningen.html の「モード」と一致
-- （CAT_MODE で分野→モードに集約）：
--   tsuriai … 自然界のつり合い（生態系と生産者・消費者・食物連鎖と食物網・数量のつり合い・生物濃縮）
--   bunkai  … 分解者と微生物（土の中の小動物・菌類と細菌類・微生物のはたらきを調べる実験）
--   junkan  … 物質の循環（炭素と酸素の循環・窒素の循環）
--   sozai   … さまざまな物質（天然繊維と合成繊維・プラスチックの性質と密度・新しい素材と廃棄物）
--   gijutsu … 科学技術とエネルギー（科学技術の発展・発電とエネルギーの移り変わり・放射線・再生可能エネルギー）
--   kankyo  … 人間と環境（自然環境の調査・外来生物・自然災害・大気や水の汚染と地球温暖化）
--   jizoku  … 持続可能な社会（循環型社会と3R・脱炭素社会・SDGs）
--
-- ※ツール内の細かい分野別の正答率は結果画面でその場表示する。DBにはモード単位で集計する。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('science_js3_shizen_ningen', 'tsuriai', '自然界のつり合い',     1),
  ('science_js3_shizen_ningen', 'bunkai',  '分解者と微生物',       1),
  ('science_js3_shizen_ningen', 'junkan',  '物質の循環',           1),
  ('science_js3_shizen_ningen', 'sozai',   'さまざまな物質',       1),
  ('science_js3_shizen_ningen', 'gijutsu', '科学技術とエネルギー', 1),
  ('science_js3_shizen_ningen', 'kankyo',  '人間と環境',           1),
  ('science_js3_shizen_ningen', 'jizoku',  '持続可能な社会',       1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
