<?php
declare(strict_types=1);

// 塾の公式LINE（Messaging API）から生徒へおしらせを送るための共通部分。
//   ・連携: 生徒が /kakomon.php で6桁の連携コードを出す → 公式LINEに送る →
//           api/line_webhook.php が userId を line_links に入れる
//   ・送信: api/run_line_kakomon_reminder.php（Heteml の cron で週1回）が push する
// 表は db/migrations/migrate_line_link.sql。
//
// config.php に足すもの（LINE Developers のチャネル「Messaging API設定」「チャネル基本設定」から写す）:
//   'line_channel_secret'       => '…',   // チャネルシークレット（webhook の署名の確かめに使う）
//   'line_channel_access_token' => '…',   // チャネルアクセストークン（長期）
//   'line_basic_id'             => '@xxxxxxx',  // 公式アカウントのベーシックID（@ から）
// どれかが無いあいだは、過去問ページに連携の欄を出さない（line_enabled()）。
//
// ⚠ push は「受け取った人数」ぶん月の通数を使う（無料プランは月200通。塾の一斉配信と同じ枠）。
//   webhook への返信（reply）は通数に数えない。

const LINE_CODE_MINUTES = 30;                 // 連携コードの有効時間
// 連携コードの総当たり止め: 同じ LINE の userId が LINE_FAIL_WINDOW_MIN 分のあいだに
// LINE_FAIL_MAX 回まちがえたら、そのあいだはコードを受けつけない（1人で1時間に5回しか試せない）
const LINE_FAIL_MAX        = 5;
const LINE_FAIL_WINDOW_MIN = 60;
const LINE_KIND_KAKOMON = 'kakomon_weekly';   // 過去問の記録の催促（line_push_logs.kind）
const LINE_KAKOMON_URL  = 'https://chukyokobetsu.com/kakomon.php';

// 毎週のおしらせの文面。{name} は生徒の名前に置きかわる（文面を変えるときはここだけ直す）
const LINE_KAKOMON_TEXT = "{name}さん、今週も過去問おつかれさま！\n"
    . "解いた過去問は、点数と「できたところ」「できなかったところ」を記録しておこう。\n"
    . "まだの回があれば、今のうちに書いてね。\n"
    . "▶ " . LINE_KAKOMON_URL;

function line_config(): array
{
    static $c = null;
    if ($c === null) {
        $all = file_exists(config_path()) ? (require config_path()) : [];
        $c = [
            'secret'   => (string)($all['line_channel_secret'] ?? ''),
            'token'    => (string)($all['line_channel_access_token'] ?? ''),
            'basic_id' => (string)($all['line_basic_id'] ?? ''),
        ];
    }
    return $c;
}

// 表があるか（migrate_line_link.sql）
function line_ready(PDO $pdo): bool
{
    static $ready = null;
    if ($ready === null) {
        $ready = table_has_column($pdo, 'line_links', 'line_user_id')
            && table_has_column($pdo, 'line_link_codes', 'code')
            && table_has_column($pdo, 'line_push_logs', 'kind');
    }
    return $ready;
}

// まちがいを数える表があるか（migrate_line_link.sql の line_link_fails。あとから足した表なので
// line_ready() には入れない＝無いあいだも連携は動く。webhook が error_log で知らせる）
function line_fails_ready(PDO $pdo): bool
{
    static $ready = null;
    if ($ready === null) {
        $ready = table_has_column($pdo, 'line_link_fails', 'line_user_id');
    }
    return $ready;
}

// この userId が直近 LINE_FAIL_WINDOW_MIN 分にまちがえた回数
function line_recent_fails(PDO $pdo, string $userId): int
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM line_link_fails
          WHERE line_user_id = :u AND failed_at > DATE_SUB(NOW(), INTERVAL ' . LINE_FAIL_WINDOW_MIN . ' MINUTE)'
    );
    $stmt->execute(['u' => $userId]);
    return (int)$stmt->fetchColumn();
}

// まちがいを1回記録する（ついでに1日より古い行を掃除する）
function line_record_fail(PDO $pdo, string $userId): void
{
    $pdo->prepare('INSERT INTO line_link_fails (line_user_id, failed_at) VALUES (:u, NOW())')
        ->execute(['u' => $userId]);
    $pdo->exec('DELETE FROM line_link_fails WHERE failed_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
}

// 表もあり config も書いてある＝生徒に連携の欄を出してよい
function line_enabled(PDO $pdo): bool
{
    $c = line_config();
    return $c['secret'] !== '' && $c['token'] !== '' && $c['basic_id'] !== '' && line_ready($pdo);
}

// 友だち追加のURL（ベーシックIDの @ を %40 にする）
function line_friend_url(): string
{
    return 'https://line.me/R/ti/p/' . rawurlencode(line_config()['basic_id']);
}

// 公式アカウントあてのトーク画面を、文を入れた状態で開くURL（生徒は送信を押すだけ）
function line_oa_message_url(string $text): string
{
    return 'https://line.me/R/oaMessage/' . rawurlencode(line_config()['basic_id']) . '/?' . rawurlencode($text);
}

// 生徒ページに渡す連携の状態
function line_student_state(PDO $pdo, int $studentId): array
{
    if (!line_enabled($pdo)) {
        return ['enabled' => false];
    }
    $stmt = $pdo->prepare('SELECT linked_at FROM line_links WHERE student_id = :sid');
    $stmt->execute(['sid' => $studentId]);
    $at = $stmt->fetchColumn();
    return [
        'enabled'    => true,
        'linked'     => $at !== false,
        'linked_at'  => $at !== false ? date('n/j', strtotime((string)$at)) : null,
        'friend_url' => line_friend_url(),
    ];
}

// 連携コードを出す（その生徒の古いコードは消す）。6桁がほかの生徒と重なったら引き直す
function line_issue_code(PDO $pdo, int $studentId): string
{
    $pdo->prepare('DELETE FROM line_link_codes WHERE student_id = :sid OR expires_at < NOW()')
        ->execute(['sid' => $studentId]);
    $ins = $pdo->prepare(
        'INSERT INTO line_link_codes (code, student_id, expires_at)
         VALUES (:c, :sid, DATE_ADD(NOW(), INTERVAL ' . LINE_CODE_MINUTES . ' MINUTE))'
    );
    for ($i = 0; $i < 20; $i++) {
        $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        try {
            $ins->execute(['c' => $code, 'sid' => $studentId]);
            return $code;
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') {
                throw $e;
            }
        }
    }
    throw new RuntimeException('line code collision');
}

// LINE の API を呼ぶ。返り値 [HTTPステータス, 応答本文]
function line_api(string $path, array $body): array
{
    $ch = curl_init('https://api.line.me' . $path);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . line_config()['token'],
        ],
        CURLOPT_POSTFIELDS     => json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 15,
    ]);
    $res = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($res === false) {
        return [0, $err];
    }
    return [$status, (string)$res];
}

function line_push_text(string $userId, string $text): array
{
    return line_api('/v2/bot/message/push', ['to' => $userId, 'messages' => [['type' => 'text', 'text' => $text]]]);
}

function line_reply_text(string $replyToken, string $text): array
{
    return line_api('/v2/bot/message/reply', ['replyToken' => $replyToken, 'messages' => [['type' => 'text', 'text' => $text]]]);
}
