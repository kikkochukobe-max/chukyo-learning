/*
 * 中2数学 証明の穴埋めテキストの問題データと図の描き方
 * 印刷テキスト（print_math_js2_shoumei_anaume.html）と、アニメーション解説ページ（handouts/shoumei2m.html）が共用する。
 * データの書き方は print_math_js2_shoumei_anaume.html の先頭のコメントを参照。
 * ⚠ 問題を足し・直したら chk も直し、tests/shoumei-anaume.spec.js を流すこと（解説ページのテストも同じファイル）。
 * anim＝ポイントの行から QR で開くアニメーション（key・label。行の3つめに同じ key を書くとその行に QR が付く。pf の3つめが 'h' の行は見出し）。
 * ng＝章のはじめの「これではだめ」な証明（cases に、まちがいの種類 t・行 pf・どこがだめか why）。印刷と解説ページ（?1-N）に出る。
 * pfh＝お手本の【証明】の見出しを変えるとき（第1章のお手本は仮定と結論の例題なので【答え】）。
 * tris＝解説ページで青・赤に色分けする2つの三角形（ふつうは「△ABC と △DEF で、」の行から自動で読む。その行がないお手本用）。
 * kai＝解説ページだけに出す「方針」のひとこと（印刷には出ない。ないときは hint を出す）。
 * ⚠ 問題番号（no）は解説ページの QR の URL（handouts/shoumei2m.html?3-4）になる。印刷したあとは番号を変えないこと。
 */
/* ===================== 図（点の座標から SVG を描く） ===================== */
(function(){
"use strict";
var D2R=Math.PI/180, MM=1/0.2646; // 1mm＝約3.78px（96dpi）
function add(a,b){return [a[0]+b[0],a[1]+b[1]];}
function sub(a,b){return [a[0]-b[0],a[1]-b[1]];}
function mul(a,k){return [a[0]*k,a[1]*k];}
function len(a){return Math.sqrt(a[0]*a[0]+a[1]*a[1]);}
function unit(a){var l=len(a)||1;return [a[0]/l,a[1]/l];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1];}
function crs(a,b){return a[0]*b[1]-a[1]*b[0];}

/* 点の座標を決める。値は [x,y] か ["演算", …]（文字は前に決めた点の名前） */
function resolvePts(spec){
  var P={}, left=Object.keys(spec), guard=0;
  function calc(v){
    if(typeof v[0]==='number') return v.slice();
    var op=v[0], a=v.slice(1), miss=false;
    function g(i){ var x=a[i]; if(typeof x==='string'){ if(!P[x]){ miss=true; return [0,0]; } return P[x]; } return x; }
    var r;
    switch(op){
      case 'pol': { var o=a[2]!=null?g(2):[0,0]; r=add(o,[a[0]*Math.cos(a[1]*D2R),a[0]*Math.sin(a[1]*D2R)]); break; }
      case 'mid': r=mul(add(g(0),g(1)),.5); break;
      case 'lerp': { var p=g(0),q=g(1); r=add(p,mul(sub(q,p),a[2])); break; }
      case 'foot': { var p=g(0),A=g(1),B=g(2),d=sub(B,A),t=dot(sub(p,A),d)/(dot(d,d)||1); r=add(A,mul(d,t)); break; }
      case 'refl': { var p=g(0),A=g(1),B=g(2),d=sub(B,A),t=dot(sub(p,A),d)/(dot(d,d)||1),f=add(A,mul(d,t)); r=sub(mul(f,2),p); break; }
      case 'int': { var A=g(0),B=g(1),C=g(2),Dd=g(3),d1=sub(B,A),d2=sub(Dd,C),den=crs(d1,d2); var t=den?crs(sub(C,A),d2)/den:0; r=add(A,mul(d1,t)); break; }
      case 'rot': { var c=g(0),p=g(1),th=a[2]*D2R,k=a[3]==null?1:a[3],d=sub(p,c); r=add(c,mul([d[0]*Math.cos(th)-d[1]*Math.sin(th),d[0]*Math.sin(th)+d[1]*Math.cos(th)],k)); break; }
      case 'pg': r=sub(add(g(0),g(2)),g(1)); break; // X+Z−Y（平行四辺形 XYZ? の4つめの頂点）
      case 'bis': { var A=g(0),V=g(1),B=g(2),u=add(unit(sub(A,V)),unit(sub(B,V))); r=add(V,mul(unit(u),a[3]==null?1:a[3])); break; }
      default: throw new Error('点の計算がわからない: '+op);
    }
    return miss?null:r;
  }
  while(left.length&&guard++<60){ left=left.filter(function(k){ var r=calc(spec[k]); if(r){P[k]=r;return false;} return true; }); }
  if(left.length) throw new Error('決まらない点: '+left.join(','));
  return P;
}
function toks(s){ return String(s||'').split(/\s+/).filter(Boolean); }
function pairsOf(s){ var r=[]; toks(s).forEach(function(t){ for(var i=0;i+1<t.length;i++) r.push([t.charAt(i),t.charAt(i+1)]); }); return r; }
function f1(x){ return (Math.round(x*100)/100).toString(); }

var INK='#1F1F1F';
function figSVG(F,opt){
  opt=opt||{};
  var P=resolvePts(F.P), names=Object.keys(P), col=opt.col||INK, lw=opt.lw||1.35;
  function vis(k){ return /^[A-Z]$/.test(k)&&String(F.hide||'').indexOf(k)<0; }
  var xs=[],ys=[]; names.forEach(function(k){ xs.push(P[k][0]); ys.push(P[k][1]); });
  (F.tx||[]).forEach(function(t){ xs.push(t[0]); ys.push(t[1]); });
  var x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs),y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys);
  var bw=x1-x0||1, bh=y1-y0||1, pad=F.pad||15;
  var Wpx=(F.w||50)*MM, Hpx=(F.h||46)*MM;
  var sc=Math.min((Wpx-2*pad)/bw,(Hpx-2*pad)/bh);
  var W=bw*sc+2*pad, H=bh*sc+2*pad;
  function S(p){ return [pad+(p[0]-x0)*sc, pad+(y1-p[1])*sc]; }
  var Q={}; names.forEach(function(k){ Q[k]=S(P[k]); });
  var o=[], bb={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};
  function ext(x,y){ if(x<bb.x0)bb.x0=x; if(x>bb.x1)bb.x1=x; if(y<bb.y0)bb.y0=y; if(y>bb.y1)bb.y1=y; }
  function extT(x,y,s,size){ var w=String(s).length*(size||12)*0.62/2+1; ext(x-w,y-(size||12)*0.86); ext(x+w,y+(size||12)*0.25); }
  names.forEach(function(k){ ext(Q[k][0],Q[k][1]); });
  function L(a,b,w,extra){ o.push('<line x1="'+f1(a[0])+'" y1="'+f1(a[1])+'" x2="'+f1(b[0])+'" y2="'+f1(b[1])+'" stroke="'+col+'" stroke-width="'+(w||lw)+'" stroke-linecap="round"'+(extra||'')+'/>'); }
  function PL(pts,w,extra){ o.push('<polyline points="'+pts.map(function(p){return f1(p[0])+','+f1(p[1]);}).join(' ')+'" fill="none" stroke="'+col+'" stroke-width="'+(w||lw)+'" stroke-linejoin="round" stroke-linecap="round"'+(extra||'')+'/>'); }
  // 色をつける部分
  toks(F.sh).forEach(function(t){
    o.push('<polygon points="'+t.split('').map(function(c){return f1(Q[c][0])+','+f1(Q[c][1]);}).join(' ')+'" fill="#D4D4D4" stroke="none"/>');
  });
  /* ===== 解説ページ用の色づけ（opt.tint・opt.hl・opt.move。印刷テキストでは使わない） ===== */
  function pp(q){ return f1(q[0])+","+f1(q[1]); }
  function QS(str){ var r=String(str).split("").map(function(c){return Q[c];}); return r.some(function(q){return !q;})?null:r; }
  (opt.tint||[]).forEach(function(t){ var ps=QS(t.p); if(ps) o.push('<polygon points="'+ps.map(pp).join(" ")+'" fill="'+t.c+'" fill-opacity=".14" stroke="none"/>'); });
  var segs=pairsOf(F.s), dsegs=pairsOf(F.d);
  segs.forEach(function(p){ L(Q[p[0]],Q[p[1]]); });
  dsegs.forEach(function(p){ L(Q[p[0]],Q[p[1]],lw*.8,' stroke-dasharray="4 3"'); });
  // 長さのかっこ
  (F.br||[]).forEach(function(b){
    var A=Q[b[0]],B=Q[b[1]],d=unit(sub(B,A)),n=[d[1],-d[0]];
    var k=b[2]>0?1:-1, off=k*(6+Math.abs(b[2])*7), st=Math.abs(b[2])>1?k*20:off*.35; /* 外側の括弧は点の名前をよけて足を始める */
    var a1=add(A,mul(n,st)),a2=add(A,mul(n,off)),b2=add(B,mul(n,off)),b1=add(B,mul(n,st));
    PL([a1,a2,b2,b1],.9);
    if(b[3]){ var fr=b[4]==null?.5:b[4],m=add(mul(a2,1-fr),mul(b2,fr)),tp=add(m,mul(n,k*7.5)); extT(tp[0],tp[1]+3.6,b[3],10.5); o.push('<text x="'+f1(tp[0])+'" y="'+f1(tp[1]+3.6)+'" font-size="10.5" text-anchor="middle" fill="'+col+'" font-family="Arial,Helvetica,sans-serif">'+b[3]+'</text>'); }
  });
  // 等しい長さの印
  toks(F.t).forEach(function(t){
    var A=Q[t.charAt(0)],B=Q[t.charAt(1)],k=+t.slice(2)||1,d=unit(sub(B,A)),n=[-d[1],d[0]],m=mul(add(A,B),.5);
    for(var i=0;i<k;i++){ var c=add(m,mul(d,(i-(k-1)/2)*3.2)); L(add(c,mul(n,-4)),add(c,mul(n,4)),1); }
  });
  // 平行の矢印
  toks(F.p).forEach(function(t){
    var A=Q[t.charAt(0)],B=Q[t.charAt(1)],k=+t.slice(2)||1,d=unit(sub(B,A)),n=[-d[1],d[0]],m=mul(add(A,B),.5);
    var sh=toks(F.t).some(function(u){var p=u.slice(0,2);return p===t.slice(0,2)||p===t.charAt(1)+t.charAt(0);})?12:2; /* 同じ辺に等しい長さの印があれば矢印をずらす */
    for(var i=0;i<k;i++){ var c=add(m,mul(d,(i-(k-1)/2)*4.4+sh)); PL([add(add(c,mul(d,-4)),mul(n,3.2)),c,add(add(c,mul(d,-4)),mul(n,-3.2))],1.1); }
  });
  // 直角の印
  toks(F.r).forEach(function(t){
    var A=Q[t.charAt(0)],V=Q[t.charAt(1)],B=Q[t.charAt(2)],s=F.rs||6.5,ua=unit(sub(A,V)),ub=unit(sub(B,V));
    PL([add(V,mul(ua,s)),add(add(V,mul(ua,s)),mul(ub,s)),add(V,mul(ub,s))],.95);
  });
  // 角の印（弧）
  function arc(V,A,B,r,w){
    var ta=Math.atan2(A[1]-V[1],A[0]-V[0]), tb=Math.atan2(B[1]-V[1],B[0]-V[0]), dl=tb-ta;
    while(dl>Math.PI) dl-=2*Math.PI; while(dl<=-Math.PI) dl+=2*Math.PI;
    var s=[V[0]+r*Math.cos(ta),V[1]+r*Math.sin(ta)], e=[V[0]+r*Math.cos(ta+dl),V[1]+r*Math.sin(ta+dl)];
    o.push('<path d="M'+f1(s[0])+' '+f1(s[1])+' A'+f1(r)+' '+f1(r)+' 0 0 '+(dl>0?1:0)+' '+f1(e[0])+' '+f1(e[1])+'" fill="none" stroke="'+col+'" stroke-width="'+(w||1)+'"/>');
  }
  toks(F.a).forEach(function(t){
    var A=Q[t.charAt(0)],V=Q[t.charAt(1)],B=Q[t.charAt(2)],k=+t.slice(3)||1,r0=F.ar||12;
    for(var i=0;i<k;i++) arc(V,A,B,r0+i*2.8,1);
  });
  // 角の中の文字
  (F.al||[]).forEach(function(a){
    var A=Q[a[0].charAt(0)],V=Q[a[0].charAt(1)],B=Q[a[0].charAt(2)],u=unit(add(unit(sub(A,V)),unit(sub(B,V)))),r=a[2]||(F.ar||12)+9;
    var p=add(V,mul(u,r)); extT(p[0],p[1]+4,a[1],a[3]||11.5);
    o.push('<text x="'+f1(p[0])+'" y="'+f1(p[1]+4)+'" font-size="'+(a[3]||11.5)+'" text-anchor="middle" fill="'+col+'" font-family="Times New Roman,serif" font-style="italic">'+a[1]+'</text>');
  });
  // 点を打つ
  toks(F.dot).forEach(function(t){ t.split('').forEach(function(c){ o.push('<circle cx="'+f1(Q[c][0])+'" cy="'+f1(Q[c][1])+'" r="1.7" fill="'+col+'"/>'); }); });
  // 文字（ℓ など）
  (F.tx||[]).forEach(function(t){ var p=S([t[0],t[1]]); extT(p[0],p[1]+4,t[2],t[3]||12); o.push('<text x="'+f1(p[0])+'" y="'+f1(p[1]+4)+'" font-size="'+(t[3]||12)+'" text-anchor="middle" fill="'+col+'" font-family="Times New Roman,serif" font-style="italic">'+t[2]+'</text>'); });
  // 解説ページ：この行に出てくる辺・角・三角形を色で描く（--d 秒おくれて、文の順に出る）
  (opt.hl||[]).forEach(function(h){
    var ps=QS(h.p); if(!ps) return;
    var sty=' style="--d:'+(h.d||0)+'s"';
    if(h.k==="s"){
      var A=ps[0],B=ps[1],d=unit(sub(B,A)),n=[-d[1],d[0]],a=add(A,mul(n,h.off||0)),b=add(B,mul(n,h.off||0));
      o.push('<path class="hl hl-s" pathLength="1" d="M'+pp(a)+' L'+pp(b)+'" fill="none" stroke="'+h.c+'" stroke-width="4.6" stroke-linecap="round" stroke-opacity=".85"'+sty+'/>');
    }else if(h.k==="a"){
      var A2=ps[0],V=ps[1],B2=ps[2],r=h.r||17,ta=Math.atan2(A2[1]-V[1],A2[0]-V[0]),tb=Math.atan2(B2[1]-V[1],B2[0]-V[0]),dl=tb-ta;
      while(dl>Math.PI) dl-=2*Math.PI; while(dl<=-Math.PI) dl+=2*Math.PI;
      var s0=[V[0]+r*Math.cos(ta),V[1]+r*Math.sin(ta)],e0=[V[0]+r*Math.cos(ta+dl),V[1]+r*Math.sin(ta+dl)];
      o.push('<path class="hl hl-a" d="M'+pp(V)+' L'+pp(s0)+' A'+f1(r)+" "+f1(r)+" 0 0 "+(dl>0?1:0)+" "+pp(e0)+' Z" fill="'+h.c+'" fill-opacity=".38" stroke="'+h.c+'" stroke-width="2"'+sty+'/>');
    }else{
      o.push('<polygon class="hl hl-p" points="'+ps.map(pp).join(" ")+'" fill="'+h.c+'" fill-opacity=".3" stroke="'+h.c+'" stroke-width="2.4" stroke-linejoin="round"'+sty+'/>');
    }
  });
  // 点の名前：つながる線のいちばん広いすき間に置く
  var allSegs=segs.concat(dsegs), CMP={e:0,se:45,s:90,sw:135,w:180,nw:225,n:270,ne:315};
  var cx=0,cy=0; names.forEach(function(k){cx+=Q[k][0];cy+=Q[k][1];}); cx/=names.length; cy/=names.length;
  if(!opt.noLabel) names.filter(vis).forEach(function(k){
    var p=Q[k], dirs=[];
    allSegs.forEach(function(s){
      var A=Q[s[0]],B=Q[s[1]];
      if(s[0]===k) dirs.push(Math.atan2(B[1]-p[1],B[0]-p[0]));
      else if(s[1]===k) dirs.push(Math.atan2(A[1]-p[1],A[0]-p[0]));
      else { var d=sub(B,A),t=dot(sub(p,A),d)/(dot(d,d)||1); if(t>0.001&&t<0.999&&len(sub(add(A,mul(d,t)),p))<0.6){ dirs.push(Math.atan2(A[1]-p[1],A[0]-p[0])); dirs.push(Math.atan2(B[1]-p[1],B[0]-p[0])); } }
    });
    // 印をつけた角（a・al・r）の中には名前を置かない：角の二等分線の向きもふさがっているとみる
    // （交点 O の名前が対頂角の弧に重なって読めなかった）
    var arcAt=false;
    toks(F.a).concat((F.al||[]).map(function(x){return x[0];}),toks(F.r)).forEach(function(t){
      if(t.charAt(1)!==k||!Q[t.charAt(0)]||!Q[t.charAt(2)]) return;
      var u=unit(sub(Q[t.charAt(0)],p)), w=unit(sub(Q[t.charAt(2)],p)), b=add(u,w);
      if(len(b)>1e-6){ dirs.push(Math.atan2(b[1],b[0])); arcAt=true; }
    });
    var th, gap=null;
    if(F.lab&&F.lab[k]!=null) th=(typeof F.lab[k]==='number'?F.lab[k]:CMP[F.lab[k]])*D2R;
    else if(!dirs.length) th=Math.atan2(p[1]-cy,p[0]-cx);
    else{
      dirs=dirs.map(function(a){return (a+2*Math.PI)%(2*Math.PI);}).sort(function(a,b){return a-b;});
      var best=-1; th=0;
      for(var i=0;i<dirs.length;i++){ var a=dirs[i], b=i+1<dirs.length?dirs[i+1]:dirs[0]+2*Math.PI, g=b-a; if(g>best+1e-9){ best=g; th=a+g/2; } }
      gap=best;
    }
    // 印をつけた角のある点で、置くすき間がせまいとき（交点など）は、線にかからないよう少し外へ離す
    var off=(F.lo||9)+2.5*Math.abs(Math.sin(th))*0;
    if(arcAt&&gap!=null&&gap<2.1) off=Math.max(off,7.5/Math.sin(gap/2)+1.5);
    var tx=p[0]+Math.cos(th)*off, ty=p[1]+Math.sin(th)*off+4.3; extT(tx,ty,k,12.5);
    o.push('<text x="'+f1(tx)+'" y="'+f1(ty)+'" font-size="12.5" text-anchor="middle" fill="'+col+'" font-family="Arial,Helvetica,sans-serif">'+k+'</text>');
  });
  // 解説ページ：合同な三角形を重ねる（ページの JS が from から to へ動かす）
  if(opt.move){ var fq=QS(opt.move.from), tq=QS(opt.move.to);
    if(fq&&tq) o.push('<polygon class="hl-mv" data-from="'+fq.map(pp).join(" ")+'" data-to="'+tq.map(pp).join(" ")+'" points="'+fq.map(pp).join(" ")+'" fill="'+opt.move.c+'" fill-opacity=".32" stroke="'+opt.move.c+'" stroke-width="2.4" stroke-linejoin="round"/>'); }
  var m2=3, vx=bb.x0-m2, vy=bb.y0-m2, vw=bb.x1-bb.x0+2*m2, vh=bb.y1-bb.y0+2*m2;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+f1(vx)+' '+f1(vy)+' '+f1(vw)+' '+f1(vh)+'" width="'+f1(vw/MM)+'mm" height="'+f1(vh/MM)+'mm" role="img" aria-label="図">'+o.join('')+'</svg>';
}

/* ===== 図の上で成り立つはずのことを確かめる（テストが使う） ===== */
function evalChk(P,s){
  function pt(c){ if(!P[c]) throw new Error('点がない: '+c+'（'+s+'）'); return P[c]; }
  function ang(a,v,b){ var u=sub(pt(a),pt(v)),w=sub(pt(b),pt(v)); var c=dot(u,w)/(len(u)*len(w)); return Math.acos(Math.max(-1,Math.min(1,c)))/D2R; }
  function poly(str){ var ar=0; for(var i=0;i<str.length;i++){ var p=pt(str.charAt(i)),q=pt(str.charAt((i+1)%str.length)); ar+=crs(p,q); } return Math.abs(ar)/2; }
  function term(t){
    t=t.trim(); var m;
    if((m=/^∠([A-Z])([A-Z])([A-Z])$/.exec(t))) return ang(m[1],m[2],m[3]);
    if((m=/^△([A-Z]{3})$/.exec(t))) return poly(m[1]);
    if((m=/^□([A-Z]{4,})$/.exec(t))) return poly(m[1]);
    if((m=/^([A-Z])([A-Z])$/.exec(t))) return len(sub(pt(m[1]),pt(m[2])));
    if((m=/^(-?[\d.]+)°?$/.exec(t))) return +m[1];
    throw new Error('読めない項: '+t+'（'+s+'）');
  }
  function side(e){ var v=0, re=/([+\-]?)([^+\-]+)/g, m; while((m=re.exec(e))){ v+=(m[1]==='-'?-1:1)*term(m[2]); } return v; }
  var m;
  if((m=/^col:([A-Z]+)$/.exec(s))){
    var c=m[1], A=pt(c.charAt(0)), Z=pt(c.charAt(c.length-1)), d=sub(Z,A), prev=-1e9;
    for(var i=0;i<c.length;i++){ var p=pt(c.charAt(i)), t=dot(sub(p,A),d)/dot(d,d); if(Math.abs(crs(sub(p,A),d))/len(d)>1e-6||t<prev-1e-9) return false; prev=t; }
    return true;
  }
  if((m=/^≡:([A-Z]{3}),([A-Z]{3})$/.exec(s))){
    var a=m[1],b=m[2];
    for(var j=0;j<3;j++){ var l1=len(sub(pt(a.charAt(j)),pt(a.charAt((j+1)%3)))), l2=len(sub(pt(b.charAt(j)),pt(b.charAt((j+1)%3)))); if(Math.abs(l1-l2)>1e-6*Math.max(1,l1)) return false; }
    return true;
  }
  if((m=/^([A-Z])([A-Z])∥([A-Z])([A-Z])$/.exec(s))){ var u=unit(sub(pt(m[2]),pt(m[1]))),w=unit(sub(pt(m[4]),pt(m[3]))); return Math.abs(crs(u,w))<1e-6; }
  if((m=/^([A-Z])([A-Z])⊥([A-Z])([A-Z])$/.exec(s))){ var u2=unit(sub(pt(m[2]),pt(m[1]))),w2=unit(sub(pt(m[4]),pt(m[3]))); return Math.abs(dot(u2,w2))<1e-6; }
  var sides=s.split('=').map(side);
  for(var k=1;k<sides.length;k++){ var x=sides[0],y=sides[k]; if(Math.abs(x-y)>1e-6+1e-6*Math.max(Math.abs(x),Math.abs(y))) return false; }
  return true;
}
window.SFIG={resolvePts:resolvePts, figSVG:figSVG, evalChk:evalChk};
})();

/* ===================== 問題データ ===================== */
window.CH = [
/* ───────── 第1章 ───────── */
{ no:1, title:'証明のしくみ', sub:'だめな証明と正しい証明・三角形の合同条件・根拠となることがら',
  app:['証明マスター「合同条件」','証明マスター「証明の書き方」'],
  point:[
    ['証明とは','<b>根拠を示してから結論を導く</b>　←　順番が大事！'],
    ['根拠に使えること','対頂角は等しい／平行線の同位角・錯角は等しい／三角形の内角の和は 180°／合同な図形の対応する辺・角は等しい（あとで、二等辺三角形・平行四辺形の性質も使う）'],
    ['三角形の合同条件','① <b>3組の辺</b>がそれぞれ等しい<br>② <b>2組の辺とその間の角</b>がそれぞれ等しい<br>③ <b>1組の辺とその両端の角</b>がそれぞれ等しい','G'],
    ['証明の型','❶ どの三角形に注目するかを書く → ❷ 等しい辺・角を<b>根拠といっしょに</b>書き、番号（…①）をつける → ❸ 合同条件を書いて「≡」 → ❹ 合同な図形の性質から結論']
  ],
  /* 合同条件のアニメーション（ポイントの「三角形の合同条件」の行の QR ＝ ?1-G）。△DEF は △ABC を点 Z のまわりに 160° 回したもの */
  anim:{ key:'G', label:'合同条件', q:'2つの三角形は、次の3つのうちどれか1つが成り立てば合同になる。等しい辺・角を見てから、△DEF を動かして △ABC に重ねてみよう。',
    fig:{P:{B:[0,0],C:[4,0],A:[1.3,2.9],Z:[5.2,1.2],D:['rot','Z','A',160],E:['rot','Z','B',160],F:['rot','Z','C',160]}, s:'ABCA DEFD', hide:'Z', w:62, h:30},
    tris:['ABC','DEF'], pfh:'【三角形の合同条件】',
    kai:'合同条件は3つ。どの辺・どの角が等しければよいかを、色で確かめよう',
    pf:[['① 3組の辺がそれぞれ等しい','','h'],['AB=DE、BC=EF、CA=FD','3つの辺がぜんぶ等しい'],['△ABC≡△DEF',''],
        ['② 2組の辺とその間の角がそれぞれ等しい','','h'],['AB=DE、BC=EF、∠B=∠E','∠B は 辺 AB と 辺 BC の間の角'],['△ABC≡△DEF',''],
        ['③ 1組の辺とその両端の角がそれぞれ等しい','','h'],['BC=EF、∠B=∠E、∠C=∠F','∠B と ∠C は 辺 BC の両はしの角'],['△ABC≡△DEF',''],
        ['どれか1つが言えれば、2つの三角形は合同','']],
    chk:['AB=DE','BC=EF','CA=FD','∠ABC=∠DEF','∠BCA=∠EFD','≡:ABC,DEF'] },
  /* はじめに「これではだめ」な証明（ng）→ 正しいお手本 → 類題（1-1 合同で終わる証明 → 1-2 合同な図形の性質も使う証明）の順 */
  ng:{ q:'次の2つは、「線分 AB と CD が点 O で交わっています。AO=BO、CO=DO ならば、AC=BD である」ことを証明しようとしたものです。どちらも証明になっていません。',
    fig:{P:{O:[0,0],A:[-3,1.3],B:[3,-1.3],C:[-2.4,-1.7],D:[2.4,1.7]}, s:'AB CD AC BD', t:'AO1 BO1 CO2 DO2', w:46, h:34}, tris:['AOC','BOD'],
    cases:[
      { t:'見た目で決めている', pf:[['図を見ると、AC と BD は同じ長さに見える。',''],['よって、AC=BD','✕ 見た目は根拠にならない']],
        why:'図はおおよそにかいたもの。「同じ長さに見える」「平行に見える」は根拠にならない。根拠にできるのは、仮定と、すでに正しいとわかっていることがらだけ。' },
      { t:'結論を先に使っている', pf:[['△AOC と △BOD で、',''],['仮定より、AO=BO　…①',''],['　　　　　CO=DO　…②',''],['AC=BD　…③','✕ これから示す結論を使っている'],
          ['①、②、③より、3組の辺がそれぞれ等しいので、',''],['△AOC≡△BOD',''],['合同な図形の対応する辺は等しいので、AC=BD','']],
        why:'AC=BD は「これから示すこと」（結論）。結論を使って結論を示しても、何も示したことにならない。仮定より出発して、結論は最後に導く。' }
    ],
    chk:['AO=BO','CO=DO','≡:AOC,BOD','AC=BD','col:AOB','col:COD'] },
  model:{ q:'線分 AB と CD が点 O で交わっています。AO=BO、CO=DO ならば、AC=BD であることを証明しなさい。',
    fig:{P:{O:[0,0],A:[-3,1.3],B:[3,-1.3],C:[-2.4,-1.7],D:[2.4,1.7]}, s:'AB CD AC BD', t:'AO1 BO1 CO2 DO2', a:'AOC1 BOD1', w:46, h:34},
    tris:['AOC','BOD'],
    pf:[['△AOC と △BOD で、','❶ 注目する三角形'],['仮定より、AO=BO　…①','❷ 仮定より出発する'],['　　　　　CO=DO　…②',''],
        ['対頂角は等しいので、∠AOC=∠BOD　…③','見た目ではなく、根拠を書く'],['①、②、③より、2組の辺とその間の角がそれぞれ等しいので、','❸ 合同条件'],
        ['△AOC≡△BOD','対応する頂点の順に書く'],['合同な図形の対応する辺は等しいので、','❹ 合同な図形の性質'],['AC=BD','結論は最後に導く']],
    chk:['col:AOB','col:COD','AO=BO','CO=DO','∠AOC=∠BOD','≡:AOC,BOD','AC=BD'] },
  /* 自分で見つける「等しいもの」シリーズ（お手本の下に一覧で出す）。問題文に書いていなくても、図から見つけて使える等しいもの。
     how は本文の証明と同じ言い回し。chk は図の上で成り立つはずのこと（テストが照合する。平行線の図は点の名前を hide で隠している） */
  finds:{ q:'問題文に書いていなくても、<b>図を見て自分で見つけられる</b>「等しいもの」。見つけたら、下の書き方のように<b>根拠といっしょに</b>書こう。',
    foot:'※ ⑦⑧のような「図形の性質」は、これから増えていきます（二等辺三角形〈第5章〉・平行四辺形〈第7章〉など）。',
    items:[
      { t:'対頂角', what:'2本の直線が交わってできる、向かい合った角',
        fig:{P:{O:[0,0],A:[-3,1.2],B:[3,-1.2],C:[-2.6,-1.5],D:[2.6,1.5]}, s:'AB CD', a:'AOC1 BOD1', ar:10, w:38, h:22},
        how:'対頂角は等しいので、∠AOC=∠BOD', chk:['col:AOB','col:COD','∠AOC=∠BOD'] },
      { t:'平行線の同位角', what:'ℓ∥m のとき、同じ位置にある角',
        fig:{P:{P:[0,2.4],Q:[5.6,2.4],R:[0,0],S:[5.6,0],T:[1.2,-0.9],U:[4.1,3.3],X:['int','T','U','P','Q'],Y:['int','T','U','R','S']},
             s:'PQ RS TU', p:'PQ1 RS1', a:'UXQ1 XYS1', al:[['UXQ','a'],['XYS','b']], ar:9, hide:'PQRSTUXY', tx:[[6.05,2.4,'ℓ'],[6.05,0,'m']], w:38, h:22},
        how:'平行線の同位角は等しいので、∠a=∠b', chk:['PQ∥RS','col:TYXU','∠UXQ=∠XYS'] },
      { t:'平行線の錯角', what:'ℓ∥m のとき、「Z」の形の内側にある角',
        fig:{P:{P:[0,2.4],Q:[5.6,2.4],R:[0,0],S:[5.6,0],T:[1.2,-0.9],U:[4.1,3.3],X:['int','T','U','P','Q'],Y:['int','T','U','R','S']},
             s:'PQ RS TU', p:'PQ1 RS1', a:'QXY1 RYX1', al:[['QXY','a'],['RYX','b']], ar:9, hide:'PQRSTUXY', tx:[[6.05,2.4,'ℓ'],[6.05,0,'m']], w:38, h:22},
        how:'平行線の錯角は等しいので、∠a=∠b', chk:['PQ∥RS','col:TYXU','∠QXY=∠RYX'] },
      { t:'共通な角', what:'△ABE にも △ACD にもある角',
        fig:{P:{A:[2.4,3.3],B:[0,0],C:[5,0],D:['lerp','A','B',0.5],E:['lerp','A','C',0.5]}, s:'AB AC BE CD', a:'BAC1', ar:11, w:38, h:24},
        how:'∠A は共通', chk:['col:ADB','col:AEC'] },
      { t:'共通な辺', what:'△ABC にも △ADC にもある辺',
        fig:{P:{A:[0,0],C:[5,0],B:[1.6,2.1],D:[1.6,-2.1]}, s:'ABCDA AC', w:38, h:24},
        how:'共通な辺なので、AC=AC', chk:['AC=AC'] },
      { t:'中点・垂直二等分線', what:'中点は線分を半分に分ける点。垂直二等分線は、中点を通って線分に垂直な直線',
        fig:{P:{A:[0,0],M:[2.5,0],B:[5,0],P:[2.5,1.6],1:[2.5,-0.45],2:[2.5,2.2]}, s:'AB 12', dot:'AMB', t:'AM1 MB1', r:'PMB', lab:{A:'s',M:150,B:'s',P:'w'}, tx:[[2.8,2.15,'ℓ']], w:38, h:24},
        how:'M は AB の中点だから、AM=BM<br>ℓ は AB の垂直二等分線だから、AM=BM、∠PMA=∠PMB=90°', chk:['col:AMB','AM=BM','∠PMA=90','∠PMB=90','AB⊥MP'] },
      { t:'正三角形', what:'3つの辺が等しく、3つの角はどれも 60°',
        fig:{P:{B:[0,0],C:[4,0],A:['rot','B','C',60]}, s:'ABCA', t:'AB1 BC1 CA1', a:'BAC1 ABC1 BCA1', ar:9, w:38, h:24},
        how:'△ABC は正三角形だから、AB=BC=CA<br>正三角形の角だから、∠A=∠B=∠C=60°', chk:['AB=BC=CA','∠BAC=60','∠ABC=60','∠BCA=60'] },
      { t:'正方形', what:'4つの辺が等しく、4つの角はどれも 90°',
        fig:{P:{A:[0,3],B:[0,0],C:[3,0],D:[3,3]}, s:'ABCDA', t:'AB1 BC1 CD1 DA1', r:'DAB ABC BCD CDA', w:38, h:24},
        how:'正方形の4つの辺は等しいので、AB=BC=CD=DA<br>正方形の4つの角は直角だから、∠A=∠B=∠C=∠D=90°', chk:['AB=BC=CD=DA','∠DAB=90','∠ABC=90','∠BCD=90','∠CDA=90'] }
    ] },
  probs:[
    { no:'1-1', lv:1, q:'線分 AC と BD が点 O で交わっています。AO=CO、BO=DO ならば、△AOB≡△COD であることを証明しなさい。',
      hint:'お手本と同じ形。結論が「△AOB≡△COD」なので、合同条件を書いて「≡」の行で終わる',
      fig:{P:{O:[0,0],A:[-3,1.2],C:[3,-1.2],B:[1.6,2.2],D:[-1.6,-2.2]}, s:'AC BD AB CD', t:'AO1 CO1 BO2 DO2', a:'AOB1 COD1', w:44, h:36},
      pf:['△AOB と △COD で、','仮定より、AO={{CO}}　…①','　　　　　BO={{DO}}　…②','{{対頂角}}は等しいので、∠AOB={{∠COD}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△AOB≡{{△COD}}'],
      chk:['col:AOC','col:BOD','AO=CO','BO=DO','∠AOB=∠COD','≡:AOB,COD'] },
    { no:'1-2', lv:2, q:'線分 AC と BD が点 O で交わっています。AO=CO、BO=DO ならば、AB=CD であることを証明しなさい。',
      hint:'1-1 の「≡」の行のあとに、合同な図形の性質を書いて AB=CD を導く',
      fig:{P:{O:[0,0],A:[-3,1.2],C:[3,-1.2],B:[1.6,2.2],D:[-1.6,-2.2]}, s:'AC BD AB CD', t:'AO1 CO1 BO2 DO2', a:'AOB1 COD1', w:44, h:36},
      pf:['△AOB と △COD で、','仮定より、AO=CO　…①','　　　　　BO=DO　…②','対頂角は等しいので、∠AOB=∠COD　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△AOB≡{{△COD}}','{{合同な図形の対応する辺}}は等しいので、','AB={{CD}}'],
      chk:['col:AOC','col:BOD','AO=CO','BO=DO','∠AOB=∠COD','≡:AOB,COD','AB=CD'] },
    /* 共通な辺で等しくなる型（2026-12 に旧 1-3「使える合同条件」・旧 1-4「平行線の角の根拠」を消し、番号をつめて類題 1-4 を足した。1-5 共通な角・1-6 平行線の錯角もこのとき足した） */
    { no:'1-3', lv:1, q:'図で、AB=DC、∠ABC=∠DCB ならば、△ABC≡△DCB であることを証明しなさい。',
      hint:'辺 BC は △ABC にも △DCB にもある（共通な辺）。「共通な辺なので、BC=CB」と、等しいことを式で書く。右の辺は △DCB の頂点の順（B と C、C と B が対応）',
      fig:{P:{B:[0,0],C:[5,0],A:[1.1,3],D:[3.9,3]}, s:'AB AC DB DC BC', t:'AB1 DC1', a:'ABC1 DCB1', ar:13, w:44, h:30},
      pf:['△ABC と △DCB で、','仮定より、AB={{DC}}　…①','　　　　　∠ABC={{∠DCB}}　…②','共通な辺なので、{{BC=CB}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABC≡{{△DCB}}'],
      chk:['AB=DC','∠ABC=∠DCB','BC=CB','≡:ABC,DCB'] },
    { no:'1-4', lv:1, q:'図で、AB=AD、∠BAC=∠DAC ならば、△ABC≡△ADC であることを証明しなさい。',
      hint:'1-3 と同じ型。辺 AC は △ABC にも △ADC にもある（共通な辺）。こんどは A と A、C と C が対応するので「AC=AC」',
      fig:{P:{A:[0,0],C:[5,0],B:[1.6,2.2],D:[1.6,-2.2]}, s:'ABCDA AC', t:'AB1 AD1', a:'BAC1 DAC1', ar:13, w:44, h:34},
      pf:['△ABC と △ADC で、','仮定より、AB={{AD}}　…①','　　　　　∠BAC={{∠DAC}}　…②','共通な辺なので、{{AC=AC}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABC≡{{△ADC}}'],
      chk:['AB=AD','∠BAC=∠DAC','AC=AC','≡:ABC,ADC'] },
    /* 共通な角で等しくなる型。2-4（BE=CD まで導く・2組の辺とその間の角）と同じ形の図で、合同で終わり、条件は「1組の辺とその両端の角」。
       AB と AC は点 D・E をふくむので、等しい長さの印はつけない（かっこは D・E の文字にかぶった。AB=AC は問題文と左右対称の図で示す） */
    { no:'1-5', lv:1, q:'AB=AC の三角形 ABC で、辺 AB 上に点 D、辺 AC 上に点 E を、∠ABE=∠ACD となるようにとります。このとき、△ABE≡△ACD であることを証明しなさい。',
      hint:'∠A は △ABE にも △ACD にもある（共通な角）。角は「∠A は共通」と書く。辺 AB の両端の角は ∠A と ∠ABE',
      fig:{P:{B:[0,0],C:[4.4,0],A:[2.2,4.4],D:['lerp','A','B',0.45],E:['lerp','A','C',0.45]}, s:'ABCA BE CD', a:'ABE1 ACD1 BAC2', ar:11, w:42, h:42},
      pf:['△ABE と △ACD で、','仮定より、AB={{AC}}　…①','　　　　　∠ABE={{∠ACD}}　…②','{{∠A}} は共通　…③',
          '①、②、③より、{{1組の辺とその両端の角}}がそれぞれ等しいので、','△ABE≡{{△ACD}}'],
      chk:['col:ADB','col:AEC','AB=AC','∠ABE=∠ACD','∠BAE=∠CAD','≡:ABE,ACD'] },
    /* 平行線の錯角で等しくなる型。2-3・2-5 と同じ形の図で、合同で終わる */
    { no:'1-6', lv:1, q:'線分 AC と BD が点 O で交わっています。AB∥DC、AO=CO ならば、△ABO≡△CDO であることを証明しなさい。',
      hint:'AB∥DC なので、「Z」の形の内側にある ∠BAO と ∠DCO が錯角。根拠は「平行線の錯角は等しいので」。O のところの角は対頂角',
      fig:{P:{O:[0,0],A:[-3,1],C:[3,-1],B:[2.2,1.6],D:[-2.2,-1.6]}, s:'AC BD AB DC', t:'AO1 CO1', p:'AB1 DC1', a:'BAO1 DCO1', ar:13, w:46, h:32},
      pf:['△ABO と △CDO で、','仮定より、AO={{CO}}　…①','AB∥DC より、{{平行線の錯角}}は等しいので、∠BAO={{∠DCO}}　…②',
          '{{対頂角}}は等しいので、∠AOB={{∠COD}}　…③','①、②、③より、{{1組の辺とその両端の角}}がそれぞれ等しいので、','△ABO≡{{△CDO}}'],
      chk:['col:AOC','col:BOD','AB∥DC','AO=CO','∠BAO=∠DCO','∠AOB=∠COD','≡:ABO,CDO'] }
  ] },

/* ───────── 第2章 ───────── */
{ no:2, title:'三角形の合同の証明', sub:'仮定・対頂角・共通な辺や角・平行線の角を見つけて、合同を示す',
  app:['証明マスター「証明の書き方」'],
  point:[
    ['等しい辺・角の見つけ方','① 仮定（問題文の「ならば」の前）　② 2つの三角形に<b>共通</b>な辺・角　③ <b>対頂角</b>　④ <b>平行線の錯角・同位角</b>　⑤ 正三角形・正方形などの図形の性質'],
    ['共通な辺・角の書き方','辺は「共通な辺なので、AC=AC」のように<b>等しいことを式で</b>書く（左が1つめの三角形の辺、右が2つめの三角形の辺。対応する順に「AC=CA」となることもある）。角は「∠A は共通」'],
    ['合同の式','「△AOC≡△BOD」は<b>対応する頂点の順</b>に書く（A と B、O と O、C と D が対応）'],
    ['合同から辺・角を導く','結論の辺・角を<b>ふくむ2つの三角形</b>を選んで合同を示し、「合同な図形の<b>対応する</b>辺（角）は等しいので」で結論へ。どれとどれが対応するかは、「≡」の式の<b>同じ位置の頂点</b>で読む']
  ],
  /* 第2章のお手本：合同を示したあと、「≡」の式から対応する角を読んで結論につなげる流れ。図は 1-3 と同じ（共通な辺 BC=CB） */
  model:{ q:'図で、AB=DC、AC=DB ならば、∠BAC=∠CDB であることを証明しなさい。',
    fig:{P:{B:[0,0],C:[5,0],A:[1.1,3],D:[3.9,3]}, s:'AB AC DB DC BC', t:'AB1 DC1 AC2 DB2', w:44, h:30},
    pf:[['△ABC と △DCB で、','❶ 結論の ∠BAC と ∠CDB をふくむ三角形'],['仮定より、AB=DC　…①',''],['　　　　　AC=DB　…②',''],
        ['共通な辺なので、BC=CB　…③','B と C、C と B が対応'],['①、②、③より、3組の辺がそれぞれ等しいので、','❷ 合同条件'],
        ['△ABC≡△DCB','対応する頂点の順に書く'],['合同な図形の対応する角は等しいので、','❸ 合同な図形の性質'],
        ['∠BAC=∠CDB','≡ の式で同じ位置の頂点（A と D）の角']],
    chk:['AB=DC','AC=DB','BC=CB','≡:ABC,DCB','∠BAC=∠CDB'] },
  probs:[
    { no:'2-1', lv:1, q:'線分 AB と CD が点 O で交わっています。AO=BO、∠OAC=∠OBD ならば、AC=BD であることを証明しなさい。',
      fig:{P:{O:[0,0],A:[-3.2,0.9],B:[3.2,-0.9],C:[-1.6,-1.9],D:[1.6,1.9]}, s:'AB CD AC BD', t:'AO1 BO1', a:'OAC1 OBD1', ar:13, w:46, h:32},
      pf:['△AOC と △BOD で、','仮定より、AO={{BO}}　…①','　　　　　∠OAC={{∠OBD}}　…②','{{対頂角}}は等しいので、∠AOC={{∠BOD}}　…③',
          '①、②、③より、{{1組の辺とその両端の角}}がそれぞれ等しいので、','△AOC≡{{△BOD}}','合同な図形の{{対応する辺}}は等しいので、','AC=BD'],
      chk:['col:AOB','col:COD','AO=BO','∠OAC=∠OBD','∠AOC=∠BOD','≡:AOC,BOD','AC=BD'] },
    { no:'2-2', lv:1, q:'図で、AB=AD、CB=CD ならば、∠BAC=∠DAC であることを証明しなさい。',
      fig:{P:{A:[0,0],C:[5,0],B:[1.5,2.2],D:[1.5,-2.2]}, s:'ABCDA AC', t:'AB1 AD1 CB2 CD2', w:46, h:38},
      pf:['△ABC と △ADC で、','仮定より、AB={{AD}}　…①','　　　　　CB={{CD}}　…②','共通な辺なので、{{AC=AC}}　…③',
          '①、②、③より、{{3組の辺}}がそれぞれ等しいので、','△ABC≡{{△ADC}}','合同な図形の{{対応する角}}は等しいので、','∠BAC=∠DAC'],
      chk:['AB=AD','CB=CD','≡:ABC,ADC','∠BAC=∠DAC'] },
    { no:'2-3', lv:1, q:'線分 AD と BC が点 O で交わっています。AB∥CD、AO=DO ならば、AB=DC であることを証明しなさい。',
      fig:{P:{O:[0,0],A:[-2.8,1.2],D:[2.8,-1.2],B:[-1.6,-1.5],C:[1.6,1.5]}, s:'AD BC AB CD', t:'AO1 DO1', p:'BA1 CD1', w:44, h:32},
      pf:['△ABO と △DCO で、','仮定より、AO={{DO}}　…①','{{対頂角}}は等しいので、∠AOB={{∠DOC}}　…②','AB∥CD より、{{平行線の錯角}}は等しいので、∠BAO={{∠CDO}}　…③',
          '①、②、③より、{{1組の辺とその両端の角}}がそれぞれ等しいので、','△ABO≡{{△DCO}}','合同な図形の対応する辺は等しいので、','AB=DC'],
      chk:['col:AOD','col:BOC','AB∥CD','AO=DO','∠AOB=∠DOC','∠BAO=∠CDO','≡:ABO,DCO','AB=DC'] },
    { no:'2-4', lv:2, q:'AB=AC の三角形 ABC で、辺 AB 上に点 D、辺 AC 上に点 E を、AD=AE となるようにとります。このとき、BE=CD であることを証明しなさい。',
      fig:{P:{A:[0,0],B:['pol',4.8,235],C:['pol',4.8,290],D:['lerp','A','B',0.5],E:['lerp','A','C',0.5]}, s:'ABCA BE CD', t:'AD1 AE1 DB2 EC2', a:'BAC1', ar:11, w:42, h:42},
      pf:['△ABE と △ACD で、','仮定より、AB={{AC}}　…①','　　　　　AE={{AD}}　…②','{{∠A}} は共通　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABE≡{{△ACD}}','合同な図形の対応する辺は等しいので、','{{BE=CD}}'],
      chk:['col:ADB','col:AEC','AB=AC','AE=AD','∠BAE=∠CAD','≡:ABE,ACD','BE=CD'] },
    { no:'2-5', lv:2, q:'線分 AC と BD が点 O で交わっています。AB∥DC、AB=DC ならば、AO=CO であることを証明しなさい。',
      fig:{P:{O:[0,0],A:[-3,1.5],C:[3,-1.5],B:[1.8,1.8],D:[-1.8,-1.8]}, s:'AC BD AB DC', t:'AB1 DC1', p:'AB1 DC1', w:46, h:34},
      pf:['△ABO と △CDO で、','仮定より、AB={{CD}}　…①','AB∥DC より、平行線の錯角は等しいので、','∠BAO={{∠DCO}}　…②','∠ABO={{∠CDO}}　…③',
          '①、②、③より、{{1組の辺とその両端の角}}がそれぞれ等しいので、','△ABO≡△CDO','合同な図形の対応する辺は等しいので、','AO={{CO}}'],
      chk:['col:AOC','col:BOD','AB∥DC','AB=DC','∠BAO=∠DCO','∠ABO=∠CDO','≡:ABO,CDO','AO=CO'] },
    { no:'2-6', lv:2, q:'線分 AB の垂直二等分線 ℓ 上に点 P をとり、ℓ と AB の交点を M とします。このとき、PA=PB であることを証明しなさい。',
      fig:{P:{A:[-2.6,0],B:[2.6,0],M:[0,0],P:[0,3.1],1:[0,-0.9],2:[0,4.0]}, s:'AB 12 PA PB', t:'AM1 BM1', r:'PMB', lab:{M:'sw'}, tx:[[0.35,3.95,'ℓ']], w:40, h:38},
      pf:['△PAM と △PBM で、','ℓ は AB の垂直二等分線だから、','AM={{BM}}　…①','∠PMA=∠PMB={{90°}}　…②','共通な辺なので、{{PM=PM}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△PAM≡{{△PBM}}','合同な図形の対応する辺は等しいので、','PA=PB'],
      chk:['col:AMB','AM=BM','∠PMA=90','∠PMB=90','≡:PAM,PBM','PA=PB'] },
    { no:'2-7', lv:3, q:'∠XOY の二等分線の作図では、O を中心とする円をかいて OX、OY との交点を A、B とし、A、B を中心とする同じ半径の円の交点を P とします。半直線 OP が ∠XOY の二等分線になる（∠AOP=∠BOP）ことを証明しなさい。',
      fig:{P:{O:[0,0],X:['pol',5.4,0],Y:['pol',5.4,50],A:['pol',3,0],B:['pol',3,50],P:['pol',4.7,25],9:['pol',6,25]}, s:'OX OY O9', d:'AP BP', t:'OA1 OB1 AP2 BP2', w:46, h:36},
      pf:['△AOP と △BOP で、','作図から、{{OA=OB}}　…①','作図から、{{AP=BP}}　…②','{{共通な辺}}なので、{{OP=OP}}　…③',
          '①、②、③より、{{3組の辺がそれぞれ等しい}}ので、','{{△AOP≡△BOP}}','{{合同な図形の対応する角は等しい}}ので、','∠AOP=∠BOP'],
      chk:['OA=OB','AP=BP','≡:AOP,BOP','∠AOP=∠BOP'] }
  ] },

/* ───────── 第3章 ───────── */
{ no:3, title:'共通な部分を足す・引く（線分）', sub:'重なっている部分に注目して、等しい長さをつくる', kyo:true,
  app:['証明マスター「証明の書き方」'],
  point:[
    ['共通な部分を足す','AB=CD のとき、<b>まん中の BC</b> を両方に足すと AC=BD<br>（AC=AB+BC、BD=BC+CD）'],
    ['共通な部分を引く','AC=BD のとき、<b>重なっている BC</b> を両方から引くと AB=CD<br>（AB=AC−BC、CD=BD−BC）'],
    ['等しいものから等しいものを引く','BC=CD（正方形の辺など）で、CE=DF なら、BC−CE=CD−DF'],
    ['書き方','「BC=BE+EC、EF=EC+CF」と2本の式を並べて書き、「仮定より BE=CF だから、BC=EF …①」とまとめる']
  ],
  pic:{P:{A:[0,0],B:[2,0],C:[4.6,0],D:[6.6,0]}, s:'AD', dot:'ABCD', t:'AB1 CD1', br:[['A','C',1,'AC'],['B','D',-2.6,'BD']], lab:{A:'s',B:'s',C:'s',D:'s'}, w:50, h:30},
  model:{ q:'図のように、点 B、E、C、F がこの順に一直線上にあり、AB=DE、AC=DF、BE=CF です。このとき、∠ABC=∠DEF であることを証明しなさい。',
    fig:{P:{B:[0,0],E:[2,0],C:[5,0],F:[7,0],A:[1.3,3.2],D:[3.3,3.2]}, s:'BF AB AC DE DF', dot:'BECF', t:'AB1 DE1 AC2 DF2 BE3 CF3', w:52, h:34},
    pf:[['△ABC と △DEF で、',''],['仮定より、AB=DE　…①',''],['　　　　　AC=DF　…②',''],['BC=BE+EC、EF=EC+CF','EC が共通な部分'],
        ['仮定より BE=CF だから、BC=EF　…③','等しい長さに、同じ EC を足した'],['①、②、③より、3組の辺がそれぞれ等しいので、',''],['△ABC≡△DEF',''],
        ['合同な図形の対応する角は等しいので、',''],['∠ABC=∠DEF','']],
    chk:['col:BECF','AB=DE','AC=DF','BE=CF','BC=BE+EC','EF=EC+CF','BC=EF','≡:ABC,DEF','∠ABC=∠DEF'] },
  probs:[
    { no:'3-1', lv:1, q:'一直線上に点 A、B、C、D がこの順にあり、AB=CD です。このとき、AC=BD であることを証明しなさい。',
      hint:'AC にも BD にも入っている BC が、共通な部分',
      fig:{P:{A:[0,0],B:[2.1,0],C:[4.7,0],D:[6.8,0]}, s:'AD', dot:'ABCD', t:'AB1 CD1', lab:{A:'n',B:'n',C:'n',D:'n'}, w:46, h:16},
      pf:['AC=AB+{{BC}}　…①','BD=BC+{{CD}}　…②','仮定より、AB={{CD}}　…③','①、②、③より、AC={{BD}}'],
      chk:['col:ABCD','AB=CD','AC=AB+BC','BD=BC+CD','AC=BD'] },
    { no:'3-2', lv:1, q:'一直線上に点 A、B、C、D がこの順にあり、AC=BD です。このとき、AB=CD であることを証明しなさい。',
      hint:'AC と BD が重なっている部分は BC',
      fig:{P:{A:[0,0],B:[1.8,0],C:[4.6,0],D:[6.4,0]}, s:'AD', dot:'ABCD', br:[['A','C',1,'AC'],['B','D',-2.6,'BD']], lab:{A:'s',B:'s',C:'s',D:'s'}, w:46, h:26},
      pf:['AB=AC−{{BC}}　…①','CD={{BD}}−BC　…②','仮定より、AC={{BD}}　…③','①、②、③より、{{AB=CD}}'],
      chk:['col:ABCD','AC=BD','AB=AC-BC','CD=BD-BC','AB=CD'] },
    { no:'3-3', lv:2, q:'図のように、点 B、E、C、F がこの順に一直線上にあり、AB∥DE、AC∥DF、BE=CF です。このとき、AB=DE であることを証明しなさい。',
      hint:'BC と EF は、どちらも EC をふくむ',
      fig:{P:{B:[0,0],E:[2.2,0],C:[5.4,0],F:[7.6,0],A:[1.7,3.1],D:[3.9,3.1]}, s:'BF AB AC DE DF', dot:'BECF', t:'BE1 CF1', p:'BA1 ED1 AC2 DF2', w:54, h:32},
      pf:['△ABC と △DEF で、','BC=BE+{{EC}}、EF={{EC}}+CF','仮定より BE=CF だから、BC={{EF}}　…①','AB∥DE より、{{平行線の同位角}}は等しいので、∠ABC={{∠DEF}}　…②',
          'AC∥DF より、平行線の同位角は等しいので、∠ACB={{∠DFE}}　…③','①、②、③より、{{1組の辺とその両端の角}}がそれぞれ等しいので、','△ABC≡△DEF',
          '合同な図形の対応する辺は等しいので、','AB=DE'],
      chk:['col:BECF','AB∥DE','AC∥DF','BE=CF','BC=BE+EC','EF=EC+CF','∠ABC=∠DEF','∠ACB=∠DFE','≡:ABC,DEF','AB=DE'] },
    { no:'3-4', lv:2, q:'図のように、点 A、C、D、B がこの順に一直線上にあり、AD=BC です。また、AE=BF、∠EAC=∠FBD です。このとき、EC=FD であることを証明しなさい。',
      hint:'AD と BC が重なっている部分は CD',
      fig:{P:{A:[0,0],C:[2.2,0],D:[4.8,0],B:[7,0],E:['pol',2.8,62,'A'],F:['pol',2.8,118,'B']}, s:'AB AE EC BF FD', dot:'ACDB', t:'AE1 BF1', a:'CAE1 FBD1', br:[['A','D',-2.6,'AD',.25],['C','B',-5.2,'BC']], lab:{A:'w',B:'e'}, w:52, h:36},
      pf:['△EAC と △FBD で、','AC=AD−{{CD}}、BD={{BC}}−CD','仮定より AD=BC だから、AC={{BD}}　…①','仮定より、AE={{BF}}　…②','　　　　　∠EAC={{∠FBD}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△EAC≡{{△FBD}}','合同な図形の対応する辺は等しいので、','EC=FD'],
      chk:['col:ACDB','AD=BC','AC=AD-CD','BD=BC-CD','AC=BD','AE=BF','∠EAC=∠FBD','≡:EAC,FBD','EC=FD'] },
    { no:'3-5', lv:2, q:'正方形 ABCD の辺 BC 上に点 E、辺 CD 上に点 F を、CE=DF となるようにとります。このとき、AE=BF であることを証明しなさい。',
      hint:'BE=BC−CE、CF=CD−DF。等しい長さから、等しい長さを引く',
      fig:{P:{A:[0,4],B:[0,0],C:[4,0],D:[4,4],E:[2.6,0],F:[4,2.6]}, s:'ABCDA AE BF', t:'CE1 DF1', r:'ABE BCF', w:40, h:40},
      pf:['△ABE と △BCF で、','正方形の4つの辺は等しいので、AB={{BC}}　…①','正方形の4つの角は直角だから、∠ABE=∠BCF={{90°}}　…②',
          'BE=BC−{{CE}}、CF=CD−{{DF}}','BC=CD で、仮定より CE=DF だから、BE={{CF}}　…③','①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、',
          '△ABE≡{{△BCF}}','合同な図形の対応する辺は等しいので、','AE=BF'],
      chk:['col:BEC','col:CFD','CE=DF','AB=BC','∠ABE=90','∠BCF=90','BE=BC-CE','CF=CD-DF','BE=CF','≡:ABE,BCF','AE=BF'] },
    { no:'3-6', lv:3, q:'図のように、点 A、B、C、D がこの順に一直線上にあり、AB=DC です。直線の上側に点 E、下側に点 F を、AE∥DF、AE=DF となるようにとります。このとき、EC=FB であることを証明しなさい。',
      fig:{P:{A:[0,0],B:[2,0],C:[4.4,0],D:[6.4,0],E:['pol',3,55,'A'],F:['pol',3,235,'D']}, s:'AD AE EC DF FB', dot:'ABCD', t:'AB1 DC1 AE2 DF2', p:'AE1 FD1', w:52, h:40},
      pf:['△EAC と △FDB で、','AC=AB+BC、DB=DC+CB','仮定より AB=DC だから、{{AC=DB}}　…①','仮定より、{{AE=DF}}　…②','AE∥DF より、{{平行線の錯角は等しい}}ので、{{∠EAC=∠FDB}}　…③',
          '①、②、③より、{{2組の辺とその間の角がそれぞれ等しい}}ので、','{{△EAC≡△FDB}}','{{合同な図形の対応する辺は等しい}}ので、','EC=FB'],
      chk:['col:ABCD','AB=DC','AE∥DF','AE=DF','AC=AB+BC','DB=DC+BC','AC=DB','∠EAC=∠FDB','≡:EAC,FDB','EC=FB'] }
  ] },

/* ───────── 第4章 ───────── */
{ no:4, title:'共通な部分を足す・引く（角）', sub:'重なっている角に注目して、等しい角をつくる', kyo:true,
  app:['証明マスター「証明の書き方」','証明マスター「二等辺三角形」'],
  point:[
    ['共通な角を足す','∠AOB=∠COD のとき、<b>あいだの ∠BOC</b> を両方に足すと ∠AOC=∠BOD'],
    ['共通な角を引く','∠AOC=∠BOD のとき、<b>重なっている ∠BOC</b> を両方から引くと ∠AOB=∠COD'],
    ['よく使う角','正三角形の1つの角は 60°、正方形の1つの角は 90°。「60°+∠DCE」のように、<b>数＋共通な角</b>の形にそろえる'],
    ['書き方','「∠ACE=∠ACD+∠DCE=60°+∠DCE …③」「∠DCB=∠DCE+∠ECB=∠DCE+60° …④」と並べ、「③、④より、∠ACE=∠DCB …⑤」']
  ],
  pic:{P:{O:[0,0],A:['pol',3.4,8],B:['pol',3.4,48],C:['pol',3.4,88],D:['pol',3.4,128]}, s:'OA OB OC OD', a:'AOB1 COD1', ar:15, al:[['BOC','共通',33,10]], w:40, h:34},
  model:{ q:'図のように、点 C は線分 AB 上の点で、△ACD と △CBE は AB の同じ側にかいた正三角形です。このとき、AE=DB であることを証明しなさい。',
    fig:{P:{A:[0,0],C:[3.2,0],B:[5.4,0],D:['rot','A','C',60],E:['rot','C','B',60]}, s:'AB AD DC CE EB AE DB', dot:'C', w:50, h:34},
    pf:[['△ACE と △DCB で、',''],['△ACD は正三角形だから、AC=DC　…①',''],['△CBE は正三角形だから、CE=CB　…②',''],
        ['∠ACE=∠ACD+∠DCE=60°+∠DCE　…③','共通な ∠DCE を足す'],['∠DCB=∠DCE+∠ECB=∠DCE+60°　…④','どちらも「60°＋∠DCE」'],
        ['③、④より、∠ACE=∠DCB　…⑤',''],['①、②、⑤より、2組の辺とその間の角がそれぞれ等しいので、',''],['△ACE≡△DCB',''],
        ['合同な図形の対応する辺は等しいので、',''],['AE=DB','']],
    chk:['col:ACB','AC=DC','CE=CB','∠ACD=60','∠ECB=60','∠ACE=∠ACD+∠DCE','∠DCB=∠DCE+∠ECB','∠ACE=∠DCB','≡:ACE,DCB','AE=DB'] },
  probs:[
    { no:'4-1', lv:1, q:'図のように、点 O から半直線 OA、OB、OC、OD がこの順にひかれていて、∠AOB=∠COD です。このとき、∠AOC=∠BOD であることを証明しなさい。',
      hint:'∠AOC にも ∠BOD にも入っている ∠BOC が、共通な角',
      fig:{P:{O:[0,0],A:['pol',3.6,8],B:['pol',3.6,46],C:['pol',3.6,84],D:['pol',3.6,122]}, s:'OA OB OC OD', a:'AOB1 COD1', ar:15, w:40, h:32},
      pf:['∠AOC=∠AOB+{{∠BOC}}　…①','∠BOD=∠BOC+{{∠COD}}　…②','仮定より、∠AOB={{∠COD}}　…③','①、②、③より、∠AOC={{∠BOD}}'],
      chk:['∠AOB=∠COD','∠AOC=∠AOB+∠BOC','∠BOD=∠BOC+∠COD','∠AOC=∠BOD'] },
    { no:'4-2', lv:1, q:'図のように、点 O から半直線 OA、OB、OC、OD がこの順にひかれていて、∠AOC=∠BOD です。このとき、∠AOB=∠COD であることを証明しなさい。',
      hint:'∠AOC と ∠BOD が重なっている角は ∠BOC',
      fig:{P:{O:[0,0],A:['pol',3.6,0],B:['pol',3.6,40],C:['pol',3.6,95],D:['pol',3.6,135]}, s:'OA OB OC OD', w:40, h:30},
      pf:['∠AOB=∠AOC−{{∠BOC}}　…①','∠COD={{∠BOD}}−∠BOC　…②','仮定より、∠AOC=∠BOD　…③','①、②、③より、{{∠AOB=∠COD}}'],
      chk:['∠AOC=∠BOD','∠AOB=∠AOC-∠BOC','∠COD=∠BOD-∠BOC','∠AOB=∠COD'] },
    { no:'4-3', lv:2, q:'図のように、△ABC と △ADE はどちらも正三角形です。このとき、BD=CE であることを証明しなさい。',
      hint:'∠BAD と ∠CAE は、どちらも「60°＋∠CAD」',
      fig:{P:{A:[0,0],B:['pol',3.4,200],C:['rot','A','B',60],D:['pol',2.6,300],E:['rot','A','D',60]}, s:'ABCA ADEA BD CE', w:44, h:40},
      pf:['△ABD と △ACE で、','△ABC は正三角形だから、AB={{AC}}　…①','△ADE は正三角形だから、AD={{AE}}　…②',
          '∠BAD=∠BAC+{{∠CAD}}=60°+∠CAD　…③','∠CAE=∠CAD+∠DAE=∠CAD+{{60°}}　…④','③、④より、∠BAD={{∠CAE}}　…⑤',
          '①、②、⑤より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABD≡{{△ACE}}','合同な図形の対応する辺は等しいので、','BD=CE'],
      chk:['AB=BC=CA','AD=DE=EA','∠BAD=∠BAC+∠CAD','∠CAE=∠CAD+∠DAE','∠BAD=∠CAE','≡:ABD,ACE','BD=CE'] },
    { no:'4-4', lv:2, q:'正三角形 ABC の辺 BC 上に点 D をとり、AD を1辺とする正三角形 ADE を図のようにつくります。このとき、BD=CE であることを証明しなさい。',
      hint:'∠BAD と ∠CAE は、どちらも「60°−∠DAC」',
      fig:{P:{B:[0,0],C:[5,0],A:['rot','B','C',60],D:['lerp','B','C',0.34],E:['rot','A','D',60]}, s:'ABCA ADEA CE', w:46, h:40},
      pf:['△ABD と △ACE で、','△ABC は正三角形だから、AB={{AC}}　…①','△ADE は正三角形だから、AD={{AE}}　…②',
          '∠BAD=∠BAC−{{∠DAC}}=60°−∠DAC　…③','∠CAE=∠DAE−∠DAC={{60°}}−∠DAC　…④','③、④より、∠BAD=∠CAE　…⑤',
          '①、②、⑤より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABD≡{{△ACE}}','合同な図形の対応する辺は等しいので、','BD=CE'],
      chk:['col:BDC','AB=BC=CA','AD=DE=EA','∠BAD=∠BAC-∠DAC','∠CAE=∠DAE-∠DAC','∠BAD=∠CAE','≡:ABD,ACE','BD=CE'] },
    { no:'4-5', lv:2, q:'図のように、正方形 ABCD と正方形 AEFG が頂点 A を共有しています。このとき、BE=DG であることを証明しなさい。',
      hint:'∠BAE と ∠DAG は、どちらも「90°−∠EAD」',
      fig:{P:{A:[0,0],B:[4,0],C:[4,4],D:[0,4],E:['pol',2.2,30],G:['rot','A','E',90],F:['pg','E','A','G']}, s:'ABCDA AEFGA BE DG', w:42, h:44},
      pf:['△ABE と △ADG で、','四角形 ABCD は正方形だから、AB={{AD}}　…①','四角形 AEFG は正方形だから、AE={{AG}}　…②',
          '∠BAE=∠BAD−∠EAD={{90°}}−∠EAD　…③','∠DAG=∠EAG−{{∠EAD}}=90°−∠EAD　…④','③、④より、∠BAE={{∠DAG}}　…⑤',
          '①、②、⑤より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABE≡{{△ADG}}','合同な図形の対応する辺は等しいので、','BE=DG'],
      chk:['AB=BC=CD=DA','AE=EF=FG=GA','∠BAD=90','∠EAG=90','∠BAE=∠BAD-∠EAD','∠DAG=∠EAG-∠EAD','∠BAE=∠DAG','≡:ABE,ADG','BE=DG'] },
    { no:'4-6', lv:2, q:'△ABC の辺 AB、AC をそれぞれ1辺とする正方形 ABDE、ACFG を、△ABC の外側につくります。このとき、EC=BG であることを証明しなさい。',
      hint:'∠EAC と ∠BAG は、どちらも「90°＋∠BAC」',
      fig:{P:{A:[1.5,3.2],B:[0,0],C:[4.2,0],E:['rot','A','B',-90],D:['pg','B','A','E'],G:['rot','A','C',90],F:['pg','C','A','G']}, s:'ABCA ABDEA ACFGA EC BG', w:52, h:44},
      pf:['△AEC と △ABG で、','四角形 ABDE は正方形だから、AE={{AB}}　…①','四角形 ACFG は正方形だから、AC={{AG}}　…②',
          '∠EAC=∠EAB+∠BAC={{90°}}+∠BAC　…③','∠BAG={{∠BAC}}+∠CAG=∠BAC+90°　…④','③、④より、∠EAC={{∠BAG}}　…⑤',
          '①、②、⑤より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△AEC≡{{△ABG}}','合同な図形の対応する辺は等しいので、','EC=BG'],
      chk:['AB=BD=DE=EA','AC=CF=FG=GA','∠EAB=90','∠CAG=90','∠EAC=∠EAB+∠BAC','∠BAG=∠BAC+∠CAG','∠EAC=∠BAG','≡:AEC,ABG','EC=BG'] },
    { no:'4-7', lv:2, q:'図のように、∠AOB=∠COD=90°、OA=OB、OC=OD の2つの直角二等辺三角形 OAB、OCD があります。このとき、AC=BD であることを証明しなさい。',
      hint:'∠AOC と ∠BOD は、どちらも「90°−∠COB」',
      fig:{P:{O:[0,0],A:['pol',3.6,190],B:['pol',3.6,280],C:['pol',1.8,230],D:['pol',1.8,320]}, s:'OABO OCDO AC BD', t:'OA1 OB1 OC2 OD2', w:42, h:38},
      pf:['△AOC と △BOD で、','仮定より、OA={{OB}}　…①','　　　　　OC={{OD}}　…②','∠AOC=∠AOB−∠COB={{90°}}−∠COB　…③',
          '∠BOD=∠COD−{{∠COB}}=90°−∠COB　…④','③、④より、∠AOC=∠BOD　…⑤','①、②、⑤より、{{2組の辺とその間の角}}がそれぞれ等しいので、',
          '△AOC≡{{△BOD}}','合同な図形の対応する辺は等しいので、','AC=BD'],
      chk:['OA=OB','OC=OD','∠AOB=90','∠COD=90','∠AOC=∠AOB-∠COB','∠BOD=∠COD-∠COB','∠AOC=∠BOD','≡:AOC,BOD','AC=BD'] },
    { no:'4-8', lv:3, q:'図で、AB=AD、AC=AE、∠BAD=∠CAE ならば、BC=DE であることを証明しなさい。',
      fig:{P:{A:[0,0],B:['pol',4.4,200],D:['pol',4.4,235],C:['pol',3,265],E:['pol',3,300]}, s:'AB AD AC AE BC DE', t:'AB1 AD1 AC2 AE2', a:'BAD1 CAE1', ar:11, w:42, h:40},
      pf:['△ABC と △ADE で、','仮定より、{{AB=AD}}　…①','　　　　　{{AC=AE}}　…②','∠BAC=∠BAD+{{∠DAC}}、∠DAE={{∠CAE}}+∠DAC',
          '仮定より ∠BAD=∠CAE だから、{{∠BAC=∠DAE}}　…③','①、②、③より、{{2組の辺とその間の角がそれぞれ等しい}}ので、','{{△ABC≡△ADE}}',
          '{{合同な図形の対応する辺は等しい}}ので、','BC=DE'],
      chk:['AB=AD','AC=AE','∠BAD=∠CAE','∠BAC=∠BAD+∠DAC','∠DAE=∠CAE+∠DAC','∠BAC=∠DAE','≡:ABC,ADE','BC=DE'] }
  ] },

/* ───────── 第5章 ───────── */
{ no:5, title:'二等辺三角形', sub:'底角の性質・二等辺三角形になる条件・正三角形・逆と反例', kyo:true,
  app:['証明マスター「二等辺三角形」'],
  point:[
    ['定義','2つの辺が等しい三角形を<b>二等辺三角形</b>という（等しい2辺の間の角が頂角、残りの2つの角が底角）'],
    ['性質（定理）','① 二等辺三角形の<b>2つの底角は等しい</b>　② 頂角の二等分線は、底辺を<b>垂直に2等分</b>する'],
    ['二等辺三角形になる条件','<b>2つの角が等しい</b>三角形は、その2つの角を底角とする二等辺三角形である'],
    ['正三角形','3つの辺が等しい三角形。3つの角はどれも 60°'],
    ['逆と反例','「○○ならば□□」の仮定（○○）と結論（□□）を入れかえた「□□ならば○○」を<b>逆</b>という（底角の定理の逆が「二等辺三角形になる条件」）。正しいことの逆は、正しいとはかぎらない。正しくないことを示す例を<b>反例</b>という']
  ],
  model:{ q:'△ABC で、∠B=∠C ならば、AB=AC であることを、∠A の二等分線 AD をひいて証明しなさい。',
    fig:{P:{B:[0,0],C:[5,0],A:[2.5,4.1],D:[2.5,0]}, s:'ABCA AD', a:'ABD1 ACD1 BAD2 CAD2', ar:11, lab:{D:'s'}, w:40, h:36},
    pf:[['△ABD と △ACD で、',''],['仮定より、∠ABD=∠ACD　…①',''],['AD は ∠A の二等分線だから、∠BAD=∠CAD　…②',''],
        ['三角形の内角の和は 180° だから、①、②より、∠ADB=∠ADC　…③','残りの角も等しくなる'],['共通な辺なので、AD=AD　…④',''],
        ['②、③、④より、1組の辺とその両端の角がそれぞれ等しいので、','辺 AD と、その両端の角'],['△ABD≡△ACD',''],
        ['合同な図形の対応する辺は等しいので、',''],['AB=AC','']],
    chk:['col:BDC','∠ABD=∠ACD','∠BAD=∠CAD','∠ADB=∠ADC','≡:ABD,ACD','AB=AC'] },
  probs:[
    { no:'5-1', lv:1, q:'AB=AC の二等辺三角形 ABC で、∠A の二等分線と辺 BC の交点を D とします。このとき、∠B=∠C であることを証明しなさい。',
      fig:{P:{B:[0,0],C:[4.6,0],A:[2.3,4.2],D:[2.3,0]}, s:'ABCA AD', t:'AB1 AC1', a:'BAD1 CAD1', ar:13, lab:{D:'s'}, w:38, h:36},
      pf:['△ABD と △ACD で、','仮定より、AB={{AC}}　…①','AD は ∠A の二等分線だから、∠BAD={{∠CAD}}　…②','共通な辺なので、{{AD=AD}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABD≡{{△ACD}}','合同な図形の{{対応する角}}は等しいので、','∠B=∠C'],
      chk:['col:BDC','AB=AC','∠BAD=∠CAD','≡:ABD,ACD','∠ABC=∠ACB'] },
    { no:'5-2', lv:2, q:'AB=AC の二等辺三角形 ABC で、∠A の二等分線と辺 BC の交点を D とします。このとき、BD=CD、AD⊥BC であることを証明しなさい。',
      fig:{P:{B:[0,0],C:[5.4,0],A:[2.7,3.6],D:[2.7,0]}, s:'ABCA AD', t:'AB1 AC1', a:'BAD1 CAD1', ar:12, lab:{D:'s'}, w:42, h:32},
      pf:['△ABD と △ACD で、','仮定より、AB=AC　…①','　　　　　∠BAD={{∠CAD}}　…②','共通な辺なので、AD=AD　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABD≡△ACD','合同な図形の対応する辺は等しいので、BD={{CD}}',
          '合同な図形の対応する角は等しいので、∠ADB={{∠ADC}}　…④','また、∠ADB+∠ADC={{180°}} だから、④より、∠ADB=∠ADC={{90°}}','よって、AD⊥BC'],
      chk:['col:BDC','AB=AC','∠BAD=∠CAD','≡:ABD,ACD','BD=CD','∠ADB=∠ADC','∠ADB+∠ADC=180','∠ADB=90','AD⊥BC'] },
    { no:'5-3', lv:2, q:'AB=AC の二等辺三角形 ABC の辺 BC 上に、BD=CE となる点 D、E をとります。このとき、△ADE は二等辺三角形であることを証明しなさい。',
      fig:{P:{B:[0,0],C:[6,0],A:[3,4],D:[1.5,0],E:[4.5,0]}, s:'ABCA AD AE', t:'AB1 AC1 BD2 CE2', lab:{D:'s',E:'s'}, w:44, h:32},
      pf:['△ABD と △ACE で、','仮定より、AB={{AC}}　…①','　　　　　BD={{CE}}　…②','{{二等辺三角形の底角}}は等しいので、∠ABD={{∠ACE}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABD≡{{△ACE}}','合同な図形の対応する辺は等しいので、AD={{AE}}',
          '2つの辺が等しいので、△ADE は二等辺三角形である。'],
      chk:['col:BDEC','AB=AC','BD=CE','∠ABD=∠ACE','≡:ABD,ACE','AD=AE'] },
    { no:'5-4', lv:2, q:'AB=AC の二等辺三角形 ABC の辺 BC 上に、点 D、E を B、D、E、C の順に、BD=CE となるようにとります。このとき、∠BAE=∠CAD であることを証明しなさい。',
      hint:'BE と CD は、どちらも DE をふくむ（共通な部分を足す）',
      fig:{P:{B:[0,0],C:[6.4,0],A:[3.2,4.2],D:[1.9,0],E:[4.5,0]}, s:'ABCA AD AE', t:'AB1 AC1 BD2 CE2', lab:{D:'s',E:'s'}, w:46, h:32},
      pf:['△ABE と △ACD で、','仮定より、AB={{AC}}　…①','二等辺三角形の底角は等しいので、∠ABE={{∠ACD}}　…②','BE=BD+{{DE}}、CD=CE+{{DE}}',
          '仮定より BD=CE だから、BE={{CD}}　…③','①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABE≡{{△ACD}}',
          '合同な図形の{{対応する角}}は等しいので、','∠BAE=∠CAD'],
      chk:['col:BDEC','AB=AC','BD=CE','∠ABE=∠ACD','BE=BD+DE','CD=CE+DE','BE=CD','≡:ABE,ACD','∠BAE=∠CAD'] },
    { no:'5-5', lv:2, q:'AB=AC の二等辺三角形 ABC の辺 BC 上に、点 D、E を B、D、E、C の順に、∠BAE=∠CAD となるようにとります。このとき、BD=CE であることを証明しなさい。',
      hint:'∠BAE と ∠CAD は、どちらも ∠DAE をふくむ（共通な角を引く）',
      fig:{P:{B:[0,0],C:[6.4,0],A:[3.2,4.4],D:[2.1,0],E:[4.3,0]}, s:'ABCA AD AE', t:'AB1 AC1', lab:{D:'s',E:'s'}, w:46, h:34},
      pf:['△ABD と △ACE で、','仮定より、AB={{AC}}　…①','二等辺三角形の底角は等しいので、∠ABD={{∠ACE}}　…②','∠BAD=∠BAE−{{∠DAE}}、∠CAE=∠CAD−{{∠DAE}}',
          '仮定より ∠BAE=∠CAD だから、∠BAD={{∠CAE}}　…③','①、②、③より、{{1組の辺とその両端の角}}がそれぞれ等しいので、','△ABD≡{{△ACE}}',
          '合同な図形の対応する辺は等しいので、','BD=CE'],
      chk:['col:BDEC','AB=AC','∠BAE=∠CAD','∠ABD=∠ACE','∠BAD=∠BAE-∠DAE','∠CAE=∠CAD-∠DAE','∠BAD=∠CAE','≡:ABD,ACE','BD=CE'] },
    { no:'5-6', lv:2, q:'AB=AC の二等辺三角形 ABC で、辺 AB、AC の中点をそれぞれ D、E とします。このとき、BE=CD であることを証明しなさい。',
      fig:{P:{A:[2.5,4.6],B:[0,0],C:[5,0],D:['mid','A','B'],E:['mid','A','C']}, s:'ABCA BE CD', t:'AD1 DB1 AE1 EC1', w:40, h:38},
      pf:['△ABE と △ACD で、','仮定より、AB={{AC}}　…①','D、E はそれぞれ AB、AC の中点だから、AD=[1/2]AB、AE=[1/2]{{AC}}','①より、AE={{AD}}　…②','{{∠A}} は共通　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABE≡{{△ACD}}','合同な図形の対応する辺は等しいので、','BE=CD'],
      chk:['col:ADB','col:AEC','AB=AC','AD=DB','AE=EC','AE=AD','≡:ABE,ACD','BE=CD'] },
    { no:'5-7', lv:2, q:'AB=AC の二等辺三角形 ABC で、∠B、∠C の二等分線の交点を P とします。このとき、△PBC は二等辺三角形であることを証明しなさい。',
      kai:'△PBC が二等辺三角形といえるのは「2つの角が等しい」とき。∠PBC と ∠PCB は、等しい底角 ∠ABC と ∠ACB の、それぞれ半分',
      fig:{P:{B:[0,0],C:[5,0],A:[2.5,4.4],u:['bis','A','B','C',1],v:['bis','A','C','B',1],P:['int','B','u','C','v']}, s:'ABCA BP CP', t:'AB1 AC1', a:'ABP1 PBC1 ACP2 PCB2', ar:14, w:40, h:36},
      pf:['△PBC で、','二等辺三角形の底角は等しいので、∠ABC={{∠ACB}}　…①','BP、CP はそれぞれ ∠B、∠C の二等分線だから、','∠PBC=[1/2]∠ABC、∠PCB=[1/2]{{∠ACB}}　…②',
          '①、②より、∠PBC={{∠PCB}}','{{2つの角}}が等しいので、△PBC は二等辺三角形である。'],
      chk:['AB=AC','∠ABP=∠PBC','∠ACP=∠PCB','∠ABC=∠ACB','∠PBC=∠PCB','PB=PC'] },
    { no:'5-8', lv:3, q:'長方形 ABCD を、対角線 BD を折り目として折り返し、点 C が移った点を E、BE と辺 AD の交点を F とします。このとき、△FBD は二等辺三角形であることを証明しなさい。',
      kai:'折り返した角は等しいので ∠FBD=∠CBD。AD∥BC の錯角で ∠FDB=∠CBD。この2つから、△FBD の2つの角 ∠FBD と ∠FDB が等しい',
      fig:{P:{A:[0,3],B:[0,0],C:[5,0],D:[5,3],E:['refl','C','B','D'],F:['int','B','E','A','D']}, s:'ABCDA BD BE ED', a:'FBD1 DBC1', ar:22, r:'ABC BCD', w:46, h:40},
      pf:['△FBD で、','折り返した角は等しいので、∠FBD={{∠CBD}}　…①','AD∥BC より、{{平行線の錯角は等しい}}ので、{{∠FDB=∠CBD}}　…②',
          '①、②より、{{∠FBD=∠FDB}}','{{2つの角が等しい}}ので、△FBD は二等辺三角形である。'],
      chk:['col:BFE','col:AFD','∠FBD=∠CBD','∠FDB=∠CBD','∠FBD=∠FDB','FB=FD','≡:BCD,BED'] },
    { no:'5-9', lv:3, q:'正三角形 ABC の辺 AB、BC、CA 上に、AD=BE=CF となる点 D、E、F をそれぞれとります。このとき、△DEF は正三角形であることを証明しなさい。',
      fig:{P:{B:[0,0],C:[6,0],A:['rot','B','C',60],D:['lerp','A','B',1/3],E:['lerp','B','C',1/3],F:['lerp','C','A',1/3]}, s:'ABCA DEFD', t:'AD1 BE1 CF1 DB2 EC2 FA2', w:44, h:40},
      pf:['△ADF と △BED で、','仮定より、AD={{BE}}　…①','AF=AC−CF、BD=AB−AD で、AC=AB、CF=AD だから、{{AF=BD}}　…②',
          '正三角形の角だから、{{∠DAF=∠EBD}}=60°　…③','①、②、③より、{{2組の辺とその間の角がそれぞれ等しい}}ので、','△ADF≡△BED　よって、DF={{ED}}　…④',
          '同じようにして、△BED≡{{△CFE}} から、ED=FE　…⑤','④、⑤より、DF=ED=FE となり、{{3つの辺}}が等しいので、△DEF は正三角形である。'],
      chk:['col:ADB','col:BEC','col:CFA','AB=BC=CA','AD=BE=CF','AF=AC-CF','BD=AB-AD','AF=BD','∠DAF=∠EBD','≡:ADF,BED','≡:BED,CFE','DF=ED=FE'] },
    { no:'5-10', lv:1, q:'次のことがらの、仮定と結論を答えなさい。', kai:'「○○ならば□□」の、「ならば」の前の ○○ が仮定、後ろの □□ が結論', items:[
      '(1) △ABC≡△DEF ならば、AB=DE<br>仮定 {{△ABC≡△DEF}}　結論 {{AB=DE}}',
      '(2) x が 6 の倍数ならば、x は 3 の倍数である。<br>仮定 {{x は 6 の倍数}}　結論 {{x は 3 の倍数}}',
      '(3) AB=AC、AD=AE ならば、BE=CD<br>仮定 {{AB=AC、AD=AE}}　結論 {{BE=CD}}',
      '(4) 2直線が平行ならば、同位角は等しい。<br>仮定 {{2直線が平行}}　結論 {{同位角は等しい}}',
      '(5) △ABC で、∠A=90° ならば、∠B+∠C=90°<br>仮定 {{∠A=90°}}　結論 {{∠B+∠C=90°}}' ] },
    { no:'5-11', lv:2, q:'次のことがらの逆を答えなさい。また、逆が正しいかどうかを答え、正しくないときは反例を1つあげなさい。',
      kai:'仮定と結論を入れかえると逆になる。正しいことがらの逆が、正しいとはかぎらない。正しくないことは、反例（あてはまらない例）を1つあげれば示せる',
      items:[
      '(1) △ABC で、AB=AC ならば、∠B=∠C<br>逆 {{△ABC で、∠B=∠C ならば、AB=AC}}　→ {{正しい}}',
      '(2) △ABC≡△DEF ならば、AB=DE<br>逆 {{AB=DE ならば、△ABC≡△DEF}}　→ {{正しくない}}<br>反例 {{AB=DE だが、BC と EF の長さがちがう2つの三角形}}',
      '(3) x が 6 の倍数ならば、x は 3 の倍数である。<br>逆 {{x が 3 の倍数ならば、x は 6 の倍数である}}　→ {{正しくない}}<br>反例 {{x=9 など}}',
      '(4) 2直線が平行ならば、同位角は等しい。<br>逆 {{同位角が等しいならば、2直線は平行}}　→ {{正しい}}',
      '(5) a=2、b=3 ならば、a+b=5<br>逆 {{a+b=5 ならば、a=2、b=3}}　→ {{正しくない}}<br>反例 {{a=1、b=4 など}}',
      '(6) △ABC が正三角形ならば、∠A=∠B=∠C<br>逆 {{△ABC で、∠A=∠B=∠C ならば、△ABC は正三角形}}　→ {{正しい}}',
      '(7) 正三角形ならば、二等辺三角形である。<br>逆 {{二等辺三角形ならば、正三角形である}}　→ {{正しくない}}<br>反例 {{3辺が 5cm、5cm、3cm の三角形 など}}' ] }
  ] },

/* ───────── 第6章 ───────── */
{ no:6, title:'直角三角形の合同', sub:'斜辺と1つの鋭角・斜辺と他の1辺', kyo:true,
  app:['証明マスター「直角三角形」'],
  point:[
    ['斜辺','直角三角形で、直角に対する辺（直角の向かいの辺）'],
    ['直角三角形の合同条件','① <b>斜辺と1つの鋭角</b>がそれぞれ等しい　② <b>斜辺と他の1辺</b>がそれぞれ等しい（どちらも、直角三角形のときだけ使える）'],
    ['書き方','まず「∠ADB=∠AEC=90°」のように<b>直角であること</b>を書いてから、斜辺と、鋭角（または他の1辺）を書く']
  ],
  model:{ q:'AB=AC の二等辺三角形 ABC で、頂点 B から辺 AC に垂線 BD、頂点 C から辺 AB に垂線 CE をひきます。このとき、BD=CE であることを証明しなさい。',
    fig:{P:{B:[0,0],C:[4.6,0],A:[2.3,5],D:['foot','B','A','C'],E:['foot','C','A','B']}, s:'ABCA BD CE', t:'AB1 AC1', r:'ADB AEC', a:'BAC1', ar:13, w:38, h:40},
    pf:[['△ABD と △ACE で、',''],['仮定より、∠ADB=∠AEC=90°　…①','直角三角形であることを最初に'],['　　　　　AB=AC　…②','斜辺どうし'],
        ['∠A は共通　…③','1つの鋭角'],['①、②、③より、直角三角形の斜辺と1つの鋭角がそれぞれ等しいので、',''],['△ABD≡△ACE',''],
        ['合同な図形の対応する辺は等しいので、',''],['BD=CE','']],
    chk:['col:ADC','col:AEB','AB=AC','∠ADB=90','∠AEC=90','≡:ABD,ACE','BD=CE'] },
  probs:[
    { no:'6-1', lv:1, q:'∠XOY の二等分線上の点 P から、辺 OX、OY に垂線をひき、OX、OY との交点をそれぞれ A、B とします。このとき、PA=PB であることを証明しなさい。',
      fig:{P:{O:[0,0],X:['pol',6,0],Y:['pol',6,56],P:['pol',4.5,28],A:['foot','P','O','X'],B:['foot','P','O','Y']}, s:'OX OY OP PA PB', r:'OAP OBP', a:'AOP1 POB1', ar:20, w:44, h:36},
      pf:['△POA と △POB で、','仮定より、∠PAO=∠PBO={{90°}}　…①','共通な辺なので、{{OP=OP}}　…②','仮定より、∠POA={{∠POB}}　…③',
          '①、②、③より、{{直角三角形の斜辺と1つの鋭角}}がそれぞれ等しいので、','△POA≡{{△POB}}','合同な図形の対応する辺は等しいので、','PA=PB'],
      chk:['col:OAX','col:OBY','∠PAO=90','∠PBO=90','∠POA=∠POB','≡:POA,POB','PA=PB'] },
    { no:'6-2', lv:1, q:'∠XOY の内部の点 P から、辺 OX、OY に垂線 PA、PB をひいたところ、PA=PB になりました。このとき、半直線 OP は ∠XOY の二等分線であることを証明しなさい。',
      fig:{P:{O:[0,0],X:['pol',6,0],Y:['pol',6,62],P:['pol',4.3,31],A:['foot','P','O','X'],B:['foot','P','O','Y'],9:['pol',5.6,31]}, s:'OX OY O9 PA PB', r:'OAP OBP', t:'PA1 PB1', w:42, h:38},
      pf:['△POA と △POB で、','仮定より、∠PAO=∠PBO=90°　…①','共通な辺なので、OP=OP　…②','仮定より、PA={{PB}}　…③',
          '①、②、③より、{{直角三角形の斜辺と他の1辺}}がそれぞれ等しいので、','△POA≡△POB','合同な図形の{{対応する角}}は等しいので、∠POA={{∠POB}}',
          'よって、OP は ∠XOY の二等分線である。'],
      chk:['∠PAO=90','∠PBO=90','PA=PB','≡:POA,POB','∠POA=∠POB'] },
    { no:'6-3', lv:2, q:'線分 AB の中点 M を通る直線 ℓ に、点 A、B からそれぞれ垂線 AC、BD をひきます。このとき、AC=BD であることを証明しなさい。',
      fig:{P:{M:[0,0],A:[-2.5,1.3],B:[2.5,-1.3],u:['pol',1,18],C:['foot','A','M','u'],D:['foot','B','M','u'],1:['pol',3.6,198],2:['pol',3.6,18]}, s:'AB 12 AC BD', r:'ACM BDM', t:'AM1 BM1', tx:[[3.75,1.45,'ℓ']], w:46, h:30},
      pf:['△AMC と △BMD で、','仮定より、∠ACM=∠BDM={{90°}}　…①','M は AB の中点だから、AM={{BM}}　…②','{{対頂角}}は等しいので、∠AMC={{∠BMD}}　…③',
          '①、②、③より、{{直角三角形の斜辺と1つの鋭角}}がそれぞれ等しいので、','△AMC≡{{△BMD}}','合同な図形の対応する辺は等しいので、','AC=BD'],
      chk:['col:AMB','col:CMD','∠ACM=90','∠BDM=90','AM=BM','∠AMC=∠BMD','≡:AMC,BMD','AC=BD'] },
    { no:'6-4', lv:2, q:'AB=AC の二等辺三角形 ABC で、辺 BC の中点 M から辺 AB、AC に垂線 MD、ME をひきます。このとき、MD=ME であることを証明しなさい。',
      fig:{P:{B:[0,0],C:[5,0],A:[2.5,4.3],M:[2.5,0],D:['foot','M','A','B'],E:['foot','M','A','C']}, s:'ABCA MD ME', r:'BDM CEM', t:'BM1 CM1', lab:{M:'s'}, w:42, h:36},
      pf:['△BDM と △CEM で、','仮定より、∠BDM=∠CEM={{90°}}　…①','M は BC の中点だから、BM={{CM}}　…②','{{二等辺三角形の底角}}は等しいので、∠DBM={{∠ECM}}　…③',
          '①、②、③より、{{直角三角形の斜辺と1つの鋭角}}がそれぞれ等しいので、','△BDM≡{{△CEM}}','合同な図形の対応する辺は等しいので、','MD=ME'],
      chk:['col:BMC','col:ADB','col:AEC','AB=AC','∠BDM=90','∠CEM=90','BM=CM','∠DBM=∠ECM','≡:BDM,CEM','MD=ME'] },
    { no:'6-5', lv:2, q:'四角形 ABCD で、∠ABC=∠ADC=90°、AB=AD です。このとき、∠BAC=∠DAC であることを証明しなさい。',
      fig:{P:{A:[0,0],C:[5,0],B:[1.8,2.4],D:[1.8,-2.4]}, s:'ABCDA AC', r:'ABC ADC', t:'AB1 AD1', w:44, h:40},
      pf:['△ABC と △ADC で、','仮定より、∠ABC=∠ADC={{90°}}　…①','共通な辺なので、{{AC=AC}}　…②','仮定より、AB={{AD}}　…③',
          '①、②、③より、{{直角三角形の斜辺と他の1辺}}がそれぞれ等しいので、','△ABC≡{{△ADC}}','合同な図形の対応する角は等しいので、','∠BAC=∠DAC'],
      chk:['∠ABC=90','∠ADC=90','AB=AD','≡:ABC,ADC','∠BAC=∠DAC'] },
    { no:'6-6', lv:3, q:'∠BAC=90°、AB=AC の直角二等辺三角形 ABC の頂点 A を通る直線 ℓ に、頂点 B、C からそれぞれ垂線 BD、CE をひきます。このとき、DE=BD+CE であることを証明しなさい。',
      hint:'∠ABD と ∠CAE は、どちらも「90°−∠BAD」（180° や 90° から共通な角を引く）',
      fig:{P:{A:[0,0],B:[-1.2,3],C:['rot','A','B',-90],1:[-2.7,0],2:[4.5,0],D:['foot','B','1','2'],E:['foot','C','1','2']}, s:'12 AB AC BC BD CE', r:'BDA CEA BAC', t:'AB1 AC1', lab:{A:'s',D:'s',E:'s'}, tx:[[4.85,0.05,'ℓ']], w:50, h:34},
      pf:['△ABD と △CAE で、','仮定より、∠BDA=∠AEC={{90°}}　…①','　　　　　AB={{CA}}　…②','△ABD の内角の和から、∠ABD=180°−90°−∠BAD={{90°}}−∠BAD　…③',
          '∠BAD+∠BAC+∠CAE=180° だから、∠CAE=180°−90°−∠BAD=90°−∠BAD　…④','③、④より、∠ABD={{∠CAE}}　…⑤',
          '①、②、⑤より、{{直角三角形の斜辺と1つの鋭角がそれぞれ等しい}}ので、','△ABD≡{{△CAE}}','合同な図形の対応する辺は等しいので、BD={{AE}}、AD={{CE}}',
          'よって、DE=DA+AE={{CE+BD}}'],
      chk:['col:DAE','∠BDA=90','∠AEC=90','AB=CA','∠BAC=90','∠ABD=90-∠BAD','∠BAD+∠BAC+∠CAE=180','∠ABD=∠CAE','≡:ABD,CAE','BD=AE','AD=CE','DE=BD+CE'] }
  ] },

/* ───────── 第7章 ───────── */
{ no:7, title:'平行四辺形', sub:'平行四辺形の性質・平行四辺形になるための条件', kyo:true,
  app:['証明マスター「平行四辺形」'],
  point:[
    ['定義','<b>2組の対辺がそれぞれ平行</b>な四角形を平行四辺形という'],
    ['性質','① 2組の対辺はそれぞれ等しい　② 2組の対角はそれぞれ等しい　③ 対角線はそれぞれの中点で交わる'],
    ['平行四辺形になるための条件','① 2組の対辺がそれぞれ平行（定義）　② 2組の対辺がそれぞれ等しい　③ 2組の対角がそれぞれ等しい　④ 対角線がそれぞれの中点で交わる　⑤ 1組の対辺が平行でその長さが等しい']
  ],
  model:{ q:'平行四辺形 ABCD で、AB=CD、BC=DA であることを、対角線 AC をひいて証明しなさい。',
    fig:{P:{B:[0,0],C:[5,0],A:[1.4,3],D:['pg','A','B','C']}, s:'ABCDA AC', p:'AD1 BC1 BA2 CD2', a:'BAC1 DCA1 BCA2 DAC2', ar:13, w:46, h:30},
    pf:[['△ABC と △CDA で、',''],['AB∥DC より、平行線の錯角は等しいので、∠BAC=∠DCA　…①',''],['AD∥BC より、平行線の錯角は等しいので、∠BCA=∠DAC　…②',''],
        ['共通な辺なので、AC=CA　…③','対応する順に書く（A と C、C と A が対応）'],['①、②、③より、1組の辺とその両端の角がそれぞれ等しいので、','辺 AC とその両端の角'],['△ABC≡△CDA',''],
        ['合同な図形の対応する辺は等しいので、',''],['AB=CD、BC=DA','']],
    chk:['AB∥DC','AD∥BC','∠BAC=∠DCA','∠BCA=∠DAC','≡:ABC,CDA','AB=CD','BC=DA'] },
  probs:[
    { no:'7-1', lv:1, q:'平行四辺形 ABCD の対角線の交点 O を通る直線が、辺 AD、BC と交わる点をそれぞれ P、Q とします。このとき、OP=OQ であることを証明しなさい。',
      fig:{P:{B:[0,0],C:[5,0],A:[1.4,3],D:['pg','A','B','C'],O:['mid','A','C'],u:['pol',1,70,'O'],P:['int','O','u','A','D'],Q:['int','O','u','B','C']}, s:'ABCDA AC BD PQ', lab:{O:'e'}, w:46, h:30},
      pf:['△OAP と △OCQ で、','平行四辺形の対角線はそれぞれの中点で交わるから、OA={{OC}}　…①','{{対頂角}}は等しいので、∠AOP={{∠COQ}}　…②',
          'AD∥BC より、{{平行線の錯角}}は等しいので、∠OAP={{∠OCQ}}　…③','①、②、③より、{{1組の辺とその両端の角}}がそれぞれ等しいので、','△OAP≡△OCQ',
          '合同な図形の対応する辺は等しいので、','OP=OQ'],
      chk:['col:APD','col:BQC','col:POQ','col:AOC','OA=OC','∠AOP=∠COQ','∠OAP=∠OCQ','≡:OAP,OCQ','OP=OQ'] },
    { no:'7-2', lv:2, q:'平行四辺形 ABCD の対角線 BD 上に、BE=DF となる点 E、F をとります。このとき、AE=CF であることを証明しなさい。',
      fig:{P:{B:[0,0],C:[5.2,0],A:[1.5,3.2],D:['pg','A','B','C'],E:['lerp','B','D',0.25],F:['lerp','B','D',0.75]}, s:'ABCDA BD AE CF', t:'BE1 DF1', w:46, h:30},
      pf:['△ABE と △CDF で、','平行四辺形の対辺は等しいので、AB={{CD}}　…①','仮定より、BE={{DF}}　…②','AB∥DC より、{{平行線の錯角}}は等しいので、∠ABE={{∠CDF}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABE≡{{△CDF}}','合同な図形の対応する辺は等しいので、','AE=CF'],
      chk:['col:BEFD','AB=CD','BE=DF','∠ABE=∠CDF','≡:ABE,CDF','AE=CF'] },
    { no:'7-3', lv:2, q:'平行四辺形 ABCD の対角線の交点を O とし、対角線 BD 上に BE=DF となる点 E、F をとります。このとき、四角形 AECF は平行四辺形であることを証明しなさい。',
      hint:'OE=OB−BE、OF=OD−DF（等しい長さから、等しい長さを引く）',
      fig:{P:{B:[0,0],C:[5.2,0],A:[1.5,3.2],D:['pg','A','B','C'],O:['mid','A','C'],E:['lerp','B','D',0.22],F:['lerp','B','D',0.78]}, s:'ABCDA AC BD AECFA', t:'BE1 DF1', lab:{O:'s'}, w:46, h:30},
      pf:['平行四辺形の対角線はそれぞれの中点で交わるから、','OA={{OC}}　…①','OB={{OD}}　…②','OE=OB−{{BE}}、OF=OD−{{DF}}','②と、仮定の BE=DF より、OE={{OF}}　…③',
          '①、③より、{{対角線がそれぞれの中点で交わる}}から、','四角形 AECF は平行四辺形である。'],
      chk:['col:BEOFD','col:AOC','OA=OC','OB=OD','BE=DF','OE=OB-BE','OF=OD-DF','OE=OF','AE∥FC','AF∥EC'] },
    { no:'7-4', lv:2, q:'平行四辺形 ABCD の辺 AD 上に点 E、辺 BC 上に点 F を、AE=CF となるようにとります。このとき、四角形 EBFD は平行四辺形であることを証明しなさい。',
      hint:'ED=AD−AE、BF=BC−CF',
      fig:{P:{B:[0,0],C:[5.4,0],A:[1.4,3],D:['pg','A','B','C'],E:[3,3],F:[3.8,0]}, s:'ABCDA BE DF', t:'AE1 CF1', w:48, h:28},
      pf:['平行四辺形の対辺は等しいので、AD={{BC}}','ED=AD−{{AE}}、BF=BC−{{CF}}','仮定より AE=CF だから、ED={{BF}}　…①','また、AD∥BC だから、ED∥{{BF}}　…②',
          '①、②より、{{1組の対辺が平行でその長さが等しい}}ので、','四角形 EBFD は平行四辺形である。'],
      chk:['col:AED','col:BFC','AE=CF','AD=BC','ED=AD-AE','BF=BC-CF','ED=BF','ED∥BF','BE∥FD'] },
    { no:'7-5', lv:3, q:'平行四辺形 ABCD で、∠B、∠D の二等分線が辺 AD、BC と交わる点をそれぞれ E、F とします。このとき、四角形 EBFD は平行四辺形であることを証明しなさい。',
      kai:'平行四辺形になる条件のうち「2組の対辺がそれぞれ平行」を使う。BE∥FD は、同位角 ∠EBF と ∠DFC が等しいことからいう',
      fig:{P:{B:[0,0],C:[6,0],A:['pol',3.2,62],D:['pg','A','B','C'],u:['bis','A','B','C',1],v:['bis','A','D','C',1],E:['int','B','u','A','D'],F:['int','D','v','B','C']}, s:'ABCDA BE DF', a:'ABE1 EBC1 CDF2 FDA2', ar:14, w:52, h:30},
      pf:['平行四辺形の対角は等しいので、∠ABC={{∠CDA}}','BE、DF はそれぞれ ∠B、∠D の二等分線だから、','∠EBF=[1/2]∠ABC、∠FDE=[1/2]∠CDA　よって、∠EBF={{∠FDE}}　…①',
          'AD∥BC より、平行線の錯角は等しいので、∠FDE={{∠DFC}}　…②','①、②より、∠EBF=∠DFC で、{{同位角}}が等しいので、{{BE∥FD}}　…③',
          'また、AD∥BC だから、ED∥BF　…④','③、④より、{{2組の対辺がそれぞれ平行}}だから、四角形 EBFD は平行四辺形である。'],
      chk:['col:AED','col:BFC','∠ABC=∠CDA','∠ABE=∠EBC','∠CDF=∠FDA','∠EBF=∠FDE','∠FDE=∠DFC','∠EBF=∠DFC','BE∥FD','ED∥BF'] },
    { no:'7-6', lv:3, q:'四角形 ABCD で、AD∥BC、AD=BC ならば、四角形 ABCD は平行四辺形であることを、対角線 AC をひいて証明しなさい。',
      fig:{P:{B:[0,0],C:[5,0],A:[1.3,3],D:[6.3,3]}, s:'ABCDA AC', p:'AD1 BC1', t:'AD1 BC1', w:46, h:28},
      pf:['△ABC と △CDA で、','仮定より、{{BC=DA}}　…①','AD∥BC より、{{平行線の錯角は等しい}}ので、{{∠BCA=∠DAC}}　…②','{{共通な辺}}なので、{{AC=CA}}　…③',
          '①、②、③より、{{2組の辺とその間の角がそれぞれ等しい}}ので、{{△ABC≡△CDA}}','合同な図形の対応する角は等しいので、{{∠BAC=∠DCA}}',
          '{{錯角}}が等しいので、AB∥DC','仮定の AD∥BC とあわせて、{{2組の対辺がそれぞれ平行}}だから、四角形 ABCD は平行四辺形である。'],
      chk:['AD∥BC','AD=BC','∠BCA=∠DAC','≡:ABC,CDA','∠BAC=∠DCA','AB∥DC'] }
  ] },

/* ───────── 第8章 ───────── */
{ no:8, title:'特別な平行四辺形と面積', sub:'長方形・ひし形・正方形／平行線と面積・等積変形', kyo:true,
  app:['証明マスター「長方形・ひし形」','証明マスター「平行線と面積」'],
  point:[
    ['長方形・ひし形・正方形','長方形＝4つの角が等しい、ひし形＝4つの辺が等しい、正方形＝4つの角も4つの辺も等しい。どれも平行四辺形の性質をもつ'],
    ['対角線の性質','長方形：長さが等しい　ひし形：垂直に交わる　正方形：長さが等しく、垂直に交わる'],
    ['平行線と面積','PQ∥AB のとき、△PAB=△QAB（<b>底辺が共通で、高さが等しい</b>）。面積が等しいことも「=」で表す'],
    ['面積でも共通を足す・引く','重なっている三角形（△OBC など）を引く・足すと、面積が等しい図形をつくれる']
  ],
  model:{ q:'AD∥BC の台形 ABCD で、対角線 AC、BD の交点を O とします。このとき、△ABO=△DCO であることを証明しなさい。',
    fig:{P:{A:[1.2,3],D:[4,3],B:[0,0],C:[6,0],O:['int','A','C','B','D']}, s:'ABCDA AC BD', sh:'ABO DCO', p:'AD1 BC1', lab:{O:'s'}, w:48, h:28},
    pf:[['AD∥BC より、△ABC と △DBC は、底辺 BC が共通で、高さが等しいので、',''],['△ABC=△DBC　…①',''],
        ['△ABO=△ABC−△OBC　…②','共通な △OBC を引く'],['△DCO=△DBC−△OBC　…③',''],['①、②、③より、△ABO=△DCO','']],
    chk:['AD∥BC','△ABC=△DBC','△ABO=△ABC-△OBC','△DCO=△DBC-△OBC','△ABO=△DCO'] },
  probs:[
    { no:'8-1', lv:1, q:'平行四辺形 ABCD に、次の条件を加えると、どんな四角形になりますか。', kai:'角が直角になると長方形、となりあう辺が等しくなるとひし形、その両方で正方形。対角線では「長さが等しい」が長方形、「垂直に交わる」がひし形', items:[
      '(1) ∠A=90°　→ {{長方形}}', '(2) AB=BC　→ {{ひし形}}', '(3) AC=BD　→ {{長方形}}', '(4) AC⊥BD　→ {{ひし形}}',
      '(5) ∠A=90°、AB=BC　→ {{正方形}}', '(6) AC=BD、AC⊥BD　→ {{正方形}}' ] },
    { no:'8-2', lv:1, q:'長方形 ABCD で、AC=DB であることを証明しなさい。',
      fig:{P:{A:[0,3],B:[0,0],C:[5,0],D:[5,3]}, s:'ABCDA AC DB', r:'ABC DCB', w:42, h:28},
      pf:['△ABC と △DCB で、','長方形の対辺は等しいので、AB={{DC}}　…①','長方形の角だから、∠ABC=∠DCB={{90°}}　…②','共通な辺なので、{{BC=CB}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABC≡{{△DCB}}','合同な図形の対応する辺は等しいので、','AC=DB'],
      chk:['AB=DC','∠ABC=90','∠DCB=90','≡:ABC,DCB','AC=DB'] },
    { no:'8-3', lv:1, q:'ひし形 ABCD で、対角線 AC は ∠A を2等分する（∠BAC=∠DAC）ことを証明しなさい。',
      fig:{P:{A:[0,0],B:['pol',3.4,-28],D:['pol',3.4,28],C:['pg','B','A','D']}, s:'ABCDA AC', t:'AB1 BC1 CD1 DA1', w:46, h:30},
      pf:['△ABC と △ADC で、','ひし形の4つの辺は等しいので、AB={{AD}}　…①','BC={{DC}}　…②','共通な辺なので、{{AC=AC}}　…③',
          '①、②、③より、{{3組の辺}}がそれぞれ等しいので、','△ABC≡{{△ADC}}','合同な図形の{{対応する角}}は等しいので、','∠BAC=∠DAC'],
      chk:['AB=BC=CD=DA','≡:ABC,ADC','∠BAC=∠DAC'] },
    { no:'8-4', lv:2, q:'平行四辺形 ABCD の対角線の交点を O とします。AC⊥BD ならば、平行四辺形 ABCD はひし形であることを証明しなさい。',
      fig:{P:{O:[0,0],A:['pol',3,200],C:['pol',3,20],B:['pol',2,290],D:['pol',2,110]}, s:'ABCDA AC BD', r:'AOB', lab:{O:'ne'}, w:40, h:34},
      pf:['△ABO と △ADO で、','平行四辺形の対角線はそれぞれの中点で交わるから、BO={{DO}}　…①','仮定より、∠AOB=∠AOD={{90°}}　…②','共通な辺なので、{{AO=AO}}　…③',
          '①、②、③より、{{2組の辺とその間の角}}がそれぞれ等しいので、','△ABO≡{{△ADO}}　よって、AB={{AD}}　…④','平行四辺形の対辺は等しいので、AB=DC、AD=BC　…⑤',
          '④、⑤より、AB=BC=CD=DA となり、{{4つの辺}}が等しいので、ひし形である。'],
      chk:['col:AOC','col:BOD','BO=DO','∠AOB=90','∠AOD=90','≡:ABO,ADO','AB=AD','AB=BC=CD=DA'] },
    { no:'8-5', lv:2, q:'四角形 ABCD の対角線の交点を O とします。△ABO=△DCO ならば、AD∥BC であることを証明しなさい。',
      hint:'両方に △OBC を足す（共通な部分を足す）',
      fig:{P:{A:[1.4,3],D:[3.8,3],B:[0,0],C:[5.8,0],O:['int','A','C','B','D']}, s:'ABCDA AC BD', sh:'ABO DCO', lab:{O:'s'}, w:46, h:28},
      pf:['△ABC=△ABO+{{△OBC}}、△DBC=△DCO+△OBC','仮定より △ABO=△DCO だから、△ABC={{△DBC}}','△ABC と △DBC は、底辺 {{BC}} が共通で、面積が等しいので、高さも等しい。',
          'A、D は BC について同じ側にあり、BC からの高さが等しいので、AD∥{{BC}}'],
      chk:['△ABO=△DCO','△ABC=△ABO+△OBC','△DBC=△DCO+△OBC','△ABC=△DBC','AD∥BC'] },
    { no:'8-6', lv:2, q:'四角形 ABCD で、頂点 D を通り対角線 AC に平行な直線と、辺 BC の延長との交点を E とします。このとき、四角形 ABCD=△ABE（面積が等しい）であることを証明しなさい。',
      hint:'四角形 ABCD と △ABE は、どちらも △ABC をふくむ',
      fig:{P:{A:[0.8,3],B:[0,0],C:[4,0],D:[3.6,3.3],u:['pg','D','A','C'],E:['int','D','u','B','C']}, s:'ABCDA AC CE DE AE', p:'AC1 DE1', w:50, h:30},
      pf:['四角形 ABCD=△ABC+{{△ACD}}　…①','△ABE=△ABC+{{△ACE}}　…②','AC∥DE より、△ACD と △ACE は、底辺 {{AC}} が共通で、高さが等しいので、',
          '△ACD={{△ACE}}　…③','①、②、③より、四角形 ABCD=△ABE'],
      chk:['col:BCE','AC∥DE','□ABCD=△ABC+△ACD','△ABE=△ABC+△ACE','△ACD=△ACE','□ABCD=△ABE'] },
    { no:'8-7', lv:3, q:'平行四辺形 ABCD の辺 BC 上に点 E、辺 CD 上に点 F を、EF∥BD となるようにとります。このとき、△ABE=△ADF であることを証明しなさい。',
      hint:'面積の等しい三角形を、平行線を使って3回つなぐ',
      fig:{P:{B:[0,0],C:[5.4,0],A:[1.4,3],D:['pg','A','B','C'],E:['lerp','B','C',0.55],F:['lerp','C','D',0.45]}, s:'ABCDA BD AE AF EF', d:'DE BF', p:'BD1 EF1', w:48, h:28},
      pf:['AD∥BC より、△ABE と △DBE は、底辺 {{BE}} が共通で、高さが等しいので、{{△ABE=△DBE}}　…①',
          'EF∥BD より、△DBE と △DBF は、底辺 {{BD}} が共通で、高さが等しいので、{{△DBE=△DBF}}　…②',
          'AB∥DC より、△DBF と △DAF は、底辺 {{DF}} が共通で、高さが等しいので、{{△DBF=△DAF}}　…③','①、②、③より、△ABE=△ADF'],
      chk:['col:BEC','col:CFD','EF∥BD','△ABE=△DBE','△DBE=△DBF','△DBF=△DAF','△ABE=△ADF'] }
  ] }
];
