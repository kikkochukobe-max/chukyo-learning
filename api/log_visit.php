<?php
declare(strict_types=1);

// ツールを開いたことを1回だけ記録する（アクセスカウンター）。**ログインしていなくても呼べる**。
// 学習記録（answer_logs / study_sessions / XP / 解き直し）には一切書かない。
//  POST {unit_key} → {ok:true, counted:true|false}
//  ・unit_key は VISIT_UNITS にあるものだけ（それ以外は 400）
//  ・同じ端末（クッキーが無ければ同じ IP＋ブラウザ）が VISIT_DEDUPE_MIN 分以内にもう開いていれば数えない。
//    そのとき前の記録がログインなし（guest）で、今回ログインしていれば、前の記録をその人に付けかえる
//    （ログインするとページが読み直されるため。1回の訪問が「ゲスト1＋生徒1」にならないように）
//  ・端末のクッキー（divp_device）は、もう持っている人のぶんだけ使う。持っていない人に新しく発行しない
//  ・表がまだ無い（migrate_page_visits.sql 未実行）ときは何もせず ok:false を返す（ツールは結果を見ない）

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/visit_common.php';

require_post();

$input = json_input();
$unitKey = (string)($input['unit_key'] ?? '');
if (!array_key_exists($unitKey, VISIT_UNITS)) {
    json_response(['ok' => false, 'error' => 'invalid_unit_key'], 400);
}

$ua = client_user_agent();
if ($ua === null || $ua === '' || preg_match(VISIT_BOT_RE, $ua)) {
    json_response(['ok' => true, 'counted' => false]);
}

$pdo = db();
if (!visit_ready($pdo)) {
    json_response(['ok' => false, 'error' => 'schema_not_ready']);
}

$actor = current_actor();
$type = $actor ? (string)$actor['type'] : 'guest';
if (!in_array($type, ['student', 'teacher', 'guardian'], true)) $type = 'guest';
$actorId = $type === 'guest' ? null : (int)$actor['id'];

$cookie = $_COOKIE['divp_device'] ?? '';
$deviceId = preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $cookie)
    ? device_id($pdo)   // もう持っているクッキーだけ（devices に行が無ければ足す。外部キーのため）
    : null;
$ip = client_ip();

// 直前の同じ端末の記録（クッキーが同じ、またはクッキーなしで IP＋ブラウザが同じ）
$stmt = $pdo->prepare(
    'SELECT visit_id, actor_type, actor_id FROM page_visits
      WHERE unit_key = :u AND visited_at >= NOW() - INTERVAL ' . (int)VISIT_DEDUPE_MIN . ' MINUTE
        AND ((:dev1 IS NOT NULL AND device_id = :dev2)
             OR (device_id IS NULL AND ip <=> :ip AND user_agent <=> :ua))
      ORDER BY visit_id DESC LIMIT 1'
);
$stmt->execute(['u' => $unitKey, 'dev1' => $deviceId, 'dev2' => $deviceId, 'ip' => $ip, 'ua' => $ua]);
$prev = $stmt->fetch();

if ($prev) {
    if ($prev['actor_type'] === $type && (int)$prev['actor_id'] === (int)$actorId) {
        json_response(['ok' => true, 'counted' => false]);          // 開き直しただけ
    }
    if ($prev['actor_type'] === 'guest' && $type !== 'guest') {
        $stmt = $pdo->prepare(
            'UPDATE page_visits SET actor_type = :t, actor_id = :a, device_id = COALESCE(device_id, :d)
              WHERE visit_id = :id'
        );
        $stmt->execute(['t' => $type, 'a' => $actorId, 'd' => $deviceId, 'id' => (int)$prev['visit_id']]);
        json_response(['ok' => true, 'counted' => false]);          // ログインして読み直した
    }
    // それ以外（ログアウトした・別の人がログインした）は新しい訪問として数える
}

$stmt = $pdo->prepare(
    'INSERT INTO page_visits (unit_key, actor_type, actor_id, device_id, ip, user_agent)
     VALUES (:u, :t, :a, :d, :ip, :ua)'
);
$stmt->execute(['u' => $unitKey, 't' => $type, 'a' => $actorId, 'd' => $deviceId, 'ip' => $ip, 'ua' => $ua]);

json_response(['ok' => true, 'counted' => true]);
