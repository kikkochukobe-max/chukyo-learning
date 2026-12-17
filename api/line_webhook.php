<?php
declare(strict_types=1);

// 公式LINEの Webhook（LINE Developers の「Webhook URL」に
//   https://chukyokobetsu.com/api/line_webhook.php
// を入れ、「Webhookの利用」をオンにする）。
//
// することは2つだけ:
//   ・「連携コード 123456」（数字6桁だけでも可）が届いたら、そのコードを出した生徒と送り主の userId をひもづけて返信する
//   ・ブロック（unfollow）されたら、その userId のひもづけを消す
// 総当たり止め: 同じ userId が1時間に5回まちがえたら、そのあいだはコードを受けつけない
//   （LINE_FAIL_MAX / LINE_FAIL_WINDOW_MIN。まちがいは line_link_fails に入る）
// ほかのメッセージには何もしない＝塾のチャット（1対1のやりとり）はこれまでどおり管理画面で続けられる。
// 返信（reply）は月の通数に数えない。

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/line_common.php';

$body = (string)file_get_contents('php://input');
$cfg = line_config();

// 署名の確かめ（チャネルシークレットで HMAC-SHA256 → base64）。合わなければ何もしない
$sig = (string)($_SERVER['HTTP_X_LINE_SIGNATURE'] ?? '');
if ($cfg['secret'] === '' || $sig === ''
    || !hash_equals(base64_encode(hash_hmac('sha256', $body, $cfg['secret'], true)), $sig)) {
    http_response_code(400);
    exit;
}

$data = json_decode($body, true);
$events = is_array($data) && isset($data['events']) && is_array($data['events']) ? $data['events'] : [];
// 「検証」ボタンは events が空で来る
if (!$events) {
    http_response_code(200);
    exit;
}

$pdo = db();
if (!line_ready($pdo)) {
    error_log('[line] line_links がありません。db/migrations/migrate_line_link.sql を実行してください');
    http_response_code(200);
    exit;
}

foreach ($events as $ev) {
    $type = (string)($ev['type'] ?? '');
    $src = $ev['source'] ?? [];
    if (($src['type'] ?? '') !== 'user' || empty($src['userId'])) {
        continue;   // グループ・トークルームは相手にしない
    }
    $userId = (string)$src['userId'];

    if ($type === 'unfollow') {
        $pdo->prepare('DELETE FROM line_links WHERE line_user_id = :u')->execute(['u' => $userId]);
        continue;
    }
    if ($type !== 'message' || ($ev['message']['type'] ?? '') !== 'text') {
        continue;
    }

    // 全角数字・空白をそろえてから、コードだけのメッセージかを見る
    $text = trim(mb_convert_kana((string)$ev['message']['text'], 'ns', 'UTF-8'));
    if (!preg_match('/^(?:連携コード)?\s*[:：]?\s*(\d{6})$/u', $text, $m)) {
        continue;
    }
    $replyToken = (string)($ev['replyToken'] ?? '');

    // 総当たり止め: 誰でも友だち追加して数字を送れるので、まちがいが続いた userId はしばらく受けつけない
    // （コードを照合する前に止める＝ロック中は当たりのコードでも連携しない）
    $countFails = line_fails_ready($pdo);
    if (!$countFails) {
        error_log('[line] line_link_fails がありません。db/migrations/migrate_line_link.sql をもう一度実行してください（連携コードの総当たりを止められません）');
    } elseif (line_recent_fails($pdo, $userId) >= LINE_FAIL_MAX) {
        error_log('[line] 連携コードのまちがいが続いたため受けつけませんでした: ' . $userId);
        if ($replyToken !== '') {
            line_reply_text($replyToken, "連携コードのまちがいが続いたため、しばらく受けつけません。\n"
                . "1時間ほどたってから、過去問の記録のページで新しいコードを出して送ってください。");
        }
        continue;
    }

    $stmt = $pdo->prepare(
        'SELECT c.student_id, s.student_name FROM line_link_codes c
           JOIN students s ON s.student_id = c.student_id
          WHERE c.code = :c AND c.expires_at >= NOW() AND s.is_active = 1'
    );
    $stmt->execute(['c' => $m[1]]);
    $row = $stmt->fetch();

    if (!$row) {
        if ($countFails) {
            line_record_fail($pdo, $userId);
        }
        if ($replyToken !== '') {
            line_reply_text($replyToken, "連携コードが見つかりませんでした。\n"
                . "コードは " . LINE_CODE_MINUTES . " 分で使えなくなります。過去問の記録のページで、もう一度コードを出してください。");
        }
        continue;
    }

    $sid = (int)$row['student_id'];
    $pdo->prepare(
        'INSERT INTO line_links (student_id, line_user_id, linked_at) VALUES (:sid, :u, NOW())
         ON DUPLICATE KEY UPDATE line_user_id = :u2, linked_at = NOW()'
    )->execute(['sid' => $sid, 'u' => $userId, 'u2' => $userId]);
    $pdo->prepare('DELETE FROM line_link_codes WHERE student_id = :sid')->execute(['sid' => $sid]);

    if ($replyToken !== '') {
        line_reply_text($replyToken, $row['student_name'] . "さんのLINE連携ができました。\n"
            . "これから毎週1回、過去問の記録のおしらせが届きます。");
    }
}

http_response_code(200);
