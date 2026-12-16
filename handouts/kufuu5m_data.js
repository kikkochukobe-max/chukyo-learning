/* 計算の工夫deタイムアタック 練習テキストの「問題データ・途中式・図」
   読むのは2つ:
     ・print_math_es5_keisan_kufuu_text.html（印刷テキスト。print/ フォルダ）→ <script src="../handouts/kufuu5m_data.js">
     ・handouts/kufuu5m.html（QR コードから開くアニメーション解説ページ）
   問題を直すと、印刷テキスト・巻末解答・解説ページの全部が変わる。

   ■ 章（CH）と 7しゅるいのくふう（k）。しゅるいは学習ツール math_es5_keisan_kufuu.html と同じ
     tashizan 切りのいい数をつくる / p25 25×4・125×8をつくる / kakewaru かけて・わって整数に /
     chousei 小数点をうごかす / yakubun わり算は約分で / hiku 100−□で分配 / tasu 10＋□で分配
   ■ 問題は式の文字だけで持つ（'36×25'）。途中式・図は KF.solve(k, 式) が式の数から組み立てる
     ＝ 解説を1問ずつ手で書いていない。数を変えれば解説も変わる。
     そのかわり、solve が想定していない形の式を入れると解説が組めない（KF.check がエラーを返す）。
     tests/kufuu-text.spec.js が全問について
       ・どの途中式も「＝」の左右が同じ値（式は分数の計算で照合）
       ・主の行（m）は問題の答えと同じ値
       ・図がどの段階でも描ける
     を確かめる。⚠ 問題を足し・直したらテストを流すこと。
   ■ 途中式の書き方: {g|…} 緑・{b|…} 青・{o|…} 橙・{r|…} 朱・{a|…} 答え（朱の太字）。
     行の種類 m=主の行（問題の式と同じ値）/ s=わきの計算（その行の中で同じ値）/ n=ことばだけ（照合しない）
     ph は図の段階（解説ページで「次へ」を押すと、その行の段階まで図が進む）
   ⚠ 印刷テキストの QR は「?1A」（第1章 練習A）「?1M」（第1章 お手本）「?T2」（まとめ2回目）の形で焼きこまれる。
     章・練習の記号を変えないこと（問題の中身・数は変えてよい。番号がずれると QR の先の問題がずれるので、足すなら末尾に）。
   ⚠ 図の色・線は SVG の属性で書く（印刷では CSS が当たらない）。アニメーションはページ側の CSS（kf-a / kf-l / kf-m）。
*/
var KF=(function(){
"use strict";

/* ===================== 章と問題 ===================== */
var CH=[
{no:1,k:'tashizan',title:'切りのいい数をつくる',sub:'たすと 10・100・1 などになる2つを、先にたす',
 app:'切りのいい数を つくる',
 point:[
  ['たし算のきまり','たし算は、たすじゅんばんをかえても答えは同じ。だから、好きな組から先にたしてよい。'],
  ['組の見つけ方','<b>一の位どうしで 10</b> になる2つをさがす（37 と 63 → 7＋3＝10）。十の位もそろえば 100 になる。'],
  ['小数のとき','<b>いちばん下の位どうしで 10</b> になる2つをさがす（2.7 と 7.3 → 10、0.25 と 0.75 → 1）。']],
 model:'37+48+63+52',
 chui:'組にした2つに線をひいてからたそう。たし忘れ・2回たすのをふせげる。組にならない数は、最後にたす。',
 sets:[
  {id:'A',name:'3つ・4つの数',probs:['38+45+62','27+56+73','64+19+81','37+58+63+42','26+59+74+41','15+68+85+32','43+29+57+21','18+46+82+34']},
  {id:'B',name:'5つ・6つの数、3けたの数',probs:['125+67+75+33','236+58+64+42','14+36+77+23','28+47+72+53+35','155+38+45+62+17+83','342+89+58+11','91+26+9+74+150','63+24+37+26+48']},
  {id:'C',name:'小数のたし算',probs:['2.7+4.6+7.3','3.8+5.4+6.2+4.6','1.5+3.7+8.5+6.3+2.4','0.25+0.6+0.75','4.9+2.3+5.1+7.7+3.6','0.36+1.8+0.64+8.2','6.4+0.17+3.6+0.83+2.5','12.5+3.3+7.5+6.7']}]},

{no:2,k:'p25',title:'25×4・125×8 をつくる',sub:'25×4＝100、125×8＝1000 を使って、かけ算をかんたんにする',
 app:'25×4 を つくる',
 point:[
  ['おぼえよう','<b>25 × 4 ＝ 100</b>　　<b>125 × 8 ＝ 1000</b>　　50 × 2 ＝ 100'],
  ['かけ算のきまり','かけ算は、かけるじゅんばんをかえても、どこから先にかけても答えは同じ。'],
  ['数をわける','36 × 25 なら、36 を <b>9 × 4</b> にわける。4 と 25 で 100 ができる。']],
 model:'36×25',
 chui:'36 を 9 × 4 にわけたら、<b>のこった 9 をかけ忘れない</b>こと。「36 × 25 ＝ 100」ではない。',
 sets:[
  {id:'A',name:'じゅんばんをかえる（3つの数）',probs:['4×17×25','25×38×4','8×23×125','125×9×8','4×56×25','25×7×4','2×43×50','125×61×8']},
  {id:'B',name:'4のだんの数 × 25',probs:['24×25','25×28','44×25','25×52','68×25','25×76','92×25','25×64']},
  {id:'C',name:'8のだんの数 × 125 など',probs:['125×24','56×125','125×72','32×25','25×96','88×125']}]},

{no:3,k:'kakewaru',title:'かけて・わって整数に',sub:'2.5×4＝10、35×2＝70 など、相手をわけて切りのいい数をつくる',
 app:'かけて・わって 整数に',
 point:[
  ['考え方','4.8 × 25 は、4.8 を <b>1.2 × 4</b> にわける → 1.2 × (4 × 25) ＝ 1.2 × 100 ＝ 120'],
  ['なかよしの組','25 と 4（100）・2.5 と 4（10）・75 と 4（300）・125 と 8（1000）・12.5 と 8（100）<br>5のだんの数と 2（15×2＝30、35×2＝70、45×2＝90）'],
  ['小数をわける','整数だと思ってわってから、小数点をつける（48 ＝ 12 × 4 → 4.8 ＝ 1.2 × 4）。']],
 model:'4.8×25',
 chui:'1.2 × 100 は、小数点が右へ2けたうつって 120。「1.2 × 100 ＝ 12」「＝ 1200」としないように、けた数をたしかめよう。',
 sets:[
  {id:'A',name:'25・2.5 となかよし（4をつくる）',probs:['1.6×25','25×3.6','2.8×25','25×5.2','48×2.5','2.5×64','4.4×2.5','2.5×7.6']},
  {id:'B',name:'5のだんの数となかよし（2をつくる）',probs:['14×35','45×18','22×15','35×26','2.4×15','45×1.6','16×35','15×4.2']},
  {id:'C',name:'75・125・0.25 など',probs:['75×12','24×75','1.6×125','12.5×56','0.25×36','7.5×28']}]},

{no:4,k:'chousei',title:'小数点をうごかす',sub:'一方を 10倍・100倍したら、もう一方を 10・100 でわる',
 app:'小数点を うごかす',
 point:[
  ['かけ算のきまり','一方を 100倍して、もう一方を 100 でわっても、<b>答えは同じ</b>。（3 × 4 ＝ 12、30 × 0.4 ＝ 12）'],
  ['うごかし方','0.05 を 100倍 → 5（小数点が右へ2けた）。1800 を 100 でわる → 18（おわりの 0 を2こ消す）。'],
  ['何倍する？','小数点より下のけたが 1つなら 10倍、2つなら 100倍、3つなら 1000倍。']],
 model:'1800×0.05',
 chui:'両方を 100倍してはいけない（答えが 10000倍になってしまう）。<b>かける方とわる方を1つずつ</b>。',
 sets:[
  {id:'A',name:'× 0.□・× 0.0□',probs:['1400×0.05','0.03×2400','360×0.4','0.6×1500','4200×0.02','0.7×260','2700×0.08','0.09×3500']},
  {id:'B',name:'× 0.□□',probs:['300×0.12','0.15×400','4000×0.12','0.25×800','700×0.34','0.18×5000','600×0.45','0.32×9000']},
  {id:'C',name:'いろいろな小数',probs:['1.8×50','30×2.7','0.48×500','6.4×20','0.014×5000','80×3.5']}]},

{no:5,k:'yakubun',title:'わり算は約分で',sub:'わられる数とわる数を、同じ数でわっても・かけても答えは同じ',
 app:'わり算は 約分で',
 point:[
  ['わり算のきまり','わられる数とわる数に、<b>同じ数をかけても、同じ数でわっても</b>答えは同じ。（6 ÷ 2 ＝ 3、60 ÷ 20 ＝ 3）'],
  ['0 を消す','540 ÷ 270 → 54 ÷ 27。おわりの 0 を、<b>両方から同じ数ずつ</b>消す。'],
  ['約分する','63 ÷ 18 → 両方を 9 でわって 7 ÷ 2 ＝ 3.5。分数の約分と同じ考え方。'],
  ['わる数が小数','770 ÷ 1.1 → 両方を 10倍して 7700 ÷ 11 ＝ 700。']],
 model:'630÷180',
 chui:'4800 ÷ 120 を 48 ÷ 12 にするのはまちがい（4800 は 0 を2こ、120 は1こしか消せない）。正しくは 480 ÷ 12 ＝ 40。',
 sets:[
  {id:'A',name:'0 を消す（答えが整数）',probs:['540÷270','4800÷120','3600÷400','720÷180','9100÷130','2800÷700','16000÷320','4500÷150']},
  {id:'B',name:'約分する（答えが小数）',probs:['450÷180','210÷150','900÷240','1300÷200','840÷240','2700÷600','350÷140','660÷240']},
  {id:'C',name:'わる数が小数',probs:['770÷1.1','480÷1.2','390÷1.3','520÷0.65','63÷0.9','750÷0.25','960÷2.4','3.6÷0.45']}]},

{no:6,k:'hiku',title:'100−□ で分配',sub:'95 ＝ 100 − 5、102 ＝ 100 ＋ 2 と考えてかける',
 app:'100−□ で 分配',
 point:[
  ['分配のきまり','65 × (100 − 5) ＝ 65 × 100 − 65 × 5。かっこの中の<b>それぞれに</b>かけて、あとでひく（たす）。'],
  ['図で見ると','たて 65・横 95 の長方形は、横 100 の長方形から、横 5 の細い長方形をとりのぞいたもの。'],
  ['使える数','99・98・97…（100 より少し小さい）、101・102…（100 より少し大きい）。999・1001 も同じ。']],
 model:'65×95',
 chui:'65 × 100 だけで終わりにしない。<b>65 × 5 をひく</b>のを忘れずに（101 なら 65 × 1 をたす）。',
 sets:[
  {id:'A',name:'× 99・98・97…',probs:['36×99','98×24','47×97','95×58','63×96','99×85','28×98','97×74']},
  {id:'B',name:'× 101・102… と 999・1001',probs:['34×101','102×45','57×103','104×26','999×7','18×1001','105×64','23×998']},
  {id:'C',name:'小数を整数にしてから',probs:['6500×0.95','9.9×350','0.98×4300','720×10.1','1.02×5600','9.7×260']}]},

{no:7,k:'tasu',title:'10＋□ で分配',sub:'12 ＝ 10 ＋ 2 と考えてかける。小数は小数点をとって計算し、あとでもどす',
 app:'10＋□ で 分配',
 point:[
  ['分配のきまり','65 × 12 ＝ 65 × (10 ＋ 2) ＝ 65 × 10 ＋ 65 × 2 ＝ 650 ＋ 130 ＝ 780'],
  ['小数のとき','6.5 × 1.2 は、小数点をとって 65 × 12 ＝ 780。小数点より下のけたは 1 ＋ 1 ＝ <b>2けた</b>なので 7.80 → 7.8'],
  ['どっちをわける？','11〜19 の数を (10 ＋ □) にわける。']],
 model:'6.5×1.2',
 chui:'もどすけた数は、<b>かけられる数とかける数の、小数点より下のけた数をたした数</b>。7.80 のおわりの 0 は消して 7.8。',
 sets:[
  {id:'A',name:'整数 × 11〜19',probs:['34×12','13×56','47×11','15×28','62×14','17×35','86×13','19×24']},
  {id:'B',name:'小数点を1けたもどす',probs:['45×1.2','1.3×27','3.8×15','74×1.1','1.4×36','5.2×13','9.5×12','1.7×42']},
  {id:'C',name:'小数点を2けたもどす',probs:['3.5×1.2','1.3×4.7','8.3×1.4','1.1×5.9','2.9×1.5','1.6×7.5']}]}
];

/* まとめのタイムアタック：7しゅるい × 2問 ＝ 14問（学習ツールのタイムアタックと同じ組み方。同じしゅるいはとなりにしない） */
var MATOME={no:'T',title:'まとめのタイムアタック',sub:'7しゅるいのくふうが2問ずつ（14問）。どのくふうを使うか、自分で見つけよう',
 sets:[
  {id:'1',name:'1回目',probs:[['p25','52×25'],['tashizan','46+77+54+23'],['chousei','2300×0.04'],['yakubun','560÷140'],['kakewaru','3.2×25'],['hiku','54×97'],['tasu','7.5×1.4'],
                       ['p25','8×27×125'],['yakubun','840÷1.2'],['kakewaru','18×35'],['tashizan','3.4+8.1+6.6+1.9+4.2'],['tasu','46×13'],['chousei','500×0.16'],['hiku','8100×0.99']]},
  {id:'2',name:'2回目',probs:[['tashizan','135+82+65+18'],['p25','25×84'],['chousei','0.07×3600'],['hiku','102×39'],['yakubun','390÷260'],['kakewaru','6.8×25'],['tasu','1.8×23'],
                       ['yakubun','750÷150'],['p25','4×69×25'],['chousei','0.13×700'],['kakewaru','45×14'],['hiku','96×45'],['tashizan','29+58+71+42'],['tasu','5.4×1.1']]},
  {id:'3',name:'3回目',probs:[['p25','125×48'],['tashizan','0.45+3.8+0.55+6.2'],['hiku','99×73'],['kakewaru','2.5×8.4'],['yakubun','6300÷900'],['chousei','4500×0.06'],['tasu','71×1.3'],
                       ['kakewaru','22×35'],['yakubun','840÷0.35'],['p25','25×13×4'],['hiku','0.97×5300'],['tasu','3.6×1.5'],['chousei','0.24×3000'],['tashizan','68+37+32+163']]}]};

var KIND={tashizan:'切りのいい数をつくる',p25:'25×4・125×8 をつくる',kakewaru:'かけて・わって整数に',chousei:'小数点をうごかす',
          yakubun:'わり算は約分で',hiku:'100−□ で分配',tasu:'10＋□ で分配'};
var KIND_CH={}; CH.forEach(function(C){ KIND_CH[C.k]=C.no; });

/* 問題の一覧（キー: 1M＝第1章お手本／1A＝第1章練習A／T1＝まとめ1回目） */
function entries(){
  var L=[];
  CH.forEach(function(C){
    L.push({key:C.no+'M',C:C,kind:'M',title:'お手本',probs:[{k:C.k,e:C.model}]});
    C.sets.forEach(function(S){ L.push({key:C.no+S.id,C:C,S:S,kind:'S',title:'練習'+S.id,probs:S.probs.map(function(e){return {k:C.k,e:e};})}); });
  });
  MATOME.sets.forEach(function(S){ L.push({key:'T'+S.id,C:MATOME,S:S,kind:'T',title:S.name,probs:S.probs.map(function(p){return {k:p[0],e:p[1]};})}); });
  return L;
}

/* ===================== 数のあつかい（整数＋小数点の位置で持つ） ===================== */
function p10(k){ var r=1; for(var i=0;i<k;i++) r*=10; return r; }
function num(s){ s=String(s); var i=s.indexOf('.'); return i<0?{n:parseInt(s,10),p:0}:{n:parseInt(s.replace('.',''),10),p:s.length-i-1}; }
function fmt(n,p){ var s=String(Math.round(n)); if(!p) return s; while(s.length<=p) s='0'+s;
  var ip=s.slice(0,s.length-p), fp=s.slice(s.length-p).replace(/0+$/,''); return fp?ip+'.'+fp:ip; }
function norm(o){ var n=o.n,p=o.p; while(p>0&&n%10===0){ n/=10; p--; } return {n:n,p:p}; }
function str(o){ return fmt(o.n,o.p); }
function tz(n){ var c=0; if(!n) return 0; while(n%10===0){ n/=10; c++; } return c; }
function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
function isPow10(o){ o=norm(o); return o.p===0&&/^10+$/.test(String(o.n)); }
function disp(e){ return String(e).replace(/[×÷+]/g,function(m){ return ' '+(m==='+'?'＋':m)+' '; }); }

/* 式の値（分数で計算する。× ÷ ＋ − とかっこ。小数の誤差を出さない） */
function evalExpr(s){
  var tk=String(s).replace(/\{[a-z]\|/g,'').replace(/\}/g,'').match(/\d+(?:\.\d+)?|[×÷＋+−\-()（）]/g)||[], i=0;
  function R(n,d){ var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function prim(){ var t=tk[i++];
    if(t==='('||t==='（'){ var v=expr(); i++; return v; }
    if(t==null||!/^\d/.test(t)) throw new Error('式が読めない: '+s);
    var o=num(t); return R(o.n,p10(o.p)); }
  function term(){ var v=prim(); while(tk[i]==='×'||tk[i]==='÷'){ var op=tk[i++], w=prim(); v=op==='×'?R(v.n*w.n,v.d*w.d):R(v.n*w.d,v.d*w.n); } return v; }
  function expr(){ var v=term(); while(tk[i]==='＋'||tk[i]==='+'||tk[i]==='−'||tk[i]==='-'){ var op=tk[i++], w=term(); v=(op==='＋'||op==='+')?R(v.n*w.d+w.n*v.d,v.d*w.d):R(v.n*w.d-w.n*v.d,v.d*w.d); } return v; }
  var v=expr(); if(i!==tk.length) throw new Error('式が読めない: '+s);
  return v;
}
function toDec(r){ for(var k=0;k<=12;k++){ var m=p10(k); if((r.n*m)%r.d===0) return fmt(r.n*m/r.d,k); } return 'NaN'; }
function valueOf(s){ return toDec(evalExpr(s)); }

/* ===================== 途中式の部品 ===================== */
function st(x,t,ph,m){ return {x:x,t:t||'',ph:ph,m:m}; }
function tok(s,c,cut){ var o={s:String(s)}; if(c) o.c=c; if(cut) o.cut=cut; return o; }
function op(s){ return {s:s,op:true}; }
/* 「整数 × 1けた」などのひとこと：0 のついた数は 0 をはずしてかけ、あとで 0 をつける */
function prodNote(a,b){
  var A=norm(num(a)), B=norm(num(b));
  if(A.p||B.p) return '';
  var za=tz(A.n), zb=tz(B.n), a0=A.n/p10(za), b0=B.n/p10(zb), z=za+zb;
  if(!z) return '';
  return a0+' × '+b0+' ＝ '+(a0*b0)+'。'+p10(z)+'倍して '+(A.n*B.n);
}

/* ---------- 切りのいい数をつくる（たし算） ---------- */
function solveTashizan(T,e,ans){
  var N=T.map(num), P=0; N.forEach(function(o){ if(o.p>P) P=o.p; });
  var v=N.map(function(o){ return o.n*p10(P-o.p); });
  function sc(s){ var z=tz(s); return (P>0?z>=P:z>=1)?z:-1; }
  function best(idx){
    if(idx.length<2) return {s:0,pr:[]};
    var i=idx[0], rest=idx.slice(1), b=best(rest);
    for(var q=0;q<rest.length;q++){
      var j=rest[q], c=sc(v[i]+v[j]); if(c<0) continue;
      var r=best(rest.slice(0,q).concat(rest.slice(q+1)));
      if(r.s+c>b.s) b={s:r.s+c,pr:[[i,j]].concat(r.pr)};
    }
    return b;
  }
  var all=T.map(function(x,i){return i;}), pr=best(all).pr.sort(function(a,b){return a[0]-b[0];});
  var used={}; pr.forEach(function(p){ used[p[0]]=used[p[1]]=1; });
  var singles=all.filter(function(i){ return !used[i]; });
  var COLS=['b','r','g'], np=pr.length, steps=[], sums=[];
  pr.forEach(function(p,k){
    var c=COLS[k%3], s=fmt(v[p[0]]+v[p[1]],P), q=Math.max(N[p[0]].p,N[p[1]].p);
    var d1=(N[p[0]].n*p10(q-N[p[0]].p))%10, d2=(N[p[1]].n*p10(q-N[p[1]].p))%10;
    var place=q===0?'一の位':q===1?'小数第一位':'小数第二位';
    var note=(d1+d2===10?place+'が '+d1+' と '+d2+' → たすと 10。':'')+'2つで '+s+' になる組';
    sums.push({s:s,c:c});
    steps.push(st('{'+c+'|'+T[p[0]]+' ＋ '+T[p[1]]+'} ＝ {'+c+'|'+s+'}',note,k+1,'s'));
  });
  var grp=pr.map(function(p,k){ return '({'+COLS[k%3]+'|'+T[p[0]]+' ＋ '+T[p[1]]+'})'; }).concat(singles.map(function(i){return T[i];}));
  steps.push(st(disp(e)+' ＝ '+grp.join(' ＋ '),'たし算は、たすじゅんばんをかえても答えは同じ。組ごとにまとめる',np,'m'));
  steps.push(st('＝ '+sums.map(function(s){return '{'+s.c+'|'+s.s+'}';}).concat(singles.map(function(i){return T[i];})).join(' ＋ '),
    singles.length?'組にならなかった '+singles.map(function(i){return T[i];}).join('・')+' は、最後にたす':'',np,'m'));
  steps.push(st('＝ {a|'+ans+'}','',np+1,'m'));
  var uniq=[]; sums.forEach(function(s){ if(uniq.indexOf(s.s)<0) uniq.push(s.s); });
  return {tip:'たすと '+uniq.join('・')+' になる2つを見つけて、先にたそう',steps:steps,
    fig:[{type:'cards',from:0,terms:T,pairs:pr.map(function(p,k){return [p[0],p[1],sums[k].s,sums[k].c];}),singles:singles,total:ans}]};
}

/* ---------- 25×4・125×8 をつくる／かけて・わって整数に（数をわけて、切りのいい数をつくる） ---------- */
function partnerK(o){ var c=norm(o).n; while(c%10===0) c/=10;
  if(c===125||c===375||c===625||c===875) return 8; if(c===25||c===75) return 4; if(c%10===5) return 2; return 0; }
function finNote(a,B){ // a × B（B は 100・1000・30・70…）のひとこと
  var Bo=norm(num(B)), A=num(a), z=tz(Bo.n), c=Bo.n/p10(z);
  if(Bo.p) return '';
  if(c===1){ if(!z) return ''; return A.p?(p10(z)+'倍すると、小数点が右へ '+z+'けたうつる'):(a+' の右に 0 を '+z+'こつける'); }
  return a+' × '+c+' ＝ '+str(norm({n:A.n*c,p:A.p}))+'。それを '+p10(z)+'倍';
}
function solveSplit(T,e,ans){
  var N=T.map(num), i, j;
  if(T.length===3){
    for(i=0;i<3;i++) for(j=i+1;j<3;j++){
      var pr={n:N[i].n*N[j].n,p:N[i].p+N[j].p};
      if(!isPow10(pr)) continue;
      var o=3-i-j, B=str(norm(pr));
      var r0=[tok(T[0],(0===i||0===j)?'g':''),op('×'),tok(T[1],(1===i||1===j)?'g':''),op('×'),tok(T[2],(2===i||2===j)?'g':'')];
      return {tip:T[i]+' × '+T[j]+' ＝ '+B+'。かけるじゅんばんをかえて、先にかけよう',
        steps:[st(disp(e)+' ＝ '+T[o]+' × {g|'+T[i]+' × '+T[j]+'}','かけ算は、かけるじゅんばんをかえても答えは同じ',1,'m'),
               st('＝ '+T[o]+' × {g|'+B+'}',T[i]+' × '+T[j]+' ＝ '+B,2,'m'),
               st('＝ {a|'+ans+'}',finNote(T[o],B),3,'m')],
        fig:[{type:'rows',from:0,res:ans,rows:[{t:r0},
          {t:[tok(T[o]),op('×'),tok(T[i],'g'),op('×'),tok(T[j],'g')],links:[[2*o,0],[2*i,2],[2*j,4]]},
          {t:[tok(T[o]),op('×'),tok(B,'g')],links:[[0,0],[2,2],[4,2]]}]}]};
    }
    return null;
  }
  for(var pi=0;pi<2;pi++){
    var k=partnerK(N[pi]), X=N[1-pi]; if(!k||X.n%k) continue;
    var P=T[pi], Xs=T[1-pi], part=fmt(X.n/k,X.p), B2=str(norm({n:N[pi].n*k,p:N[pi].p}));
    var sn=X.p?(X.n+' ＝ '+(X.n/k)+' × '+k+' だから、'+Xs+' ＝ '+part+' × '+k):(Xs+' は '+k+' のだん（'+k+' × '+part+' ＝ '+Xs+'）');
    var tip=P+' × '+k+' ＝ '+B2+'。'+Xs+' を '+(pi===1?'□ × '+k:k+' × □')+' にわけよう';
    if(pi===1) return {tip:tip,steps:[
        st(Xs+' ＝ {b|'+part+'} × {g|'+k+'}',sn,1,'s'),
        st(disp(e)+' ＝ {b|'+part+'} × {g|'+k+' × '+P+'}',k+' と '+P+' がとなりどうしになる',1,'m'),
        st('＝ {b|'+part+'} × {g|'+B2+'}',k+' × '+P+' ＝ '+B2,2,'m'),
        st('＝ {a|'+ans+'}',finNote(part,B2),3,'m')],
      fig:[{type:'rows',from:0,res:ans,rows:[{t:[tok(Xs),op('×'),tok(P,'g')]},
        {t:[tok(part,'b'),op('×'),tok(k,'g'),op('×'),tok(P,'g')],links:[[0,0],[0,2],[2,4]]},
        {t:[tok(part,'b'),op('×'),tok(B2,'g')],links:[[0,0],[2,2],[4,2]]}]}]};
    return {tip:tip,steps:[
        st(Xs+' ＝ {g|'+k+'} × {b|'+part+'}',sn,1,'s'),
        st(disp(e)+' ＝ {g|'+P+' × '+k+'} × {b|'+part+'}',P+' と '+k+' がとなりどうしになる',1,'m'),
        st('＝ {g|'+B2+'} × {b|'+part+'}',P+' × '+k+' ＝ '+B2,2,'m'),
        st('＝ {a|'+ans+'}',finNote(part,B2),3,'m')],
      fig:[{type:'rows',from:0,res:ans,rows:[{t:[tok(P,'g'),op('×'),tok(Xs)]},
        {t:[tok(P,'g'),op('×'),tok(k,'g'),op('×'),tok(part,'b')],links:[[0,0],[2,2],[2,4]]},
        {t:[tok(B2,'g'),op('×'),tok(part,'b')],links:[[0,0],[2,0],[4,2]]}]}]};
  }
  return null;
}

/* ---------- 小数点をうごかす（一方を 10倍・100倍、もう一方を 10・100 でわる） ---------- */
function solveChousei(T,e,ans){
  var N=T.map(num), pi=N[0].p>0?0:1, xi=1-pi, p=N[pi].p, m=p10(p);
  if(!p||N[xi].p||N[xi].n%m) return null;
  var X2=String(N[xi].n/m), P2=String(N[pi].n), Xs=T[xi], P=T[pi];
  var nt=[]; nt[xi]='{b|'+X2+'}'; nt[pi]='{g|'+P2+'}';
  var r1=[]; r1[2*xi]=tok(X2,'b'); r1[2*pi]=tok(P2,'g'); r1[1]=op('×');
  var r0=[]; r0[2*xi]=tok(Xs,'',p); r0[2*pi]=tok(P); r0[1]=op('×');
  return {tip:P+' を '+m+'倍して整数にする。そのかわり、'+Xs+' を '+m+' でわろう',
    steps:[st(disp(e)+' ＝ '+nt.join(' × '),P+' を '+m+'倍 → '+P2+'、'+Xs+' を '+m+' でわる → '+X2,1,'m'),
           st('＝ {a|'+ans+'}',prodNote(nt[0].replace(/\{.\||\}/g,''),nt[1].replace(/\{.\||\}/g,'')),2,'m')],
    fig:[{type:'rows',from:0,res:ans,rows:[{t:r0},{t:r1,links:[[2*xi,2*xi,'÷'+m],[2*pi,2*pi,'×'+m]]}]}]};
}

/* ---------- わり算は約分で ---------- */
function solveYakubun(T,e,ans){
  var A=num(T[0]), B=num(T[1]), rows=[{t:[tok(T[0]),op('÷'),tok(T[1])]}], ph=0, steps=[], first=true, tips=[], a, b, m;
  function lead(){ if(first){ first=false; return disp(e)+' ＝ '; } return '＝ '; }
  if(B.p>0){
    m=p10(B.p); var A2=norm({n:A.n*m,p:A.p}); if(A2.p) return null;
    a=A2.n; b=B.n; ph++;
    rows.push({t:[tok(a,'b'),op('÷'),tok(b,'b')],links:[[0,0,'×'+m],[2,2,'×'+m]]});
    steps.push(st(lead()+'{b|'+a+' ÷ '+b+'}','わる数 '+T[1]+' を整数にするため、両方を '+m+'倍（両方に同じ数をかけても、答えは同じ）',ph,'m'));
    tips.push('わる数が整数になるように、両方を '+m+'倍しよう');
  }else{
    if(A.p) return null;
    a=A.n; b=B.n; var z=Math.min(tz(a),tz(b));
    if(z>0){
      m=p10(z); rows[0].t[0].cut=z; rows[0].t[2].cut=z; a/=m; b/=m; ph++;
      rows.push({t:[tok(a,'b'),op('÷'),tok(b,'b')],links:[[0,0,'÷'+m],[2,2,'÷'+m]]});
      steps.push(st(lead()+'{b|'+a+' ÷ '+b+'}','おわりの 0 を '+z+'こずつ消す（両方を '+m+' でわる）',ph,'m'));
      tips.push('おわりの 0 を、両方から同じ数ずつ消そう');
    }
  }
  if(a%b===0){
    var q=a/b, c=q/p10(tz(q)), s=0, g=0;
    if(!(b<30||c<=5||b%10===0)){
      [5,4,2,3].some(function(x){ if(b%x===0&&b!==x&&a%(b/x)===0){ s=x; g=b/x; return true; } return false; });
    }
    if(s){
      ph++; rows.push({t:[tok(a/g,'g'),op('÷'),tok(s,'g')],links:[[0,0,'÷'+g],[2,2,'÷'+g]]});
      steps.push(st(lead()+'{g|'+(a/g)+' ÷ '+s+'}',b+' ＝ '+g+' × '+s+'。両方を '+g+' でわる',ph,'m'));
      tips.push('わる数を小さくするため、両方を '+g+' でわろう');
      ph++; steps.push(st(lead()+'{a|'+ans+'}',s+' × '+q+' ＝ '+(a/g),ph,'m'));
    }else{
      ph++; steps.push(st(lead()+'{a|'+ans+'}',b+' × '+q+' ＝ '+a,ph,'m'));
    }
  }else{
    var g2=gcd(a,b);
    if(g2>1){
      ph++; rows.push({t:[tok(a/g2,'g'),op('÷'),tok(b/g2,'g')],links:[[0,0,'÷'+g2],[2,2,'÷'+g2]]});
      steps.push(st(lead()+'{g|'+(a/g2)+' ÷ '+(b/g2)+'}','両方を '+g2+' でわる（約分）',ph,'m'));
      tips.push('両方を同じ数でわって（約分して）小さくしよう');
      a/=g2; b/=g2;
    }
    ph++; steps.push(st(lead()+'{a|'+ans+'}',a+' ÷ '+b+' を、わり切れるまで計算する',ph,'m'));
  }
  if(!tips.length) tips.push('そのままわれる');
  return {tip:tips.join('。つぎに、'),steps:steps,fig:[{type:'rows',from:0,res:ans,rows:rows}]};
}

/* ---------- 100−□ で分配 ---------- */
function solveHiku(T,e,ans){
  var N=T.map(num), ni=-1, base=0, d=0;
  for(var i=0;i<2&&ni<0;i++){
    var core=N[i].n, A=N[1-i];
    [100,1000].forEach(function(bs){ var dd=core-bs; if(ni<0&&dd!==0&&Math.abs(dd)<=9&&!A.p&&A.n%p10(N[i].p)===0){ ni=i; base=bs; d=dd; } });
  }
  if(ni<0) return null;
  var pn=N[ni].p, A2=String(N[1-ni].n/p10(pn)), Nn=String(N[ni].n), Nfirst=ni===0, steps=[], figs=[], a=0, first=true;
  function lead(){ if(first){ first=false; return disp(e)+' ＝ '; } return '＝ '; }
  function ord(x,y){ return Nfirst?y+' × '+x:x+' × '+y; } // x＝相手、y＝100 に近い数
  if(pn>0){
    var m=p10(pn), r0=[], r1=[];
    r0[2*ni]=tok(T[ni]); r0[2*(1-ni)]=tok(T[1-ni],'',pn); r0[1]=op('×');
    r1[2*ni]=tok(Nn,'g'); r1[2*(1-ni)]=tok(A2,'b'); r1[1]=op('×');
    figs.push({type:'rows',from:0,noRes:true,rows:[{t:r0},{t:r1,links:[[2*ni,2*ni,'×'+m],[2*(1-ni),2*(1-ni),'÷'+m]]}]});
    steps.push(st(lead()+ord('{b|'+A2+'}','{g|'+Nn+'}'),T[ni]+' を '+m+'倍 → '+Nn+'、'+T[1-ni]+' を '+m+' でわる → '+A2,1,'m'));
    a=2;
  }
  var sg=d<0?'−':'＋', ad=Math.abs(d), Ab=+A2*base, Ad=+A2*ad;
  var paren='({g|'+base+'} '+sg+' {o|'+ad+'})';
  var l1=Nfirst?'{g|'+base+' × '+A2+'}':'{g|'+A2+' × '+base+'}', l2=Nfirst?'{o|'+ad+' × '+A2+'}':'{o|'+A2+' × '+ad+'}';
  steps.push(st(lead()+ord(A2,paren),Nn+' は '+base+' より '+ad+' '+(d<0?'小さい':'大きい'),a+1,'m'));
  steps.push(st('＝ '+l1+' '+sg+' '+l2,'かっこの中の '+base+' と '+ad+' に、それぞれ '+A2+' をかける',a+2,'m'));
  steps.push(st('＝ {g|'+Ab+'} '+sg+' {o|'+Ad+'}','',a+3,'m'));
  steps.push(st('＝ {a|'+ans+'}','',a+4,'m'));
  figs.push({type:'area',from:a,mode:'hiku',side:A2,n:Nn,base:base,d:d,l1:l1.replace(/\{.\||\}/g,''),l2:l2.replace(/\{.\||\}/g,''),s1:String(Ab),s2:String(Ad),total:ans});
  return {tip:(pn?'まず小数を整数にする（'+ord(A2,Nn)+'）。':'')+Nn+' を ('+base+' '+sg+' '+ad+') と考えよう',steps:steps,fig:figs};
}

/* ---------- 10＋□ で分配 ---------- */
function solveTasu(T,e,ans){
  var N=T.map(num), mi=-1;
  for(var i=0;i<2;i++) if(N[i].n>=11&&N[i].n<=19&&(mi<0||N[i].n<N[mi].n)) mi=i;
  if(mi<0) return null;
  var M=N[mi].n, XY=N[1-mi].n, b=M-10, dk=N[0].p+N[1].p, pr=XY*M, isDec=dk>0, Mfirst=mi===0, steps=[];
  function ord(x,y){ return Mfirst?y+' × '+x:x+' × '+y; }
  var kind=isDec?'s':'m';
  if(isDec) steps.push(st(disp(e)+' → '+ord(XY,M),'小数点をとって、整数のかけ算にする（小数点は、あとでもどす）',0,'n'));
  var paren='({g|10} ＋ {o|'+b+'})';
  var l1=Mfirst?'{g|10 × '+XY+'}':'{g|'+XY+' × 10}', l2=Mfirst?'{o|'+b+' × '+XY+'}':'{o|'+XY+' × '+b+'}';
  steps.push(st((isDec?ord(XY,M):disp(e))+' ＝ '+ord(XY,paren),M+' を 10 と '+b+' にわける',1,kind));
  steps.push(st('＝ '+l1+' ＋ '+l2,'かっこの中の 10 と '+b+' に、それぞれ '+XY+' をかける',2,kind));
  steps.push(st('＝ {g|'+(XY*10)+'} ＋ {o|'+(XY*b)+'}','',3,kind));
  steps.push(st('＝ '+(isDec?'{b|'+pr+'}':'{a|'+pr+'}'),'',4,kind));
  var f={type:'area',from:0,mode:'tasu',side:String(XY),n:String(M),base:10,d:b,l1:l1.replace(/\{.\||\}/g,''),l2:l2.replace(/\{.\||\}/g,''),s1:String(XY*10),s2:String(XY*b),total:String(pr)};
  if(isDec){
    var raw=String(pr); while(raw.length<=dk) raw='0'+raw; raw=raw.slice(0,raw.length-dk)+'.'+raw.slice(raw.length-dk);
    var why='小数点より下のけたは '+(N[0].p&&N[1].p?N[0].p+' ＋ '+N[1].p+' ＝ ':'')+dk+'けた。'+pr+' の小数点を左へ '+dk+'けたうつす'+(raw!==ans?'（'+raw+' → '+ans+'）':'');
    steps.push(st(disp(e)+' ＝ {a|'+ans+'}',why,5,'m'));
    f.dec={pr:String(pr),raw:raw,ans:ans,k:dk};
  }
  return {tip:(isDec?'小数点をとって '+ord(XY,M)+' を計算し、あとで小数点をもどそう。':'')+M+' を (10 ＋ '+b+') と考えよう',steps:steps,fig:[f]};
}

var SOLVERS={tashizan:solveTashizan,p25:solveSplit,kakewaru:solveSplit,chousei:solveChousei,yakubun:solveYakubun,hiku:solveHiku,tasu:solveTasu};
var MEMO={};
/* 1問を解く: {k, e, ex(表示の式), ans, tip, steps:[{x,t,ph,m}], fig:[図の部品], maxPh} */
function solve(k,e){
  var key=k+'|'+e; if(MEMO[key]) return MEMO[key];
  var T=String(e).split(/[×÷+]/), ans=valueOf(e), r=null;
  try{ r=SOLVERS[k]?SOLVERS[k](T,e,ans):null; }catch(err){ r=null; }
  if(!r) r={tip:'',steps:[st(disp(e)+' ＝ {a|'+ans+'}','',0,'m')],fig:[],bad:true};
  r.k=k; r.e=e; r.ex=disp(e); r.ans=ans; r.kind=KIND[k];
  r.maxPh=0; r.steps.forEach(function(s){ if(s.ph>r.maxPh) r.maxPh=s.ph; });
  return (MEMO[key]=r);
}

/* 照合（テストが使う）：途中式の「＝」の左右が同じ値か、主の行が答えと同じ値か、図が描けるか */
function check(r){
  var err=[], cur=null;
  if(r.bad) err.push(r.e+': 解き方が組めない（solve が想定していない形の式）');
  if(!r.tip) err.push(r.e+': 方針（tip）がない');
  var last=-1;
  r.steps.forEach(function(s,i){
    if(s.ph<last) err.push(r.e+' '+(i+1)+'行め: 図の段階が前の行より小さい'); last=s.ph;
    if(s.m==='n') return;
    // 「＝」で区切った式がどれも同じ値か。「＝」で始まる行は、前の行の値のつづき
    var segs=plain(s.x).split('＝').map(function(g){ return g.trim(); });
    if(segs[0]===''&&cur==null) err.push(r.e+' '+(i+1)+'行め: 前の行がないのに「＝」で始まる');
    segs.forEach(function(g,j){
      if(!g) return;
      var v; try{ v=valueOf(g); }catch(ex){ err.push(r.e+' '+(i+1)+'行め: 式が読めない「'+g+'」'); return; }
      if(j===0) cur=v; else if(v!==cur) err.push(r.e+' '+(i+1)+'行め: 「'+g+'」＝'+v+' が '+cur+' とちがう');
    });
    if(s.m==='m'&&cur!==r.ans) err.push(r.e+' '+(i+1)+'行め: 主の行の値 '+cur+' が答え '+r.ans+' とちがう');
  });
  var lastMain=null; r.steps.forEach(function(s){ if(s.m==='m') lastMain=s; });
  if(!lastMain||plain(lastMain.x).replace(/\s/g,'').slice(-r.ans.length-1)!=='＝'+r.ans) err.push(r.e+': 最後の主の行が答えで終わっていない');
  for(var ph=0;ph<=r.maxPh+1;ph++){ try{ figSVG(r.fig,ph,ph-1); }catch(ex){ err.push(r.e+': 図が描けない（段階 '+ph+'）'+ex); } }
  return err;
}

/* ===================== 文字の色づけ ===================== */
function html(s){ return String(s).replace(/\{([bgorak])\|([^{}]*)\}/g,'<span class="kc kc-$1">$2</span>'); }
function plain(s){ return String(s).replace(/\{[a-z]\|([^{}]*)\}/g,'$1'); }

/* ===================== 図（SVG） ===================== */
var COL={b:'#2C5F8A',r:'#C73E2E',g:'#3E8E5A',o:'#D9822B',a:'#C73E2E',k:'#33312B',s:'#8B877C'};
var TINT={b:'#E4EEF7',r:'#FBE4E0',g:'#E1F1E6',o:'#FCEBD9',k:'#FFFFFF'};
var FF=' font-family="Arial,Helvetica,sans-serif"';
var FJ=' font-family="BIZ UDPGothic,Hiragino Kaku Gothic ProN,Yu Gothic,Meiryo,sans-serif"';
function cw(s,fs){ var w=0; s=String(s); for(var i=0;i<s.length;i++){ var c=s.charAt(i); w+=c==='.'?0.278:/[0-9]/.test(c)?0.556:/[×÷+−-]/.test(c)?0.584:1; } return w*fs; }
function f1(v){ return Math.round(v*10)/10; }
/* アニメーション（解説ページの CSS が動かす。印刷では CSS が無いので、そのまま止まった絵） */
function aA(on,d){ return on?' class="kf-a" style="animation-delay:'+d.toFixed(2)+'s"':''; }
function aL(on,d){ return on?' class="kf-l" pathLength="1" style="animation-delay:'+d.toFixed(2)+'s"':''; }
function wrap(W,H,body,lab){ return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+f1(W)+' '+f1(H)+'" width="'+f1(W)+'" height="'+f1(H)+'" role="img" aria-label="'+(lab||'計算のくふうの図')+'">'+body+'</svg>'; }
function arrowHead(x1,y1,x2,y2,c,an,d){
  var dx=x2-x1, dy=y2-y1, L=Math.sqrt(dx*dx+dy*dy)||1, ux=dx/L, uy=dy/L, bx=x2-ux*8, by=y2-uy*8;
  return '<path d="M'+f1(x2)+' '+f1(y2)+'L'+f1(bx-uy*4.5)+' '+f1(by+ux*4.5)+'L'+f1(bx+uy*4.5)+' '+f1(by-ux*4.5)+'Z" fill="'+c+'"'+aA(an,d)+'/>';
}

/* 段の図：数の箱を段ごとに並べ、上の段からの線（わける・まとめる・×100 など）でつなぐ */
function figRows(f,ph,prev){
  var W=360, RH=70, y0=8, BH=34, FS=19, GAP=7, n=f.rows.length, resY=y0+n*RH;
  var H=f.noRes?y0+(n-1)*RH+BH+8:resY+30;
  var lay=f.rows.map(function(r,ri){
    var ws=r.t.map(function(t){ return t.op?16:Math.max(42,cw(t.s,FS)+22); });
    var tot=ws.reduce(function(a,b){return a+b;},0)+GAP*(ws.length-1), x=(W-tot)/2, y=y0+ri*RH;
    return ws.map(function(w){ var o={x:x,w:w,cx:x+w/2,y:y}; x+=w+GAP; return o; });
  });
  var o='';
  for(var ri=0;ri<n&&ri<=ph;ri++){
    var r=f.rows[ri], an=ri>prev, hasL=r.links&&r.links.length;
    (r.links||[]).forEach(function(lk,li){
      var a=lay[ri-1][lk[0]], b=lay[ri][lk[1]], x1=a.cx, y1=a.y+BH+3, x2=b.cx, y2=b.y-3, c=lk[2]?COL.r:COL.s, d=0.05+li*0.12;
      o+='<path d="M'+f1(x1)+' '+f1(y1)+'L'+f1(x2)+' '+f1(y2)+'" fill="none" stroke="'+c+'" stroke-width="2.2"'+aL(an,d)+'/>';
      o+=arrowHead(x1,y1,x2,y2,c,an,d+0.45);
      if(lk[2]){ var mx=(x1+x2)/2, my=(y1+y2)/2, left=mx<W/2;
        o+='<text x="'+f1(mx+(left?-8:8))+'" y="'+f1(my+5)+'" text-anchor="'+(left?'end':'start')+'" font-size="15" font-weight="bold" fill="'+COL.r+'"'+FF+aA(an,d+0.3)+'>'+lk[2]+'</text>'; }
    });
    r.t.forEach(function(t,ti){
      var p=lay[ri][ti], dd=(hasL?0.6:0.05)+ti*0.06;
      if(t.op){ o+='<text x="'+f1(p.cx)+'" y="'+f1(p.y+BH/2+7)+'" text-anchor="middle" font-size="'+FS+'" fill="'+COL.k+'"'+FF+aA(an,dd)+'>'+t.s+'</text>'; return; }
      var c=t.c||'k';
      o+='<g'+aA(an,dd)+'><rect x="'+f1(p.x)+'" y="'+f1(p.y)+'" width="'+f1(p.w)+'" height="'+BH+'" rx="7" fill="'+TINT[c]+'" stroke="'+(c==='k'?COL.s:COL[c])+'" stroke-width="'+(c==='k'?1.4:2.4)+'"/>'
        +'<text x="'+f1(p.cx)+'" y="'+f1(p.y+BH/2+7)+'" text-anchor="middle" font-size="'+FS+'" font-weight="bold" fill="'+COL.k+'"'+FF+'>'+t.s+'</text></g>';
      if(t.cut&&ph>ri){ // おわりの 0 を消す線
        var an2=ri+1>prev, tw=cw(t.s,FS), sx=p.cx-tw/2, s=t.s, from=s.length-t.cut, xx=sx+cw(s.slice(0,from),FS);
        for(var q=from;q<s.length;q++){ var w=cw(s.charAt(q),FS);
          o+='<path d="M'+f1(xx-1)+' '+f1(p.y+BH-7)+'L'+f1(xx+w+1)+' '+f1(p.y+7)+'" stroke="'+COL.r+'" stroke-width="2.6" stroke-linecap="round"'+aL(an2,0.05+(q-from)*0.18)+'/>'; xx+=w; }
      }
    });
  }
  if(!f.noRes&&ph>=n){ o+='<text x="'+W/2+'" y="'+f1(resY+20)+'" text-anchor="middle" font-size="23" font-weight="bold" fill="'+COL.r+'"'+FF+aA(n>prev,0.1)+'>＝ '+f.res+'</text>'; }
  return wrap(W,H,o);
}

/* カードの図（たし算）：組になる2枚が下へおりて、その組の和を出す */
function figCards(f,ph,prev){
  var FS=18, CH=34, T=f.terms, n=T.length, np=f.pairs.length;
  var w=T.map(function(s){ return Math.max(46,cw(s,FS)+22); });
  var topTot=w.reduce(function(a,b){return a+b;},0)+20*(n-1);
  var items=f.pairs.map(function(p){ return {pair:p,w:w[p[0]]+22+w[p[1]]}; }).concat(f.singles.map(function(i){ return {single:i,w:w[i]}; }));
  var botTot=items.reduce(function(a,b){return a+b.w;},0)+26*(items.length-1);
  var W=Math.max(380,topTot+24,botTot+24), yT=10, yB=92, ySum=yB+CH+36, yTot=ySum+42, H=yTot+12;
  var top=[], bot=[], mv=[], col=[], x=(W-topTot)/2, i;
  for(i=0;i<n;i++){ top[i]={x:x,y:yT}; x+=w[i]+20; }
  x=(W-botTot)/2;
  var sumAt=[];
  items.forEach(function(it,k){
    if(it.pair){ var p=it.pair; bot[p[0]]={x:x,y:yB}; bot[p[1]]={x:x+w[p[0]]+22,y:yB}; mv[p[0]]=mv[p[1]]=k+1; col[p[0]]=col[p[1]]=p[3];
      sumAt.push({cx:x+it.w/2,px:x+w[p[0]]+11,ph:k+1,s:p[2],c:p[3]}); }
    else { bot[it.single]={x:x,y:yB}; mv[it.single]=np+1; col[it.single]='k'; }
    x+=it.w+26;
  });
  var o='';
  for(i=0;i<n;i++){
    var moved=ph>=mv[i], P=moved?bot[i]:top[i], anM=moved&&mv[i]>prev, anP=!moved&&prev<0, c=moved?col[i]:'k';
    var inner='<rect x="0" y="0" width="'+f1(w[i])+'" height="'+CH+'" rx="7" fill="'+TINT[c]+'" stroke="'+(c==='k'?COL.s:COL[c])+'" stroke-width="'+(c==='k'?1.4:2.4)+'"/>'
      +'<text x="'+f1(w[i]/2)+'" y="'+(CH/2+7)+'" text-anchor="middle" font-size="'+FS+'" font-weight="bold" fill="'+COL.k+'"'+FF+'>'+T[i]+'</text>';
    var mid=anM?'<g class="kf-m" style="--dx:'+f1(top[i].x-bot[i].x)+'px;--dy:'+f1(top[i].y-bot[i].y)+'px">'+inner+'</g>':inner;
    o+='<g transform="translate('+f1(P.x)+' '+f1(P.y)+')"><g'+aA(anP,0.05+i*0.06)+'>'+mid+'</g></g>';
  }
  if(ph<1){ for(i=0;i<n-1;i++) o+='<text x="'+f1(top[i].x+w[i]+10)+'" y="'+(yT+CH/2+7)+'" text-anchor="middle" font-size="'+FS+'" fill="'+COL.k+'"'+FF+aA(prev<0,0.05)+'>+</text>'; }
  sumAt.forEach(function(s){
    if(ph<s.ph) return; var an=s.ph>prev;
    o+='<text x="'+f1(s.px)+'" y="'+(yB+CH/2+7)+'" text-anchor="middle" font-size="'+FS+'" font-weight="bold" fill="'+COL[s.c]+'"'+FF+aA(an,0.85)+'>+</text>';
    o+='<path d="M'+f1(s.cx)+' '+(yB+CH+4)+'L'+f1(s.cx)+' '+(ySum-17)+'" stroke="'+COL[s.c]+'" stroke-width="2"'+aL(an,0.95)+'/>';
    o+='<text x="'+f1(s.cx)+'" y="'+ySum+'" text-anchor="middle" font-size="20" font-weight="bold" fill="'+COL[s.c]+'"'+FF+aA(an,1.15)+'>'+s.s+'</text>';
  });
  if(ph>=np+1){
    var parts=f.pairs.map(function(p){return p[2];}).concat(f.singles.map(function(i){return T[i];}));
    o+='<text x="'+f1(W/2)+'" y="'+yTot+'" text-anchor="middle" font-size="21" font-weight="bold" fill="'+COL.r+'"'+FF+aA(np+1>prev,f.singles.length?0.9:0.1)+'>'+parts.join(' + ')+' ＝ '+f.total+'</text>';
  }
  return wrap(W,H,o);
}

/* 面積の図（分配）：たて＝相手の数、横＝100（10）に近い数。100 の長方形と細い長方形にわける */
function figArea(f,ph,prev){
  var W=400, x0=64, y0=58, h=84, tasu=f.mode==='tasu', ad=Math.abs(f.d), minus=f.d<0;
  var Lb=tasu?200:220, Ld=tasu?(18+10*ad):(26+5*ad), keep=minus?Lb-Ld:Lb+Ld;
  var yL=y0+h+60, H=yL+(f.dec?120:80), o='';
  function an(p){ return p>prev; }
  function dim(xa,xb,y,lab,c,ap,d){ // 寸法線（はしに短い縦線）
    return '<g'+aA(an(ap),d)+'><path d="M'+f1(xa)+' '+f1(y)+'H'+f1(xb)+'M'+f1(xa)+' '+f1(y-5)+'v10M'+f1(xb)+' '+f1(y-5)+'v10" stroke="'+c+'" stroke-width="1.6" fill="none"/>'
      +'<text x="'+f1((xa+xb)/2)+'" y="'+f1(y-7)+'" text-anchor="middle" font-size="16" font-weight="bold" fill="'+c+'"'+FF+'>'+lab+'</text></g>';
  }
  // 段階0：もとの長方形（たて side × 横 n）
  o+='<rect x="'+x0+'" y="'+y0+'" width="'+f1(keep)+'" height="'+h+'" fill="'+TINT.b+'" stroke="'+COL.k+'" stroke-width="1.8"'+aA(an(0),0.05)+'/>';
  o+='<g'+aA(an(0),0.3)+'><path d="M'+(x0-14)+' '+y0+'v'+h+'M'+(x0-19)+' '+y0+'h10M'+(x0-19)+' '+(y0+h)+'h10" stroke="'+COL.k+'" stroke-width="1.6"/>'
    +'<text x="'+(x0-22)+'" y="'+(y0+h/2+6)+'" text-anchor="end" font-size="17" font-weight="bold" fill="'+COL.k+'"'+FF+'>'+f.side+'</text></g>';
  o+='<g'+aA(an(0),0.45)+'><path d="M'+x0+' '+(y0+h+16)+'h'+f1(keep)+'M'+x0+' '+(y0+h+11)+'v10M'+f1(x0+keep)+' '+(y0+h+11)+'v10" stroke="'+COL.k+'" stroke-width="1.6"/>'
    +'<text x="'+f1(x0+keep/2)+'" y="'+(y0+h+36)+'" text-anchor="middle" font-size="17" font-weight="bold" fill="'+COL.k+'"'+FF+'>'+f.n+'</text></g>';
  if(ph>=1){
    if(minus){
      var sx=x0+keep, slide=ph>=3, sAn=slide&&3>prev;
      var strip='<rect x="0" y="0" width="'+f1(Ld)+'" height="'+h+'" fill="'+TINT.o+'" stroke="'+COL.o+'" stroke-width="2" stroke-dasharray="5 3"/>'
        +(slide?'<text x="'+f1(Ld/2)+'" y="'+(h/2+8)+'" text-anchor="middle" font-size="22" font-weight="bold" fill="'+COL.o+'"'+FF+'>−</text>':'');
      var dxs=slide?Ld+22:0;
      o+='<g transform="translate('+f1(sx+dxs)+' '+y0+')"><g'+aA(an(1)&&!slide,0.1)+'>'+(sAn?'<g class="kf-m" style="--dx:'+f1(-dxs)+'px;--dy:0px">'+strip+'</g>':strip)+'</g></g>';
      o+=dim(x0,x0+Lb,y0-12,f.base,COL.g,1,0.35)+dim(sx,sx+Ld,y0-36,ad,COL.o,1,0.55);
    }else{
      o+='<path d="M'+f1(x0+Lb)+' '+(y0-2)+'v'+(h+4)+'" stroke="'+COL.k+'" stroke-width="2" stroke-dasharray="5 4"'+aL(an(1),0.05)+'/>';
      o+=dim(x0,x0+Lb,y0-12,f.base,COL.g,1,0.35)+dim(x0+Lb,x0+keep,y0-12,ad,COL.o,1,0.55);
    }
  }
  if(ph>=2){
    if(minus) o+='<rect x="'+x0+'" y="'+y0+'" width="'+Lb+'" height="'+h+'" fill="none" stroke="'+COL.g+'" stroke-width="3.2"'+aA(an(2),0.05)+'/>';
    else o+='<rect x="'+x0+'" y="'+y0+'" width="'+Lb+'" height="'+h+'" fill="'+TINT.g+'" stroke="'+COL.g+'" stroke-width="2.4"'+aA(an(2),0.05)+'/>'
           +'<rect x="'+(x0+Lb)+'" y="'+y0+'" width="'+f1(Ld)+'" height="'+h+'" fill="'+TINT.o+'" stroke="'+COL.o+'" stroke-width="2.4"'+aA(an(2),0.25)+'/>';
    o+='<text x="'+x0+'" y="'+yL+'" font-size="16" font-weight="bold" fill="'+COL.g+'"'+FF+aA(an(2),0.4)+'>■ '+f.l1+'</text>';
    o+='<text x="'+x0+'" y="'+(yL+24)+'" font-size="16" font-weight="bold" fill="'+COL.o+'"'+FF+aA(an(2),0.6)+'>■ '+f.l2+'</text>';
  }
  if(ph>=3){
    o+='<text x="'+(x0+170)+'" y="'+yL+'" font-size="16" font-weight="bold" fill="'+COL.g+'"'+FF+aA(an(3),0.2)+'>＝ '+f.s1+'</text>';
    o+='<text x="'+(x0+170)+'" y="'+(yL+24)+'" font-size="16" font-weight="bold" fill="'+COL.o+'"'+FF+aA(an(3),0.4)+'>＝ '+f.s2+'</text>';
  }
  if(ph>=4){
    o+='<text x="'+x0+'" y="'+(yL+56)+'" font-size="20" font-weight="bold" fill="'+COL.r+'"'+FF+aA(an(4),0.1)+'>'+f.s1+' '+(minus?'−':'＋')+' '+f.s2+' ＝ '+f.total+'</text>';
    o+='<text x="'+f1(x0+keep/2)+'" y="'+(y0+h/2+8)+'" text-anchor="middle" font-size="21" font-weight="bold" fill="'+COL.k+'"'+FF+aA(an(4),0.4)+'>'+f.total+'</text>';
  }
  if(ph>=5&&f.dec){
    o+='<g'+aA(an(5),0.1)+'><text x="'+x0+'" y="'+(yL+88)+'" font-size="20" font-weight="bold" fill="'+COL.r+'"'+FF+'>'+f.dec.pr+' → '+f.dec.raw+(f.dec.raw!==f.dec.ans?' → '+f.dec.ans:'')+'</text>'
      +'<text x="'+x0+'" y="'+(yL+110)+'" font-size="14" font-weight="bold" fill="'+COL.r+'"'+FJ+'>小数点を左へ '+f.dec.k+'けたもどす</text></g>';
  }
  return wrap(W,H,o);
}
/* 図の部品が2つある問題（小数を整数にしてから分配）は、段階 ph で受け持つ部品を選ぶ。prev は前に見せた段階（それより後の段階だけ動かす） */
function figSVG(figs,ph,prev){
  if(!figs||!figs.length) return '';
  var part=figs[0];
  figs.forEach(function(f){ if(f.from<=ph) part=f; });
  var lp=ph-part.from, lprev=prev<part.from?-1:prev-part.from;
  if(lp<0) lp=0;
  return part.type==='rows'?figRows(part,lp,lprev):part.type==='cards'?figCards(part,lp,lprev):figArea(part,lp,lprev);
}

return {CH:CH,MATOME:MATOME,KIND:KIND,KIND_CH:KIND_CH,entries:entries,solve:solve,check:check,html:html,plain:plain,
        figSVG:figSVG,disp:disp,valueOf:valueOf};
})();
