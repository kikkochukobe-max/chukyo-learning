/* 場合の数マスター（math_hs_baai_no_kazu）の問題を検算する。
   tests/baai-no-kazu.spec.js が page.addScriptTag で読みこみ、window.BAAI_CHECK(回数) を呼ぶ。
   ツールの生成関数（GENS・makeQ）を種を変えて回し、まずいところを文字列の配列で返す（空なら合格）。

   見るもの：
   - 書き出して数えた答え（chk.num）＝ 解き方の公式で出した値（chk.fval）＝ ここで別に計算した公式（chk.f）
   - 選択肢は4つで重ならず、正解がちょうど1つ
   - 記録用の文字：問題文255バイト・答え100バイト以内、teacher.php が TeX に回す { } \ ^ _ と生の < が無い
   - 図：save_answer.php の figure_is_safe() と同じホワイトリスト・20000バイト以内
   - 同じ種なら同じ問題（解き直しは種だけで同じ問題を作る）
   - ベン図は、図に書いた数だけを読んで解き直すと答えになる */
(function(){
  var FIG_TAGS = ['svg','g','line','polyline','polygon','rect','circle','ellipse','path','text','tspan',
                  'defs','lineargradient','radialgradient','stop','table','thead','tbody','tr','th','td','caption',
                  'div','span','br','b','strong','i','em','u','small','sub','sup'];
  var FIG_ATTRS = ['x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','width','height',
                   'viewbox','xmlns','preserveaspectratio','fill','stroke','stroke-width','stroke-dasharray',
                   'stroke-linecap','stroke-linejoin','font-size','font-family','font-weight','font-style','text-anchor',
                   'dominant-baseline','transform','opacity','fill-opacity','class','style','colspan','rowspan',
                   'id','offset','stop-color','stop-opacity','gradientunits','gradienttransform','spreadmethod',
                   'role','aria-label','paint-order'];
  function u8(s){ return unescape(encodeURIComponent(s)).length; }
  function figBad(s){
    if(u8(s) > 20000) return "図が20000バイトをこえる（"+u8(s)+"）";
    var tags = s.match(/<[^>]*>/g) || [];
    for(var i=0;i<tags.length;i++){
      var m = tags[i].match(/^<\s*\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/);
      if(!m) return "読めないタグ "+tags[i];
      if(FIG_TAGS.indexOf(m[1].toLowerCase()) < 0) return "許されないタグ "+m[1];
      var inner = tags[i].slice(m[0].length).replace(/\/?\s*>$/, "").trim();
      while(inner !== ""){
        var a = inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/);
        if(!a) return "属性の書き方 "+inner.slice(0,30);
        if(FIG_ATTRS.indexOf(a[1].toLowerCase()) < 0) return "許されない属性 "+a[1];
        inner = inner.slice(a[0].length);
      }
    }
    if(s.replace(/<[^>]*>/g, "").indexOf("<") >= 0) return "生の < が残る";
    return null;
  }
  /* 公式（chk.f）を計算する。ツールの関数は使わず、ここで書きなおす */
  function evalF(src){
    var F = function(n){ var r = 1; for(var i=2;i<=n;i++) r *= i; return r; };
    var P = function(n,r){ var v = 1; for(var i=0;i<r;i++) v *= (n-i); return v; };
    var C = function(n,r){ return r < 0 || r > n ? 0 : Math.round(P(n,r)/F(r)); };
    var H = function(n,r){ return C(n+r-1, r); };
    var D = function(n){ var s = 0; for(var k=0;k<=n;k++) s += (k % 2 ? -1 : 1)*F(n)/F(k); return Math.round(s); };
    var pw = function(a,b){ return Math.pow(a,b); };
    var fl = Math.floor;
    var dice2 = function(cond){ var f = new Function("a","b","return "+cond), c = 0;
      for(var a=1;a<=6;a++) for(var b=1;b<=6;b++) if(f(a,b)) c++; return c; };
    var dice3 = function(cond){ var f = new Function("a","b","c","return "+cond), n = 0;
      for(var a=1;a<=6;a++) for(var b=1;b<=6;b++) for(var c=1;c<=6;c++) if(f(a,b,c)) n++; return n; };
    return eval(src);
  }
  /* 記録用の集合の式（補集合は文字ごとの上線 U+0305）を JS の式にする。a, b, c は要素が A, B, C に入るか */
  function setExpr(s){
    var out = "", i = 0;
    function tr(t){ return t.replace(/A/g,"a").replace(/B/g,"b").replace(/C/g,"c").replace(/∩/g,"&&").replace(/∪/g,"||"); }
    while(i < s.length){
      if(s.charAt(i+1) === "\u0305"){
        var run = "";
        while(i < s.length && s.charAt(i+1) === "\u0305"){ run += s.charAt(i); i += 2; }
        out += "!("+tr(run)+")";
      }else{ out += tr(s.charAt(i)); i++; }
    }
    return new Function("a","b","c","return !!("+out+")");
  }
  /* ベン図：図の数を部分ごとに読み（vennFig は部分の番号 0〜3／0〜7 の順に書く）、式にあてはまる部分をたす */
  function vennResolve(q){
    var nums = (q.fig.match(/<text[^>]*>([^<]*)<\/text>/g) || []).map(function(t){ return t.replace(/<[^>]*>/g, ""); })
      .filter(function(t){ return /^\d+$/.test(t); }).map(Number);
    var m = q.plainQ.match(/n\((.*)\) は？/);
    if(!m || (nums.length !== 4 && nums.length !== 8)) return null;
    var f = setExpr(m[1]), s = 0;
    nums.forEach(function(v, k){ if(f(!!(k&1), !!(k&2), !!(k&4))) s += v; });
    return s;
  }
  /* 集合の表し方：問題文の U, A, B と式から答えの集合を作る */
  function setResolve(q){
    var p = q.plainQ, N = +p.match(/…, (\d+)｝/)[1];
    function rd(name){ var m = p.match(new RegExp(name+"＝｛([^｝]*)｝")); return m[1].split(", ").map(Number); }
    var A = rd("A"), B = rd("B"), op = p.match(/について、(.*) を求め/)[1], f = setExpr(op), r = [];
    for(var x=1;x<=N;x++) if(f(A.indexOf(x) >= 0, B.indexOf(x) >= 0, false)) r.push(x);
    return r.length ? "｛"+r.join(", ")+"｝" : "∅";
  }
  window.BAAI_CHECK = function(nPer, keys){
    var bad = [], stat = {};
    keys = keys || Object.keys(GENS);
    keys.forEach(function(key){
      stat[key] = { n:0, tags:{} };
      for(var t=0;t<nPer;t++){
        var seed = (t*2654435761 + key.length*977 + 12345) >>> 0 || 1, q, q2;
        var where = key+" 種"+seed;
        try{ q = makeQ(key, seed); q2 = makeQ(key, seed); }
        catch(e){ bad.push(where+": 例外 "+e.message); continue; }
        stat[key].n++; stat[key].tags[q.tag] = (stat[key].tags[q.tag] || 0)+1;
        where += "（"+q.tag+"）";
        if(q.key !== key) bad.push(where+": key がちがう "+q.key);
        if(q.qHtml !== q2.qHtml || q.ansText !== q2.ansText || q.fig !== q2.fig
           || q.options.map(function(o){ return o.plain; }).join("|") !== q2.options.map(function(o){ return o.plain; }).join("|"))
          bad.push(where+": 同じ種で同じ問題にならない");
        if(q.options.length !== 4) bad.push(where+": 選択肢が "+q.options.length+" 個");
        var ks = {};
        q.options.forEach(function(o){
          if(!o.ok) bad.push(where+": 使えない選択肢 "+o.plain);
          if(ks[o.key]) bad.push(where+": 選択肢が重なる "+o.plain);
          ks[o.key] = 1;
          if(/[{}\\^_<]/.test(o.plain)) bad.push(where+": 選択肢の記録に使えない文字 "+o.plain);
          if(u8(o.plain) > 100) bad.push(where+": 選択肢が100バイトをこえる "+o.plain);
        });
        if(q.correct < 0 || q.correct >= q.options.length) bad.push(where+": 正解の番号がおかしい");
        else if(q.ansText !== q.options[q.correct].plain) bad.push(where+": ansText と正解の選択肢がちがう");
        if(q.chk.plainBytes > 255) bad.push(where+": 問題文が255バイトをこえる（"+q.chk.plainBytes+"） "+q.plainQ);
        if(/[{}\\^_<]/.test(q.plainQ)) bad.push(where+": 問題文の記録に使えない文字 "+q.plainQ);
        if(/[<>]/.test(q.plainQ.replace(/[＜＞]/g,""))) bad.push(where+": 問題文にタグが残る "+q.plainQ);
        if(q.fig){ var fb = figBad(q.fig); if(fb) bad.push(where+": "+fb); }
        var c = q.chk;
        if(c.num != null && c.fval != null && c.num !== c.fval) bad.push(where+": 書き出し "+c.num+" と公式 "+c.fval+" がちがう "+q.plainQ);
        if(c.f){
          var v;
          try{ v = evalF(c.f); }catch(e){ v = "例外 "+e.message; }
          if(v !== c.num) bad.push(where+": 式 "+c.f+" ＝ "+v+" が答え "+c.num+" とちがう");
        }
        if(c.ans != null){
          if(!c.corOk) bad.push(where+": 正解の数が使えない "+c.num);
          if(q.ansText !== c.ans) bad.push(where+": 正解の選択肢が答えの数とちがう");
          (c.must || []).forEach(function(k){
            if(!q.options.some(function(o){ return o.key === k; })) bad.push(where+": ひっかけの選択肢が入っていない "+k);
          });
        }
        if(c.others && c.others.indexOf(c.num) >= 0) bad.push(where+": ほかの式も答えと同じ値になる");
        if(c.key && "T"+q.ansText !== c.key) bad.push(where+": 文字で答える問題の正解がずれる");
        if(q.tag === "ベン図"){
          var vr = vennResolve(q);
          if(vr !== c.num) bad.push(where+": 図の数だけで解き直すと "+vr+"（答えは "+c.num+"） "+q.plainQ);
        }
        if(q.tag === "集合の表し方"){
          var sr;
          try{ sr = setResolve(q); }catch(e){ sr = "読めない "+e.message; }
          if(sr !== q.ansText) bad.push(where+": 問題文から解き直すと "+sr+"（答えは "+q.ansText+"）");
        }
      }
    });
    return { bad:bad, stat:stat };
  };
})();
