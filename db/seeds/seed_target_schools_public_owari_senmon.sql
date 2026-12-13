-- ============================================================
-- 愛知県 公立高校〈専門学科〉【尾張学区】を志望校マスター（公立）に登録する（region=owarisp）
-- Heteml(MySQL)。phpMyAdmin でDBを選び「SQL」にこの中身を貼って「実行」。
-- ※先に db/migrations/migrate_target_school_region.sql（region 列）を流しておくこと。
-- ※何度流しても増えない（同じ学校があれば見出しと並び順を付け直すだけ）。
--
-- 18校（学科）。生徒のプルダウンでは普通科（seed_target_schools_public_owari.sql）の
-- 4つの見出しのあとに「尾張学区 専門学科」の見出しで並ぶ。並び順 sort_order は 1501〜（挙げてもらった順）。
-- 名前: 普通科もある学校の学科は「旭丘高等学校（美術科）」、学校まるごと専門学科の学校は学校名だけ。
--   市工芸・市工業は「名古屋市立工芸高等学校」「名古屋市立工業高等学校」とした。
-- 「同じ学校」の判定は、名前から「高等学校」「高校」と空白を除いて比べる（普通科の seed と同じ）。
-- ============================================================

-- 1) すでに登録されている学校に、見出しと並び順を付ける
UPDATE target_schools ts
JOIN (
  SELECT '旭丘高等学校（美術科）' AS name, 'owarisp' AS region, 1501 AS sort_order
  UNION ALL SELECT '明和高等学校（音楽科）', 'owarisp', 1502
  UNION ALL SELECT '愛知商業高等学校', 'owarisp', 1503
  UNION ALL SELECT '名古屋工科高等学校', 'owarisp', 1504
  UNION ALL SELECT '春日井工科高等学校', 'owarisp', 1505
  UNION ALL SELECT '向陽高等学校（国際科学科）', 'owarisp', 1506
  UNION ALL SELECT '名東高等学校（国際英語科）', 'owarisp', 1507
  UNION ALL SELECT '名古屋市立工芸高等学校', 'owarisp', 1508
  UNION ALL SELECT '緑丘高等学校', 'owarisp', 1509
  UNION ALL SELECT '千種高等学校（国際教養科）', 'owarisp', 1510
  UNION ALL SELECT '愛知総合工科高等学校', 'owarisp', 1511
  UNION ALL SELECT '瑞陵高等学校（食物科）', 'owarisp', 1512
  UNION ALL SELECT '瑞陵高等学校（理数科）', 'owarisp', 1513
  UNION ALL SELECT '春日井泉高等学校', 'owarisp', 1514
  UNION ALL SELECT '名古屋商業高等学校', 'owarisp', 1515
  UNION ALL SELECT '桜台高等学校（ファッション文化科）', 'owarisp', 1516
  UNION ALL SELECT '名古屋市立工業高等学校', 'owarisp', 1517
  UNION ALL SELECT '菊里高等学校（音楽科）', 'owarisp', 1518
) t ON REPLACE(REPLACE(REPLACE(REPLACE(ts.name, '高等学校', ''), '高校', ''), ' ', ''), '　', '') = CONVERT(REPLACE(REPLACE(REPLACE(REPLACE(t.name, '高等学校', ''), '高校', ''), ' ', ''), '　', '') USING utf8mb4) COLLATE utf8mb4_unicode_ci
SET ts.region = t.region, ts.sort_order = t.sort_order
WHERE ts.kind = 'public';

-- 2) まだ無い学校だけ追加する
INSERT INTO target_schools (name, kind, region, sort_order)
SELECT t.name, 'public', t.region, t.sort_order
FROM (
  SELECT '旭丘高等学校（美術科）' AS name, 'owarisp' AS region, 1501 AS sort_order
  UNION ALL SELECT '明和高等学校（音楽科）', 'owarisp', 1502
  UNION ALL SELECT '愛知商業高等学校', 'owarisp', 1503
  UNION ALL SELECT '名古屋工科高等学校', 'owarisp', 1504
  UNION ALL SELECT '春日井工科高等学校', 'owarisp', 1505
  UNION ALL SELECT '向陽高等学校（国際科学科）', 'owarisp', 1506
  UNION ALL SELECT '名東高等学校（国際英語科）', 'owarisp', 1507
  UNION ALL SELECT '名古屋市立工芸高等学校', 'owarisp', 1508
  UNION ALL SELECT '緑丘高等学校', 'owarisp', 1509
  UNION ALL SELECT '千種高等学校（国際教養科）', 'owarisp', 1510
  UNION ALL SELECT '愛知総合工科高等学校', 'owarisp', 1511
  UNION ALL SELECT '瑞陵高等学校（食物科）', 'owarisp', 1512
  UNION ALL SELECT '瑞陵高等学校（理数科）', 'owarisp', 1513
  UNION ALL SELECT '春日井泉高等学校', 'owarisp', 1514
  UNION ALL SELECT '名古屋商業高等学校', 'owarisp', 1515
  UNION ALL SELECT '桜台高等学校（ファッション文化科）', 'owarisp', 1516
  UNION ALL SELECT '名古屋市立工業高等学校', 'owarisp', 1517
  UNION ALL SELECT '菊里高等学校（音楽科）', 'owarisp', 1518
) t
WHERE NOT EXISTS (
  SELECT 1 FROM target_schools ts
  WHERE ts.kind = 'public' AND REPLACE(REPLACE(REPLACE(REPLACE(ts.name, '高等学校', ''), '高校', ''), ' ', ''), '　', '') = CONVERT(REPLACE(REPLACE(REPLACE(REPLACE(t.name, '高等学校', ''), '高校', ''), ' ', ''), '　', '') USING utf8mb4) COLLATE utf8mb4_unicode_ci
);
