<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/line_common.php';

// 生徒の LINE 連携（/kakomon.php の「LINEでおしらせを受けとる」が呼ぶ）。生徒だけ。
//  {action:'status'} → {ok, line}                       連携できたかの確かめ
//  {action:'issue'}  → {ok, line, code, message_url}    連携コードを出す（30分・1回かぎり）
//  {action:'unlink'} → {ok, line}                       連携をやめる（おしらせが届かなくなる）
// ひもづけそのものは、生徒がコードを公式LINEに送ったときに api/line_webhook.php が入れる。

require_post();
$actor = require_login(['student']);
$studentId = (int)$actor['id'];

$pdo = db();
if (!line_enabled($pdo)) {
    json_response(['ok' => false, 'error' => 'schema_not_ready'], 503);
}

$action = (string)(json_input()['action'] ?? '');

if ($action === 'issue') {
    $code = line_issue_code($pdo, $studentId);
    json_response([
        'ok'          => true,
        'line'        => line_student_state($pdo, $studentId),
        'code'        => $code,
        'minutes'     => LINE_CODE_MINUTES,
        'message_url' => line_oa_message_url('連携コード ' . $code),
    ]);
}

if ($action === 'unlink') {
    $pdo->prepare('DELETE FROM line_links WHERE student_id = :sid')->execute(['sid' => $studentId]);
    $pdo->prepare('DELETE FROM line_link_codes WHERE student_id = :sid')->execute(['sid' => $studentId]);
    json_response(['ok' => true, 'line' => line_student_state($pdo, $studentId)]);
}

if ($action === 'status') {
    json_response(['ok' => true, 'line' => line_student_state($pdo, $studentId)]);
}

json_response(['ok' => false, 'error' => 'invalid_request'], 400);
