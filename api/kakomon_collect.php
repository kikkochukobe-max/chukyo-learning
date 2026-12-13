<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/kakomon_common.php';

// 私立高校 過去問の記録に「解答用紙を回収した」のチェックを付ける／外す（講師だけ）。
//  {log_id, collected:true|false} → {ok, collected, label}（label は回収した日「11/21」。外したら null）
// 権限: 担当教室の生徒のみ（super_admin は全教室）。kakomon_teacher.php を見られる講師なら付けられる。
// 列は db/migrations/migrate_kakomon_sheet_collected.sql。

require_post();
$actor = require_login(['teacher']);
$teacherId = (int)$actor['id'];

$input = json_input();
$logId = isset($input['log_id']) ? (int)$input['log_id'] : 0;
if ($logId <= 0 || !array_key_exists('collected', $input)) {
    json_response(['ok' => false, 'error' => 'invalid_request'], 400);
}
$collected = (bool)$input['collected'];

$pdo = db();
if (!kakomon_ready($pdo) || !kakomon_collect_ready($pdo)) {
    json_response(['ok' => false, 'error' => 'schema_not_ready'], 503);
}

$stmt = $pdo->prepare('SELECT student_id FROM kakomon_logs WHERE log_id = :id');
$stmt->execute(['id' => $logId]);
$studentId = $stmt->fetchColumn();
if ($studentId === false) {
    json_response(['ok' => false, 'error' => 'not_found'], 404);
}
if (!kakomon_teacher_can_view($pdo, $teacherId, (int)$studentId)) {
    json_response(['ok' => false, 'error' => 'forbidden'], 403);
}

// updated_at は「生徒が記録をなおした時刻」のまま残す（ON UPDATE で動かさない）
if ($collected) {
    $stmt = $pdo->prepare(
        'UPDATE kakomon_logs SET sheet_collected_at = NOW(), sheet_collected_by = :tid, updated_at = updated_at
         WHERE log_id = :id'
    );
    $stmt->execute(['tid' => $teacherId, 'id' => $logId]);
} else {
    $stmt = $pdo->prepare(
        'UPDATE kakomon_logs SET sheet_collected_at = NULL, sheet_collected_by = NULL, updated_at = updated_at
         WHERE log_id = :id'
    );
    $stmt->execute(['id' => $logId]);
}

$stmt = $pdo->prepare('SELECT sheet_collected_at FROM kakomon_logs WHERE log_id = :id');
$stmt->execute(['id' => $logId]);
$at = $stmt->fetchColumn();

json_response([
    'ok'        => true,
    'collected' => $at !== null && $at !== false,
    'label'     => ($at !== null && $at !== false) ? kakomon_date_label((string)$at) : null,
]);
