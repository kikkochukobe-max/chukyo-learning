/* 箱ひげ図マスター（math_js2_hakohige）の回帰テスト
   ・6種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず、正解が ansText と一致する
       - 数の答えは生成時の答え(chk.ans)・解説の最後の太字と一致し、0.5 きざみ（人数・x は整数）
       - かならず入れるひっかけ（範囲と四分位範囲の取りちがえ・ならべかえ忘れ など）が選択肢にある
       - 図（question_figure）が save_answer.php の figure_is_safe() を通る。図の無い種類は決まっている
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え100バイトにおさまり、TeX とまちがわれる文字や生の「<」、
         問題文の組み立て用の「@」が残っていない
   ・図から読みとった値だけで解き直すと答えになる
       （箱ひげ図の5つの値・ア〜エのうち正しい図は1つだけ・ドットプロット・ヒストグラムの階級・
         「正しいといえる／いえない」の文を図の値で判定しなおす）
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。文で答える問題は選択肢（question_choices）も送る
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・体験「箱ひげ図を動かしてみよう」が動き、学習記録は送らない
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる

   ⚠ @@page-checks の間の関数は page.evaluate に渡すもの（外の変数を使わない）。
     node の無い端末では、この区間をツールのコピーに差し込んでヘッドレスChromeで同じ検査を回している。 */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js2_hakohige.html';

/* api/save_answer.php の figure_is_safe() と同じ検証。
   ⚠ FIG_TAGS / FIG_ATTRS を PHP 側で増やしたらここも合わせること */
const FIG_TAGS = ['svg', 'g', 'line', 'polyline', 'polygon', 'rect', 'circle', 'ellipse', 'path',
  'text', 'tspan', 'defs', 'lineargradient', 'radialgradient', 'stop',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption', 'div', 'span', 'br',
  'b', 'strong', 'i', 'em', 'u', 'small', 'sub', 'sup'];
const FIG_ATTRS = ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points',
  'width', 'height', 'viewbox', 'xmlns', 'preserveaspectratio', 'fill', 'stroke', 'stroke-width',
  'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'font-size', 'font-family',
  'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'transform', 'opacity',
  'fill-opacity', 'class', 'style', 'colspan', 'rowspan', 'id', 'offset', 'stop-color',
  'stop-opacity', 'gradientunits', 'gradienttransform', 'spreadmethod',
  'role', 'aria-label', 'paint-order'];

const KEYS = ['shibun', 'yomu', 'kaku', 'hikaku', 'hist', 'oyou'];
/* 図の無い種類（データの数が問題文に全部書いてある） */
const NO_FIG_TAGS = ['四分位数を求める', 'ならべかえて求める', '範囲と四分位範囲', '四分位数の組',
  '少なくとも何人', 'わからない値を求める', 'データを直したとき'];
const TAG_COUNT = { shibun: 4, yomu: 3, kaku: 2, hikaku: 3, hist: 2, oyou: 3 };

/* @@page-checks-begin */
function checkGens({ tags, attrs, n, noFig }) {
  function figBad(s) {
    if (new Blob([s]).size > 20000) return 'too big ' + new Blob([s]).size;
    if (/<!--|<!\[|<\?/.test(s)) return 'comment';
    const found = s.match(/<[^>]*>/g);
    if (!found) return 'no tags';
    for (const tag of found) {
      const t = tag.match(/^<\s*\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/);
      if (!t) return 'bad tag ' + tag;
      if (tags.indexOf(t[1].toLowerCase()) < 0) return 'tag ' + t[1];
      let inner = tag.slice(t[0].length).replace(/\/?\s*>$/, '').trim();
      while (inner !== '') {
        const a = inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/);
        if (!a) return 'bad attr ' + tag;
        if (attrs.indexOf(a[1].toLowerCase()) < 0) return 'attr ' + a[1];
        if (/javascript:|vbscript:|data:|expression\s*\(|url\s*\(|&#/i.test(a[2])) return 'value ' + a[1];
        inner = inner.slice(a[0].length);
      }
    }
    if (s.replace(/<[^>]*>/g, '').indexOf('<') >= 0) return 'raw <';
    return null;
  }
  const bytes = (s) => new Blob([String(s)]).size;
  const text = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
  const errs = [], kinds = {};
  let total = 0;
  for (const key of Object.keys(window.GENS)) {
    kinds[key] = {};
    for (let i = 0; i < n; i++) {
      const seed = (i * 2654435761 + 12345) >>> 0 || 1;
      window.rngSeed(seed);
      let q;
      try { q = window.GENS[key](); } catch (e) { errs.push(key + ' seed=' + seed + ': THROW ' + e.message); continue; }
      const at = key + ' seed=' + seed;
      if (!q) { errs.push(at + ': null'); continue; }
      total++;
      kinds[key][q.tag] = 1;
      if (q.key !== key) errs.push(at + ': question_key ' + q.key);
      const len = q.options.length;
      if (len !== 4) errs.push(at + ': options ' + len);
      const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key);
      if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
      if (new Set(keys).size !== len) errs.push(at + ': duplicate key (same value) ' + plains.join('/'));
      if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
      q.options.forEach(o => {
        if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
        if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + o.plain);
        if (/NaN|undefined|Infinity|bad/.test(o.html + o.plain)) errs.push(at + ': NaN option');
      });
      if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
      const c = q.chk || {};
      if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
      /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f）・組み立て用の「@」 */
      const rec = q.plainQ + q.ansText + plains.join('');
      if (/[{}\\^_<@]/.test(rec)) errs.push(at + ': TeX char, < or @ in plain ' + rec);
      if (/[{}\\^_@]/.test(text(q.qHtml))) errs.push(at + ': @ or TeX char in question ' + q.qHtml);
      if (c.key) {
        if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
      } else if (typeof c.ans === 'string') {
        if (c.corOk === false) errs.push(at + ': answer is not allowed ' + c.ans + q.u);
        if (q.ansText !== c.ans + q.u) errs.push(at + ': ans ' + q.ansText + ' != ' + c.ans + q.u);
        const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
        if (!b.length) errs.push(at + ': no bold answer');
        else if (text(b[b.length - 1]).trim() !== c.ans) errs.push(at + ': expl ' + text(b[b.length - 1]) + ' != ' + c.ans);
        (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/')); });
      } else errs.push(at + ': no chk');
      if (!q.fig) {
        if (noFig.indexOf(q.tag) < 0) errs.push(at + ': no figure ' + q.tag);
      } else {
        if (noFig.indexOf(q.tag) >= 0) errs.push(at + ': unexpected figure ' + q.tag);
        const bad = figBad(q.fig);
        if (bad) errs.push(at + ': FIGURE ' + bad);
      }
      /* 文で答える問題の選択肢は question_choices として送る（300バイト・生の「<」なし） */
      if (q.printOpts) plains.forEach(p => { if (p.indexOf('<') >= 0 || bytes(p) > 300) errs.push(at + ': choice ' + p); });
      ['qHtml', 'plainQ', 'expl', 'fig', 'tag', 'label'].forEach(f => {
        if (/NaN|undefined|Infinity|\[object/.test(String(q[f]))) errs.push(at + ': NaN in ' + f);
      });
      /* 種方式：同じ種からまったく同じ問題 */
      window.rngSeed(seed);
      const q2 = window.GENS[key]();
      if (q2.fig !== q.fig || q2.ansText !== q.ansText || q2.plainQ !== q.plainQ ||
          q2.options.map(o => o.plain).join('|') !== plains.join('|') || q2.correct !== q.correct)
        errs.push(at + ': not reproducible from the same seed');
    }
  }
  const tagCount = {};
  Object.keys(kinds).forEach(k => { tagCount[k] = Object.keys(kinds[k]).length; });
  return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount, count: total };
}

/* 図（SVG）を読みとって、ツールの答えと照合する。ツールの関数（five など）は使わず、
   四分位数も教科書の求め方でここで計算しなおす */
function checkFigRead({ n }) {
  const errs = [], cnt = {};
  const STAT = ['最小値', '第1四分位数', '中央値', '第3四分位数', '最大値'];
  const NAMES = ['最小値', '第1四分位数', '中央値（第2四分位数）', '第3四分位数', '最大値'];
  const med = (a) => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const five = (a) => {
    const b = a.slice().sort((x, y) => x - y), h = b.length >> 1;
    return [b[0], med(b.slice(0, h)), med(b), med(b.slice(b.length - h)), b[b.length - 1]];
  };
  const same = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 1e-6);
  const num = (s) => Number(String(s).replace(/[^\d.]/g, ''));
  const A = (e, k) => e.getAttribute(k);
  function read(fig) {
    const d = document.createElement('div'); d.innerHTML = fig;
    const T = [...d.querySelectorAll('text')], L = [...d.querySelectorAll('line')];
    const nums = T.filter(e => A(e, 'fill') === '#33312B' && A(e, 'font-size') === '11' && /^\d+$/.test(e.textContent));
    const yMax = Math.max(...nums.map(e => +A(e, 'y')));
    const ax = nums.filter(e => +A(e, 'y') === yMax).map(e => ({ x: +A(e, 'x'), v: +e.textContent })).sort((a, b) => a.x - b.x);
    const a0 = ax[0], a1 = ax[ax.length - 1];
    const val = (x) => Math.round((a0.v + (x - a0.x) * (a1.v - a0.v) / (a1.x - a0.x)) * 2) / 2;
    const rows = [...d.querySelectorAll('rect[fill="#EAF1F8"]')].map(r => {
      const x = +A(r, 'x'), y = +A(r, 'y'), w = +A(r, 'width'), h = +A(r, 'height'), cy = y + h / 2;
      const across = L.filter(l => A(l, 'x1') === A(l, 'x2') && +A(l, 'y1') < cy && +A(l, 'y2') > cy && A(l, 'stroke') === '#33312B');
      const m = across.filter(l => A(l, 'stroke-width') === '2.4');
      const caps = across.filter(l => A(l, 'stroke-width') === '1.6').map(l => +A(l, 'x1')).sort((p, q) => p - q);
      const lab = T.find(e => A(e, 'text-anchor') === 'end' && A(e, 'font-size') === '13' && Math.abs(+A(e, 'y') - cy) < 0.5);
      return { label: lab ? lab.textContent : '', cy, f: [val(caps[0]), val(x), m.length === 1 ? val(+A(m[0], 'x1')) : NaN, val(x + w), val(caps[caps.length - 1])],
               ok: caps.length === 2 && m.length === 1 };
    });
    return { d, T, L, val, rows, ax };
  }
  /* ヒストグラム：度数（棒の上の数）と階級の区切り（棒のすぐ下の目もり）から、小さい方から i 番目の階級 */
  function readHist(fig) {
    const R = read(fig);
    const nums = R.T.filter(e => A(e, 'fill') === '#33312B' && A(e, 'font-size') === '11' && /^\d+$/.test(e.textContent));
    const yTop = Math.min(...nums.map(e => +A(e, 'y')));
    const edges = nums.filter(e => +A(e, 'y') === yTop).map(e => ({ x: +A(e, 'x'), v: +e.textContent })).sort((a, b) => a.x - b.x);
    const bars = [...R.d.querySelectorAll('rect[fill="#DCE8F3"]')].map(r => {
      const x = +A(r, 'x'), w = +A(r, 'width');
      const t = R.T.find(e => A(e, 'fill') === '#2C5F8A' && Math.abs(+A(e, 'x') - (x + w / 2)) < 0.5);
      const k = edges.findIndex(e => Math.abs(e.x - x) < 0.5);
      return { k, f: t ? +t.textContent : NaN };
    }).sort((a, b) => a.k - b.k);
    const seq = [];
    bars.forEach(b => { for (let i = 0; i < b.f; i++) seq.push(b.k); });
    return { R, edges, bars, seq, w: edges[1].v - edges[0].v, x0: edges[0].v };
  }
  function qpos(N) {
    const h = N >> 1, mid = (s, len) => (len % 2 ? [s + (len + 1) / 2] : [s + len / 2, s + len / 2 + 1]);
    return [[1], mid(0, h), mid(0, N), mid(N - h, h), [N]];
  }
  for (let i = 0; i < n; i++) {
    const seed = (i * 2654435761 + 4242) >>> 0 || 1;
    for (const key of ['yomu', 'kaku', 'hikaku', 'hist']) {
      window.rngSeed(seed);
      const q = window.GENS[key]();
      const at = key + ' seed=' + seed + ' ' + q.tag;
      cnt[q.tag] = (cnt[q.tag] || 0) + 1;
      if (q.tag === 'ヒストグラムから箱ひげ図' || q.tag === '四分位数が入る階級') {
        const H = readHist(q.fig), N = +(q.plainQ.match(/中学生(\d+)人/) || [])[1];
        if (H.seq.length !== N) { errs.push(at + ': 度数の合計 ' + H.seq.length + ' != ' + N); continue; }
        /* 5つの値が入る階級（2つの平均なら、その2つが同じ階級にあること） */
        const cls = qpos(N).map(p => {
          const a = H.seq[p[0] - 1], b = H.seq[p[p.length - 1] - 1];
          if (a !== b) errs.push(at + ': 平均する2つが別の階級 ' + p.join('-'));
          return a;
        });
        const clsOf = (v) => Math.floor((v - H.x0) / H.w);
        if (q.tag === '四分位数が入る階級') {
          const name = q.plainQ.match(/。(第1四分位数|中央値|第3四分位数)が入っている/)[1];
          const lo = +q.ansText.match(/^(\d+)/)[1];
          if (clsOf(lo) !== cls[STAT.indexOf(name)]) errs.push(at + ': ' + q.ansText + ' (want class ' + cls[STAT.indexOf(name)] + ')');
        } else {
          const R = H.R, good = R.rows.filter(r => r.f.every((v, k) => clsOf(v) === cls[k] && Math.abs((v - H.x0) / H.w - Math.round((v - H.x0) / H.w)) > 1e-6));
          if (R.rows.length !== 4 || R.rows.some(r => !r.ok)) errs.push(at + ': 箱ひげ図が読めない');
          if (good.length !== 1) errs.push(at + ': 合う図が ' + good.length + ' 個');
          else if (good[0].label !== q.ansText) errs.push(at + ': 合う図は ' + good[0].label + ' 答えは ' + q.ansText);
        }
        continue;
      }
      const R = read(q.fig);
      if (R.rows.some(r => !r.ok)) { errs.push(at + ': 箱ひげ図が読めない'); continue; }
      if (q.tag === '値を読みとる') {
        if (R.rows[0].f[STAT.indexOf(q.label)] !== num(q.chk.ans)) errs.push(at + ': ' + q.label + ' 図は ' + R.rows[0].f + ' 答え ' + q.chk.ans);
      } else if (q.tag === '範囲と四分位範囲を読む') {
        const f = R.rows[0].f, want = q.label === '範囲' ? f[4] - f[0] : f[3] - f[1];
        if (want !== num(q.chk.ans)) errs.push(at + ': ' + q.label + ' ' + want + ' != ' + q.chk.ans);
      } else if (q.tag === '各部分の名前') {
        const f = R.rows[0].f;
        const red = R.T.filter(e => A(e, 'fill') === '#C73E2E');
        const m = q.plainQ.match(/図の([アイウエオ])が表す/);
        if (m) {
          const t = red.find(e => e.textContent === m[1]), v = R.val(+A(t, 'x'));
          const k = f.findIndex(x => x === v);
          if (k < 0 || NAMES[k] !== q.ansText) errs.push(at + ': ' + m[1] + ' at ' + v + ' -> ' + NAMES[k] + ' != ' + q.ansText);
        } else {
          const bar = R.L.filter(l => A(l, 'stroke') === '#C73E2E' && A(l, 'y1') === A(l, 'y2'))[0];
          const a = R.val(+A(bar, 'x1')), b = R.val(+A(bar, 'x2'));
          const want = (a === f[1] && b === f[3]) ? '四分位範囲' : (a === f[0] && b === f[4]) ? '範囲' : '?';
          if (want !== q.ansText) errs.push(at + ': 赤い線 ' + a + '-' + b + ' は ' + want + ' 答え ' + q.ansText);
        }
      } else if (q.tag === 'データから箱ひげ図' || q.tag === 'ドットプロットから箱ひげ図') {
        let data;
        if (q.tag === 'データから箱ひげ図') data = q.plainQ.split('）：')[1].split('。')[0].split(',').map(Number);
        else {
          data = [...R.d.querySelectorAll('circle[fill="#2C5F8A"]')].map(c => R.val(+A(c, 'cx')));
          const N = +(q.plainQ.match(/(\d+)人/) || [])[1];
          if (data.length !== N) errs.push(at + ': 点が ' + data.length + ' 個（' + N + '人）');
        }
        const f = five(data), good = R.rows.filter(r => same(r.f, f));
        if (R.rows.length !== 4) errs.push(at + ': 図が ' + R.rows.length + ' 個');
        if (good.length !== 1) errs.push(at + ': 正しい図が ' + good.length + ' 個 ' + f);
        else if (good[0].label !== q.ansText) errs.push(at + ': 正しい図は ' + good[0].label + ' 答えは ' + q.ansText);
        /* まちがいの図は、正しい図と1目もり以上ちがう所がある */
        R.rows.forEach(r => { if (r !== good[0] && Math.max(...r.f.map((v, k) => Math.abs(v - f[k]))) < 1) errs.push(at + ': 見分けにくい図 ' + r.label); });
      } else if (q.tag === 'いちばん大きい・小さいもの') {
        const m = q.plainQ.match(/。(範囲|四分位範囲|中央値|最大値|第1四分位数)がいちばん(大きい|小さい)/);
        const v = R.rows.map(r => m[1] === '範囲' ? r.f[4] - r.f[0] : m[1] === '四分位範囲' ? r.f[3] - r.f[1] : r.f[STAT.indexOf(m[1])]);
        const e = m[2] === '大きい' ? Math.max(...v) : Math.min(...v), at2 = R.rows.filter((r, k) => v[k] === e);
        if (at2.length !== 1 || at2[0].label !== q.ansText) errs.push(at + ': ' + v.join(',') + ' 答え ' + q.ansText);
      } else if (q.tag === '正しいといえるもの' || q.tag === '正しいとはいえないもの') {
        const N = +(q.plainQ.match(/(\d+)人/) || [])[1];
        if (N % 4 !== 3) errs.push(at + ': 人数 ' + N + ' は4で割って3あまる数でない');
        const k = (N + 1) / 4, byName = {};
        R.rows.forEach(r => { byName[r.label] = r.f; });
        /* 小さい方から k・2k・3k 番目が第1四分位数・中央値・第3四分位数（N=4k−1） */
        const judge = (s) => {
          let m = s.match(/^(.+?)の(中央値|最大値|最小値|第1四分位数|第3四分位数|範囲|四分位範囲)は、(.+?)の\2より大きい$/);
          const st = (f, nm) => nm === '範囲' ? f[4] - f[0] : nm === '四分位範囲' ? f[3] - f[1] : f[STAT.indexOf(nm)];
          if (m) return st(byName[m[1]], m[2]) > st(byName[m[3]], m[2]);
          m = s.match(/^(.+?)では、(\d+)\D+以上の生徒が半数以上いる$/);
          if (m) { const f = byName[m[1]], V = +m[2]; if (f[2] === V) return 'edge'; return f[2] > V; }
          m = s.match(/^(.+?)では、(\d+)\D+以下の生徒が全体の4分の1以上いる$/);
          if (m) { const f = byName[m[1]], V = +m[2]; if (f[1] === V) return 'edge'; return f[1] < V && k >= N / 4; }
          m = s.match(/^(.+?)では、(\d+)\D+以上の生徒が全体の4分の1以上いる$/);
          if (m) { const f = byName[m[1]], V = +m[2]; if (f[3] === V) return 'edge'; return f[3] > V && N - 3 * k + 1 >= N / 4; }
          if (/^平均値がいちばん大きいのは/.test(s)) return null;
          return 'unknown';
        };
        const res = q.options.map(o => judge(o.plain));
        if (res.some(r => r === 'unknown' || r === 'edge')) errs.push(at + ': 判定できない文 ' + q.options.map(o => o.plain).join(' / '));
        const want = q.tag === '正しいといえるもの' ? res.map(r => r === true) : res.map(r => r !== true);
        if (want.filter(Boolean).length !== 1 || !want[q.correct]) errs.push(at + ': ' + q.options.map((o, j) => o.plain + '=' + res[j]).join(' / ') + ' 答え ' + q.ansText);
      }
    }
  }
  return { errs: errs.slice(0, 20), total: errs.length, cnt };
}

function checkPos() {
  const out = {};
  for (const key of Object.keys(window.GENS)) {
    const c = [0, 0, 0, 0];
    for (let i = 0; i < 400; i++) {
      window.rngSeed((i * 40503 + 99) >>> 0 || 1);
      c[window.GENS[key]().correct]++;
    }
    out[key] = c;
  }
  return out;
}

function checkLayout() {
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:0;top:0;width:340px';
  document.body.appendChild(host);
  const errs = [], laps = [];
  let checked = 0;
  for (const key of Object.keys(window.GENS)) {
    for (let i = 0; i < 150; i++) {
      const seed = (i * 2246822519 + 7) >>> 0 || 1;
      window.rngSeed(seed);
      const q = window.GENS[key]();
      if (!q.fig) continue;
      host.innerHTML = q.fig;
      const svg = host.querySelector('svg');
      svg.style.width = '340px';
      const R = svg.getBoundingClientRect();
      const boxes = [];
      host.querySelectorAll('text').forEach(t => {
        const r = t.getBoundingClientRect();
        checked++;
        if (r.left < R.left - 0.5 || r.right > R.right + 0.5 || r.top < R.top - 0.5 || r.bottom > R.bottom + 0.5)
          errs.push(key + ' seed=' + seed + ' "' + t.textContent + '"');
        boxes.push({ r, s: t.textContent });
      });
      for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
        const A = boxes[a].r, B = boxes[b].r;
        const w = Math.min(A.right, B.right) - Math.max(A.left, B.left);
        const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
        if (w <= 0 || h <= 0) continue;
        const small = Math.min(A.width * A.height, B.width * B.height);
        if (w * h > small * 0.2) laps.push(key + ' seed=' + seed + ' "' + boxes[a].s + '" × "' + boxes[b].s + '"');
      }
    }
  }
  host.remove();
  return { errs: errs.slice(0, 15), total: errs.length, checked, laps: laps.slice(0, 30), lapTotal: laps.length };
}
/* @@page-checks-end */

test('6種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(checkGens, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600, noFig: NO_FIG_TAGS });
  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual(TAG_COUNT);
});

test('図から読みとった値だけで解き直すと答えになる', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(checkFigRead, { n: 500 });
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  ['値を読みとる', '範囲と四分位範囲を読む', '各部分の名前', 'データから箱ひげ図', 'ドットプロットから箱ひげ図',
    'いちばん大きい・小さいもの', '正しいといえるもの', '正しいとはいえないもの',
    'ヒストグラムから箱ひげ図', '四分位数が入る階級'].forEach(t => expect(res.cnt[t] || 0, t).toBeGreaterThan(60));
});

test('正解の選択肢のかたよりが無い（4択は4つの場所にちらばる）', async ({ page }) => {
  await page.goto(URL);
  const pos = await page.evaluate(checkPos);
  for (const key of Object.keys(pos)) {
    pos[key].forEach(c => expect(c, key + ' ' + pos[key].join(',')).toBeGreaterThan(50));
  }
});

test('図の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(checkLayout);
  expect(out.checked).toBeGreaterThan(3000);
  expect(out.errs, out.errs.join('\n')).toEqual([]);
  expect(out.laps, out.lapTotal + ' overlaps\n' + out.laps.join('\n')).toEqual([]);
});

test('中学用の「正解」はんこが結線され、次の問題で消える', async ({ page }) => {
  await page.goto(URL);
  const wired = await page.evaluate(() => ({
    jh: !!window.__divpCorrectJHLoaded,
    kirakira: typeof window.DivpKirakira === 'function',
  }));
  expect(wired).toEqual({ jh: true, kirakira: false });
  await page.click('.m-card[data-mode="yomu"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの7枚＋体験の1枚と、ランダムがぜんぶの種類を出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card[data-mode]').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...KEYS, 'mix']);
  await expect(page.locator('.m-card.sim')).toHaveCount(1);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...KEYS].sort());
  /* 印刷も全モードぶん */
  const pk = await page.evaluate(() => Object.keys(window.PRINT_KEYS));
  expect(pk.sort()).toEqual([...KEYS, 'mix'].sort());
  /* まとめの図が出ている */
  await expect(page.locator('#sumFig svg')).toHaveCount(1);
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  for (const mode of [...KEYS, 'mix']) {
    await page.click('.m-card[data-mode="' + mode + '"]');
    for (let i = 0; i < 4; i++) {
      await expect(page.locator('.optBtn')).toHaveCount(4);
      const k = await page.evaluate(() => window.curKey);
      expect(await page.evaluate(m => window.MODE_KEYS[m], mode)).toContain(k);
      const hasFig = await page.evaluate(() => !!window.cur.fig);
      await expect(page.locator('#figArea svg')).toHaveCount(hasFig ? 1 : 0);
      const ci = await page.evaluate(() => window.cur.correct);
      const pick = i === 3 ? (ci + 1) % 4 : ci;
      await page.click('.optBtn[data-idx="' + pick + '"]');
      await page.click('#checkBtn');
      await expect(page.locator('#feedback')).toHaveClass(/show/);
      await expect(page.locator('.optBtn[data-divp-mark="' + (i === 3 ? 'answer' : 'correct') + '"]')).toHaveCount(1);
      await page.click('#nextBtn');
    }
    if (mode !== 'mix') await expect(page.locator('#qTag')).toBeVisible();
    else await expect(page.locator('#qTag')).toBeHidden();
    await page.click('#homeBtn');
  }
  expect(errors).toEqual([]);
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="kaku"]');
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(shown.fig).toContain('<svg');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('kaku');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_choices).toBeNull();          /* 図の中のア〜エから選ぶ問題は選択肢を送らない */
  expect(p.wrong_answer).not.toBe(p.correct_answer);

  await page.click('#homeBtn');
  await page.evaluate((params) => {
    window.Divp.getRetries = () => Promise.resolve([{ question_params: params }, { question_params: { m: 'nope', s: 3 } }]);
    window.initRetry();
  }, p.question_params);
  await expect(page.locator('#qTag')).toContainText('解き直し 1 / 1');
  const again = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(again).toEqual(shown);
  /* 1周したらモード選択にもどって案内が出る */
  await page.click('.optBtn[data-idx="0"]');
  await page.click('#checkBtn');
  await page.click('#nextBtn');
  await expect(page.locator('#retryBanner')).toContainText('おつかれさま');
});

test('文で答える問題は 選択肢（question_choices）も記録に送る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="hikaku"]');
  /* 「いちばん大きい・小さいもの」は組の名前で答えるので、文で答える問題が出るまで送る */
  await page.evaluate(() => { for (let i = 0; i < 200 && !window.cur.printOpts; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('hikaku');
  expect(p.question_choices).toEqual(shown.map(v => ({ t: 'tex', v })));
  expect(p.question_figure).toContain('<svg');
  expect(p.correct_answer).toBe(shown[ci]);
  expect(p.wrong_answer).toBe(shown[(ci + 1) % 4]);
});

test('体験「箱ひげ図を動かしてみよう」が動き、学習記録は送らない', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card.sim');
  await expect(page.locator('#simScreen')).toBeVisible();
  await expect(page.locator('.mode-screen')).toBeHidden();
  /* 点の数＝データの数 */
  await expect(page.locator('#simPlot svg circle')).toHaveCount(await page.evaluate(() => window.SIM.data.length));
  await page.evaluate(() => { window.SIM.data = [2, 4, 6, 8, 12, 14]; window.simDraw(); });
  const n0 = 6;
  /* 数直線の 10 の所をタップすると、10 の点が1つ増える（viewBox の x = 20 + 10/20 × 280 = 160） */
  const box = await page.locator('#simPlot svg').boundingBox();
  await page.mouse.click(box.x + box.width * 160 / 320, box.y + box.height * 0.3);
  expect(await page.evaluate(() => window.SIM.data.slice().sort((a, b) => a - b))).toEqual([2, 4, 6, 8, 10, 12, 14]);
  await expect(page.locator('#simStats tr:nth-child(2) td')).toHaveText(['2', '4', '8', '12', '14']);   /* 7個：中央値8をのぞいた 2,4,6 と 10,12,14 */
  /* とる */
  await page.click('#simTools button[data-act="del"]');
  await page.mouse.click(box.x + box.width * 160 / 320, box.y + box.height * 0.3);
  expect(await page.evaluate(() => window.SIM.data.length)).toBe(n0);
  /* はなれた値を足すと、範囲は変わり、四分位範囲の変化は小さい（説明が出る） */
  await page.click('#simTools button[data-act="far"]');
  await expect(page.locator('#simNote')).toContainText('範囲は');
  const st = await page.evaluate(() => ({ f: window.five(window.SIM.data), cells: [...document.querySelectorAll('#simStats tr:nth-child(2) td')].map(td => td.textContent) }));
  expect(st.cells).toEqual(st.f.map(v => String(Math.round(v * 1000) / 1000)));
  await page.click('#simTools button[data-act="rand"]');
  await page.click('#simHome');
  await expect(page.locator('.mode-screen')).toBeVisible();
  expect(await page.evaluate(() => window._sent)).toEqual([]);
  expect(errors).toEqual([]);
});

test('印刷シートが 問題・答え とも A4 1枚におさまる', async ({ page }) => {
  /* 紙の中身のはば：210mm − 左右 11mm ＝ 188mm ≒ 711px、高さ 297 − 20 ＝ 277mm ≒ 1047px */
  await page.setViewportSize({ width: 711, height: 1047 });
  await page.goto(URL);
  await page.emulateMedia({ media: 'print' });
  const res = await page.evaluate(() => {
    const out = {};
    for (const mode of Object.keys(window.PRINT_KEYS)) {
      let maxQ = 0, maxA = 0;
      for (let t = 0; t < 40; t++) {
        document.getElementById('printArea').innerHTML = window.buildPrint(mode);
        const sh = document.querySelectorAll('#printArea .sheet');
        maxQ = Math.max(maxQ, sh[0].getBoundingClientRect().height);
        maxA = Math.max(maxA, sh[1].getBoundingClientRect().height);
      }
      out[mode] = { q: Math.round(maxQ), a: Math.round(maxA) };
    }
    return out;
  });
  for (const mode of Object.keys(res)) {
    expect(res[mode].q, mode + ' 問題 ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
    expect(res[mode].a, mode + ' 答え ' + JSON.stringify(res)).toBeLessThanOrEqual(1040);
  }
});
