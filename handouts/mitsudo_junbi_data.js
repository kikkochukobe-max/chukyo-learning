/* 中学準備テキスト「人口密度から密度へ」（小6→中1 算数・理科）の 問題データ・途中式・図
   読むのは2つ:
     ・print/print_math_es6_mitsudo_junbi_text.html（印刷テキスト）→ <script src="../handouts/mitsudo_junbi_data.js">
     ・handouts/mitsudo_junbi.html（QR コードから開くアニメーション解説ページ）
   問題を直すと、印刷テキスト・巻末解答・解説ページの全部が変わる。

   ■ 流れ: 第1章 こみぐあい（1m²あたり）→ 第2章 人口密度 → 第3章 人口・面積を求める
           → 第4章 密度（1cm³あたりの質量）→ 第5章 質量・体積を求める → 第6章 浮く・しずむ → まとめテスト
     「1□あたり」の考え方を、人口密度（人/km²）から理科の密度（g/cm³）へそのまま持ちこむ。
   ■ 問題は数と「くふう」の記号だけで持つ。途中式・図は MD.solve(p) が数から組み立てる（解説を1問ずつ手で書いていない）。
     くふうの記号 k（空白区切りで順に使う）:
       わり算  m4 ＝わられる数・わる数の両方に ×4 ／ d10 ＝両方を ÷10（0 を消す）
       かけ算  sa4 ＝かけられる数を □×4 にわける ／ sb4 ＝かける数を 4×□ にわける ／
               t10/2 ＝ ×5 を ×10÷2 と見る ／ dist100-2 ＝ ×98 を ×(100−2) と見る（分配）
     tests/mitsudo-junbi-text.spec.js が全問について MD.check で
       ・途中式（m の行）の「＝」で区切ったどの部分も、その計算の答えと同じ値（分数で照合）
       ・答えの文字が計算の答えと同じ ・図がどの段階でも描ける
     を確かめる。⚠ 問題を足し・直したらテストを流すこと。
   ■ 途中式の書き方: {g|…} 緑（1□あたりの数）・{b|…} 青（人数・人口・質量）・{o|…} 橙（面積・体積）・
     {r|…} 朱（くふうでかける・わる数）・{a|…} 答え。行の種類 m＝計算の行（照合する）／n＝ことばの行（照合しない）。
     ph は図の段階（解説ページで「次へ」を押すと、その行の段階まで図が進む）。fin＝答えをことばで言いなおした行（巻末解答では省く）。
   ⚠ 印刷テキストの QR は「?1A」（第1章 練習A）「?1M」（第1章 お手本）「?T」（まとめテスト）の形で焼きこまれる。
     章・練習の記号を変えないこと（足すなら末尾に。問題の番号がずれると QR の先がずれる）。
   ⚠ 図の色・線は SVG の属性で書く（印刷では CSS が当たらない）。アニメーションはページ側の CSS（md-a / md-l / md-m）。
   ⚠ 密度の値は中1理科の教科書の表の値（DENS）。問題の数は、この値でちょうど割り切れるように作ってある。
*/
var MD=(function(){
"use strict";

/* ===================== 分数で正確に計算する ===================== */
function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a||1; }
function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d); return [n/g,d/g]; }
function num(s){
  s=String(s); var m=/^(\d+)(?:\.(\d+))?$/.exec(s);
  if(!m) throw new Error('数ではない: '+s);
  var f=m[2]||''; return R(parseInt(m[1]+f,10),Math.pow(10,f.length));
}
function mul(a,b){ return R(a[0]*b[0],a[1]*b[1]); }
function dv(a,b){ return R(a[0]*b[1],a[1]*b[0]); }
function add(a,b){ return R(a[0]*b[1]+b[0]*a[1],a[1]*b[1]); }
function sub(a,b){ return R(a[0]*b[1]-b[0]*a[1],a[1]*b[1]); }
function same(a,b){ return a[0]===b[0]&&a[1]===b[1]; }
function lt(a,b){ return a[0]*b[1]<b[0]*a[1]; }
/* 有限小数の文字列（割り切れないときはエラー） */
function dec(a){
  var n=a[0], d=a[1], k=0;
  if(n<0) throw new Error('負の数: '+n+'/'+d);
  while(k<9&&Math.pow(10,k)%d!==0) k++;
  if(Math.pow(10,k)%d!==0) throw new Error('割り切れない: '+n+'/'+d);
  var v=String(n*(Math.pow(10,k)/d));
  if(k){ while(v.length<=k) v='0'+v; v=v.slice(0,v.length-k)+'.'+v.slice(v.length-k); }
  return v;
}
function isInt(a){ return a[1]===1; }
function isPow10(a){ return a[1]===1&&a[0]>=10&&/^10+$/.test(String(a[0])); }
function zeros(a){ return String(a[0]).length-1; }
function isDecStr(s){ return String(s).indexOf('.')>=0; }

/* 式（plain の文字）を分数で計算する。＝ はふくまない */
function evalx(s){
  s=String(s).replace(/\s/g,'').replace(/[−－]/g,'-').replace(/＋/g,'+').replace(/（/g,'(').replace(/）/g,')');
  var i=0;
  function pk(){ return s.charAt(i); }
  function atom(){
    if(pk()==='('){ i++; var v=expr(); if(pk()!==')') throw new Error('かっこが閉じない: '+s); i++; return v; }
    var m=/^\d+(\.\d+)?/.exec(s.slice(i)); if(!m) throw new Error('式が読めない: '+s);
    i+=m[0].length; return num(m[0]);
  }
  function term(){ var v=atom(); while(pk()==='×'||pk()==='÷'){ var op=s.charAt(i++), w=atom(); v=op==='×'?mul(v,w):dv(v,w); } return v; }
  function expr(){ var v=term(); while(pk()==='+'||pk()==='-'){ var op=s.charAt(i++), w=term(); v=op==='+'?add(v,w):sub(v,w); } return v; }
  var v=expr(); if(i!==s.length) throw new Error('式のあとに文字がある: '+s); return v;
}

/* ===================== 物質の密度（中1理科の教科書の値。g/cm³） ===================== */
var DENS=[
  ['金','19.32'],['水銀','13.55'],['銀','10.50'],['銅','8.96'],['鉄','7.87'],
  ['アルミニウム','2.70'],['水','1.00'],['氷','0.92'],['エタノール','0.79']];
var LIQ={'水':{d:'1.00',fill:'#D6E9F8'},'エタノール':{d:'0.79',fill:'#E6F2E4'},'水銀':{d:'13.55',fill:'#D3D7DC'}};
function lookup(v){ for(var i=0;i<DENS.length;i++) if(same(num(DENS[i][1]),v)) return DENS[i][0]; return null; }

/* ===================== 場面（ことばと単位） ===================== */
var CTX={
  room:{T:'人数',tu:'人',A:'面積',au:'m²',P:'1m²あたりの人数',pu:'人',one:'1m²'},
  town:{T:'人口',tu:'人',A:'面積',au:'km²',P:'人口密度',pu:'人',one:'1km²'},
  mat: {T:'質量',tu:'g', A:'体積',au:'cm³',P:'密度',pu:'g/cm³',one:'1cm³'}};

/* ===================== 問題の作り方 ===================== */
function X(a,b){ var o={}, k; for(k in a) o[k]=a[k]; for(k in (b||{})) o[k]=b[k]; return o; }
// 1□あたりを求める（t÷a）。room は部屋の たて横（w×h ます）も持つ
function per(c,t,a,k,o){ return X({y:'per',c:c,t:String(t),a:String(a),k:k},o); }
// 全体を求める（p×a）／いくつ分を求める（t÷p）
function tot(c,p,a,k,o){ return X({y:'tot',c:c,p:String(p),a:String(a),k:k},o); }
function amt(c,p,t,k,o){ return X({y:'amt',c:c,p:String(p),t:String(t),k:k},o); }
// 2つをくらべる。A・B は {t,a,k}（room は w,h も）。by:'inv' は 1人あたりの面積でくらべる
function cmp(c,A,B,o){ return X({y:'cmp',c:c,A:A,B:B},o); }
// 密度を求めて、表から物質を見分ける
function idf(t,a,k,o){ return X({y:'id',c:'mat',t:String(t),a:String(a),k:k},o); }
// 2つの密度をくらべて、同じ物質か
function sameq(A,B,o){ return X({y:'same',c:'mat',A:A,B:B},o); }
// 密度を求めて、液体に浮くか（objs をわたすと3つの物体）
function fl(t,a,k,o){ return X({y:'fl',c:'mat',t:String(t),a:String(a),k:k},o); }
function R2(t,a,k,o){ return X({t:String(t),a:String(a),k:k},o); }

/* ===================== 章と問題 ===================== */
var CH=[
{no:1,title:'こみぐあいをくらべよう',sub:'広さも人数もちがうときは「1m² あたり」にそろえる',
 point:[
  ['そろえてくらべる','広さも人数もちがうと、そのままではくらべられない。<b>広さを 1m² にそろえる</b>と、くらべられる。'],
  ['1m² あたりの人数','<b>人数 ÷ 面積</b>。この数が<b>大きい</b>ほうが こんでいる。'],
  ['1人あたりの面積','<b>面積 ÷ 人数</b>。この数が<b>小さい</b>ほうが こんでいる。'],
  ['わり算のきまり','わられる数とわる数に<b>同じ数をかけても、同じ数でわっても</b>、答えはかわらない。<br>12 ÷ 20 ＝ 3 ÷ 5（両方を 4 でわる）　16 ÷ 25 ＝ 64 ÷ 100（両方に 4 をかける）']],
 model:cmp('room',{t:12,a:20,w:5,h:4,k:'d4'},{t:16,a:25,w:5,h:5,k:'m4'},
   {q:'Aの部屋は 20m² に 12人、Bの部屋は 25m² に 16人います。1m² あたりの人数でくらべると、どちらの部屋がこんでいますか。'}),
 chui:'「人数 ÷ 面積」と「面積 ÷ 人数」をとりちがえない。どちらで出したかで、「大きいほうがこむ」「小さいほうがこむ」が入れかわる。',
 sets:[
  {id:'A',name:'1m² あたりの人数を求める',probs:[
    per('room',14,20,'d2',{w:5,h:4}), per('room',18,24,'d6',{w:6,h:4}), per('room',21,25,'m4',{w:5,h:5}),
    per('room',9,36,'d9',{w:6,h:6}), per('room',27,45,'d9',{w:9,h:5}), per('room',40,32,'d8',{w:8,h:4})]},
  {id:'B',name:'どちらがこんでいる？',probs:[
    cmp('room',{t:15,a:20,w:5,h:4,k:'d5'},{t:18,a:25,w:5,h:5,k:'m4'},
      {q:'Aの部屋は 20m² に 15人、Bの部屋は 25m² に 18人います。1m² あたりの人数でくらべると、どちらがこんでいますか。'}),
    cmp('room',{t:12,a:30,w:6,h:5,k:'d6'},{t:16,a:36,w:6,h:6,k:'d4'},
      {by:'inv',q:'Aの部屋は 30m² に 12人、Bの部屋は 36m² に 16人います。1人あたりの面積でくらべると、どちらがこんでいますか。'}),
    cmp('room',{t:28,a:40,w:8,h:5,k:'d4'},{t:24,a:32,w:8,h:4,k:'d8'},
      {q:'Aの教室は 40m² に 28人、Bの教室は 32m² に 24人います。1m² あたりの人数でくらべると、どちらがこんでいますか。'}),
    cmp('room',{t:36,a:45,w:9,h:5,k:'d9'},{t:39,a:50,w:10,h:5,k:'m2'},
      {q:'Aの部屋は 45m² に 36人、Bの部屋は 50m² に 39人います。1m² あたりの人数でくらべると、どちらがこんでいますか。'})]}]},

{no:2,title:'人口密度を求めよう',sub:'1km² あたりの人口＝人口密度。わる数を 100・1000 にするくふう',
 point:[
  ['人口密度','1km² あたりの人口のこと。<b>人口密度 ＝ 人口 ÷ 面積（km²）</b>。大きいほど こみあっている。日本全体では 1km² あたり 約330人。'],
  ['書き方','中学校では「1km² あたり 1440人」を <b>1440人/km²</b> とも書く。<b>「/」は「あたり」</b>と読む。'],
  ['わる数を 100 に','<b>÷25 → 両方に ×4</b>（÷100 になる）　<b>÷125 → 両方に ×8</b>（÷1000）<br><b>÷5・÷50 → 両方に ×2</b>（÷10・÷100）　<b>÷2.5 → 両方に ×4</b>（÷10）'],
  ['0 を消す','84000 ÷ 60 は、両方のおわりの 0 を1こずつ消して 8400 ÷ 6。']],
 model:per('town',36000,25,'m4',{q:'人口が 36000人、面積が 25km² の市の人口密度を求めましょう。'}),
 chui:'わる数だけに ×4 をしない。<b>わられる数にも同じ ×4</b>。そして ÷100 は、おわりの 0 を2こ消す（小数点を左へ2けた）。',
 sets:[
  {id:'A',name:'人口密度を求める（計算）',probs:[
    per('town',18000,25,'m4'), per('town',52000,125,'m8'), per('town',9600,5,'m2'), per('town',45000,50,'m2'),
    per('town',84000,60,'d10'), per('town',48000,16,'d8'), per('town',27000,75,'m4 d100'), per('town',6000,2.5,'m4')]},
  {id:'B',name:'文章題',probs:[
    per('town',28000,25,'m4',{q:'A町の人口は 28000人、面積は 25km² です。A町の人口密度を求めましょう。'}),
    per('town',135000,125,'m8',{q:'B市の人口は 135000人、面積は 125km² です。B市の人口密度を求めましょう。'}),
    cmp('town',{t:32000,a:40,k:'d10',n:'C町'},{t:45000,a:50,k:'m2',n:'D町'},
      {q:'C町は人口 32000人・面積 40km²、D町は人口 45000人・面積 50km² です。人口密度が大きいのはどちらの町ですか。'}),
    per('town',1200,2.5,'m4',{q:'人口 1200人、面積 2.5km² の島があります。この島の人口密度を求めましょう。'})]}]},

{no:3,title:'人口や面積を求めよう',sub:'人口 ＝ 人口密度 × 面積。2本の数直線で、かけるか わるかを決める',
 point:[
  ['人口を求める','<b>人口 ＝ 人口密度 × 面積</b>（1km² あたりの人数 × 何km² 分）'],
  ['面積を求める','<b>面積 ＝ 人口 ÷ 人口密度</b>（人口は、人口密度の 何こ分？）'],
  ['2本の数直線','上に人口、下に面積をかき、「1」と わかっている数を書きこむ。下で 1 から ×□ なら、上も ×□。'],
  ['かけ算のくふう','480 × 25 は、480 を <b>120 × 4</b> にわけて <b>4 × 25 ＝ 100</b>。650 × 98 は <b>650 × (100 − 2)</b>。']],
 model:tot('town',480,25,'sa4',{q:'人口密度が 1km² あたり 480人で、面積が 25km² の町の人口は何人ですか。'}),
 chui:'面積は「人口 ÷ 人口密度」。<b>人口密度 ÷ 人口 ではない</b>。数直線をかけば、まちがえない。',
 sets:[
  {id:'A',name:'人口・面積を求める（計算）',probs:[
    tot('town',360,25,'sa4'), tot('town',1200,125,'sa8'), tot('town',650,98,'dist100-2'),
    amt('town',360,9000,'d10 d9'), amt('town',1200,48000,'d100 d4'), amt('town',125,5000,'m8')]},
  {id:'B',name:'文章題',probs:[
    tot('town',1440,25,'sa4',{q:'人口密度が 1km² あたり 1440人で、面積が 25km² の市があります。この市の人口は何人ですか。'}),
    amt('town',840,42000,'d10 d42',{q:'人口密度が 1km² あたり 840人の町の人口は 42000人です。この町の面積は何km² ですか。'}),
    tot('town',125,48,'sb8',{q:'人口密度が 1km² あたり 125人で、面積が 48km² の村の人口は何人ですか。'}),
    amt('town',2400,6000,'d100 d12',{q:'人口密度が 1km² あたり 2400人の島に、6000人が住んでいます。この島の面積は何km² ですか。'})]}]},

{no:4,title:'1cm³ あたりの質量＝密度',sub:'人口密度と同じ考え方で、理科の「密度」を求める',
 point:[
  ['密度','物質 1cm³ あたりの質量のこと。<b>密度 ＝ 質量（g）÷ 体積（cm³）</b>。単位は <b>g/cm³</b>（グラム毎立方センチメートル）。'],
  ['質量','中学の理科では、電子てんびんなどではかる「g」の量を<b>質量</b>という。'],
  ['物質を見分ける','同じ物質なら、大きさがちがっても<b>密度は同じ</b>。だから、密度で何の物質かを見分けられる。'],
  ['わり算のくふう','第2章と同じ。<b>÷25 → ×4</b>、<b>÷5・÷50 → ×2</b>、<b>÷20 → 両方を ÷2</b> で ÷10 にする。']],
 extra:'compare',
 model:per('mat',64.8,24,'d8',{dims:['2','3','4'],q:'たて 2cm・横 3cm・高さ 4cm の アルミニウムの直方体の質量は 64.8g でした。アルミニウムの密度を求めましょう。'}),
 chui:'1cm³ あたりにそろえるのだから、<b>体積でわる</b>。質量でわらない。体積は たて × 横 × 高さ。',
 sets:[
  {id:'A',name:'密度を求める',probs:[
    per('mat',54,20,'d2',{dims:['2','2','5']}), per('mat',157.4,20,'d2'), per('mat',224,25,'m4',{dims:['5','5','1']}),
    per('mat',23,25,'m4'), per('mat',39.5,50,'m2'), per('mat',96.6,5,'m2')]},
  {id:'B',name:'物質を見分ける',probs:[
    idf(135,50,'m2',{dims:['2','5','5'],q:'たて 2cm・横 5cm・高さ 5cm の金属のかたまりの質量は 135g でした。密度を求め、密度の表から何の金属か答えましょう。'}),
    idf(314.8,40,'d4',{q:'体積 40cm³ で、質量 314.8g の金属があります。密度を求め、密度の表から何の金属か答えましょう。'}),
    idf(42,4,'d2',{q:'体積 4cm³ で、質量 42g の金属があります。密度を求め、密度の表から何の金属か答えましょう。'}),
    sameq(R2(44.8,5,'m2'),R2(224,25,'m4'),
      {q:'金属の球 A は体積 5cm³・質量 44.8g、金属の球 B は体積 25cm³・質量 224g です。A と B は同じ物質と考えられますか。考えられるなら、何という物質ですか。'})]}]},

{no:5,title:'質量や体積を求めよう',sub:'質量 ＝ 密度 × 体積、体積 ＝ 質量 ÷ 密度',
 point:[
  ['質量を求める','<b>質量 ＝ 密度 × 体積</b>（人口 ＝ 人口密度 × 面積 と同じ形）'],
  ['体積を求める','<b>体積 ＝ 質量 ÷ 密度</b>（面積 ＝ 人口 ÷ 人口密度 と同じ形）'],
  ['小数でわる','108 ÷ 2.7 は、両方を 10倍して <b>1080 ÷ 27</b>。わる数を整数にしてから計算する。'],
  ['かけ算のくふう','<b>× 25 は 4 をつくる</b>（8.96 ＝ 2.24 × 4）、<b>× 5 は × 10 ÷ 2</b>、<b>× 98 は × (100 − 2)</b>。']],
 model:tot('mat',2.7,40,'sb4',{q:'アルミニウムの密度は 2.7g/cm³ です。体積 40cm³ のアルミニウムの質量は何g ですか。'}),
 chui:'小数のわり算で、わる数だけを 10倍しない。<b>わられる数も 10倍</b>。',
 sets:[
  {id:'A',name:'質量・体積を求める（計算）',probs:[
    tot('mat',8.96,25,'sa4'), tot('mat',19.3,5,'t10/2'), tot('mat',0.79,200,'sb100'),
    amt('mat',2.7,108,'m10'), amt('mat',0.92,23,'m100 d23'), amt('mat',7.87,157.4,'m100')]},
  {id:'B',name:'文章題',probs:[
    tot('mat',0.92,200,'sb100',{q:'氷の密度は 0.92g/cm³ です。体積 200cm³ の氷の質量は何g ですか。'}),
    tot('mat',0.79,98,'dist100-2',{q:'エタノールの密度は 0.79g/cm³ です。エタノール 98cm³ の質量は何g ですか。'}),
    amt('mat',19.3,772,'m10',{q:'金の密度は 19.3g/cm³ です。質量 772g の金のかたまりの体積は何cm³ ですか。'}),
    tot('mat',8.96,12.5,'sa8',{dims:['5','2.5','1'],q:'銅の密度は 8.96g/cm³ です。たて 5cm・横 2.5cm・高さ 1cm の銅の板の質量は何g ですか。'})]}]},

{no:6,title:'浮く？しずむ？',sub:'液体より密度が小さい物体は浮き、大きい物体はしずむ',
 point:[
  ['浮きしずみ','液体に入れた物体は、<b>液体より密度が小さいと浮き</b>、<b>大きいとしずむ</b>。'],
  ['水の密度','水の密度は <b>約 1g/cm³</b>（水 1cm³ の質量が 約1g）。物体の密度が 1 より小さければ、水に浮く。'],
  ['重さではなく密度','大きな丸太は重いのに水に浮く。くらべるのは<b>質量ではなく密度</b>。'],
  ['水でない液体','くらべる相手は、入れる液体の密度。密度の表で、その液体の密度を見る。']],
 model:fl(45,50,'m2',{q:'質量 45g・体積 50cm³ の物体は、水に浮きますか、しずみますか。'}),
 chui:'「1 より小さいと浮く」は<b>水のときだけ</b>。ほかの液体では、その液体の密度とくらべる。',
 sets:[
  {id:'A',name:'密度を求めて、水に浮くか しずむか',probs:[
    fl(30,40,'d10'), fl(63,50,'m2'), fl(22,25,'m4'), fl(69,50,'m2'), fl(18.2,20,'d2'), fl(42,40,'d4')]},
  {id:'B',name:'文章題',probs:[
    fl(23,25,'m4',{liqs:['水','エタノール'],obj:'氷',q:'質量 23g・体積 25cm³ の氷があります。この氷を水に入れると、浮きますか、しずみますか。エタノール（密度 0.79g/cm³）に入れると、どうですか。'}),
    fl(31.48,4,'d2',{liqs:['水銀'],obj:'鉄',q:'体積 4cm³・質量 31.48g の鉄の球を、水銀（密度 13.55g/cm³）に入れると、浮きますか、しずみますか。'}),
    fl(20000,25000,'d1000 m4',{obj:'丸太',q:'大きな丸太の質量は 20000g（20kg）、体積は 25000cm³ です。この丸太は水に浮きますか、しずみますか。'}),
    fl(0,0,'',{objs:[{n:'A',t:'45',a:'50',k:'m2'},{n:'B',t:'30',a:'25',k:'m4'},{n:'C',t:'15',a:'25',k:'m4'}],
      q:'A（45g・50cm³）、B（30g・25cm³）、C（15g・25cm³）の3つの物体を水に入れます。浮くのはどれですか。'})]}]}
];

var MATOME={title:'まとめテスト',sub:'人口密度から密度まで 10問。くふうして計算しよう',probs:[
  per('room',30,40,'d10',{w:8,h:5,q:'40m² の部屋に 30人います。1m² あたりの人数は何人ですか。'}),
  per('town',64000,125,'m8',{q:'人口 64000人、面積 125km² の町の人口密度を求めましょう。'}),
  tot('town',840,25,'sa4',{q:'人口密度が 1km² あたり 840人で、面積が 25km² の町の人口は何人ですか。'}),
  amt('town',720,18000,'d10 d18',{q:'人口密度が 1km² あたり 720人の町の人口は 18000人です。この町の面積は何km² ですか。'}),
  per('mat',81,30,'d3',{q:'質量 81g、体積 30cm³ の物体の密度を求めましょう。'}),
  idf(193.2,10,'',{dims:['1','2','5'],q:'たて 1cm・横 2cm・高さ 5cm の金属の質量は 193.2g でした。密度を求め、密度の表から何の金属か答えましょう。'}),
  tot('mat',7.87,40,'sb4',{q:'鉄の密度は 7.87g/cm³ です。体積 40cm³ の鉄の質量は何g ですか。'}),
  amt('mat',0.92,46,'m100 d46',{q:'氷の密度は 0.92g/cm³ です。質量 46g の氷の体積は何cm³ ですか。'}),
  fl(55,50,'m2',{q:'質量 55g・体積 50cm³ の物体は、水に浮きますか、しずみますか。'}),
  tot('mat',2.7,102,'dist100+2',{q:'アルミニウムの密度は 2.7g/cm³ です。体積 102cm³ のアルミニウムの質量は何g ですか。'})]};

function entries(){
  var L=[];
  CH.forEach(function(C){
    L.push({key:C.no+'M',kind:'M',C:C,title:'お手本',probs:[C.model]});
    C.sets.forEach(function(S){ L.push({key:C.no+S.id,kind:'S',C:C,S:S,title:'練習'+S.id,probs:S.probs}); });
  });
  L.push({key:'T',kind:'T',C:MATOME,title:MATOME.title,probs:MATOME.probs});
  return L;
}

/* ===================== 解き方を組み立てる ===================== */
function parseK(s){
  return String(s||'').split(/\s+/).filter(Boolean).map(function(w){
    var m;
    if((m=/^([md])([\d.]+)$/.exec(w))) return [m[1],m[2]];
    if((m=/^(sa|sb)([\d.]+)$/.exec(w))) return [m[1],m[2]];
    if((m=/^t(\d+)\/(\d+)$/.exec(w))) return ['t',m[1],m[2]];
    if((m=/^dist(\d+)([+-])([\d.]+)$/.exec(w))) return ['dist',m[1],m[2],m[3]];
    throw new Error('くふうの記号が読めない: '+w);
  });
}
function Bld(){
  var o={steps:[],figs:[],ph:0,chains:{}};
  o.fig=function(p){ p.from=o.ph; o.figs.push(p); return p; };
  o.st=function(x,t,m,g,lab){ o.steps.push({x:x,t:t||'',m:m||'n',g:g,lab:lab||'',ph:o.ph}); };
  o.nx=function(){ o.ph++; };
  return o;
}
function T(s,c){ return {s:String(s),c:c||'k'}; }
function OP(s){ return {s:s,op:true}; }
function boxIdx(row){ var out=[]; row.t.forEach(function(t,i){ if(!t.op) out.push(i); }); return out; }

function noteDiv(h,b,nb){
  var k=h[1];
  if(h[0]==='m'){
    if(isPow10(nb)&&!isPow10(num(k))) return 'わる数を '+dec(nb)+' にするため、両方に ×'+k+'（答えは かわらない）';
    if(!isInt(b)&&isInt(nb)) return 'わる数を整数にするため、両方を '+k+'倍（答えは かわらない）';
    return '両方に同じ数 '+k+' をかける（答えは かわらない）';
  }
  if(isPow10(num(k))) return 'おわりの 0 を、両方から '+zeros(num(k))+'こずつ消す（両方を ÷'+k+'）';
  return '両方を同じ数 '+k+' でわる（答えは かわらない）';
}
function finDiv(A,B){
  if(B[0]===1&&B[1]===1) return '';
  if(isPow10(B)){
    var n=zeros(B);
    if(isInt(A)&&String(A[0]).slice(-n)===new Array(n+1).join('0')) return '÷'+dec(B)+' は、おわりの 0 を '+n+'こ消す';
    return '÷'+dec(B)+' は、小数点を左へ '+n+'けたうつす';
  }
  return '';
}
function finMul(x,y){
  if(isPow10(x)&&isInt(y)){ var t=x; x=y; y=t; }
  if(!isPow10(y)) return '';
  var n=zeros(y);
  return isInt(x)?'×'+dec(y)+' は、おわりに 0 を '+n+'こつける':'×'+dec(y)+' は、小数点を右へ '+n+'けたうつす';
}
/* わり算 a÷b を、くふう how の順に計算する。図は「数の箱」の段（rows） */
function emitDiv(o,a,b,how,g,lab,cA,cB){
  cA=cA||'b'; cB=cB||'o';
  var A=num(a), Bq=num(b), res=dv(A,Bq), rows=[{t:[T(a,cA),OP('÷'),T(b,cB)]}];
  o.chains[g]=res;
  o.fig({type:'rows',rows:rows});
  o.st('{'+cA+'|'+a+'} ÷ {'+cB+'|'+b+'}','','m',g,lab);
  how.forEach(function(h){
    if(h[0]!=='m'&&h[0]!=='d') throw new Error('わり算のくふうではない: '+h.join(''));
    o.nx();
    var K=num(h[1]), isM=h[0]==='m', sym=isM?'×':'÷', nA=isM?mul(A,K):dv(A,K), nB=isM?mul(Bq,K):dv(Bq,K);
    o.st('＝ ('+dec(A)+' '+sym+' {r|'+h[1]+'}) ÷ ('+dec(Bq)+' '+sym+' {r|'+h[1]+'})',noteDiv(h,Bq,nB),'m',g,lab);
    o.st('＝ '+dec(nA)+' ÷ '+dec(nB),'','m',g,lab);
    rows.push({t:[T(dec(nA),cA),OP('÷'),T(dec(nB),cB)],links:[[0,0,sym+h[1]],[2,2,sym+h[1]]]});
    A=nA; Bq=nB;
  });
  o.nx();
  o.st('＝ {a|'+dec(res)+'}',finDiv(A,Bq),'m',g,lab);
  rows.push({t:[T(dec(res),'a')],links:[[0,0,null],[2,0,isPow10(Bq)?'÷'+dec(Bq):null]],res:true});
  return res;
}
/* かけ算 a×b を、くふう how（1つだけ）で計算する */
function emitMul(o,a,b,how,g,lab,cA,cB){
  cA=cA||'g'; cB=cB||'o';
  var A=num(a), Bq=num(b), res=mul(A,Bq), rows=[{t:[T(a,cA),OP('×'),T(b,cB)]}], fin=null;
  if(how.length>1) throw new Error('かけ算のくふうは1つだけ');
  o.chains[g]=res;
  o.fig({type:'rows',rows:rows});
  o.st('{'+cA+'|'+a+'} × {'+cB+'|'+b+'}','','m',g,lab);
  var h=how[0];
  if(h){
    o.nx();
    var sb=dec(Bq);
    if(h[0]==='sa'){
      var D=num(h[1]), q=dv(A,D), Rr=mul(D,Bq), sq=dec(q), sR=dec(Rr);
      o.st('＝ '+sq+' × {r|'+h[1]+'} × '+sb,a+' を '+sq+' × '+h[1]+' にわける','m',g,lab);
      rows.push({t:[T(sq,cA),OP('×'),T(h[1],'r'),OP('×'),T(sb,cB)],links:[[0,0,'わける'],[0,2,null],[2,4,null]]});
      o.nx();
      o.st('＝ '+sq+' × {r|'+sR+'}',h[1]+' × '+sb+' ＝ '+sR+' を先に計算する','m',g,lab);
      rows.push({t:[T(sq,cA),OP('×'),T(sR,'r')],links:[[0,0,null],[2,2,null],[4,2,null]]});
      fin=finMul(q,Rr);
    }else if(h[0]==='sb'){
      var D2=num(h[1]), q2=dv(Bq,D2), P=mul(A,D2), sq2=dec(q2), sP=dec(P);
      o.st('＝ '+a+' × {r|'+h[1]+'} × '+sq2,sb+' を '+h[1]+' × '+sq2+' にわける','m',g,lab);
      rows.push({t:[T(a,cA),OP('×'),T(h[1],'r'),OP('×'),T(sq2,cB)],links:[[0,0,null],[2,2,'わける'],[2,4,null]]});
      o.nx();
      o.st('＝ {r|'+sP+'} × '+sq2,a+' × '+h[1]+' ＝ '+sP+' を先に計算する','m',g,lab);
      rows.push({t:[T(sP,'r'),OP('×'),T(sq2,cB)],links:[[0,0,null],[2,0,null],[4,2,null]]});
      fin=finMul(P,q2);
    }else if(h[0]==='t'){
      var Pt=num(h[1]), Kt=num(h[2]);
      if(!same(dv(Pt,Kt),Bq)) throw new Error('t の数が合わない: '+h.join(''));
      var AP=mul(A,Pt);
      o.st('＝ '+a+' × {r|'+h[1]+'} ÷ {r|'+h[2]+'}','× '+sb+' は、× '+h[1]+' ÷ '+h[2]+' と同じ','m',g,lab);
      rows.push({t:[T(a,cA),OP('×'),T(h[1],'r'),OP('÷'),T(h[2],'r')],links:[[0,0,null],[2,2,'×'+h[1]+'÷'+h[2]],[2,4,null]]});
      o.nx();
      o.st('＝ '+dec(AP)+' ÷ '+h[2],'× '+h[1]+' を先に（小数点を右へ '+zeros(Pt)+'けた）','m',g,lab);
      rows.push({t:[T(dec(AP),cA),OP('÷'),T(h[2],'r')],links:[[0,0,null],[2,0,null],[4,2,null]]});
    }else if(h[0]==='dist'){
      var Pd=num(h[1]), Cd=num(h[3]), plus=h[2]==='+', S=plus?'＋':'−';
      if(!same(plus?add(Pd,Cd):sub(Pd,Cd),Bq)) throw new Error('dist の数が合わない: '+h.join(''));
      var AP2=mul(A,Pd), AC=mul(A,Cd);
      o.st('＝ '+a+' × ({r|'+h[1]+'} '+S+' {r|'+h[3]+'})',sb+' を '+h[1]+' '+S+' '+h[3]+' と考える','m',g,lab);
      rows.push({t:[T(a,cA),OP('×'),T(h[1]+S+h[3],'r')],links:[[0,0,null],[2,2,'わける']]});
      o.nx();
      o.st('＝ '+a+' × '+h[1]+' '+S+' '+a+' × '+h[3],'かっこの中の数に、それぞれかける（分配のきまり）','m',g,lab);
      rows.push({t:[T(a,cA),OP('×'),T(h[1],'r'),OP(S),T(a,cA),OP('×'),T(h[3],'r')],links:[[0,0,null],[0,4,null],[2,2,null],[2,6,null]]});
      o.nx();
      o.st('＝ '+dec(AP2)+' '+S+' '+dec(AC),'','m',g,lab);
      rows.push({t:[T(dec(AP2),cA),OP(S),T(dec(AC),cA)],links:[[0,0,null],[2,0,null],[4,2,null],[6,2,null]]});
    }else throw new Error('かけ算のくふうではない: '+h.join(''));
  }
  o.nx();
  var last=rows[rows.length-1];
  o.st('＝ {a|'+dec(res)+'}',fin||'','m',g,lab);
  rows.push({t:[T(dec(res),'a')],links:boxIdx(last).map(function(i){ return [i,0,null]; }),res:true});
  return res;
}
function tipDiv(a,b,how){
  var B=num(b);
  return how.map(function(h){
    var K=num(h[1]), nb=h[0]==='m'?mul(B,K):dv(B,K), s;
    if(h[0]==='m') s=(isPow10(nb)&&!isPow10(K))?'÷'+dec(B)+' は、両方に ×'+h[1]+' で ÷'+dec(nb)+' にする':(!isInt(B)&&isInt(nb))?'わる数 '+dec(B)+' を整数にするため、両方を '+h[1]+'倍':'両方に ×'+h[1];
    else s=isPow10(K)?'おわりの 0 を消す':'両方を '+h[1]+' でわる';
    B=nb; return s;
  }).join(' → ')||(isPow10(num(b))?'÷'+b+' は、小数点を左へ '+zeros(num(b))+'けた':'そのままわり算');
}
function tipMul(a,b,how){
  var h=how[0]; if(!h) return 'そのままかけ算';
  if(h[0]==='sa'){ var q=dec(dv(num(a),num(h[1]))); return a+' を '+q+' × '+h[1]+' にわけて、'+h[1]+' × '+b+' ＝ '+dec(mul(num(h[1]),num(b)))+' をつくる'; }
  if(h[0]==='sb'){ var q2=dec(dv(num(b),num(h[1]))); return b+' を '+h[1]+' × '+q2+' にわけて、'+a+' × '+h[1]+' を先に'; }
  if(h[0]==='t') return '× '+b+' は × '+h[1]+' ÷ '+h[2];
  return '× '+b+' を × ('+h[1]+' '+(h[2]==='+'?'＋':'−')+' '+h[3]+') と考えて分配';
}
function vol(d){ return mul(mul(num(d[0]),num(d[1])),num(d[2])); }
function fPer(C){ return '{g|'+C.P+'} ＝ {b|'+C.T+'} ÷ {o|'+C.A+'}'; }
function fTot(C){ return '{b|'+C.T+'} ＝ {g|'+C.P+'} × {o|'+C.A+'}'; }
function fAmt(C){ return '{o|'+C.A+'} ＝ {b|'+C.T+'} ÷ {g|'+C.P+'}'; }
function donePer(p,C,v){
  if(p.c==='room') return '1m² あたり {a|'+v+'}人';
  if(p.c==='town') return '人口密度は 1km² あたり {a|'+v+'}人（'+v+'人/km²）';
  return '密度は {a|'+v+'}g/cm³';
}
function cubeVol(o,d){
  var V=dec(vol(d));
  o.st(d[0]+' × '+d[1]+' × '+d[2]+' ＝ {o|'+V+'}','体積 ＝ たて × 横 × 高さ（cm³）','m','v');
  o.chains.v=num(V); return V;
}
function ctxPer(p,C,V){
  if(p.c==='room') return {type:'room',rooms:[{w:p.w,h:p.h,n:+p.t}],by:'per'};
  if(p.dims) return {type:'cube',d:p.dims,mass:p.t,mode:'per'};
  if(p.c==='town') return {type:'map',t:p.t,a:p.a};
  return {type:'dl',C:C,per:null,tot:p.t,amt:V,ask:'per'};
}
function notePer(p,C,V){
  if(p.c==='room') return '1m² のます目が '+V+'こ。'+p.t+'人 を '+V+'こに分ける';
  if(p.c==='town') return '1km² のます目が '+V+'こ'+(+V%1?'ぶん':'')+'。'+p.t+'人 を '+V+'こ'+(+V%1?'ぶん':'')+'に分ける';
  if(p.dims) return '1cm³ の立方体が '+V+'こ。'+p.t+'g を '+V+'こに分ける';
  return C.one+' あたりにそろえる → '+C.A+' の '+V+' を 1 にするので、2本とも ÷'+V;
}

/* かたよって散らばっている人を「ならす」行（図の点が動く）。部屋・町だけ。印刷の巻末解答では省く（ex） */
function spread(o,c){
  var L={room:['人が かたよっているところと、すいているところがある','部屋全体に 同じように ならして、1m² あたりで考える'],
    room2:['どちらの部屋も、人が かたよっている','どちらも 同じように ならしてから くらべる'],
    town:['人は 町の中で かたよって住んでいる','町全体に 同じように ならして、1km² あたりで考える']}[c];
  if(!L) return;
  o.st(L[0],L[1]); o.steps[o.steps.length-1].ex=true; o.nx();
}
/* 1□あたりを求める。tail=true なら答えの行まで（id・float が続きを足す） */
function sPer(o,p,C){
  var V=p.dims?null:p.a, ctx;
  if(p.dims){ ctx=o.fig(ctxPer(p,C,dec(vol(p.dims)))); o.nx(); V=cubeVol(o,p.dims); }
  else { ctx=o.fig(ctxPer(p,C,V)); o.nx(); spread(o,p.c); }
  o.st(fPer(C),notePer(p,C,V));
  o.nx();
  var res=emitDiv(o,p.t,V,parseK(p.k),'x');
  o.nx(); o.fig(X(ctx,{done:true,res:dec(res)}));
  o.st(donePer(p,C,dec(res))); o.steps[o.steps.length-1].fin=true;
  return res;
}
function sTot(o,p,C){
  var V=p.a, ctx;
  if(p.dims){ ctx=o.fig({type:'cube',d:p.dims,per:p.p,mode:'tot'}); o.nx(); V=cubeVol(o,p.dims);
    o.st(fTot(C),'1cm³ あたり '+p.p+'g の立方体が '+V+'こ分'); }
  else { ctx=o.fig({type:'dl',C:C,per:p.p,tot:null,amt:V,ask:'tot'}); o.nx();
    o.st(fTot(C),'下の数直線で 1 → '+V+' は ×'+V+'。上も ×'+V); }
  o.nx();
  var res=emitMul(o,p.p,V,parseK(p.k),'x');
  o.nx(); o.fig(X(ctx,{done:true,res:dec(res)}));
  o.st(p.c==='town'?'人口は {a|'+dec(res)+'}人':'質量は {a|'+dec(res)+'}g'); o.steps[o.steps.length-1].fin=true;
  return res;
}
function sAmt(o,p,C){
  var ctx=o.fig({type:'dl',C:C,per:p.p,tot:p.t,amt:null,ask:'amt'}); o.nx();
  o.st(fAmt(C),C.T+' の '+p.t+' は、'+C.P+' '+p.p+' の 何こ分？ → わり算');
  o.nx();
  var res=emitDiv(o,p.t,p.p,parseK(p.k),'x','','b','g');
  o.nx(); o.fig(X(ctx,{done:true,res:dec(res)}));
  o.st(p.c==='town'?'面積は {a|'+dec(res)+'}km²':'体積は {a|'+dec(res)+'}cm³'); o.steps[o.steps.length-1].fin=true;
  return res;
}

function solve(p){
  var o=Bld(), C=CTX[p.c||'mat'], r={p:p,q:p.q||'',cond:'',ask:''}, res, i;
  if(p.y==='per'){
    r.cond=p.c==='room'?p.a+'m² の部屋に '+p.t+'人':p.c==='town'?'人口 '+p.t+'人、面積 '+p.a+'km²':
      (p.dims?'たて'+p.dims[0]+'cm・横'+p.dims[1]+'cm・高さ'+p.dims[2]+'cm で '+p.t+'g':'質量 '+p.t+'g、体積 '+p.a+'cm³');
    r.ask=C.P;
    r.tip=(p.c==='room'?'人数を、面積（1m² のます目の数）でわる':p.c==='town'?'人口を面積でわる':(p.dims?'体積を出してから、':'')+'質量を体積でわる')+'。'+tipDiv(p.t,p.dims?dec(vol(p.dims)):p.a,parseK(p.k));
    res=sPer(o,p,C);
    r.ans=[{v:dec(res),u:C.pu}];
  }else if(p.y==='tot'){
    r.cond=p.c==='town'?'人口密度 '+p.p+'人、面積 '+p.a+'km²':'密度 '+p.p+'g/cm³、体積 '+p.a+'cm³';
    r.ask=C.T;
    r.tip=C.T+' ＝ '+C.P+' × '+C.A+'。'+tipMul(p.p,p.dims?dec(vol(p.dims)):p.a,parseK(p.k));
    res=sTot(o,p,C);
    r.ans=[{v:dec(res),u:C.tu}];
  }else if(p.y==='amt'){
    r.cond=p.c==='town'?'人口密度 '+p.p+'人、人口 '+p.t+'人':'密度 '+p.p+'g/cm³、質量 '+p.t+'g';
    r.ask=C.A;
    r.tip=C.A+' ＝ '+C.T+' ÷ '+C.P+'。'+tipDiv(p.t,p.p,parseK(p.k));
    res=sAmt(o,p,C);
    r.ans=[{v:dec(res),u:C.au}];
  }else if(p.y==='id'){
    r.cond=(p.dims?'たて'+p.dims[0]+'cm・横'+p.dims[1]+'cm・高さ'+p.dims[2]+'cm':'体積 '+p.a+'cm³')+'、質量 '+p.t+'g の金属';
    r.ask='密度と、何の金属か';
    r.tip='密度を出して、密度の表とくらべる。'+tipDiv(p.t,p.dims?dec(vol(p.dims)):p.a,parseK(p.k));
    res=sPer(o,p,C);
    var nm=lookup(res); if(!nm) throw new Error('表に無い密度: '+dec(res));
    o.nx(); o.fig({type:'table',val:dec(res),hl:nm,done:true});
    o.st('密度の表で '+dec(res)+'g/cm³ なのは {a|'+nm+'}');
    r.ans=[{pre:'密度',v:dec(res),u:'g/cm³'},{pre:'金属',v:nm}];
  }else if(p.y==='cmp'){
    var inv=p.by==='inv', names=p.c==='room'?['A','B']:[p.A.n,p.B.n], vals=[];
    r.tip=inv?'どちらも「1人あたりの面積」にそろえてくらべる。小さいほうが こんでいる':
      (p.c==='room'?'どちらも「1m² あたりの人数」にそろえてくらべる。大きいほうが こんでいる':'どちらも人口密度（1km² あたりの人口）を出してくらべる');
    var ctx;
    if(p.c==='room'){
      ctx=o.fig({type:'room',rooms:[{name:'A',w:p.A.w,h:p.A.h,n:p.A.t},{name:'B',w:p.B.w,h:p.B.h,n:p.B.t}],by:inv?'inv':'per'});
      o.nx(); spread(o,'room2');
      o.st(inv?'1人あたりの面積 ＝ {o|面積} ÷ {b|人数}':fPer(C),'2つの部屋を、同じものさしにそろえる');
    }else{
      ctx=o.fig({type:'pair',items:[{n:names[0],t:p.A.t,a:p.A.a,C:C},{n:names[1],t:p.B.t,a:p.B.a,C:C}]});
      o.nx();
      o.st(fPer(C),'2つの町を、1km² あたりにそろえる');
    }
    [p.A,p.B].forEach(function(S,k){
      o.nx();
      vals.push(inv?emitDiv(o,String(S.a),String(S.t),parseK(S.k),names[k],names[k],'o','b'):emitDiv(o,String(S.t),String(S.a),parseK(S.k),names[k],names[k]));
    });
    var w=(inv?lt(vals[0],vals[1]):lt(vals[1],vals[0]))?0:1, rs=vals.map(dec);
    if(same(vals[0],vals[1])) throw new Error('くらべる2つが同じ値');
    o.nx(); o.fig(X(ctx,{done:true,res:rs,win:w}));
    var big=lt(vals[0],vals[1])?1:0;
    o.st(rs[1-big]+' ＜ '+rs[big]+'。'+(p.c==='room'?(inv?'1人あたりの面積が小さい':'1m² あたりの人数が大きい')+' {a|'+names[w]+'} のほうが こんでいる':'{a|'+names[w]+'} のほうが 人口密度が大きい（こみあっている）'));
    var unit=p.c!=='room'?'':/教室/.test(p.q)?'の教室':'の部屋';
    r.ans=[{v:names[w]+unit}];
  }else if(p.y==='same'){
    r.tip='どちらも密度を出してくらべる。同じ密度なら同じ物質と考えられる';
    var ctx2=o.fig({type:'pair',items:[{n:'A',t:p.A.t,a:p.A.a,C:C},{n:'B',t:p.B.t,a:p.B.a,C:C}]});
    o.nx(); o.st(fPer(C),'大きさはちがっても、1cm³ あたりにそろえるとくらべられる');
    var v2=[];
    ['A','B'].forEach(function(n){ o.nx(); v2.push(emitDiv(o,p[n].t,p[n].a,parseK(p[n].k),n,n)); });
    if(!same(v2[0],v2[1])) throw new Error('同じ物質の問題なのに密度がちがう');
    o.nx(); o.fig(X(ctx2,{done:true,res:v2.map(dec),win:-1}));
    o.st('どちらも '+dec(v2[0])+'g/cm³ → {a|同じ物質と考えられる}');
    var nm2=lookup(v2[0]); if(!nm2) throw new Error('表に無い密度');
    o.nx(); o.fig({type:'table',val:dec(v2[0]),hl:nm2,done:true});
    o.st('密度の表で '+dec(v2[0])+'g/cm³ なのは {a|'+nm2+'}');
    r.ans=[{v:'考えられる'},{pre:'物質',v:nm2}];
  }else if(p.y==='fl'){
    var liqs=p.liqs||['水'], objs=p.objs||[{n:'',t:p.t,a:p.a,k:p.k}], dens=[];
    if(!p.objs){ r.cond='質量 '+p.t+'g、体積 '+p.a+'cm³ の物体'; r.ask='密度と、水に浮くか しずむか'; }
    r.tip='密度を出して、'+liqs.map(function(n){ return n+'（'+LIQ[n].d+'g/cm³）'; }).join('・')+'とくらべる。小さいと浮く';
    var bk=o.fig({type:'beaker',liqs:liqs,objs:objs.map(function(b){ return {n:b.n,col:p.obj}; })});
    o.nx(); o.st(fPer(C),'物体の密度と、液体の密度をくらべる');
    objs.forEach(function(b){ o.nx(); dens.push(emitDiv(o,b.t,b.a,parseK(b.k),b.n||'x',b.n)); });
    o.nx(); o.fig(X(bk,{done:true,res:dens.map(dec)}));
    var words=[];
    if(p.objs){
      var up=[], dn=[];
      objs.forEach(function(b,k){ (lt(dens[k],num(LIQ[liqs[0]].d))?up:dn).push(b.n+' '+dec(dens[k])); });
      o.st(up.join('・')+' は 1 より小さいので浮く。'+dn.join('・')+' は 1 より大きいのでしずむ');
      var who=objs.filter(function(b,k){ return lt(dens[k],num(LIQ[liqs[0]].d)); }).map(function(b){ return b.n; });
      o.st('浮くのは {a|'+who.join(' と ')+'}');
      r.ans=[{v:who.join('と')}];
    }else{
      liqs.forEach(function(n){
        var up2=lt(dens[0],num(LIQ[n].d)), w2=up2?'浮く':'しずむ';
        if(same(dens[0],num(LIQ[n].d))) throw new Error('液体と同じ密度');
        o.st(n+'：'+dec(dens[0])+(up2?' ＜ ':' ＞ ')+LIQ[n].d+'（'+n+'の密度）だから {a|'+w2+'}');
        words.push({pre:liqs.length>1?n:'',v:w2});
      });
      r.ans=(p.q?[]:[{pre:'密度',v:dec(dens[0]),u:'g/cm³'}]).concat(words);
    }
  }else throw new Error('問題の種類が読めない: '+p.y);
  r.steps=o.steps; r.figs=o.figs; r.maxPh=o.ph; r.chains=o.chains;
  r.ansText=r.ans.map(function(a){ return (a.pre?a.pre+' ':'')+a.v+(a.u||''); }).join('、');
  if(!r.q) r.q=r.cond+'。'+r.ask+'を求めよう';
  return r;
}

/* ===================== 照合（テストが使う） ===================== */
function check(r){
  var err=[];
  r.steps.forEach(function(s,i){
    if(s.m!=='m') return;
    var want=r.chains[s.g];
    if(!want){ err.push('行'+(i+1)+': 計算のまとまり '+s.g+' が無い'); return; }
    plain(s.x).split('＝').map(function(x){ return x.trim(); }).filter(Boolean).forEach(function(part){
      try{ var v=evalx(part); if(!same(v,want)) err.push('行'+(i+1)+': 「'+part+'」が '+dec(want)+' にならない'); }
      catch(ex){ err.push('行'+(i+1)+': '+ex.message); }
    });
  });
  for(var ph=0;ph<=r.maxPh+1;ph++){ try{ figSVG(r.figs,ph,ph-1); }catch(ex){ err.push('図が描けない（段階 '+ph+'）'+ex.message); } }
  return err;
}
function html(s){ return String(s).replace(/\{([bgorak])\|([^{}]*)\}/g,'<span class="kc kc-$1">$2</span>'); }
function plain(s){ return String(s).replace(/\{[a-z]\|([^{}]*)\}/g,'$1'); }

/* ===================== 図（SVG） ===================== */
var COL={b:'#2C5F8A',r:'#C73E2E',g:'#3E8E5A',o:'#D9822B',a:'#C73E2E',k:'#33312B',s:'#8B877C'};
var TINT={b:'#E4EEF7',r:'#FBE4E0',g:'#E1F1E6',o:'#FCEBD9',k:'#FFFFFF',a:'#FBE4E0'};
var FF=' font-family="Arial,Helvetica,sans-serif"';
var FJ=' font-family="BIZ UDPGothic,Hiragino Kaku Gothic ProN,Yu Gothic,Meiryo,sans-serif"';
function cw(s,fs){
  var w=0; s=String(s);
  for(var i=0;i<s.length;i++){ var c=s.charAt(i);
    w+=c==='.'?0.28:/[0-9]/.test(c)?0.56:/[×÷+−＋-]/.test(c)?0.6:/[a-zA-Z/]/.test(c)?0.5:/[²³]/.test(c)?0.35:/[ ]/.test(c)?0.28:1; }
  return w*fs;
}
function f1(v){ return Math.round(v*10)/10; }
function aA(on,d){ return on?' class="md-a" style="animation-delay:'+d.toFixed(2)+'s"':''; }
function aL(on,d){ return on?' class="md-l" pathLength="1" style="animation-delay:'+d.toFixed(2)+'s"':''; }
function aM(on,dx,dy,d,inner){ return on?'<g class="md-m" style="--dx:'+f1(dx)+'px;--dy:'+f1(dy)+'px;animation-delay:'+(d||0).toFixed(2)+'s">'+inner+'</g>':inner; }
function wrap(W,H,body,lab){ return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+f1(W)+' '+f1(H)+'" width="'+f1(W)+'" height="'+f1(H)+'" role="img" aria-label="'+(lab||'解説の図')+'">'+body+'</svg>'; }
function tx(x,y,s,fs,col,opt){ opt=opt||{};
  return '<text x="'+f1(x)+'" y="'+f1(y)+'" text-anchor="'+(opt.an||'middle')+'" font-size="'+fs+'"'+(opt.b===false?'':' font-weight="bold"')+' fill="'+col+'"'+(opt.j?FJ:FF)+(opt.anim||'')+'>'+s+'</text>'; }
function arrowHead(x1,y1,x2,y2,c,an,d){
  var dx=x2-x1, dy=y2-y1, L=Math.sqrt(dx*dx+dy*dy)||1, ux=dx/L, uy=dy/L, bx=x2-ux*8, by=y2-uy*8;
  return '<path d="M'+f1(x2)+' '+f1(y2)+'L'+f1(bx-uy*4.5)+' '+f1(by+ux*4.5)+'L'+f1(bx+uy*4.5)+' '+f1(by-ux*4.5)+'Z" fill="'+c+'"'+aA(an,d)+'/>';
}
function rng(seed){ var a=seed>>>0; return function(){ a=(a+0x6D2B79F5)>>>0; var t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }

/* 数の箱の段（くふうの計算）。上の段から線でつなぎ、朱の数（×4 など）を線のわきに書く */
function figRows(f,ph,prev){
  var W=380, RH=64, y0=8, BH=32, FS=18, GAP=7, n=f.rows.length, H=y0+(n-1)*RH+BH+8;
  var lay=f.rows.map(function(r,ri){
    var ws=r.t.map(function(t){ return t.op?16:Math.max(44,cw(t.s,FS)+20); });
    var tot=ws.reduce(function(a,b){ return a+b; },0)+GAP*(ws.length-1), x=(W-tot)/2, y=y0+ri*RH;
    return ws.map(function(w){ var o={x:x,w:w,cx:x+w/2,y:y}; x+=w+GAP; return o; });
  });
  var o='';
  for(var ri=0;ri<n&&ri<=ph;ri++){
    var r=f.rows[ri], an=ri>prev, hasL=r.links&&r.links.length;
    (r.links||[]).forEach(function(lk,li){
      var a=lay[ri-1][lk[0]], b=lay[ri][lk[1]], x1=a.cx, y1=a.y+BH+3, x2=b.cx, y2=b.y-3, c=lk[2]?COL.r:COL.s, d=0.05+li*0.1;
      o+='<path d="M'+f1(x1)+' '+f1(y1)+'L'+f1(x2)+' '+f1(y2)+'" fill="none" stroke="'+c+'" stroke-width="2"'+aL(an,d)+'/>';
      o+=arrowHead(x1,y1,x2,y2,c,an,d+0.45);
      if(lk[2]){ var mx=(x1+x2)/2, my=(y1+y2)/2, left=x2<=x1&&mx<W/2||mx<W/2-20;
        o+='<text x="'+f1(mx+(left?-7:7))+'" y="'+f1(my+5)+'" text-anchor="'+(left?'end':'start')+'" font-size="14" font-weight="bold" fill="'+COL.r+'"'+(/[ぁ-ん]/.test(lk[2])?FJ:FF)+aA(an,d+0.3)+'>'+lk[2]+'</text>'; }
    });
    r.t.forEach(function(t,ti){
      var p=lay[ri][ti], dd=(hasL?0.55:0.05)+ti*0.05;
      if(t.op){ o+=tx(p.cx,p.y+BH/2+7,t.s,FS,COL.k,{b:false,anim:aA(an,dd)}); return; }
      var c=t.c||'k', isA=c==='a';
      o+='<g'+aA(an,dd)+'><rect x="'+f1(p.x)+'" y="'+f1(p.y)+'" width="'+f1(p.w)+'" height="'+BH+'" rx="7" fill="'+TINT[c]+'" stroke="'+(c==='k'?COL.s:COL[c])+'" stroke-width="'+(isA?3:c==='k'?1.4:2.2)+'"/>'
        +tx(p.cx,p.y+BH/2+7,t.s,FS,isA?COL.r:COL.k)+'</g>';
    });
  }
  return wrap(W,H,o,'計算のくふうの図');
}

/* 2本の数直線（上＝人口・質量、下＝面積・体積。0・1・いくつ分） */
function figDL(f,ph,prev){
  var C=f.C, W=380, H=204, xL=96, xR=370, yT=80, yB=128, x1=168, xn=322, o='';
  var an1=1>prev, an2=2>prev;
  o+=tx(8,yT+5,C.T,14,COL.b,{an:'start',j:true})+tx(8,yT+21,'（'+C.tu+'）',11,COL.s,{an:'start',j:true,b:false});
  o+=tx(8,yB+5,C.A,14,COL.o,{an:'start',j:true})+tx(8,yB+21,'（'+C.au+'）',11,COL.s,{an:'start',j:true,b:false});
  [[yT,COL.b],[yB,COL.o]].forEach(function(L){
    o+='<line x1="'+xL+'" y1="'+L[0]+'" x2="'+(xR-6)+'" y2="'+L[0]+'" stroke="'+L[1]+'" stroke-width="2.4"/>';
    o+='<path d="M'+xR+' '+L[0]+'L'+(xR-9)+' '+(L[0]-4.5)+'L'+(xR-9)+' '+(L[0]+4.5)+'Z" fill="'+L[1]+'"/>';
    [xL,x1,xn].forEach(function(x){ o+='<line x1="'+x+'" y1="'+(L[0]-6)+'" x2="'+x+'" y2="'+(L[0]+6)+'" stroke="'+COL.k+'" stroke-width="2"/>'; });
  });
  [x1,xn].forEach(function(x){ o+='<line x1="'+x+'" y1="'+(yT+8)+'" x2="'+x+'" y2="'+(yB-8)+'" stroke="#B9B4A7" stroke-width="1.4" stroke-dasharray="4 4"/>'; });
  function val(x,y,v,c,top,ask){
    var yy=top?y-12:y+24;
    if(v!==null&&v!==undefined) return tx(x,yy,v,17,c);
    if(ph>=2&&f.res) return tx(x,yy,f.res,18,COL.r,{anim:aA(an2,0.15)});
    var w=34; return '<rect x="'+(x-w/2)+'" y="'+(yy-17)+'" width="'+w+'" height="23" rx="5" fill="#FFF" stroke="'+COL.r+'" stroke-width="2.2"/>'+tx(x,yy,'?',17,COL.r);
  }
  o+=tx(xL,yT-12,'0',15,COL.s)+tx(xL,yB+24,'0',15,COL.s);
  o+=val(x1,yT,f.per,COL.g,true)+val(xn,yT,f.tot,COL.b,true);
  o+=tx(x1,yB+24,'1',17,COL.o)+val(xn,yB,f.amt,COL.o,false);
  if(ph>=1){
    var lab=f.ask==='per'?'÷'+f.amt:f.ask==='tot'?'×'+f.amt:'×?', from=f.ask==='per'?xn:x1, to=f.ask==='per'?x1:xn, mx=(x1+xn)/2;
    [[yT-30,yT-76,yT-56],[yB+34,yB+80,yB+64]].forEach(function(A,k){
      var d=0.1+k*0.25;
      o+='<path d="M'+from+' '+A[0]+'Q'+mx+' '+A[1]+' '+to+' '+A[0]+'" fill="none" stroke="'+COL.r+'" stroke-width="2.2"'+aL(an1,d)+'/>';
      o+=arrowHead(mx,A[1],to,A[0],COL.r,an1,d+0.5);
      o+=tx(mx,k?A[2]+2:A[2]+4,lab,16,COL.r,{anim:aA(an1,d+0.4)});
    });
  }
  return wrap(W,H,o,'2本の数直線');
}

/* ---- 人の点：かたよった置き方 → ならした置き方 ----
   ならした置き方（dst）と同じ数の点を、かたよった置き方（src）で作り、近い点どうしを組にして動かす */
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
/* x,y,w,h の長方形に m こを、行ごとの数をそろえて等間隔に並べる */
function evenPts(x,y,w,h,m){
  var out=[], rows, r, i, c;
  if(m<=0) return out;
  rows=Math.max(1,Math.min(m,Math.round(Math.sqrt(m*h/w))));
  for(r=0;r<rows;r++){
    c=Math.floor(m*(r+1)/rows)-Math.floor(m*r/rows);
    for(i=0;i<c;i++) out.push([x+(i+0.5)*w/c,y+(r+0.5)*h/rows]);
  }
  return out;
}
/* 2つのかたまり（大きいほうに7割。どちらも左右の片がわ寄りで、反対がわは すいている）。点どうしは重ならないように少しずつ押しはなす */
function biasPts(R,x,y,w,h,m,rad){
  var flip=R()<0.5, cs=[[0.18+R()*0.14,0.28+R()*0.3],[0.5+R()*0.14,0.45+R()*0.3]], out=[], i, k, it;
  if(flip){ cs[0][0]=1-cs[0][0]; cs[1][0]=1-cs[1][0]; }
  var big=Math.ceil(m*0.7), sx=w*0.11+3, sy=h*0.11+3, lo=rad+1;
  for(i=0;i<m;i++){
    var c=cs[i<big?0:1], q=i<big?1:0.7;
    out.push([x+c[0]*w+(R()+R()+R()-1.5)*1.4*sx*q, y+c[1]*h+(R()+R()+R()-1.5)*1.4*sy*q]);
  }
  var dmin=rad*2.25;
  for(it=0;it<40;it++){
    for(i=0;i<m;i++) for(k=i+1;k<m;k++){
      var dx=out[k][0]-out[i][0], dy=out[k][1]-out[i][1], d=Math.sqrt(dx*dx+dy*dy);
      if(d>=dmin) continue;
      if(d<0.01){ dx=R()-0.5; dy=R()-0.5; d=Math.sqrt(dx*dx+dy*dy)||1; }
      var push=(dmin-d)/2/d;
      out[i][0]-=dx*push; out[i][1]-=dy*push; out[k][0]+=dx*push; out[k][1]+=dy*push;
    }
    for(i=0;i<m;i++){ out[i][0]=clamp(out[i][0],x+lo,x+w-lo); out[i][1]=clamp(out[i][1],y+lo,y+h-lo); }
  }
  return out;
}
/* dst の各点に、近い src を1つずつ（かたまりから遠い dst から先に選ぶ） */
function crowd(seed,x,y,w,h,dst,rad){
  var R=rng(seed), m=dst.length, src=biasPts(R,x,y,w,h,m,rad), used=[], gx=0, gy=0, i;
  src.forEach(function(p){ gx+=p[0]/m; gy+=p[1]/m; });
  var ord=dst.map(function(p,j){ return j; }).sort(function(a,b){
    function d(j){ var dx=dst[j][0]-gx, dy=dst[j][1]-gy; return dx*dx+dy*dy; }
    return d(b)-d(a)||a-b; });
  var pick=[];
  ord.forEach(function(j){
    var best=-1, bd=1e9;
    for(i=0;i<m;i++){ if(used[i]) continue; var dx=src[i][0]-dst[j][0], dy=src[i][1]-dst[j][1], dd=dx*dx+dy*dy; if(dd<bd){ bd=dd; best=i; } }
    used[best]=true; pick[j]=best;
  });
  return dst.map(function(p,j){ return {x:p[0],y:p[1],sx:src[pick[j]][0],sy:src[pick[j]][1],d:R()*0.4}; });
}
/* ph 0＝かたよった位置、1 から＝ならした位置（an のときは かたよった位置から動いてくる） */
function dotsSVG(P,ph,an,rad,col){
  var o='';
  P.forEach(function(p){
    if(ph<1){ o+='<circle cx="'+f1(p.sx)+'" cy="'+f1(p.sy)+'" r="'+f1(rad)+'" fill="'+col+'"/>'; return; }
    o+=aM(an,p.sx-p.x,p.sy-p.y,p.d,'<circle cx="'+f1(p.x)+'" cy="'+f1(p.y)+'" r="'+f1(rad)+'" fill="'+col+'"/>');
  });
  return o;
}

/* 部屋（人とます目）。2部屋ならくらべる。
   段階 0＝人がかたよっている／1＝ならす（点が動く）／2＝1m² のます目／3＝1m² あたりの答え */
function figRoom(f,ph,prev){
  var Rm=f.rooms, two=Rm.length>1, W=380, mw=0, mh=0, o='';
  Rm.forEach(function(r){ mw=Math.max(mw,r.w); mh=Math.max(mh,r.h); });
  var s=two?Math.min(26,160/mw,124/mh):Math.min(34,300/mw,150/mh), top=34, H=top+mh*s+(two?68:50);
  var anS=1>prev, anG=2>prev, anR=3>prev;
  Rm.forEach(function(r,i){
    var cx=two?(i?285:95):190, w=r.w*s, h=r.h*s, x0=cx-w/2, y0=top, area=r.w*r.h;
    o+=tx(cx,22,(r.name?r.name+'　':'')+area+'m²・'+r.n+'人',15,COL.k,{j:true});
    o+='<rect x="'+f1(x0)+'" y="'+y0+'" width="'+f1(w)+'" height="'+f1(h)+'" fill="#FFFDF5" stroke="'+COL.k+'" stroke-width="2.2"/>';
    if(ph>=2){
      for(var a=1;a<r.w;a++) o+='<line x1="'+f1(x0+a*s)+'" y1="'+y0+'" x2="'+f1(x0+a*s)+'" y2="'+f1(y0+h)+'" stroke="#B9B4A7" stroke-width="1.2"'+aL(anG,0.03*a)+'/>';
      for(var b=1;b<r.h;b++) o+='<line x1="'+f1(x0)+'" y1="'+f1(y0+b*s)+'" x2="'+f1(x0+w)+'" y2="'+f1(y0+b*s)+'" stroke="#B9B4A7" stroke-width="1.2"'+aL(anG,0.03*b+0.2)+'/>';
      o+=tx(cx,y0+h+18,'1m² が '+area+'こ',13,COL.o,{j:true,anim:aA(anG,0.5)});
    }
    var sp=Math.sqrt(w*h/r.n), rad=Math.max(2.6,Math.min(4.2,sp*0.26));
    var pad=rad+2, dst=evenPts(x0+pad,y0+pad,w-2*pad,h-2*pad,r.n);
    o+=dotsSVG(crowd(r.w*131+r.h*17+r.n*7+i,x0,y0,w,h,dst,rad),ph,anS,rad,COL.b);
    if(ph===0) o+=tx(cx,y0+h+18,'人が かたよっている',13,COL.s,{j:true});
    else if(ph===1) o+=tx(cx,y0+h+18,'ならすと…',13,COL.s,{j:true,anim:aA(anS,0.9)});
    if(ph>=3&&f.res){
      var v=two?f.res[i]:f.res, isW=two&&f.win===i;
      o+=tx(cx,y0+h+(two?40:38),f.by==='inv'?'1人あたり '+v+'m²':'1m²あたり '+v+'人',15,isW?COL.r:COL.g,{j:true,anim:aA(anR,0.1+i*0.2)});
      if(isW){
        o+='<rect x="'+f1(x0-4)+'" y="'+(y0-4)+'" width="'+f1(w+8)+'" height="'+f1(h+8)+'" rx="4" fill="none" stroke="'+COL.r+'" stroke-width="3.5"'+aA(anR,0.6)+'/>';
        o+=tx(cx,y0+h+60,'こんでいる',14,COL.r,{j:true,anim:aA(anR,0.7)});
      }
    }
  });
  return wrap(W,H,o,'部屋のこみぐあいの図');
}

/* 町の地図（1km² のます目と、人口を表す点）。
   横×たて＝面積（2.5km² なら 2.5×1 で、さいごのます目は半分）。1km² に k こ、点1こ＝人口密度÷k 人。
   段階 0＝人がかたよって住んでいる／1＝ならす／2＝1km² のます目／3＝人口密度 */
function mapShape(a){
  var A=+a, best=null, h;
  if(A%1) return [A,1];
  for(h=1;h*h<=A;h++){
    if(A%h) continue;
    var w=A/h, s=Math.min(64,340/w,140/h);
    if(!best||s>best[2]+0.01) best=[w,h,s];
  }
  return [best[0],best[1]];
}
function mapPer(t,a){
  var A=+a, dens=+t/A, best=null;
  [1,2,3,4,5,6,8,9,10,12,16].forEach(function(k){
    var tot=k*A;
    if(dens%k||tot%1||tot<15||tot>130) return;
    var sc=Math.abs(tot-60);
    if(!best||sc<best.sc) best={k:k,sc:sc};
  });
  if(!best) throw new Error('町の図の点の数が決まらない: '+t+'人・'+a+'km²');
  return {k:best.k,u:dens/best.k};
}
var DOT='<tspan fill="#2C5F8A">●</tspan>';
function figMap(f,ph,prev){
  var W=380, sh=mapShape(f.a), mw=sh[0], mhh=sh[1], s=Math.min(64,340/mw,140/mhh), dk=mapPer(f.t,f.a);
  var w=mw*s, h=mhh*s, x0=(W-w)/2, y0=34, H=y0+h+72, o='', anS=1>prev, anG=2>prev, anR=3>prev, c, r;
  o+=tx(W/2,22,'人口 '+f.t+'人・面積 '+f.a+'km²',15,COL.k,{j:true});
  o+='<rect x="'+f1(x0)+'" y="'+y0+'" width="'+f1(w)+'" height="'+f1(h)+'" rx="3" fill="#EEF3E4" stroke="'+COL.k+'" stroke-width="2.2"/>';
  if(ph>=2){
    var d=0;
    for(c=1;c<mw;c++,d++) o+='<line x1="'+f1(x0+c*s)+'" y1="'+y0+'" x2="'+f1(x0+c*s)+'" y2="'+f1(y0+h)+'" stroke="#9FB08E" stroke-width="1.2"'+aL(anG,Math.min(0.5,0.02*d))+'/>';
    for(r=1;r<mhh;r++) o+='<line x1="'+f1(x0)+'" y1="'+f1(y0+r*s)+'" x2="'+f1(x0+w)+'" y2="'+f1(y0+r*s)+'" stroke="#9FB08E" stroke-width="1.2"'+aL(anG,0.2+0.03*r)+'/>';
    o+=tx(W/2,y0+h+18,'1km² のます目が '+f.a+'こ'+(mw%1?'ぶん':''),13,COL.o,{j:true,anim:aA(anG,0.5)});
  }
  /* ならした置き方：ます目ごとに k こ（半分のます目には k÷2 こ） */
  var dst=[], sp=s/Math.sqrt(dk.k), rad=Math.max(2.2,Math.min(4.2,sp*0.26)), pad=Math.min(rad+1,s*0.12);
  for(r=0;r<mhh;r++) for(c=0;c<Math.ceil(mw);c++){
    var cwd=Math.min(1,mw-c);
    dst=dst.concat(evenPts(x0+c*s+pad,y0+r*s+pad,cwd*s-2*pad,s-2*pad,Math.round(dk.k*cwd)));
  }
  o+=dotsSVG(crowd(Math.round(f.t/7+f.a*31),x0,y0,w,h,dst,rad),ph,anS,rad,COL.b);
  if(ph>=2){
    var hc=Math.floor((Math.ceil(mw)-1)/2), hr=Math.floor((mhh-1)/2);
    o+='<rect x="'+f1(x0+hc*s)+'" y="'+f1(y0+hr*s)+'" width="'+f1(s)+'" height="'+f1(s)+'" fill="none" stroke="'+COL.r+'" stroke-width="2.6"'+aA(anG,0.7)+'/>';
  }
  if(ph===0) o+=tx(W/2,y0+h+18,'人が かたよって住んでいる（'+DOT+' 1こ ＝ '+dk.u+'人）',13,COL.s,{j:true});
  else if(ph===1) o+=tx(W/2,y0+h+18,'町全体に ならすと…',13,COL.s,{j:true,anim:aA(anS,0.9)});
  if(ph>=3&&f.res){
    o+=tx(W/2,y0+h+42,'1km² あたり '+f.res+'人',16,COL.r,{j:true,anim:aA(anR,0.1)});
    o+=tx(W/2,y0+h+64,'（1km² に '+DOT+' '+(dk.k===1?'1こずつ':dk.k+'こ')+'。'+DOT+' 1こ ＝ '+dk.u+'人）',12,COL.s,{j:true,b:false,anim:aA(anR,0.4)});
  }
  return wrap(W,H,o,'町の人口密度の図');
}

/* 直方体を 1cm³ の立方体に分ける（d＝[たて,横,高さ]。前の面の横はば＝横、おく行き＝たて） */
function figCube(f,ph,prev){
  var b=+f.d[0], a=+f.d[1], c=+f.d[2], W=380, H=214, o='';
  var u=Math.min(34,190/(a+0.45*b),128/(c+0.3*b)), dx=0.433*u, dy=-0.25*u, X0=52, Y0=180, an1=1>prev, an2=2>prev;
  var V=dec(vol(f.d)), frac=!isInt(vol(f.d));
  function P(x,y){ return f1(x)+' '+f1(y); }
  var ft=Y0-c*u;
  o+='<path d="M'+P(X0,ft)+'L'+P(X0+a*u,ft)+'L'+P(X0+a*u+b*dx,ft+b*dy)+'L'+P(X0+b*dx,ft+b*dy)+'Z" fill="#F1F0EC" stroke="'+COL.k+'" stroke-width="2"/>';
  o+='<path d="M'+P(X0+a*u,ft)+'L'+P(X0+a*u,Y0)+'L'+P(X0+a*u+b*dx,Y0+b*dy)+'L'+P(X0+a*u+b*dx,ft+b*dy)+'Z" fill="#D8D5CD" stroke="'+COL.k+'" stroke-width="2"/>';
  o+='<rect x="'+f1(X0)+'" y="'+f1(ft)+'" width="'+f1(a*u)+'" height="'+f1(c*u)+'" fill="#E6E4DE" stroke="'+COL.k+'" stroke-width="2"/>';
  o+=tx(X0+a*u/2,Y0+20,f.d[1]+'cm',14,COL.k);
  o+=tx(X0-7,ft+c*u/2+5,f.d[2]+'cm',14,COL.k,{an:'end'});
  o+=tx(X0+a*u+b*dx/2+8,Y0+b*dy/2+16,f.d[0]+'cm',14,COL.k,{an:'start'});
  if(f.mode==='per') o+=tx(W-8,26,'質量 '+f.mass+'g',16,COL.b,{an:'end',j:true});
  else o+=tx(W-8,26,'1cm³ あたり '+f.per+'g',15,COL.g,{an:'end',j:true});
  if(ph>=1){
    var g='', i, d=0;
    for(i=1;i<a;i++,d++) g+='<line x1="'+f1(X0+i*u)+'" y1="'+f1(ft)+'" x2="'+f1(X0+i*u)+'" y2="'+Y0+'" stroke="#8B877C" stroke-width="1.2"'+aL(an1,0.03*d)+'/>';
    for(i=1;i<c;i++,d++) g+='<line x1="'+X0+'" y1="'+f1(Y0-i*u)+'" x2="'+f1(X0+a*u)+'" y2="'+f1(Y0-i*u)+'" stroke="#8B877C" stroke-width="1.2"'+aL(an1,0.03*d)+'/>';
    for(i=1;i<a;i++,d++) g+='<line x1="'+f1(X0+i*u)+'" y1="'+f1(ft)+'" x2="'+f1(X0+i*u+b*dx)+'" y2="'+f1(ft+b*dy)+'" stroke="#8B877C" stroke-width="1.2"'+aL(an1,0.03*d)+'/>';
    for(i=1;i<b;i++,d++) g+='<line x1="'+f1(X0+i*dx)+'" y1="'+f1(ft+i*dy)+'" x2="'+f1(X0+a*u+i*dx)+'" y2="'+f1(ft+i*dy)+'" stroke="#8B877C" stroke-width="1.2"'+aL(an1,0.03*d)+'/>';
    for(i=1;i<b;i++,d++) g+='<line x1="'+f1(X0+a*u+i*dx)+'" y1="'+f1(ft+i*dy)+'" x2="'+f1(X0+a*u+i*dx)+'" y2="'+f1(Y0+i*dy)+'" stroke="#8B877C" stroke-width="1.2"'+aL(an1,0.03*d)+'/>';
    for(i=1;i<c;i++,d++) g+='<line x1="'+f1(X0+a*u)+'" y1="'+f1(Y0-i*u)+'" x2="'+f1(X0+a*u+b*dx)+'" y2="'+f1(Y0-i*u+b*dy)+'" stroke="#8B877C" stroke-width="1.2"'+aL(an1,0.03*d)+'/>';
    o+=g+tx(W-8,52,'1cm³ が '+V+'こ'+(frac?'ぶん':''),15,COL.o,{an:'end',j:true,anim:aA(an1,0.4)});
  }
  if(ph>=2){
    var ux=W-30-1.433*u, uy=Y0-u, sx=X0+(a-1)*u, sy=ft;
    var cube='<path d="M'+P(ux,uy)+'L'+P(ux+u,uy)+'L'+P(ux+u+dx,uy+dy)+'L'+P(ux+dx,uy+dy)+'Z" fill="#F1F0EC" stroke="'+COL.r+'" stroke-width="2"/>'
      +'<path d="M'+P(ux+u,uy)+'L'+P(ux+u,uy+u)+'L'+P(ux+u+dx,uy+u+dy)+'L'+P(ux+u+dx,uy+dy)+'Z" fill="#D8D5CD" stroke="'+COL.r+'" stroke-width="2"/>'
      +'<rect x="'+f1(ux)+'" y="'+f1(uy)+'" width="'+f1(u)+'" height="'+f1(u)+'" fill="#FBE4E0" stroke="'+COL.r+'" stroke-width="2"/>';
    o+=aM(an2,sx-ux,sy-uy,0,cube);
    var lab=f.mode==='per'?(f.res||'?')+'g':f.per+'g';
    o+=tx(W-6,Y0+24,'1cm³ → '+lab,15,f.mode==='per'?COL.r:COL.g,{an:'end',j:true,anim:aA(an2,0.8)});
    if(f.mode==='tot'&&f.res) o+=tx(W-8,78,'質量 '+f.res+'g',17,COL.r,{an:'end',j:true,anim:aA(an2,1)});
  }
  return wrap(W,H,o,'直方体を 1cm³ に分ける図');
}

/* ビーカー（液体）と物体。done で浮く・しずむ位置へ動く */
function figBeaker(f,ph,prev){
  var L=f.liqs, n=L.length, W=380, H=238, top=60, bh=128, bw=n>1?150:210, S=30, o='', an1=1>prev;
  L.forEach(function(nm,i){
    var lq=LIQ[nm], cx=n>1?(i?285:95):190, x0=cx-bw/2, x1=cx+bw/2, bot=top+bh, lev=top+34;
    o+='<rect x="'+(x0+1.5)+'" y="'+lev+'" width="'+(bw-3)+'" height="'+(bot-lev-1.5)+'" rx="4" fill="'+lq.fill+'"/>';
    o+='<line x1="'+(x0+1)+'" y1="'+lev+'" x2="'+(x1-1)+'" y2="'+lev+'" stroke="#7BA7C9" stroke-width="1.6"/>';
    o+='<path d="M'+(x0-6)+' '+(top-4)+'L'+x0+' '+top+'L'+x0+' '+(bot-6)+'Q'+x0+' '+bot+' '+(x0+6)+' '+bot+'L'+(x1-6)+' '+bot+'Q'+x1+' '+bot+' '+x1+' '+(bot-6)+'L'+x1+' '+top+'L'+(x1+6)+' '+(top-4)+'" fill="none" stroke="'+COL.k+'" stroke-width="2.4"/>';
    o+=tx(cx,bot+20,nm+'（'+lq.d+'g/cm³）',14,COL.k,{j:true});
    var m=f.objs.length, res=[];
    f.objs.forEach(function(ob,k){
      var ox=cx+(k-(m-1)/2)*(S+16)-S/2, hy=top-S-12, fill=ob.col==='氷'?'#EEF7FD':ob.col==='鉄'?'#A9AEB4':ob.col==='丸太'?'#C9A27A':'#E2C98F';
      var body=function(y){ return '<rect x="'+f1(ox)+'" y="'+f1(y)+'" width="'+S+'" height="'+S+'" rx="3" fill="'+fill+'" stroke="'+COL.k+'" stroke-width="2"/>'+(ob.n?tx(ox+S/2,y+S/2+6,ob.n,15,COL.k):''); };
      if(ph<1||!f.res){ o+=body(hy)+(ob.n?'':tx(ox+S/2,hy+S/2+6,'?',16,COL.r)); return; }
      var dd=num(f.res[k]), dl=num(lq.d), up=lt(dd,dl);
      var fy=up?lev-S*(1-(dd[0]/dd[1])/(dl[0]/dl[1])):bot-3-S;
      o+=aM(an1,0,hy-fy,0.1+k*0.15,body(fy));
      res.push((ob.n?ob.n+' ':'')+(up?'浮く':'しずむ'));
    });
    if(ph>=1&&f.res) o+=tx(cx,bot+42,res.join('・'),15,COL.r,{j:true,anim:aA(an1,1.1)});
  });
  return wrap(W,H,o,'液体に入れた物体の図');
}

/* 密度の表。done で求めた密度の行を囲む */
function figTable(f,ph,prev){
  var W=380, rh=21, y0=48, x0=78, x1=302, H=y0+rh*(DENS.length+1)+10, o='', an1=1>prev;
  o+=tx(W/2,24,'求めた密度　'+f.val+' g/cm³',16,COL.g,{j:true});
  o+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+rh+'" fill="#EFEDE6" stroke="'+COL.k+'" stroke-width="1.2"/>';
  o+=tx((x0+200)/2,y0+15,'物質',13,COL.k,{j:true})+tx((200+x1)/2,y0+15,'密度（g/cm³）',13,COL.k,{j:true});
  DENS.forEach(function(d,i){
    var y=y0+rh*(i+1);
    o+='<rect x="'+x0+'" y="'+y+'" width="'+(x1-x0)+'" height="'+rh+'" fill="#FFF" stroke="'+COL.k+'" stroke-width="1.2"/>';
    o+='<line x1="200" y1="'+y+'" x2="200" y2="'+(y+rh)+'" stroke="'+COL.k+'" stroke-width="1.2"/>';
    o+=tx((x0+200)/2,y+15,d[0],14,COL.k,{j:true,b:false})+tx((200+x1)/2,y+15,d[1],14,COL.k,{b:false});
    if(ph>=1&&d[0]===f.hl){
      o+='<rect x="'+(x0-3)+'" y="'+(y-2)+'" width="'+(x1-x0+6)+'" height="'+(rh+4)+'" rx="4" fill="none" stroke="'+COL.r+'" stroke-width="3"'+aA(an1,0.1)+'/>';
      o+=tx(x1+10,y+16,'← これ',14,COL.r,{an:'start',j:true,anim:aA(an1,0.4)});
    }
  });
  return wrap(W,H,o,'密度の表');
}

/* 2つをならべてくらべる（町・物体）。done で値の棒 */
function figPair(f,ph,prev){
  var W=380, H=190, o='', an1=1>prev, it=f.items;
  it.forEach(function(t,i){
    var cx=i?285:95;
    o+='<rect x="'+(cx-86)+'" y="8" width="172" height="74" rx="9" fill="#FFF" stroke="'+COL.k+'" stroke-width="1.8"/>';
    o+=tx(cx,32,t.n,17,COL.k,{j:true});
    o+=tx(cx,58,t.C.T+' '+t.t+t.C.tu,13,COL.b,{j:true,b:false})+tx(cx,75,t.C.A+' '+t.a+t.C.au,13,COL.o,{j:true,b:false});
  });
  if(ph>=1&&f.res){
    var v=f.res.map(function(x){ return +x; }), mx=Math.max(v[0],v[1]), bx=56, bmax=230;
    it.forEach(function(t,i){
      var y=104+i*44, w=bmax*v[i]/mx, isW=f.win===i;
      o+=tx(bx-8,y+17,t.n,15,COL.k,{an:'end',j:true});
      o+='<rect x="'+bx+'" y="'+y+'" width="'+f1(w)+'" height="24" rx="4" fill="'+(isW?'#FBE4E0':'#E1F1E6')+'" stroke="'+(isW?COL.r:COL.g)+'" stroke-width="'+(isW?3:2)+'"'+aA(an1,0.1+i*0.25)+'/>';
      o+=tx(bx+w+6,y+18,f.res[i]+(t.C.pu==='人'?'人':t.C.pu),15,isW?COL.r:COL.g,{an:'start',anim:aA(an1,0.3+i*0.25)});
    });
    if(f.win===-1) o+=tx(W/2,186,'同じ密度',15,COL.r,{j:true,anim:aA(an1,0.8)});
  }
  return wrap(W,H,o,'2つをくらべる図');
}

/* 図の部品は ph で切りかわる（from が ph 以下で最後のもの）。done の部品は答えの段階だけを動かす */
var MAXST={dl:2,room:3,map:3,cube:2,beaker:1,table:1,pair:1};
function figSVG(figs,ph,prev){
  if(!figs||!figs.length) return '';
  var part=figs[0];
  figs.forEach(function(f){ if(f.from<=ph) part=f; });
  var lp=ph-part.from, lprev=prev<part.from?-1:prev-part.from;
  if(lp<0) lp=0;
  var m=MAXST[part.type];
  if(part.type!=='rows'){
    if(part.done){ lprev=lprev<0?m-1:m; lp=m; }
    else lp=Math.min(lp,m-1);
  }
  var fn={rows:figRows,dl:figDL,room:figRoom,map:figMap,cube:figCube,beaker:figBeaker,table:figTable,pair:figPair}[part.type];
  if(!fn) throw new Error('図の種類が読めない: '+part.type);
  return fn(part,lp,lprev);
}
/* 印刷用：最後の「場面の図」（数の箱の段ではないもの）を、答えまで出した形で */
function ctxFigSVG(figs){
  var c=null; (figs||[]).forEach(function(f){ if(f.type!=='rows') c=f; });
  if(!c) return '';
  return figSVG([X(c,{from:0})],0,99);
}

return {CH:CH,MATOME:MATOME,DENS:DENS,CTX:CTX,entries:entries,solve:solve,check:check,html:html,plain:plain,
        figSVG:figSVG,ctxFigSVG:ctxFigSVG,evalx:evalx,dec:dec,num:num};
})();
