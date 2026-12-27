<?php
declare(strict_types=1);

// ツールを開いた記録（page_visits）の共通定義。api/log_visit.php と report.php が読む。
// 表は db/migrations/migrate_page_visits.sql（schema_full.sql には無い）。

// 記録してよいツール（unit_key => 表示名）。ここに無い unit_key は log_visit.php が受け付けない
// （ログインなしで呼べるAPIなので、知らない名前で表を埋められないようにする）。
// ツールを足すときは ここに1行 ＋ ツール側で /api/log_visit.php を呼ぶ。
const VISIT_UNITS = [
    'japanese_esjs_shinzoku' => '親族の呼び名マスター',
];

// 同じ端末で開き直した分を1回にまとめる時間（分）。ログインしたときの再読み込みもここでまとまる
const VISIT_DEDUPE_MIN = 10;

// 数えないブラウザ（検索エンジンのロボット・ページの下見）
const VISIT_BOT_RE = '/bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|curl|wget|python|java\//i';

function visit_ready(PDO $pdo): bool
{
    static $ready = null;
    if ($ready === null) {
        $ready = table_has_column($pdo, 'page_visits', 'actor_type');
    }
    return $ready;
}
