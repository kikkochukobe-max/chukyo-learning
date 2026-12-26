<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/kakomon_common.php';

// 過去問の進捗の「講師メモ」を保存する（講師だけ。生徒・保護者の画面には出さない）。
//  {student_id, memo, base} → {ok, memo, by, label}
//  base = 画面を開いたとき（前に保存したとき）の本文。いまDBにある本文と違えば、ほかの講師が
//  先に書きかえているので保存せず 409 conflict（いまの本文を返す）。メモは講師どうしで1つを共有するため。
// 権限: 担当教室の生徒のみ（super_admin は全教室）。
// 表は db/migrations/migrate_kakomon_teacher_memo.sql。

require_post();
$actor = require_login(['teacher']);
$teacherId = (int)$actor['id'];

$input = json_input();
$studentId = isset($input['student_id']) ? (int)$input['student_id'] : 0;
if ($studentId <= 0 || !is_string($input['memo'] ?? null) || !is_string($input['base'] ?? null)) {
    json_response(['ok' => false, 'error' => 'invalid_request'], 400);
}
$norm = fn(string $s): string => trim(str_replace(["\r\n", "\r"], "\n", $s));
$memo = $norm($input['memo']);
if (mb_strlen($memo) > KAKOMON_MEMO_MAX) {
    json_response(['ok' => false, 'error' => 'text_too_long'], 400);
}

$pdo = db();
if (!kakomon_ready($pdo) || !kakomon_memo_ready($pdo)) {
    json_response(['ok' => false, 'error' => 'schema_not_ready'], 503);
}
if (!kakomon_teacher_can_view($pdo, $teacherId, $studentId)) {
    json_response(['ok' => false, 'error' => 'forbidden'], 403);
}

$cur = kakomon_memo_of($pdo, $studentId);
if ($cur['memo'] !== $norm($input['base']) && $cur['memo'] !== $memo) {
    json_response(['ok' => false, 'error' => 'conflict'] + $cur, 409);
}

$stmt = $pdo->prepare(
    'INSERT INTO kakomon_teacher_memo (student_id, memo, updated_by, updated_at)
     VALUES (:sid, :m, :tid, NOW())
     ON DUPLICATE KEY UPDATE memo = :m2, updated_by = :tid2, updated_at = NOW()'
);
$stmt->execute(['sid' => $studentId, 'm' => $memo, 'tid' => $teacherId, 'm2' => $memo, 'tid2' => $teacherId]);

json_response(['ok' => true] + kakomon_memo_of($pdo, $studentId));
