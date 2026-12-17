<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/kakomon_common.php';

// 私立の過去問の「受ける科目」（5科／3科＝推薦）を切りかえる（講師だけ）。
// 全体の進捗(%) の分母（登録した高校の数 × 受ける科目の数 × 4年分 × 3周）が変わる。
//  {student_id, plan:'five'|'three'} → {ok, plan, progress}
// 権限: 担当教室の生徒のみ（super_admin は全教室）。kakomon_teacher.php を見られる講師なら切りかえられる。
// 表は db/migrations/migrate_kakomon_subject_plan.sql。

require_post();
$actor = require_login(['teacher']);
$teacherId = (int)$actor['id'];

$input = json_input();
$studentId = isset($input['student_id']) ? (int)$input['student_id'] : 0;
$plan = (string)($input['plan'] ?? '');
if ($studentId <= 0 || !isset(KAKOMON_SUBJECT_PLANS[$plan])) {
    json_response(['ok' => false, 'error' => 'invalid_request'], 400);
}

$pdo = db();
if (!kakomon_ready($pdo) || !kakomon_subject_plan_ready($pdo)) {
    json_response(['ok' => false, 'error' => 'schema_not_ready'], 503);
}
if (!kakomon_teacher_can_view($pdo, $teacherId, $studentId)) {
    json_response(['ok' => false, 'error' => 'forbidden'], 403);
}

// 5科に戻したときも行は残す（だれがいつ切りかえたかが残る）
$stmt = $pdo->prepare(
    'INSERT INTO kakomon_subject_plan (student_id, subject_plan, updated_by, updated_at)
     VALUES (:sid, :p, :tid, NOW())
     ON DUPLICATE KEY UPDATE subject_plan = :p2, updated_by = :tid2, updated_at = NOW()'
);
$stmt->execute(['sid' => $studentId, 'p' => $plan, 'tid' => $teacherId, 'p2' => $plan, 'tid2' => $teacherId]);

json_response(['ok' => true, 'plan' => $plan, 'progress' => kakomon_state($pdo, $studentId)['progress']]);
