-- ============================================================
-- 愛知県 公立高校〈普通科〉【尾張学区】を志望校マスター（公立）に、群・グループつきで登録する
-- Heteml(MySQL)。phpMyAdmin でDBを選び「SQL」にこの中身を貼って「実行」。
-- ※先に db/migrations/migrate_target_school_region.sql（region 列）を流しておくこと。
-- ※何度流しても増えない（同じ学校があれば群・グループと並び順を付け直すだけ）。
--
-- 68校。region（api/kakomon_common.php の SCHOOL_REGIONS）:
--   owari1a=1群Aグループ(13) / owari1b=1群Bグループ(12) /
--   owari2a=2群Aグループ(14) / owari2b=2群Bグループ(13) /
--   owari12a=1・2群共通 Aグループ(6) / owari12b=1・2群共通 Bグループ(10)
--   共通校は1校として登録し、生徒のプルダウンでは1群・2群の両方の見出しに出す（SCHOOL_REGION_ALSO）。
-- 学校名は「〇〇高等学校」。学科の分かれる惟信・美和は「（普通）」「（未来探究）」「（地域探究）」を付けた。
-- 並び順 sort_order は 1群A=1101〜 / 1群B=1201〜 / 2群A=1301〜 / 2群B=1401〜（元の表の並び）。
-- 「同じ学校」の判定は、名前から「高等学校」「高校」と空白を除いて比べる（私立の seed と同じ）。
--   略称や学科の付け方が違う登録は同じ学校と判定できないので、流したあと admin.php の
--   「志望校」タブで二重になった方を「無効」にすること。
-- ============================================================

-- 1) すでに登録されている学校に、群・グループと並び順を付ける
UPDATE target_schools ts
JOIN (
  SELECT '旭丘高等学校' AS name, 'owari1a' AS region, 1101 AS sort_order
  UNION ALL SELECT '惟信高等学校（普通）', 'owari1a', 1102
  UNION ALL SELECT '惟信高等学校（未来探究）', 'owari1a', 1103
  UNION ALL SELECT '松蔭高等学校', 'owari12a', 1104
  UNION ALL SELECT '昭和高等学校', 'owari1a', 1105
  UNION ALL SELECT '熱田高等学校', 'owari1a', 1106
  UNION ALL SELECT '豊明高等学校', 'owari1a', 1107
  UNION ALL SELECT '日進西高等学校', 'owari1a', 1108
  UNION ALL SELECT '江南高等学校', 'owari1a', 1109
  UNION ALL SELECT '小牧高等学校', 'owari1a', 1110
  UNION ALL SELECT '一宮北高等学校', 'owari12a', 1111
  UNION ALL SELECT '一宮南高等学校', 'owari1a', 1112
  UNION ALL SELECT '津島高等学校', 'owari12a', 1113
  UNION ALL SELECT '稲沢緑風館高等学校', 'owari12a', 1114
  UNION ALL SELECT '半田東高等学校', 'owari1a', 1115
  UNION ALL SELECT '常滑高等学校', 'owari12a', 1116
  UNION ALL SELECT '内海高等学校', 'owari12a', 1117
  UNION ALL SELECT '緑高等学校', 'owari1a', 1118
  UNION ALL SELECT '名東高等学校', 'owari1a', 1119
  UNION ALL SELECT '名古屋西高等学校', 'owari1b', 1201
  UNION ALL SELECT '中村高等学校', 'owari1b', 1202
  UNION ALL SELECT '鳴海高等学校', 'owari1b', 1203
  UNION ALL SELECT '天白高等学校', 'owari1b', 1204
  UNION ALL SELECT '春日井東高等学校', 'owari12b', 1205
  UNION ALL SELECT '日進高等学校', 'owari1b', 1206
  UNION ALL SELECT '東郷高等学校', 'owari1b', 1207
  UNION ALL SELECT '犬山高等学校', 'owari12b', 1208
  UNION ALL SELECT '尾北高等学校', 'owari1b', 1209
  UNION ALL SELECT '小牧南高等学校', 'owari12b', 1210
  UNION ALL SELECT '丹羽高等学校', 'owari1b', 1211
  UNION ALL SELECT '一宮西高等学校', 'owari1b', 1212
  UNION ALL SELECT '木曽川高等学校', 'owari12b', 1213
  UNION ALL SELECT '美和高等学校（普通）', 'owari12b', 1214
  UNION ALL SELECT '美和高等学校（地域探究）', 'owari12b', 1215
  UNION ALL SELECT '半田高等学校', 'owari1b', 1216
  UNION ALL SELECT '大府東高等学校', 'owari12b', 1217
  UNION ALL SELECT '阿久比高等学校', 'owari12b', 1218
  UNION ALL SELECT '東浦高等学校', 'owari12b', 1219
  UNION ALL SELECT '武豊高等学校', 'owari12b', 1220
  UNION ALL SELECT '菊里高等学校', 'owari1b', 1221
  UNION ALL SELECT '富田高等学校', 'owari1b', 1222
  UNION ALL SELECT '明和高等学校', 'owari2a', 1301
  UNION ALL SELECT '名古屋南高等学校', 'owari2a', 1303
  UNION ALL SELECT '瀬戸西高等学校', 'owari2a', 1304
  UNION ALL SELECT '春日井高等学校', 'owari2a', 1305
  UNION ALL SELECT '春日井西高等学校', 'owari2a', 1306
  UNION ALL SELECT '高蔵寺高等学校', 'owari2a', 1307
  UNION ALL SELECT '長久手高等学校', 'owari2a', 1308
  UNION ALL SELECT '新川高等学校', 'owari2a', 1309
  UNION ALL SELECT '一宮高等学校', 'owari2a', 1310
  UNION ALL SELECT '津島北翔高等学校', 'owari2a', 1313
  UNION ALL SELECT '東海南高等学校', 'owari2a', 1316
  UNION ALL SELECT '大府高等学校', 'owari2a', 1317
  UNION ALL SELECT '向陽高等学校', 'owari2a', 1319
  UNION ALL SELECT '山田高等学校', 'owari2a', 1320
  UNION ALL SELECT '千種高等学校', 'owari2b', 1401
  UNION ALL SELECT '守山高等学校', 'owari2b', 1402
  UNION ALL SELECT '瑞陵高等学校', 'owari2b', 1403
  UNION ALL SELECT '瀬戸高等学校', 'owari2b', 1404
  UNION ALL SELECT '春日井南高等学校', 'owari2b', 1406
  UNION ALL SELECT '旭野高等学校', 'owari2b', 1407
  UNION ALL SELECT '西春高等学校', 'owari2b', 1410
  UNION ALL SELECT '一宮興道高等学校', 'owari2b', 1411
  UNION ALL SELECT '津島東高等学校', 'owari2b', 1413
  UNION ALL SELECT '五条高等学校', 'owari2b', 1416
  UNION ALL SELECT '横須賀高等学校', 'owari2b', 1417
  UNION ALL SELECT '桜台高等学校', 'owari2b', 1422
  UNION ALL SELECT '北高等学校', 'owari2b', 1423
) t ON REPLACE(REPLACE(REPLACE(REPLACE(ts.name, '高等学校', ''), '高校', ''), ' ', ''), '　', '') = CONVERT(REPLACE(REPLACE(REPLACE(REPLACE(t.name, '高等学校', ''), '高校', ''), ' ', ''), '　', '') USING utf8mb4) COLLATE utf8mb4_unicode_ci
SET ts.region = t.region, ts.sort_order = t.sort_order
WHERE ts.kind = 'public';

-- 2) まだ無い学校だけ追加する
INSERT INTO target_schools (name, kind, region, sort_order)
SELECT t.name, 'public', t.region, t.sort_order
FROM (
  SELECT '旭丘高等学校' AS name, 'owari1a' AS region, 1101 AS sort_order
  UNION ALL SELECT '惟信高等学校（普通）', 'owari1a', 1102
  UNION ALL SELECT '惟信高等学校（未来探究）', 'owari1a', 1103
  UNION ALL SELECT '松蔭高等学校', 'owari12a', 1104
  UNION ALL SELECT '昭和高等学校', 'owari1a', 1105
  UNION ALL SELECT '熱田高等学校', 'owari1a', 1106
  UNION ALL SELECT '豊明高等学校', 'owari1a', 1107
  UNION ALL SELECT '日進西高等学校', 'owari1a', 1108
  UNION ALL SELECT '江南高等学校', 'owari1a', 1109
  UNION ALL SELECT '小牧高等学校', 'owari1a', 1110
  UNION ALL SELECT '一宮北高等学校', 'owari12a', 1111
  UNION ALL SELECT '一宮南高等学校', 'owari1a', 1112
  UNION ALL SELECT '津島高等学校', 'owari12a', 1113
  UNION ALL SELECT '稲沢緑風館高等学校', 'owari12a', 1114
  UNION ALL SELECT '半田東高等学校', 'owari1a', 1115
  UNION ALL SELECT '常滑高等学校', 'owari12a', 1116
  UNION ALL SELECT '内海高等学校', 'owari12a', 1117
  UNION ALL SELECT '緑高等学校', 'owari1a', 1118
  UNION ALL SELECT '名東高等学校', 'owari1a', 1119
  UNION ALL SELECT '名古屋西高等学校', 'owari1b', 1201
  UNION ALL SELECT '中村高等学校', 'owari1b', 1202
  UNION ALL SELECT '鳴海高等学校', 'owari1b', 1203
  UNION ALL SELECT '天白高等学校', 'owari1b', 1204
  UNION ALL SELECT '春日井東高等学校', 'owari12b', 1205
  UNION ALL SELECT '日進高等学校', 'owari1b', 1206
  UNION ALL SELECT '東郷高等学校', 'owari1b', 1207
  UNION ALL SELECT '犬山高等学校', 'owari12b', 1208
  UNION ALL SELECT '尾北高等学校', 'owari1b', 1209
  UNION ALL SELECT '小牧南高等学校', 'owari12b', 1210
  UNION ALL SELECT '丹羽高等学校', 'owari1b', 1211
  UNION ALL SELECT '一宮西高等学校', 'owari1b', 1212
  UNION ALL SELECT '木曽川高等学校', 'owari12b', 1213
  UNION ALL SELECT '美和高等学校（普通）', 'owari12b', 1214
  UNION ALL SELECT '美和高等学校（地域探究）', 'owari12b', 1215
  UNION ALL SELECT '半田高等学校', 'owari1b', 1216
  UNION ALL SELECT '大府東高等学校', 'owari12b', 1217
  UNION ALL SELECT '阿久比高等学校', 'owari12b', 1218
  UNION ALL SELECT '東浦高等学校', 'owari12b', 1219
  UNION ALL SELECT '武豊高等学校', 'owari12b', 1220
  UNION ALL SELECT '菊里高等学校', 'owari1b', 1221
  UNION ALL SELECT '富田高等学校', 'owari1b', 1222
  UNION ALL SELECT '明和高等学校', 'owari2a', 1301
  UNION ALL SELECT '名古屋南高等学校', 'owari2a', 1303
  UNION ALL SELECT '瀬戸西高等学校', 'owari2a', 1304
  UNION ALL SELECT '春日井高等学校', 'owari2a', 1305
  UNION ALL SELECT '春日井西高等学校', 'owari2a', 1306
  UNION ALL SELECT '高蔵寺高等学校', 'owari2a', 1307
  UNION ALL SELECT '長久手高等学校', 'owari2a', 1308
  UNION ALL SELECT '新川高等学校', 'owari2a', 1309
  UNION ALL SELECT '一宮高等学校', 'owari2a', 1310
  UNION ALL SELECT '津島北翔高等学校', 'owari2a', 1313
  UNION ALL SELECT '東海南高等学校', 'owari2a', 1316
  UNION ALL SELECT '大府高等学校', 'owari2a', 1317
  UNION ALL SELECT '向陽高等学校', 'owari2a', 1319
  UNION ALL SELECT '山田高等学校', 'owari2a', 1320
  UNION ALL SELECT '千種高等学校', 'owari2b', 1401
  UNION ALL SELECT '守山高等学校', 'owari2b', 1402
  UNION ALL SELECT '瑞陵高等学校', 'owari2b', 1403
  UNION ALL SELECT '瀬戸高等学校', 'owari2b', 1404
  UNION ALL SELECT '春日井南高等学校', 'owari2b', 1406
  UNION ALL SELECT '旭野高等学校', 'owari2b', 1407
  UNION ALL SELECT '西春高等学校', 'owari2b', 1410
  UNION ALL SELECT '一宮興道高等学校', 'owari2b', 1411
  UNION ALL SELECT '津島東高等学校', 'owari2b', 1413
  UNION ALL SELECT '五条高等学校', 'owari2b', 1416
  UNION ALL SELECT '横須賀高等学校', 'owari2b', 1417
  UNION ALL SELECT '桜台高等学校', 'owari2b', 1422
  UNION ALL SELECT '北高等学校', 'owari2b', 1423
) t
WHERE NOT EXISTS (
  SELECT 1 FROM target_schools ts
  WHERE ts.kind = 'public' AND REPLACE(REPLACE(REPLACE(REPLACE(ts.name, '高等学校', ''), '高校', ''), ' ', ''), '　', '') = CONVERT(REPLACE(REPLACE(REPLACE(REPLACE(t.name, '高等学校', ''), '高校', ''), ' ', ''), '　', '') USING utf8mb4) COLLATE utf8mb4_unicode_ci
);
