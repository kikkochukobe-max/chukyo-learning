<?php
declare(strict_types=1);

// 過去問の記録の共通定義。
//   私立: kakomon_schools / kakomon_logs / kakomon_pace（db/migrations/migrate_kakomon.sql）
//         kakomon_subject_plan（受ける科目 5科／3科。db/migrations/migrate_kakomon_subject_plan.sql）
//   公立: kakomon_public_logs / kakomon_public_pace（db/migrations/migrate_kakomon_public.sql）
// 生徒ページ kakomon.php・生徒API save_kakomon.php・講師ページ kakomon_teacher.php・mypage.php が読む。
// 科目名や進み具合の文言を1か所にまとめておかないと、画面ごとに表記がブレる。
// 年度はどの画面も西暦だけで出す（「2026年度」。和暦は併記しない）。

// 科目。並びは国数英理社（私立は3科＝国数英の学校が多いので、理社は後ろ）
const KAKOMON_SUBJECTS = [
    'japanese' => '国語',
    'math'     => '数学',
    'english'  => '英語',
    'science'  => '理科',
    'social'   => '社会',
];

// 志望校マスター target_schools.region の地区（db/migrations/migrate_target_school_region.sql）。
// 並びは「高校を追加」のプルダウンで見出しを出す順。ここに無い値・NULL は最後の「その他」にまとめる
const SCHOOL_REGIONS = [
    // 私立（db/seeds/seed_target_schools_private_aichi.sql）
    'nagoya' => '名古屋地区',
    'owari'  => '尾張地区',
    'mikawa' => '三河地区',
    // 公立〈普通科〉尾張学区（db/seeds/seed_target_schools_public_owari.sql）
    'owari1a' => '尾張学区 1群 Aグループ',
    'owari1b' => '尾張学区 1群 Bグループ',
    'owari2a' => '尾張学区 2群 Aグループ',
    'owari2b' => '尾張学区 2群 Bグループ',
    // 公立〈専門学科〉尾張学区（db/seeds/seed_target_schools_public_owari_senmon.sql）
    'owarisp' => '尾張学区 専門学科',
];

// 「計算問題だけの正答率」を書ける科目（任意の欄。列 calc_rate は migrate_kakomon_calc.sql）。
// 得点全体とは別に、計算の取りこぼしだけを追えるようにする
const KAKOMON_CALC_SUBJECT = 'math';

// 見出しに「あわせて出す」地区。1・2群共通校（owari12a/b）は1校として登録し、
// 1群・2群どちらの見出しにも出す（生徒は自分の群の見出しで探すため）
const SCHOOL_REGION_ALSO = [
    'owari1a' => ['owari12a'],
    'owari1b' => ['owari12b'],
    'owari2a' => ['owari12a'],
    'owari2b' => ['owari12b'],
];

// region 列に入っていてよい値（見出しそのもの＋あわせて出すだけの値）
function kakomon_region_ok(?string $r): bool
{
    if ($r === null || $r === '') {
        return false;
    }
    if (isset(SCHOOL_REGIONS[$r])) {
        return true;
    }
    foreach (SCHOOL_REGION_ALSO as $also) {
        if (in_array($r, $also, true)) {
            return true;
        }
    }
    return false;
}

// 何周目まで記録できるか（1〜4周目）
const KAKOMON_LAPS = 4;

// 全体の進み具合（生徒が自分で選ぶ）
const KAKOMON_PACES = [
    'fast'   => '早い',
    'normal' => '普通',
    'slow'   => '遅い',
];

const KAKOMON_PACE_DESCS = [
    'fast'   => '予定より進んでいる',
    'normal' => '予定どおり',
    'slow'   => '予定より遅れている',
];

// 生徒の画面で選べる年度の数（最新の年度から何年度ぶんさかのぼるか）
// 6年度ぶん（それより前の年度の記録も保存・表示はできる＝kakomon_year_ok() は30年度まで受け付け、
// 古い記録を「なおす」ときはその年度を選択肢に足す）
const KAKOMON_YEAR_SPAN = 6;

// できたところ／できなかったところ の文字数上限（列は VARCHAR(500)）
const KAKOMON_TEXT_MAX = 500;

// 1人が登録できる高校の数の上限。生徒が受けられる私立は最大3校（公立を入れて5校）なので3
const KAKOMON_MAX_SCHOOLS = 3;

// 講師メモの文字数の上限（列は VARCHAR(1000)）
const KAKOMON_MEMO_MAX = 1000;

// 満点の上限（列は SMALLINT UNSIGNED。誤入力の 10000 点などを弾く）
const KAKOMON_SCORE_MAX = 1000;

// ---- 全体の進捗（私立） ----
// 進捗(%) = 解いた科目数 ÷（登録した高校の数 × 受ける科目の数 × KAKOMON_TARGET_YEARS 年分 × KAKOMON_TARGET_LAPS 周）。切り捨て。
//  ・「解いた科目」は 高校×年度×科目×周目 の記録1つで1と数える。数えるのは KAKOMON_TARGET_LAPS 周目まで（4周目は数えない）。
//  ・1つの高校×科目で数えるのは 年度×周 の分母ぶん（12）まで（5年度以上解いても100%を超えない）。
//  ・受ける科目に入っていない科目の記録（3科の生徒の理科・社会）は数えない。
// 計算は kakomon_progress() の1本だけ（生徒ページ・講師の一覧・講師の個人ページが同じ数字を出す）。
const KAKOMON_TARGET_YEARS = 4;
const KAKOMON_TARGET_LAPS = 3;

// 受ける科目。講師があとから切りかえる（kakomon_subject_plan に行が無い生徒は KAKOMON_SUBJECT_PLAN_DEFAULT）。
// 推薦の生徒は国数英の3科
const KAKOMON_SUBJECT_PLANS = [
    'five'  => ['label' => '5科', 'desc' => '国数英理社', 'subjects' => ['japanese', 'math', 'english', 'science', 'social']],
    'three' => ['label' => '3科（推薦）', 'desc' => '国数英', 'subjects' => ['japanese', 'math', 'english']],
];
const KAKOMON_SUBJECT_PLAN_DEFAULT = 'five';

// ---- 公立（愛知県公立高校入試。学力検査は県内共通なので高校は持たない） ----
// 各教科の満点
const KAKOMON_PUBLIC_MAX = 22;

// 2022年度まではAグループ・Bグループの2回、2023年度から1回。
// この年度以前は A/B を選ばせ、より後は ''（1回）として持つ
const KAKOMON_PUBLIC_AB_LAST_YEAR = 2022;

// 受ける公立高校の登録の上限（受けられるのは私立3校＋公立2校）
const KAKOMON_PUBLIC_MAX_SCHOOLS = 2;

const KAKOMON_PUBLIC_GROUPS = [
    'A' => 'Aグループ',
    'B' => 'Bグループ',
];

// テーブルがあるか。migrate_kakomon.sql を流す前に PHP だけ上がっても
// 画面が落ちないようにするための判定（無ければ「準備中」を出す）。
function kakomon_ready(PDO $pdo): bool
{
    static $ready = null;
    if ($ready === null) {
        $ready = table_has_column($pdo, 'kakomon_schools', 'kschool_id')
            && table_has_column($pdo, 'kakomon_logs', 'log_id')
            && table_has_column($pdo, 'kakomon_pace', 'pace');
    }
    return $ready;
}

// 公立のテーブルがあるか（migrate_kakomon_public.sql）。無ければ公立タブだけ「準備中」
function kakomon_public_ready(PDO $pdo): bool
{
    static $ready = null;
    if ($ready === null) {
        $ready = table_has_column($pdo, 'kakomon_public_logs', 'exam_group')
            && table_has_column($pdo, 'kakomon_public_schools', 'pschool_id')
            && table_has_column($pdo, 'kakomon_public_pace', 'pace');
    }
    return $ready;
}

// 「計算問題だけの正答率」の列 calc_rate があるか（migrate_kakomon_calc.sql）。$public で公立の表を見る。
// 無ければ画面に欄を出さず、保存でも触れない（SQLを流す前に PHP だけ上がっても落ちない）
function kakomon_calc_ready(PDO $pdo, bool $public = false): bool
{
    return table_has_column($pdo, $public ? 'kakomon_public_logs' : 'kakomon_logs', 'calc_rate');
}

// 私立の記録に「解答用紙を回収したか」の列があるか（migrate_kakomon_sheet_collected.sql）。
// 無ければ講師画面にチェック欄を出さない
function kakomon_collect_ready(PDO $pdo): bool
{
    static $ready = null;
    if ($ready === null) {
        $ready = table_has_column($pdo, 'kakomon_logs', 'sheet_collected_at');
    }
    return $ready;
}

// 受ける科目（5科／3科）の表があるか（migrate_kakomon_subject_plan.sql）。
// 無ければ全員 5科 で数え、講師画面に切りかえを出さない
function kakomon_subject_plan_ready(PDO $pdo): bool
{
    static $ready = null;
    if ($ready === null) {
        $ready = table_has_column($pdo, 'kakomon_subject_plan', 'subject_plan');
    }
    return $ready;
}

// 講師メモの表があるか（migrate_kakomon_teacher_memo.sql）。無ければ講師画面にメモ欄を出さない
function kakomon_memo_ready(PDO $pdo): bool
{
    static $ready = null;
    if ($ready === null) {
        $ready = table_has_column($pdo, 'kakomon_teacher_memo', 'memo');
    }
    return $ready;
}

// 1人ぶんの講師メモ（まだ無ければ memo=''）。
// ⚠ 講師だけが見るもの。kakomon_state() は生徒の画面にもそのまま渡るので、あちらには絶対に入れない
function kakomon_memo_of(PDO $pdo, int $studentId): array
{
    $stmt = $pdo->prepare(
        'SELECT m.memo, m.updated_at, t.teacher_name
         FROM kakomon_teacher_memo m LEFT JOIN teachers t ON t.teacher_id = m.updated_by
         WHERE m.student_id = :sid'
    );
    $stmt->execute(['sid' => $studentId]);
    $r = $stmt->fetch();
    return [
        'memo'  => $r ? (string)$r['memo'] : '',
        'by'    => $r && $r['teacher_name'] !== null ? (string)$r['teacher_name'] : null,
        'label' => $r ? kakomon_date_label((string)$r['updated_at']) : null,
    ];
}

// 受ける科目のキーとして正しければそのまま、ほか（NULL・知らない値）は既定の 5科
function kakomon_subject_plan_key(?string $plan): string
{
    return ($plan !== null && isset(KAKOMON_SUBJECT_PLANS[$plan])) ? $plan : KAKOMON_SUBJECT_PLAN_DEFAULT;
}

// 1人ぶんの受ける科目（表が無い・行が無いなら 5科）
function kakomon_subject_plan_of(PDO $pdo, int $studentId): string
{
    if (!kakomon_subject_plan_ready($pdo)) {
        return KAKOMON_SUBJECT_PLAN_DEFAULT;
    }
    $stmt = $pdo->prepare('SELECT subject_plan FROM kakomon_subject_plan WHERE student_id = :sid');
    $stmt->execute(['sid' => $studentId]);
    $p = $stmt->fetchColumn();
    return kakomon_subject_plan_key($p === false ? null : (string)$p);
}

// 全体の進捗（私立）。計算の約束は KAKOMON_TARGET_YEARS のところに書いた。
//   $schoolIds  登録した高校（kakomon_schools.kschool_id）の並び
//   $solved     [kschool_id][subject] = 記録の数（KAKOMON_TARGET_LAPS 周目までのもの。年度×周目で1つ）
// 高校が0校なら total=0・pct=null（画面は進捗を出さない）。
function kakomon_progress(array $schoolIds, array $solved, string $plan): array
{
    $plan = kakomon_subject_plan_key($plan);
    $subjects = KAKOMON_SUBJECT_PLANS[$plan]['subjects'];
    $perSubj = KAKOMON_TARGET_YEARS * KAKOMON_TARGET_LAPS;   // 1校×1科目あたりの分母（4年×3周＝12）
    $per = count($subjects) * $perSubj;                       // 1校あたりの分母
    $done = 0;
    $schools = [];
    foreach ($schoolIds as $id) {
        $id = (int)$id;
        $d = 0;
        foreach ($subjects as $k) {
            $d += min((int)($solved[$id][$k] ?? 0), $perSubj);
        }
        $schools[] = ['id' => $id, 'done' => $d, 'total' => $per, 'pct' => intdiv(100 * $d, $per)];
        $done += $d;
    }
    $total = $per * count($schools);
    return [
        'plan'       => $plan,
        'plan_label' => KAKOMON_SUBJECT_PLANS[$plan]['label'],
        'plan_desc'  => KAKOMON_SUBJECT_PLANS[$plan]['desc'],
        'n_schools'  => count($schools),
        'n_subjects' => count($subjects),
        'years'      => KAKOMON_TARGET_YEARS,
        'laps'       => KAKOMON_TARGET_LAPS,
        'done'       => $done,
        'total'      => $total,
        'pct'        => $total > 0 ? intdiv(100 * $done, $total) : null,
        'schools'    => $schools,
    ];
}

// 公立の点数（22点満点）→ 得点率(%)
function kakomon_public_rate(int $score): int
{
    return (int)round(100 * $score / KAKOMON_PUBLIC_MAX);
}

// 公立の「回」の名前。「2022年度 Aグループ」／「2024年度」
function kakomon_public_exam_label(int $year, string $group): string
{
    return $year . '年度' . (isset(KAKOMON_PUBLIC_GROUPS[$group]) ? ' ' . KAKOMON_PUBLIC_GROUPS[$group] : '');
}

// いちばん新しい年度。入試は1〜2月なので、4月になったらその年の年度を出す
// （11月なら今年、1月なら去年＝今年の入試はまだ終わっていない）。
function kakomon_year_max(): int
{
    $now = new DateTimeImmutable('now');
    $y = (int)$now->format('Y');
    return (int)$now->format('n') >= 4 ? $y : $y - 1;
}

// 生徒の画面で選べる年度（新しい順）
function kakomon_years(): array
{
    $max = kakomon_year_max();
    $out = [];
    for ($y = $max; $y > $max - KAKOMON_YEAR_SPAN; $y--) {
        $out[] = $y;
    }
    return $out;
}

// 保存を受け付ける年度の範囲（画面の選択肢より広くとる＝古い記録をなおしても弾かない）
function kakomon_year_ok(int $y): bool
{
    $max = kakomon_year_max();
    return $y <= $max && $y >= $max - 30;
}

// 年度の表示。西暦だけ「2026年度」（和暦は併記しない＝どの画面も同じ表記にそろえる）
function kakomon_year_label(int $y): string
{
    return $y . '年度';
}

// 学年が中3か（es4/js3 形式が正だが 中3 / 中３ も拾う。report.php の stage_of と同じ方針）
function kakomon_is_js3(?string $grade): bool
{
    if ($grade === null) {
        return false;
    }
    $g = strtr(trim($grade), ['０' => '0', '１' => '1', '２' => '2', '３' => '3', '４' => '4',
        '５' => '5', '６' => '6', '７' => '7', '８' => '8', '９' => '9']);
    return (bool)preg_match('/^(js|中)\D*3$/ui', $g);
}

// 得点率の段階（画面の色分け）。60%未満は「がんばりどころ」の橙（赤で責めない）
function kakomon_rate_class(?float $rate): string
{
    if ($rate === null) {
        return 'na';
    }
    if ($rate >= 80) {
        return 'good';
    }
    return $rate >= 60 ? 'mid' : 'low';
}

// 記録した日の表示。今年なら「11/16」、年をまたいだら「2025/12/3」
function kakomon_date_label(?string $dt): string
{
    if ($dt === null || $dt === '') {
        return '';
    }
    $d = date_create_immutable($dt);
    if (!$d) {
        return '';
    }
    return $d->format('Y') === date('Y') ? $d->format('n/j') : $d->format('Y/n/j');
}

// 講師がこの生徒を見てよいか（super_admin=全教室 / それ以外=担当教室のみ）
function kakomon_teacher_can_view(PDO $pdo, int $teacherId, int $studentId): bool
{
    $stmt = $pdo->prepare('SELECT role FROM teachers WHERE teacher_id = :id');
    $stmt->execute(['id' => $teacherId]);
    if ((string)$stmt->fetchColumn() === 'super_admin') {
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM students WHERE student_id = :sid');
        $stmt->execute(['sid' => $studentId]);
    } else {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM students s
             WHERE s.student_id = :sid
               AND s.classroom_id IN (SELECT classroom_id FROM teacher_classrooms WHERE teacher_id = :tid)'
        );
        $stmt->execute(['sid' => $studentId, 'tid' => $teacherId]);
    }
    return (int)$stmt->fetchColumn() > 0;
}

// 高校を選ぶための学校の一覧（志望校マスターの有効な学校だけ。$kind = 'private' / 'public'）。
// region 列が無い環境（migrate_target_school_region.sql 未適用）では地区なし＝区切らずに並べる
function kakomon_master_schools(PDO $pdo, string $kind): array
{
    $hasRegion = table_has_column($pdo, 'target_schools', 'region');
    $stmt = $pdo->prepare(
        'SELECT target_school_id, name' . ($hasRegion ? ', region' : '') . ' FROM target_schools
         WHERE kind = :kind AND is_active = 1
         ORDER BY sort_order, name'
    );
    $stmt->execute(['kind' => $kind === 'public' ? 'public' : 'private']);
    $rows = $stmt->fetchAll();
    return array_map(fn($r) => [
        'id'     => (int)$r['target_school_id'],
        'name'   => (string)$r['name'],
        'region' => (isset($r['region']) && kakomon_region_ok((string)$r['region'])) ? (string)$r['region'] : null,
    ], $rows);
}

// 1人ぶんの記録をまるごと画面用の形にする。
// 生徒ページの初期表示・保存APIの返り値・講師の個人ページが同じ形で読む。
function kakomon_state(PDO $pdo, int $studentId): array
{
    // ---- 全体の進み具合 ----
    $stmt = $pdo->prepare('SELECT pace, updated_at FROM kakomon_pace WHERE student_id = :sid');
    $stmt->execute(['sid' => $studentId]);
    $p = $stmt->fetch();
    $pace = ($p && isset(KAKOMON_PACES[$p['pace']])) ? (string)$p['pace'] : null;

    // ---- 購入した過去問（高校） ----
    // 名前はマスターが優先（改名に追従）。マスターから消えた・手入力の学校は school_name
    $stmt = $pdo->prepare(
        'SELECT ks.kschool_id, ks.target_school_id, COALESCE(ts.name, ks.school_name) AS name
         FROM kakomon_schools ks
         LEFT JOIN target_schools ts ON ts.target_school_id = ks.target_school_id
         WHERE ks.student_id = :sid
         ORDER BY ks.kschool_id'
    );
    $stmt->execute(['sid' => $studentId]);
    $schools = [];
    foreach ($stmt->fetchAll() as $r) {
        $schools[] = [
            'id'               => (int)$r['kschool_id'],
            'target_school_id' => $r['target_school_id'] !== null ? (int)$r['target_school_id'] : null,
            'name'             => (string)$r['name'],
            'log_count'        => 0,
        ];
    }

    // ---- 1回ぶんの記録（新しく書いた順） ----
    $calcCol = kakomon_calc_ready($pdo) ? 'calc_rate' : 'NULL AS calc_rate';
    $collectCol = kakomon_collect_ready($pdo) ? 'sheet_collected_at' : 'NULL AS sheet_collected_at';
    $stmt = $pdo->prepare(
        "SELECT log_id, kschool_id, exam_year, subject, lap, score, max_score, rate, {$calcCol},
                good_text, bad_text, created_at, updated_at, {$collectCol}
         FROM kakomon_logs
         WHERE student_id = :sid
         ORDER BY created_at DESC, log_id DESC"
    );
    $stmt->execute(['sid' => $studentId]);
    $logs = [];
    $countBySchool = [];
    foreach ($stmt->fetchAll() as $r) {
        $sid = (int)$r['kschool_id'];
        $countBySchool[$sid] = ($countBySchool[$sid] ?? 0) + 1;
        $logs[] = [
            'id'         => (int)$r['log_id'],
            'school_id'  => $sid,
            'year'       => (int)$r['exam_year'],
            'subject'    => (string)$r['subject'],
            'lap'        => (int)$r['lap'],
            'score'      => $r['score'] !== null ? (int)$r['score'] : null,
            'max_score'  => $r['max_score'] !== null ? (int)$r['max_score'] : null,
            'rate'       => (int)$r['rate'],
            'calc_rate'  => $r['calc_rate'] !== null ? (int)$r['calc_rate'] : null,   // 数学の計算問題だけの正答率
            'good'       => $r['good_text'],
            'bad'        => $r['bad_text'],
            'created_at' => (string)$r['created_at'],
            'date_label' => kakomon_date_label((string)$r['created_at']),
            // 解答用紙を回収した日（講師画面だけが使う。未回収・列が無い環境は null）
            'collected_label' => $r['sheet_collected_at'] !== null ? kakomon_date_label((string)$r['sheet_collected_at']) : null,
        ];
    }
    foreach ($schools as &$s) {
        $s['log_count'] = $countBySchool[$s['id']] ?? 0;
    }
    unset($s);

    // 全体の進捗: 高校×科目ごとに、3周目までの記録の数（高校×年度×科目×周目 は UNIQUE なので1行＝1つ）
    $solved = [];
    foreach ($logs as $l) {
        if ($l['lap'] <= KAKOMON_TARGET_LAPS) {
            $solved[$l['school_id']][$l['subject']] = ($solved[$l['school_id']][$l['subject']] ?? 0) + 1;
        }
    }

    return [
        'pace'               => $pace,
        'pace_label'         => $pace !== null ? KAKOMON_PACES[$pace] : null,
        'pace_updated_label' => $pace !== null ? kakomon_date_label((string)$p['updated_at']) : null,
        'schools'            => $schools,
        'logs'               => $logs,
        // 全体の進捗（解いた科目数 ÷ 高校の数×受ける科目の数×4年分×3周）。受ける科目は講師が切りかえる
        'progress'           => kakomon_progress(array_column($schools, 'id'), $solved,
                                    kakomon_subject_plan_of($pdo, $studentId)),
        // 公立（テーブルが無ければ null＝公立タブは「準備中」）
        'pub'                => kakomon_public_ready($pdo) ? kakomon_public_state($pdo, $studentId) : null,
    ];
}

// 公立ぶん（kakomon_state の 'pub'）。進み具合と1回ずつの記録（新しく書いた順）
function kakomon_public_state(PDO $pdo, int $studentId): array
{
    $stmt = $pdo->prepare('SELECT pace, updated_at FROM kakomon_public_pace WHERE student_id = :sid');
    $stmt->execute(['sid' => $studentId]);
    $p = $stmt->fetch();
    $pace = ($p && isset(KAKOMON_PACES[$p['pace']])) ? (string)$p['pace'] : null;

    // 受ける公立高校（記録とはひもづけない。名前はマスター優先）
    $stmt = $pdo->prepare(
        'SELECT ps.pschool_id, ps.target_school_id, COALESCE(ts.name, ps.school_name) AS name
         FROM kakomon_public_schools ps
         LEFT JOIN target_schools ts ON ts.target_school_id = ps.target_school_id
         WHERE ps.student_id = :sid
         ORDER BY ps.pschool_id'
    );
    $stmt->execute(['sid' => $studentId]);
    $schools = [];
    foreach ($stmt->fetchAll() as $r) {
        $schools[] = [
            'id'               => (int)$r['pschool_id'],
            'target_school_id' => $r['target_school_id'] !== null ? (int)$r['target_school_id'] : null,
            'name'             => (string)$r['name'],
        ];
    }

    $calcCol = kakomon_calc_ready($pdo, true) ? 'calc_rate' : 'NULL AS calc_rate';
    $stmt = $pdo->prepare(
        "SELECT log_id, exam_year, exam_group, subject, lap, score, {$calcCol}, good_text, bad_text, created_at
         FROM kakomon_public_logs
         WHERE student_id = :sid
         ORDER BY created_at DESC, log_id DESC"
    );
    $stmt->execute(['sid' => $studentId]);
    $logs = [];
    foreach ($stmt->fetchAll() as $r) {
        $score = (int)$r['score'];
        $logs[] = [
            'id'         => (int)$r['log_id'],
            'year'       => (int)$r['exam_year'],
            'group'      => (string)$r['exam_group'],
            'subject'    => (string)$r['subject'],
            'lap'        => (int)$r['lap'],
            'score'      => $score,
            'rate'       => kakomon_public_rate($score),
            'calc_rate'  => $r['calc_rate'] !== null ? (int)$r['calc_rate'] : null,   // 数学の計算問題だけの正答率
            'good'       => $r['good_text'],
            'bad'        => $r['bad_text'],
            'created_at' => (string)$r['created_at'],
            'date_label' => kakomon_date_label((string)$r['created_at']),
        ];
    }

    return [
        'pace'               => $pace,
        'pace_label'         => $pace !== null ? KAKOMON_PACES[$pace] : null,
        'pace_updated_label' => $pace !== null ? kakomon_date_label((string)$p['updated_at']) : null,
        'schools'            => $schools,
        'logs'               => $logs,
    ];
}

// 画面（JS）に渡す固定の定義。生徒ページが読む
function kakomon_meta(PDO $pdo): array
{
    $subjects = [];
    foreach (KAKOMON_SUBJECTS as $k => $v) {
        $subjects[] = ['key' => $k, 'label' => $v];
    }
    $paces = [];
    foreach (KAKOMON_PACES as $k => $v) {
        $paces[] = ['key' => $k, 'label' => $v, 'desc' => KAKOMON_PACE_DESCS[$k]];
    }
    $years = [];
    foreach (kakomon_years() as $y) {
        $years[] = ['y' => $y, 'label' => kakomon_year_label($y)];
    }
    $regions = [];
    foreach (SCHOOL_REGIONS as $k => $v) {
        // includes = この見出しに並べる region（自分＋あわせて出す共通校）
        $regions[] = ['key' => $k, 'label' => $v, 'includes' => array_merge([$k], SCHOOL_REGION_ALSO[$k] ?? [])];
    }
    $groups = [];
    foreach (KAKOMON_PUBLIC_GROUPS as $k => $v) {
        $groups[] = ['key' => $k, 'label' => $v];
    }
    return [
        // 公立: 各教科の満点・A/Bグループと、A/Bがあった最後の年度
        'pub'            => ['max' => KAKOMON_PUBLIC_MAX, 'groups' => $groups, 'abLastYear' => KAKOMON_PUBLIC_AB_LAST_YEAR,
                             'maxSchools' => KAKOMON_PUBLIC_MAX_SCHOOLS,
                             'calc' => kakomon_public_ready($pdo) && kakomon_calc_ready($pdo, true)],
        // 「計算問題だけの正答率」の欄を出す科目と、列があるか（無ければ欄を出さない）
        'calcSubject'    => KAKOMON_CALC_SUBJECT,
        'calc'           => kakomon_calc_ready($pdo),
        'publicSchools'  => kakomon_master_schools($pdo, 'public'),
        'regions'        => $regions,
        'subjects'       => $subjects,
        'laps'           => KAKOMON_LAPS,
        'paces'          => $paces,
        'years'          => $years,
        'privateSchools' => kakomon_master_schools($pdo, 'private'),
        'textMax'        => KAKOMON_TEXT_MAX,
        'maxSchools'     => KAKOMON_MAX_SCHOOLS,
        'scoreMax'       => KAKOMON_SCORE_MAX,
    ];
}
