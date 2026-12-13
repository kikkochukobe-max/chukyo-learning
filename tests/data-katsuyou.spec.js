/* データ活用マスター（math_js1_data_katsuyou）の回帰テスト
   ・6種類の生成関数すべてが、多数の種で
       - 選択肢が4つで重複せず（数は値で比べる）、正解が ansText と一致する
       - 数の答えは生成時の答え(chk.ans)・解説の最後の太字と一致する
       - かならず入れるひっかけ（境目の階級をふくめる・度数と値の取りちがえなど）が選択肢にある
       - 図（question_figure）が save_answer.php の figure_is_safe() を通り、20KB 以内。図の無い種類は決まっている
       - 同じ種からまったく同じ問題が出る（?retry=1 の種方式の前提）
       - question_text 255バイト・答え（選択肢）100バイトにおさまり、TeX とまちがわれる文字や生の「<」「/」がない
   ・問題文・図（度数分布表・ヒストグラム・度数折れ線・データの表・実験の表）だけから答えを計算しなおすと、正解と一致する
   ・図の文字が viewBox の外にはみ出さず、文字どうしが重ならない（実際に描いて測る）
   ・すべてのモードが出題→採点→次の問題まで通る／正解の偏りが無い
   ・誤答の記録から ?retry=1 で同じ問題。文で答える問題は選択肢（question_choices）も送る
   ・中学用の「正解」はんこ（divp-correct-jh）が出て、次の問題で消える
   ・印刷シートが A4 1枚（問題・答えそれぞれ）におさまる                                       */
const { test, expect } = require('@playwright/test');
const URL = '/learning/math/math_js1_data_katsuyou.html';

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

const KEYS = ['dosuu', 'hist', 'soutai', 'ruiseki', 'daihyou', 'kakuritsu'];
/* 図のある種類。ほかは問題文だけで解ける */
const FIG_TAGS_Q = [
  '階級の幅', '表の空欄の度数', '以上・未満の人数', 'データから度数を数える',
  'ヒストグラムを読む', 'ヒストグラムから全体の人数', 'ヒストグラムから割合', '度数折れ線を読む', 'ヒストグラムからわかること',
  '相対度数を求める', '人数のちがう集団を比べる', '相対度数の表の空欄',
  '累積度数を求める', '累積相対度数を求める', '累積度数から度数', '累積相対度数から割合',
  '度数分布表から平均値', '度数分布表から最頻値', '中央値がふくまれる階級',
  '実験の結果から確率', '実験の相対度数'];

test('6種類の生成関数が 選択肢・答え・図・種の再現性を満たす', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(({ tags, attrs, n, figTags }) => {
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
    let total = 0, maxFig = 0;
    for (const key of Object.keys(window.GENS)) {
      kinds[key] = {};
      for (let i = 0; i < n; i++) {
        const seed = (i * 2654435761 + 12345) >>> 0 || 1;
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed;
        if (!q) { errs.push(at + ': null'); continue; }
        total++;
        kinds[key][q.tag] = 1;
        if (q.key !== key) errs.push(at + ': question_key ' + q.key);
        const len = q.options.length;
        if (len !== 4) errs.push(at + ': options ' + len + ' ' + q.tag);
        const plains = q.options.map(o => o.plain), keys = q.options.map(o => o.key);
        if (new Set(plains).size !== len) errs.push(at + ': duplicate ' + plains.join('/'));
        if (new Set(keys).size !== len) errs.push(at + ': duplicate key (same value) ' + plains.join('/'));
        if (q.correct < 0 || q.correct >= len) errs.push(at + ': correct ' + q.correct);
        q.options.forEach(o => {
          if (!o.ok) errs.push(at + ': option not ok ' + o.plain);
          /* correct_answer / student_answer は100バイトで切られる */
          if (bytes(o.plain) > 100) errs.push(at + ': option too long ' + bytes(o.plain) + 'B ' + o.plain);
          if (/NaN|undefined|Infinity|bad/.test(o.html + o.plain)) errs.push(at + ': NaN option');
        });
        if (q.ansText !== plains[q.correct]) errs.push(at + ': ansText ' + q.ansText);
        const c = q.chk || {};
        if (!(c.plainBytes <= 255)) errs.push(at + ': plainQ ' + c.plainBytes + 'B ' + q.plainQ);
        /* 講師画面が文字列ぜんぶを TeX にまわす文字・生の不等号（CLAUDE.md 2a・2f）・スラッシュ */
        const rec = q.plainQ + q.ansText + plains.join('');
        if (/[{}\\^_<@/]/.test(rec)) errs.push(at + ': TeX char, < / or @ in plain ' + rec);
        if (/[{}\\^_@]/.test(text(q.qHtml))) errs.push(at + ': @ or TeX char in question ' + q.qHtml);
        if (c.key) {
          if (keys[q.correct] !== c.key) errs.push(at + ': chk.key ' + c.key + ' != ' + keys[q.correct]);
        } else if (typeof c.ans === 'string') {
          if (c.corOk === false) errs.push(at + ': answer not ok ' + c.ans + ' ' + q.tag);
          if (q.ansText !== c.ans) errs.push(at + ': ans ' + q.ansText + ' != ' + c.ans);
          const b = String(q.expl).match(/<b>([\s\S]*?)<\/b>/g) || [];
          if (!b.length) errs.push(at + ': no bold answer');
          else if (b[b.length - 1].replace(/^<b>|<\/b>$/g, '') !== c.ansS) errs.push(at + ': expl ' + b[b.length - 1] + ' != ' + c.ansS);
          (c.must || []).forEach(k => { if (keys.indexOf(k) < 0) errs.push(at + ': must ' + k + ' missing ' + plains.join('/') + ' ' + q.tag); });
        } else errs.push(at + ': no chk');
        if (!q.fig) {
          if (figTags.indexOf(q.tag) >= 0) errs.push(at + ': no figure ' + q.tag);
        } else {
          if (figTags.indexOf(q.tag) < 0) errs.push(at + ': unexpected figure ' + q.tag);
          const bad = figBad(q.fig);
          if (bad) errs.push(at + ': FIGURE ' + bad);
          maxFig = Math.max(maxFig, bytes(q.fig));
        }
        /* 文で答える問題の選択肢は question_choices として送る（300バイト・生の「<」なし） */
        if (q.printOpts) plains.forEach(p => { if (p.indexOf('<') >= 0 || bytes(p) > 300) errs.push(at + ': choice ' + p); });
        ['qHtml', 'plainQ', 'expl', 'fig', 'tag', 'label'].forEach(f => {
          if (/NaN|undefined|Infinity|\[object/.test(String(q[f]))) errs.push(at + ': NaN in ' + f + ' ' + q.tag);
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
    return { keys: Object.keys(window.GENS), errs: errs.slice(0, 25), total: errs.length, tagCount, count: total, maxFig };
  }, { tags: FIG_TAGS, attrs: FIG_ATTRS, n: 600, figTags: FIG_TAGS_Q });

  expect(res.keys).toEqual(KEYS);
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 出しわけがぜんぶ出ている */
  expect(res.tagCount).toEqual({ dosuu: 6, hist: 5, soutai: 5, ruiseki: 4, daihyou: 8, kakuritsu: 5 });
  /* 図は save_answer.php の上限（20000バイト）に余裕をもっておさまる */
  expect(res.maxFig).toBeLessThan(16000);
});

test('問題文・図・表だけから答えを計算しなおすと、正解と一致する', async ({ page }) => {
  await page.goto(URL);
  const res = await page.evaluate(() => {
    const errs = [], cnt = {};
    const U = '(?:分|m|kg|cm|秒|冊|回|点|日)';
    const NUM = '(\\d+(?:\\.\\d+)?)';
    const num = (s) => parseFloat(String(s));
    const parse = (fig) => { const d = document.createElement('div'); d.innerHTML = fig; return d; };
    const texts = (fig) => [...parse(fig).querySelectorAll('text')].map(e => ({
      x: +e.getAttribute('x'), y: +e.getAttribute('y'), s: e.textContent, anchor: e.getAttribute('text-anchor')
    }));
    /* 「15分以上20分未満」→ [15, 20] */
    const clsRe = new RegExp(NUM + U + '以上' + NUM + U + '未満');
    const clsOf = (s) => { const m = s.match(clsRe); return [num(m[1]), num(m[2])]; };
    const same = (a, b) => Math.abs(a - b) < 1e-9;
    /* 度数分布表（たて書き）を読む：階級・列の見出しごとの値・合計の行 */
    function ft(fig) {
      const T = texts(fig);
      const rowYs = [...new Set(T.filter(t => t.s === '～').map(t => t.y))].sort((a, b) => a - b);
      const heads = T.filter(t => Math.abs(t.y - 19) < 0.01);
      const cls = [], col = {}, total = {};
      heads.forEach(h => { col[h.s] = []; });
      rowYs.forEach(y => {
        const row = T.filter(t => Math.abs(t.y - y) < 0.01).sort((a, b) => a.x - b.x);
        cls.push([num(row[0].s), num(row[2].s)]);
        heads.forEach(h => {
          const c = row.find(t => Math.abs(t.x - h.x) < 0.5);
          col[h.s].push(c ? c.s : '');
        });
      });
      const ty = rowYs[rowYs.length - 1] + 25;
      const trow = T.filter(t => Math.abs(t.y - ty) < 0.01);
      heads.forEach(h => { const c = trow.find(t => Math.abs(t.x - h.x) < 0.5); total[h.s] = c ? c.s : ''; });
      return { cls, col, total, hasTotal: trow.some(t => t.s === '合計') };
    }
    /* ヒストグラム・度数折れ線を読む：区切りの数字・柱の高さ・折れ線の点 */
    function hist(fig) {
      const d = parse(fig), T = texts(fig);
      /* 縦の軸の数字から 1 目もりの高さを出す（座標は小数第2位で丸めてあるので、いちばん上の数字で割る） */
      const yl = T.filter(t => t.anchor === 'end' && /^\d+$/.test(t.s) && +t.s > 0).sort((a, b) => +b.s - +a.s);
      const sy = -yl[0].y / +yl[0].s;
      yl.forEach(t => { if (Math.abs(-t.y - +t.s * sy) > 0.02) throw new Error('y scale'); });
      const toF = (h) => { const v = h / sy; if (Math.abs(v - Math.round(v)) > 0.02) throw new Error('height ' + v); return Math.round(v); };
      const xl = T.filter(t => Math.abs(t.y - 13) < 0.01 && /^\d+(\.\d+)?$/.test(t.s)).sort((a, b) => a.x - b.x);
      const cls = [];
      for (let i = 0; i + 1 < xl.length; i++) cls.push({ lo: num(xl[i].s), hi: num(xl[i + 1].s), x0: xl[i].x, x1: xl[i + 1].x, f: 0 });
      const at = (x) => cls.find(c => x > c.x0 + 0.01 && x < c.x1 - 0.01);
      d.querySelectorAll('rect[fill="#DCE8F3"]').forEach(r => {
        const x = +r.getAttribute('x'), w = +r.getAttribute('width'), h = +r.getAttribute('height');
        const c = at(x + w / 2);
        if (Math.abs(x - c.x0) > 0.01 || Math.abs(x + w - c.x1) > 0.01) throw new Error('bar not on class');
        c.f = toF(h);
      });
      const pl = d.querySelector('polyline');
      if (pl) {
        pl.getAttribute('points').trim().split(/\s+/).forEach(p => {
          const [x, y] = p.split(',').map(Number);
          const c = at(x);
          if (Math.abs(x - (c.x0 + c.x1) / 2) > 0.01) throw new Error('point not at middle');
          c.f = toF(-y);
        });
      }
      return cls;
    }
    function gridVals(fig) { return texts(fig).filter(t => t.y > 0).map(t => num(t.s)); }
    /* 横書きの表（行ごと） */
    function rowsH(fig) {
      const T = texts(fig), by = {};
      T.forEach(e => { (by[e.y] = by[e.y] || []).push(e); });
      return Object.keys(by).map(Number).sort((a, b) => a - b).map(y => by[y].sort((a, b) => a.x - b.x).map(c => c.s));
    }
    const dataOf = (q) => q.plainQ.match(/のデータ　([\d、]+)（/)[1].split('、').map(Number);
    const sumA = (a) => a.reduce((s, x) => s + x, 0);
    const medianA = (a) => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
    const modeA = (a) => {
      const c = {}; a.forEach(x => { c[x] = (c[x] || 0) + 1; });
      const mx = Math.max(...Object.values(c)), ks = Object.keys(c).filter(k => c[k] === mx);
      return ks.length === 1 ? +ks[0] : NaN;
    };
    const condOf = (q) => { const m = q.plainQ.match(new RegExp('が' + NUM + U + '(以上|未満)の生徒')); return { e: num(m[1]), ge: m[2] === '以上' }; };
    const pickChoice = (q, ok) => {
      const hit = q.options.filter(o => ok(o.plain));
      return hit.length === 1 ? hit[0].plain : 'choices hit ' + hit.length;
    };
    const statement = (s, H) => {
      let m;
      const N = sumA(H.map(c => c.f));
      if ((m = s.match(new RegExp('^階級の幅は' + NUM + U + 'である$')))) return same(num(m[1]), H[0].hi - H[0].lo);
      if ((m = s.match(/^度数がもっとも多い階級は(.+)である$/))) {
        const [lo] = clsOf(m[1]); const mx = Math.max(...H.map(c => c.f));
        const tops = H.filter(c => c.f === mx);
        return tops.length === 1 && same(tops[0].lo, lo);
      }
      if ((m = s.match(new RegExp('^' + NUM + U + '以上の生徒は(\\d+)人である$')))) return sumA(H.filter(c => c.lo >= num(m[1])).map(c => c.f)) === +m[2];
      if ((m = s.match(/^調べた生徒は全部で(\d+)人である$/))) return N === +m[1];
      if ((m = s.match(new RegExp('^' + NUM + U + '未満の生徒は、全体の半分より(多い|少ない)$')))) {
        const k = sumA(H.filter(c => c.hi <= num(m[1])).map(c => c.f));
        return m[2] === '多い' ? 2 * k > N : 2 * k < N;
      }
      throw new Error('statement ' + s);
    };
    const solve = {
      /* ---- 度数分布表 ---- */
      '階級の幅': (q) => { const t = ft(q.fig); return t.cls[0][1] - t.cls[0][0]; },
      '表の空欄の度数': (q) => {
        const t = ft(q.fig), v = t.col['度数（人）'];
        return +t.total['度数（人）'] - sumA(v.filter(s => s !== 'x').map(Number));
      },
      '以上・未満の人数': (q) => {
        const t = ft(q.fig), c = condOf(q), f = t.col['度数（人）'].map(Number);
        return sumA(t.cls.map((k, i) => (c.ge ? k[0] >= c.e : k[1] <= c.e) ? f[i] : 0));
      },
      'どの階級に入るか': (q) => {
        const v = num(q.plainQ.match(new RegExp('。' + NUM + U + 'の生徒はどの階級'))[1]);
        return pickChoice(q, (p) => { const [lo, hi] = clsOf(p); return lo <= v && v < hi; });
      },
      'データから度数を数える': (q) => {
        const [lo, hi] = clsOf(q.plainQ), V = gridVals(q.fig);
        if (V.length !== 20) return 'grid ' + V.length;
        return V.filter(v => lo <= v && v < hi).length;
      },
      '階級値': (q) => { const [lo, hi] = clsOf(q.plainQ); return (lo + hi) / 2; },
      /* ---- ヒストグラム ---- */
      'ヒストグラムを読む': (q) => { const [lo] = clsOf(q.plainQ); return hist(q.fig).find(c => same(c.lo, lo)).f; },
      '度数折れ線を読む': (q) => {
        const H = hist(q.fig), [lo] = clsOf(q.plainQ);
        /* 両はしの点は度数0（横の軸の上） */
        if (H[0].f !== 0 || H[H.length - 1].f !== 0) return 'poly ends';
        return H.find(c => same(c.lo, lo)).f;
      },
      'ヒストグラムから全体の人数': (q) => sumA(hist(q.fig).map(c => c.f)),
      'ヒストグラムから割合': (q) => {
        const H = hist(q.fig), c = condOf(q), N = sumA(H.map(k => k.f));
        if (N !== +q.plainQ.match(/1年生(\d+)人/)[1]) return 'N';
        return sumA(H.filter(k => c.ge ? k.lo >= c.e : k.hi <= c.e).map(k => k.f)) * 100 / N;
      },
      'ヒストグラムからわかること': (q) => { const H = hist(q.fig); return pickChoice(q, (p) => statement(p, H)); },
      /* ---- 相対度数 ---- */
      '相対度数を求める': (q) => {
        const t = ft(q.fig), [lo] = clsOf(q.plainQ), i = t.cls.findIndex(c => same(c[0], lo));
        return +t.col['度数（人）'][i] / +t.total['度数（人）'];
      },
      '相対度数から度数': (q) => {
        const m = q.plainQ.match(/^1年生(\d+)人の.*相対度数は([\d.]+)。/);
        return +m[1] * num(m[2]);
      },
      '度数と相対度数から合計': (q) => {
        const m = q.plainQ.match(/度数は(\d+)人、相対度数は([\d.]+)。/);
        return +m[1] / num(m[2]);
      },
      '人数のちがう集団を比べる': (q) => {
        const t = ft(q.fig), [lo] = clsOf(q.plainQ), i = t.cls.findIndex(c => same(c[0], lo));
        const A = +t.col['A中（人）'][i], B = +t.col['B中（人）'][i];
        const NA = +t.total['A中（人）'], NB = +t.total['B中（人）'];
        if (NA !== sumA(t.col['A中（人）'].map(Number)) || NB !== sumA(t.col['B中（人）'].map(Number))) return 'total';
        const d = A * NB - B * NA;
        return d > 0 ? 'A中学校' : d < 0 ? 'B中学校' : 'どちらも同じ';
      },
      '相対度数の表の空欄': (q) => {
        const t = ft(q.fig), v = t.col['相対度数'];
        if (t.total['相対度数'] !== '1.00') return 'total';
        return 1 - sumA(v.filter(s => s !== 'x').map(Number));
      },
      /* ---- 累積度数 ---- */
      '累積度数を求める': (q) => {
        const t = ft(q.fig), i = t.col['累積度数（人）'].indexOf('x'), f = t.col['度数（人）'].map(Number);
        return sumA(f.slice(0, i + 1));
      },
      '累積相対度数を求める': (q) => {
        const t = ft(q.fig), [lo] = clsOf(q.plainQ), i = t.cls.findIndex(c => same(c[0], lo)), f = t.col['度数（人）'].map(Number);
        return sumA(f.slice(0, i + 1)) / +t.total['度数（人）'];
      },
      '累積度数から度数': (q) => {
        const t = ft(q.fig), [lo] = clsOf(q.plainQ), i = t.cls.findIndex(c => same(c[0], lo)), cm = t.col['累積度数（人）'].map(Number);
        if (t.hasTotal) return 'total row';
        return cm[i] - cm[i - 1];
      },
      '累積相対度数から割合': (q) => {
        const t = ft(q.fig), c = condOf(q), cr = t.col['累積相対度数'].map(Number);
        if (cr[cr.length - 1] !== 1) return 'last';
        const i = t.cls.findIndex(k => same(k[0], c.e));
        const below = cr[i - 1] * 100;
        return c.ge ? 100 - below : below;
      },
      /* ---- 代表値 ---- */
      '平均値': (q) => { const v = dataOf(q); return sumA(v) / v.length; },
      '中央値': (q) => medianA(dataOf(q)),
      '最頻値': (q) => modeA(dataOf(q)),
      '範囲': (q) => { const v = dataOf(q); return Math.max(...v) - Math.min(...v); },
      '度数分布表から平均値': (q) => {
        const t = ft(q.fig), f = t.col['度数（人）'].map(Number);
        return sumA(t.cls.map((c, i) => (c[0] + c[1]) / 2 * f[i])) / +t.total['度数（人）'];
      },
      '度数分布表から最頻値': (q) => {
        const t = ft(q.fig), f = t.col['度数（人）'].map(Number), mx = Math.max(...f);
        if (f.filter(x => x === mx).length !== 1) return 'mode not unique';
        const c = t.cls[f.indexOf(mx)];
        return (c[0] + c[1]) / 2;
      },
      '中央値がふくまれる階級': (q) => {
        const t = ft(q.fig), f = t.col['度数（人）'].map(Number), N = sumA(f);
        const pos = N % 2 ? [(N + 1) / 2] : [N / 2, N / 2 + 1];
        const where = (p) => { let s = 0; for (let i = 0; i < f.length; i++) { s += f[i]; if (s >= p) return i; } return -1; };
        const ks = pos.map(where);
        if (ks[0] !== ks[ks.length - 1]) return 'median spans classes';
        return pickChoice(q, (p) => same(clsOf(p)[0], t.cls[ks[0]][0]));
      },
      '代表値の大小': (q) => {
        const v = dataOf(q), big = /いちばん大きい/.test(q.plainQ);
        const vals = [sumA(v) / v.length, medianA(v), modeA(v)];
        if (vals.some(isNaN)) return 'NaN';
        if (same(vals[0], vals[1]) && same(vals[1], vals[2])) return '3つとも同じ';
        const best = big ? Math.max(...vals) : Math.min(...vals);
        const who = vals.map((x, i) => same(x, best) ? i : -1).filter(i => i >= 0);
        return who.length === 1 ? ['平均値', '中央値', '最頻値'][who[0]] : 'tie';
      },
      /* ---- 確率 ---- */
      '実験の結果から確率': (q) => {
        const R = rowsH(q.fig), n = R[0].slice(1).map(Number), c = R[1].slice(1).map(Number);
        return c[c.length - 1] / n[n.length - 1];
      },
      '確率から回数を予想': (q) => {
        const m = q.plainQ.match(/確率は([\d.]+)。(\d+)回投げると/);
        return num(m[1]) * +m[2];
      },
      '実験の相対度数': (q) => {
        const R = rowsH(q.fig), n = R[0].slice(1).map(Number), c = R[1].slice(1).map(Number);
        const N = +q.plainQ.match(/(\d+)回のときの相対度数/)[1];
        return c[n.indexOf(N)] / N;
      },
      'どちらが起こりやすいか': (q) => {
        const m = q.plainQ.match(/Aは(\d+)回投げて(\d+)回、Bは(\d+)回投げて(\d+)回/);
        const d = +m[2] * +m[3] - +m[4] * +m[1];
        return d > 0 ? 'A' : d < 0 ? 'B' : 'どちらも同じ';
      }
    };
    for (let i = 0; i < 300; i++) {
      const seed = (i * 2246822519 + 31337) >>> 0 || 1;
      for (const key of Object.keys(window.GENS)) {
        window.rngSeed(seed);
        const q = window.GENS[key]();
        const at = key + ' seed=' + seed + ' ' + q.tag;
        if (!solve[q.tag]) continue;
        let want;
        try { want = solve[q.tag](q); } catch (e) { errs.push(at + ': parse error ' + e.message + ' / ' + q.plainQ); continue; }
        cnt[q.tag] = (cnt[q.tag] || 0) + 1;
        if (typeof want === 'string') { if (want !== q.ansText) errs.push(at + ': ' + q.ansText + ' != ' + want + ' / ' + q.plainQ); }
        else if (!(Math.abs(num(q.ansText) - want) < 1e-9)) errs.push(at + ': ' + q.ansText + ' != ' + want + ' / ' + q.plainQ);
      }
    }
    return { errs: errs.slice(0, 20), total: errs.length, cnt };
  });
  expect(res.errs, res.errs.join('\n')).toEqual([]);
  expect(res.total).toBe(0);
  /* 検算した種類（「確率の意味」だけは文の正しさなので計算では決まらない） */
  expect(Object.keys(res.cnt).length).toBe(32);
  Object.keys(res.cnt).forEach(k => expect(res.cnt[k], k).toBeGreaterThanOrEqual(12));
});

test('正解の選択肢のかたよりが無い（4択は4つの場所にちらばる）', async ({ page }) => {
  await page.goto(URL);
  const pos = await page.evaluate(() => {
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
  });
  for (const key of Object.keys(pos)) {
    pos[key].forEach(c => expect(c, key + ' ' + pos[key].join(',')).toBeGreaterThan(50));
  }
});

test('図の文字が viewBox の外にはみ出さず、文字どうしが重ならない', async ({ page }) => {
  await page.goto(URL);
  const out = await page.evaluate(() => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:340px';
    document.body.appendChild(host);
    const errs = [], laps = [];
    let checked = 0;
    for (const key of Object.keys(window.GENS)) {
      for (let i = 0; i < 200; i++) {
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
            errs.push(key + ' seed=' + seed + ' ' + q.tag + ' "' + t.textContent + '"');
          boxes.push({ r, s: t.textContent });
        });
        for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
          const A = boxes[a].r, B = boxes[b].r;
          const w = Math.min(A.right, B.right) - Math.max(A.left, B.left);
          const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
          if (w <= 0 || h <= 0) continue;
          const small = Math.min(A.width * A.height, B.width * B.height);
          if (w * h > small * 0.2) laps.push(key + ' seed=' + seed + ' ' + q.tag + ' "' + boxes[a].s + '" × "' + boxes[b].s + '"');
        }
      }
    }
    host.remove();
    return { errs: errs.slice(0, 15), total: errs.length, checked, laps: laps.slice(0, 30), lapTotal: laps.length };
  });
  expect(out.checked).toBeGreaterThan(5000);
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
  await page.click('.m-card[data-mode="dosuu"]');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ci + '"]');
  await page.click('#checkBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(1);
  await page.click('#nextBtn');
  await expect(page.locator('#qcard .divp-hanko')).toHaveCount(0);
});

test('メニューの7枚と、ランダムがぜんぶの種類を出すこと', async ({ page }) => {
  await page.goto(URL);
  const modes = await page.locator('.m-card[data-mode]').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(modes).toEqual([...KEYS, 'mix']);
  const keys = await page.evaluate(() => window.MODE_KEYS);
  expect([...new Set(keys.mix)].sort()).toEqual([...KEYS].sort());
  /* 印刷も全モードぶん */
  const pk = await page.evaluate(() => Object.keys(window.PRINT_KEYS));
  expect(pk.sort()).toEqual([...KEYS, 'mix'].sort());
  const pb = await page.locator('.m-print-btns button').evaluateAll(els => els.map(e => e.dataset.mode));
  expect(pb).toEqual([...KEYS, 'mix']);
});

test('すべてのモードが 出題→採点→次の問題 まで通る', async ({ page }) => {
  await page.goto(URL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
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
  /* ローカルの静的サーバーでは学習記録の API が無いので、その通信エラーだけはのぞく */
  expect(errors.filter(e => !/Failed to load resource|404|api\//.test(e))).toEqual([]);
});

test('選択肢の数と単位がボタンの中でくずれない（span 1つに包む）', async ({ page }) => {
  await page.goto(URL);
  await page.click('.m-card[data-mode="dosuu"]');
  await page.evaluate(() => { for (let i = 0; i < 200 && window.cur.tag !== '階級値'; i++) window.newQuestion(); });
  const kids = await page.locator('.optBtn').evaluateAll(els => els.map(e => e.children.length));
  expect(kids).toEqual([1, 1, 1, 1]);
  await expect(page.locator('.optBtn .u').first()).toBeVisible();
});

test('誤答の記録（種・図）から ?retry=1 で同じ問題が出る', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    window._sent = [];
    window.Divp.answer = (ok, p) => { window._sent.push({ ok, p }); };
  });
  await page.click('.m-card[data-mode="ruiseki"]');
  const shown = await page.evaluate(() => ({ text: window.cur.plainQ, fig: window.cur.fig }));
  expect(shown.fig).toContain('<svg');
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const sent = await page.evaluate(() => window._sent);
  expect(sent).toHaveLength(1);
  const p = sent[0].p;
  expect(sent[0].ok).toBe(false);
  expect(p.question_key).toBe('ruiseki');
  expect(Object.keys(p.question_params).sort()).toEqual(['m', 's']);
  expect(p.question_text).toBe(shown.text);
  expect(p.question_figure).toBe(shown.fig);
  expect(p.question_choices).toBeNull();          /* 数で答える問題は選択肢を送らない */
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
  await page.click('.m-card[data-mode="hist"]');
  await page.evaluate(() => { for (let i = 0; i < 300 && window.cur.tag !== 'ヒストグラムからわかること'; i++) window.newQuestion(); });
  const shown = await page.evaluate(() => window.cur.options.map(o => o.plain));
  const ci = await page.evaluate(() => window.cur.correct);
  await page.click('.optBtn[data-idx="' + ((ci + 1) % 4) + '"]');
  await page.click('#checkBtn');
  const p = (await page.evaluate(() => window._sent))[0].p;
  expect(p.question_key).toBe('hist');
  expect(p.question_choices).toEqual(shown.map(v => ({ t: 'tex', v })));
  expect(p.question_figure).toContain('<svg');
  expect(p.correct_answer).toBe(shown[ci]);
  expect(p.wrong_answer).toBe(shown[(ci + 1) % 4]);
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
      for (let t = 0; t < 120; t++) {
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
