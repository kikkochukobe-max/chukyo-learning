-- ------------------------------------------------------------
-- 顔面まとめ（社会・中学／歴史人物の顔と名前 / unit_key = social_js_kaomen）
-- question_catalog への追加シードだけを行う増分スクリプト。
-- 講師・保護者画面の単元カルテを日本語で出すために、この7行を phpMyAdmin で実行する。
-- （未登録だとカルテのラベルが question_key の生値（ローマ字）のままになる）
--
-- question_key は social_js_kaomen.html の GROUPS のキー（時代のまとまり）と一致。
-- 「顔→名前」「名前→顔」の向きは question_key を増やさず question_params の m に持つ
-- ＝カルテは時代単位で読める。人物は question_params の id。
--
-- 何度流しても増えない（ON DUPLICATE KEY UPDATE）。base_xp=1 で統一（CLAUDE.md 方針）。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('social_js_kaomen', 'kodai',     '古代の人物（飛鳥〜平安）',     1),
  ('social_js_kaomen', 'chusei',    '中世の人物（鎌倉〜室町）',     1),
  ('social_js_kaomen', 'kinsei',    '近世の人物（戦国〜江戸）',     1),
  ('social_js_kaomen', 'bakumatsu', '幕末・明治維新の人物',         1),
  ('social_js_kaomen', 'kindai',    '近代の政治の人物（明治〜戦後）', 1),
  ('social_js_kaomen', 'bunka',     '近代の文化・学問の人物',       1),
  ('social_js_kaomen', 'sekai',     '世界の人物',                   1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
