-- ============================================================
-- 過去問の記録に「数学の計算問題だけの正答率」を足す（私立・公立の両方）
-- Heteml(MySQL)。phpMyAdmin でDBを選び「SQL」にこの中身を貼って「実行」。1回だけ流す。
--
--  calc_rate = 数学のときだけ入る、計算問題だけの正答率(%) 0〜100。
--              生徒が「わかれば」書く任意の欄（NULL＝書いていない）。数学以外の科目の行は常に NULL。
--
-- 既存の行は NULL のまま＝この機能より前に書かれた記録（計算の正答率なし）。
-- 列が無いうちは画面に欄を出さないだけで、記録の保存・表示はこれまでどおり動く
-- （api/kakomon_common.php の kakomon_calc_ready() が列の有無を見る）。
-- ※MySQL は ALTER の "IF NOT EXISTS" を受け付けないので通常構文で書く。
--   2回流すと #1060(Duplicate column name) になる＝すでに適用済みのサイン。
-- ※migrate_kakomon.sql / migrate_kakomon_public.sql の CREATE TABLE にはこの列を入れてある
--   ＝これから表を作る環境では、このファイルは流さなくてよい（流すと #1060）。
-- ※公立の表（kakomon_public_logs）がまだ無い環境では2つ目の ALTER が #1146 になる。
--   そのときは先に migrate_kakomon_public.sql を流す（作られた表には最初から列がある）。
-- ============================================================

ALTER TABLE kakomon_logs
  ADD COLUMN calc_rate TINYINT UNSIGNED DEFAULT NULL AFTER rate;

ALTER TABLE kakomon_public_logs
  ADD COLUMN calc_rate TINYINT UNSIGNED DEFAULT NULL AFTER score;
