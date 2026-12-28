/*
  台形の2等分（左の脚の中点Mと、右の脚の点Nを結ぶ線）の問題データと図。
  解説ページ handouts/daikei_nitoubun.html と印刷プリント print/print_math_js3_daikei_nitoubun.html の両方が読む。

  数字は PROBS だけに書く。比・長さ・途中式・図の座標はすべて PROBS から計算する。
    a=上底AD  b=下底BC  cd=右の脚CD（長さを聞く問題だけ）  ax=Aのx座標（Bが原点）  h=高さ（cd があるときは cd から計算）
  考え方: MN は △ABN を2等分する（AM=BM）→ 残りの △AND と △BCN も等しい → 底辺の比と高さの比が逆
          → DN:NC=BC:AD（上底と下底が入れかわる）。図は台形の中に線を足すだけで、外には何も作らない。
*/
(function(){
"use strict";
var PROBS=[
  {a:4,  b:6,  ax:1.3,  h:3.8},
  {a:5,  b:8,  ax:4,    h:4.6},
  {a:10, b:6,  ax:-1.8, h:6},
  {a:6,  b:15, ax:5,    cd:7},
  {a:4,  b:7,  ax:1.6,  cd:5, mark:true}
];
function gcd(x,y){ return y?gcd(y,x%y):x; }
function fr(n,d){ return '<span class="fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
function nw(s){ return '<span style="white-space:nowrap">'+s+'</span>'; }

function calc(p){
  var g=gcd(p.a,p.b), o={rd:p.b/g,rc:p.a/g,reduced:g>1};
  o.ratio=o.rd+'：'+o.rc;
  if(p.cd){
    var n=p.cd*o.rd, d=o.rd+o.rc, k=gcd(n,d);
    o.nd=[n/k,d/k];
    o.ndH=o.nd[1]===1?String(o.nd[0]):fr(o.nd[0],o.nd[1]);
  }
  o.ansH=p.cd?'ND ＝ '+o.ndH+' cm':'DN：NC ＝ '+o.ratio;
  return o;
}
function given(p){ return nw('AD＝'+p.a+'cm')+'、'+nw('BC＝'+p.b+'cm')+(p.cd?'、'+nw('CD＝'+p.cd+'cm'):''); }
function question(p){
  return '図の台形 ABCD は AD∥BC で、'+given(p)+'、点 M は辺 AB の中点である。'
    +'辺 CD 上に点 N をとり、<b>四角形 AMND と四角形 MBCN の面積が等しく</b>なるようにする。';
}
function ask(p){
  if(p.mark) return 'ND ＝ '+fr('<i class="bx">カ</i><i class="bx">キ</i>','<i class="bx">ク</i><i class="bx">ケ</i>')+' cm である。カ〜ケにあてはまる数字を答えなさい。';
  return p.cd?'ND の長さを求めなさい。':'DN：NC を最も簡単な整数の比で表しなさい。';
}

/* 解説の1行ずつ。x=式, t=理由, v=図の状態（STATES の名前） */
function steps(p){
  var o=calc(p), r=[], ba=p.b+'：'+p.a+(o.reduced?' ＝ '+o.ratio:'');
  r.push({v:'split',x:'A と N、B と N を結ぶ。',t:'台形が、三角形 ABN と、残りの<b class="ka">ア</b>（△AND）・<b class="ki">イ</b>（△BCN）に分かれる。'});
  r.push({v:'abn',x:'△AMN ＝ △BMN',t:'AM＝BM で、頂点 N が共通（高さが同じ）だから、MN は三角形 ABN の面積を2等分する。'});
  r.push({v:'rest',x:'残りも等しい：<b class="ka">△AND</b> ＝ <b class="ki">△BCN</b>',t:'四角形 AMND と四角形 MBCN は同じ面積（○＋●）。同じ○をひくから、残りの●どうしも等しい。'});
  r.push({v:'height',x:'高さの比 ＝ '+ba,t:'底辺は AD＝'+p.a+'、BC＝'+p.b+'。面積が等しいので '+nw(p.a+'×（アの高さ）')+' ＝ '+nw(p.b+'×（イの高さ）')+'。高さの比は、底辺の比 '+p.a+'：'+p.b+' の逆になる。'});
  r.push({v:'side',x:'DN：NC ＝ '+o.ratio,t:'AD∥BC だから、DN：NC は2つの高さの比と等しい。'});
  if(p.cd) r.push({v:'len',x:'ND ＝ '+p.cd+' × '+fr(o.rd,o.rd+o.rc)+' ＝ '+o.ndH+'（cm）',t:'CD＝'+p.cd+'cm を '+o.ratio+' に分けた、D に近いほう。'});
  r.push({v:'sum',sum:true,x:'DN：NC ＝ BC：AD',t:'上底と下底が<b>入れかわった比</b>になる。'});
  return r;
}

/* ===== 図 ===== */
var C_A='#2C5F8A', C_B='#3E8E5A', C_R='#C73E2E', INK='#33312B', GRAY='#8B877C';
var F_A='#BFD7EA', F_B='#C6E3CE', F_N='#FBF0C9';
// 状態ごとに見せる部品（台形・点の名前・底辺の長さ・M の印はいつも出ている）
var STATES={
  q:     'mn',
  split: 'fN fA fB an bn mn tA tB',
  abn:   'fN fA fB an bn mnS tA tB maru',
  rest:  'fN fA fB an bn mnS maru kuro',
  height:'fN fA fB an bn mnS maru kuro ht hn',
  side:  'fN fA fB an bn mnS maru kuro rat',
  len:   'fN fA fB an bn mnS maru kuro rat dn',
  sum:   'hU hL mnS rat same'
};
var W=440, L=34, R=66, T=34, B=36, FS=19;

function geo(p){
  var dx=p.ax+p.a-p.b, h=p.cd?Math.sqrt(p.cd*p.cd-dx*dx):p.h, t=p.b/(p.a+p.b);
  var x0=Math.min(0,p.ax), x1=Math.max(p.b,p.ax+p.a), k=Math.min((W-L-R)/(x1-x0),190/h), ox=L-x0*k;
  function P(x,y){ return [ox+x*k,T+(h-y)*k]; }
  var g={A:P(p.ax,h),B:P(0,0),C:P(p.b,0),D:P(p.ax+p.a,h),H:T+h*k+B,k:k,w:L+(x1-x0)*k+(p.cd?R:L)};
  g.M=mid(g.A,g.B);
  g.N=[g.D[0]+(g.C[0]-g.D[0])*t,g.D[1]+(g.C[1]-g.D[1])*t];
  return g;
}
function mid(p,q){ return [(p[0]+q[0])/2,(p[1]+q[1])/2]; }
function cen(){ var x=0,y=0,n=arguments.length,i; for(i=0;i<n;i++){ x+=arguments[i][0]; y+=arguments[i][1]; } return [x/n,y/n]; }
function f(n){ return Math.round(n*100)/100; }
function poly(a,fill,extra){ return '<polygon points="'+a.map(function(p){ return f(p[0])+','+f(p[1]); }).join(' ')+'" fill="'+fill+'" '+(extra||'')+'/>'; }
function line(p,q,c,w,extra){ return '<line x1="'+f(p[0])+'" y1="'+f(p[1])+'" x2="'+f(q[0])+'" y2="'+f(q[1])+'" stroke="'+(c||INK)+'" stroke-width="'+(w||2)+'" stroke-linecap="round" '+(extra||'')+'/>'; }
function text(p,s,c){ return '<text x="'+f(p[0])+'" y="'+f(p[1])+'" fill="'+(c||INK)+'" font-size="'+FS+'" text-anchor="middle" font-weight="bold" dominant-baseline="central" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">'+s+'</text>'; }
function par(p,q,d){ // 線分 pq を、進む向きの左がわ（画面で見て）へ d ずらす
  var dx=q[0]-p[0], dy=q[1]-p[1], l=Math.sqrt(dx*dx+dy*dy), v=[dy/l*d,-dx/l*d]; return [[p[0]+v[0],p[1]+v[1]],[q[0]+v[0],q[1]+v[1]]];
}
function off(p,q,d){ var s=par(p,q,d); return mid(s[0],s[1]); }
function num(p,s,c){ return '<circle cx="'+f(p[0])+'" cy="'+f(p[1])+'" r="13" fill="#fff" stroke="'+c+'" stroke-width="2"/><text x="'+f(p[0])+'" y="'+f(p[1]+.5)+'" fill="'+c+'" font-size="16" font-weight="bold" text-anchor="middle" dominant-baseline="central">'+s+'</text>'; }
function dot(p,fill){ return '<circle cx="'+f(p[0])+'" cy="'+f(p[1])+'" r="7" fill="'+fill+'" stroke="'+INK+'" stroke-width="2"/>'; }
function tick(p,q){ // 等しい長さの印
  var m=mid(p,q), s=par(p,q,6), e=par(p,q,-6); return line(mid(s[0],s[1]),mid(e[0],e[1]),INK,1.8);
}
function height(N,F,end){ // N から底辺（右はし end）への垂線。足が底辺の外に出るときは底辺を点線でのばす
  var v=F[1]>N[1]?-7:7;
  return (F[0]>end[0]?line(end,F,GRAY,1.6,'stroke-dasharray="4 4"'):'')+line(N,F,C_R,2,'stroke-dasharray="5 4"')
    +'<path d="M'+f(F[0]-7)+' '+f(F[1])+'v'+v+'h7" fill="none" stroke="'+C_R+'" stroke-width="1.4"/>';
}

/* 図の SVG。部品を全部入れておき、apply() が状態に合わせて見せる・かくす。crop=true は幅を台形に合わせる（印刷用） */
function svg(p,crop){
  var g=geo(p), o=calc(p), A=g.A,B_=g.B,C=g.C,D=g.D,M=g.M,N=g.N, h='';
  var HA=[N[0],A[1]], HB=[N[0],B_[1]];
  function lay(name,s){ h+='<g data-l="'+name+'">'+s+'</g>'; }
  lay('fN',poly([A,B_,N],F_N)); lay('fA',poly([A,N,D],F_A)); lay('fB',poly([B_,C,N],F_B));
  lay('hU',poly([A,M,N,D],'#F8D9D3')); lay('hL',poly([M,B_,C,N],F_N));
  lay('an',line(A,N)); lay('bn',line(B_,N));
  lay('mn',line(M,N,INK,2,'stroke-dasharray="6 5"')); lay('mnS',line(M,N,C_R,3));
  lay('ht',height(N,HA,D)+height(N,HB,C)+line(A,D,C_A,5)+line(B_,C,C_B,5));
  // いつも出ている部品
  h+=poly([A,B_,C,D],'none','stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"');
  h+=tick(A,M)+tick(M,B_);
  h+=text([A[0]-6,A[1]-17],'A')+text([D[0]+6,D[1]-17],'D')+text([B_[0]-4,B_[1]+18],'B')+text([C[0]+6,C[1]+18],'C')+text([M[0]-18,M[1]-6],'M');
  h+=text([(A[0]+D[0])/2,A[1]-17],p.a,C_A)+text([(B_[0]+C[0])/2,B_[1]+19],p.b,C_B);
  if(p.cd){ var q=par(D,C,46), e1=par(D,C,40), e2=par(D,C,52); // CD の長さは寸法線で
    h+=line(q[0],q[1],GRAY,1.4)+line(e1[0],e2[0],GRAY,1.2)+line(e1[1],e2[1],GRAY,1.2)+text(off(D,C,46),p.cd); }
  lay('rat',num(off(D,N,20),o.rd,C_R)+num(off(N,C,20),o.rc,C_R));
  lay('dn',line(D,N,C_R,5));
  h+='<circle cx="'+f(M[0])+'" cy="'+f(M[1])+'" r="4" fill="'+INK+'"/><circle cx="'+f(N[0])+'" cy="'+f(N[1])+'" r="4" fill="'+INK+'"/>'+text(par(D,N,17)[1],'N');
  lay('tA',text(cen(A,N,D),'ア',C_A)); lay('tB',text(cen(B_,C,N),'イ',C_B));
  lay('maru',dot(cen(A,M,N),'#fff')+dot(cen(B_,M,N),'#fff'));
  lay('kuro',dot(cen(A,N,D),INK)+dot(cen(B_,C,N),INK));
  lay('hn',num([N[0]-20,(N[1]+HA[1])/2],o.rd,C_R)+num([N[0]-20,(N[1]+HB[1])/2],o.rc,C_R));
  lay('same',text(cen(A,M,N,D),'半分',C_R)+text(cen(M,B_,C,N),'半分','#8A6D0F'));
  var vb=crop?[0,0,g.w,g.H]:[(g.w-W)/2,0,W,g.H];
  return '<svg viewBox="'+vb.map(f).join(' ')+'" role="img" aria-label="台形ABCDの図" font-family="\'BIZ UDPGothic\',\'Hiragino Kaku Gothic ProN\',\'Yu Gothic\',sans-serif">'+h+'</svg>';
}
function apply(el,state){
  var on=' '+STATES[state]+' ';
  [].forEach.call(el.querySelectorAll('[data-l]'),function(e){ e.style.opacity=on.indexOf(' '+e.getAttribute('data-l')+' ')>=0?1:0; });
}
window.DN={PROBS:PROBS,calc:calc,question:question,given:given,ask:ask,steps:steps,svg:svg,apply:apply,geo:geo,fr:fr};
})();
