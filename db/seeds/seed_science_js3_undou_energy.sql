-- ------------------------------------------------------------
-- 運動とエネルギーマスター（理科・中3 / unit_key = science_js3_undou_energy）
-- question_catalog への追加シードだけを行う増分スクリプト。
--
-- DBは既にHetemlに構築済みなので schema_full.sql を流し直す必要はない。
-- 講師・保護者画面のラベル表示のために、この8行だけ phpMyAdmin で実行する。
-- （未登録でも save_answer.php が既定XP=1を付与するのでXP自体は動くが、
--  　ラベルが question_key の生値のままになるため必ず登録しておく）
--
-- question_key は science_js3_undou_energy.html の「モード」と一致
-- （CAT_MODE で分野→モードに集約）：
--   suichuu … 水圧と浮力（水圧の向きと深さ・浮力＝空気中と水中のばねばかりの値の差・浮き沈み）
--   gousei  … 力の合成と分解（一直線上の2力・平行四辺形の対角線で合力・3力のつり合い・分力）
--   hayasa  … 速さと運動の記録（平均の速さと瞬間の速さ・単位の換算・記録タイマーのテープ・運動のグラフ）
--   undou   … 力と運動（一定の力がはたらく運動・斜面と重力の分力・等速直線運動と慣性・作用と反作用）
--   shigoto … 仕事と仕事率（仕事＝力×距離・仕事が0のとき・動滑車と斜面とてこ（仕事の原理）・仕事率）
--   energy  … 力学的エネルギー（位置エネルギー・運動エネルギー・くいの実験・振り子とジェットコースター）
--   utsuri  … エネルギーの移り変わり（いろいろなエネルギーと変換・変換効率・エネルギー保存の法則・熱の伝わり方）
--   shigen  … エネルギー資源（発電方法とエネルギーの移り変わり・化石燃料と再生可能エネルギー・放射線）
--
-- ※ツール内の細かい分野別の正答率は結果画面でその場表示する。DBにはモード単位で集計する。
-- ------------------------------------------------------------
INSERT INTO question_catalog (unit_key, question_key, label, base_xp) VALUES
  ('science_js3_undou_energy', 'suichuu', '水圧と浮力',             1),
  ('science_js3_undou_energy', 'gousei',  '力の合成と分解',         1),
  ('science_js3_undou_energy', 'hayasa',  '速さと運動の記録',       1),
  ('science_js3_undou_energy', 'undou',   '力と運動',               1),
  ('science_js3_undou_energy', 'shigoto', '仕事と仕事率',           1),
  ('science_js3_undou_energy', 'energy',  '力学的エネルギー',       1),
  ('science_js3_undou_energy', 'utsuri',  'エネルギーの移り変わり', 1),
  ('science_js3_undou_energy', 'shigen',  'エネルギー資源',         1)
ON DUPLICATE KEY UPDATE label = VALUES(label), base_xp = VALUES(base_xp);
