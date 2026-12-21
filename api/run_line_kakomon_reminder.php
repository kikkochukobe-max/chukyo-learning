#!/usr/local/php/8.3/bin/php
<?php
declare(strict_types=1);

// ============================================================
// 過去問の記録の催促を、公式LINEで生徒に送る（週1回）。
// Heteml の cron で毎週1回実行する（例: 日曜 19:00 → 「0 19 * * 0」）。
//
// ⚠ **1行目の「#!/usr/local/php/8.3/bin/php」を消さないこと**。
//   Heteml の cron 設定は「実行ファイルのパス」しか書けず、ファイルを直接実行する。
//   何で動かすかは1行目で決まるので、この行が無いと PHP として動かず、何も送られない
//   （エラーは cron のメールにしか出ない。2026-12 に保守会社のテストで判明し、本番に入れてもらった）。
//   条件はほかに2つ: パーミッション 700 ／ 改行は LF（.gitattributes で固定。CRLF だと1行目が
//   「…php\r」と読まれて動かない）。本番の PHP のバージョンを上げたら、この行の 8.3 も合わせる。
//
// 送る相手: LINE連携をした、在籍中（is_active=1）の中3の生徒全員。
//   中3かどうかは students.grade で見る（kakomon_is_js3。卒塾・進級したら届かなくなる）。
// 文面は api/line_common.php の LINE_KAKOMON_TEXT。
// 1人に1通＝月の通数を「人数」ぶん使う（無料プランは月200通。塾の一斉配信と同じ枠）。
//
// cron の登録（保守会社に設定してもらう。Heteml は実行ファイルのパスだけを書く）:
//   /web/…/api/run_line_kakomon_reminder.php （それより前のパスは Heteml が補う）
// Web からも動かせるが（curl -s "https://chukyokobetsu.com/api/run_line_kakomon_reminder.php?token=..."）、
// 直接URLで叩かれないよう、Web経由は ?token=... が config の batch_token（無ければ xp_batch_token）と
// 一致した時だけ動く。
// 二重に送らない: 6日以内に同じおしらせを送れた生徒は飛ばす（cron が2回動いても1通）。
//   同時に2本動いたときは GET_LOCK で後から来た方が何もせず終わる。
// ⚠ cron は上のファイル直接実行（CLI）で頼むこと。curl の ?token= はトークンがアクセスログに平文で残る。
// 送れなかった理由は line_push_logs.error と、このバッチの出力（cron のメール）に残る。
// ============================================================

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/kakomon_common.php';
require_once __DIR__ . '/line_common.php';

$isCli = (PHP_SAPI === 'cli');

if (!$isCli) {
    $config = require config_path();
    $expected = $config['batch_token'] ?? ($config['xp_batch_token'] ?? '');
    $given = (string)($_GET['token'] ?? '');
    header('Content-Type: text/plain; charset=utf-8');
    if ($expected === '' || !hash_equals((string)$expected, $given)) {
        http_response_code(403);
        echo "forbidden\n";
        exit;
    }
}

$pdo = db();
if (!line_enabled($pdo)) {
    $msg = "[line] 送れません: migrate_line_link.sql の実行と、config.php の line_channel_secret / line_channel_access_token / line_basic_id を確かめてください\n";
    error_log(trim($msg));
    if (!$isCli) {
        http_response_code(500);
    }
    echo $msg;
    exit;
}

// 二重起動止め: 2本が同時に動くと、どちらも「6日以内に送っていない」と読んで2通届く。
// MySQL の名前つきロック（接続が切れれば自動で外れる）を取れなかったら何もしない
if ((int)$pdo->query("SELECT GET_LOCK('chukyo_line_kakomon_reminder', 0)")->fetchColumn() !== 1) {
    $msg = "[line] ほかの送信がまだ動いているので、今回は送りませんでした\n";
    error_log(trim($msg));
    echo $msg;
    exit;
}

$rows = $pdo->query(
    'SELECT s.student_id, s.login_id, s.student_name, s.grade, ll.line_user_id,
            (SELECT MAX(p.sent_at) FROM line_push_logs p
              WHERE p.student_id = s.student_id AND p.kind = ' . $pdo->quote(LINE_KIND_KAKOMON) . '
                AND p.ok = 1 AND p.sent_at > DATE_SUB(NOW(), INTERVAL 6 DAY)) AS recent
       FROM line_links ll
       JOIN students s ON s.student_id = ll.student_id
      WHERE s.is_active = 1
      ORDER BY s.login_id'
)->fetchAll();

$log = $pdo->prepare(
    'INSERT INTO line_push_logs (student_id, kind, ok, error, sent_at) VALUES (:sid, :k, :ok, :err, NOW())'
);

$sent = 0;
$failed = 0;
$skipped = 0;
$out = '';
foreach ($rows as $r) {
    if (!kakomon_is_js3($r['grade'])) {
        continue;
    }
    if ($r['recent'] !== null) {
        $skipped++;
        continue;
    }
    $text = str_replace('{name}', (string)$r['student_name'], LINE_KAKOMON_TEXT);
    [$status, $res] = line_push_text((string)$r['line_user_id'], $text);
    $ok = $status === 200;
    $log->execute([
        'sid' => (int)$r['student_id'], 'k' => LINE_KIND_KAKOMON, 'ok' => $ok ? 1 : 0,
        'err' => $ok ? null : mb_substr($status . ' ' . $res, 0, 250),
    ]);
    if ($ok) {
        $sent++;
        continue;
    }
    $failed++;
    $out .= sprintf("  送れなかった: %s %s（%d %s）\n", $r['login_id'], $r['student_name'], $status, mb_substr($res, 0, 120));
    // 429 = 月の通数の上限か、送りすぎ。残りも送れないので止める
    if ($status === 429) {
        $out .= "  月の通数の上限に達したため、ここで止めました\n";
        break;
    }
}

$msg = sprintf("[line] %s: 過去問の催促 %d 人に送信、失敗 %d、今週送信ずみで飛ばした %d\n",
    date('Y-m-d H:i:s'), $sent, $failed, $skipped) . $out;
error_log(sprintf('[line] kakomon reminder sent=%d failed=%d skipped=%d', $sent, $failed, $skipped));
echo $msg;
