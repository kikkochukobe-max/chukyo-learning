// @ts-check
// 運動とエネルギーマスター（science_js3_undou_energy）の回帰テスト。
// ①静的問題: 正解が選択肢にある・選択肢の重複なし・id の重複なし（id は「分野_番号」）・講師画面を壊す文字（{ } \ ^ _ < >）なし
// ②生成問題: 全生成関数を300回ずつ回して ①と同じ検査＋図が save_answer.php の figure_is_safe() を通る
//   ＋ params から作り直した問題（解き直し ?retry=1）が元と同じ＋分野が GENERATORS の登録先と一致
// ③答え（100バイト）・問題文（255バイト）が記録の上限に収まる
// ④図から解き直す（ツールの計算は使わない）:
//   合力＝藍の矢2本の先の和にある朱の矢の記号／分力＝藍の矢Fを直線X・Yの方向に分けたX成分／
//   テープ＝図の長さの数字から速さ・速さの変化・運動の種類／打点＝点の数と長さ／
//   浮力＝図のばねばかりの値と問題文の値／ジェットコースター＝朱の点の高さ（いちばん低い・高い・同じ高さ）／
//   道具の仕事＝図のおもりの質量・斜面の長さ・てこの腕の長さと問題文の高さ／斜面の分力・レールの運動エネルギー・
//   仕事率・くいの実験の表（比例か2乗に比例か）は問題文と図の数から計算しなおす
// ⑤8モードとも記述式10問の練習プリントが作れ、選択肢が無いと解けない問い方（「どれか」「ア〜エの何か」）が残らない
// ⚠ 矢印・点は色で見分けている：与えた力＝FIG.ai（藍）、選択肢の矢・点の印＝FIG.shu（朱）、矢の先は stroke の無い polygon の1つ目の点。
//   ツールの図の描き方を変えたらここも合わせる。
const { test, expect } = require('@playwright/test');

const URL = '/learning/science/science_js3_undou_energy.html';
const MODES = ['suichuu', 'gousei', 'hayasa', 'undou', 'shigoto', 'energy', 'utsuri', 'shigen'];

// api/save_answer.php の FIG_TAGS / FIG_ATTRS の写し。PHP側を変えたらここも合わせる
const FIG_TAGS = ['svg','g','line','polyline','polygon','rect','circle','ellipse','path','text','tspan',
  'defs','lineargradient','radialgradient','stop','table','thead','tbody','tr','th','td','caption','div','span','br',
  'b','strong','i','em','u','small','sub','sup'];
const FIG_ATTRS = ['x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','width','height',
  'viewbox','xmlns','preserveaspectratio','fill','stroke','stroke-width','stroke-dasharray',
  'stroke-linecap','stroke-linejoin','font-size','font-family','font-weight','font-style','text-anchor',
  'dominant-baseline','transform','opacity','fill-opacity','class','style','colspan','rowspan',
  'id','offset','stop-color','stop-opacity','gradientunits','gradienttransform','spreadmethod',
  'role','aria-label','paint-order'];

// ---- ページの中で動かす検査（ここから。node の無い環境でもヘッドレスブラウザに貼って回せるよう、関数だけを置く） ----
function checkAll(arg){
  var TAGS=arg.TAGS, ATTRS=arg.ATTRS, N=arg.N||300;
  var err=[], perMode={}, nGen=0;
  var seenE={};
  function E(m){ var k=m.split(':')[0]+m.split(':')[1].slice(0,12); seenE[k]=(seenE[k]||0)+1; if(seenE[k]<=2 && err.length<80) err.push(m); }
  function bytes(s){ return new TextEncoder().encode(String(s)).length; }
  var BAD=/[{}\\^_<>]|F\(|SYS\(|undefined|NaN|Infinity|null/;
  function figSafe(s){
    if(bytes(s)>20000) return 'too big '+bytes(s);
    if(/<!--|<!\[|<\?/.test(s)) return 'comment';
    var tags=s.match(/<[^>]*>/g); if(!tags) return 'no tags';
    for(var i=0;i<tags.length;i++){
      var t=tags[i], m=t.match(/^<\s*\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/); if(!m) return 'bad tag '+t;
      if(TAGS.indexOf(m[1].toLowerCase())<0) return 'tag '+m[1];
      var inner=t.slice(m[0].length).replace(/\/?\s*>$/,'').trim();
      while(inner!==''){
        var a=inner.match(/^([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*"([^"]*)"\s*/); if(!a) return 'attr syntax '+inner.slice(0,40);
        if(ATTRS.indexOf(a[1].toLowerCase())<0) return 'attr '+a[1];
        if(/javascript:|data:|url\s*\(|&#/i.test(a[2])) return 'attr val';
        inner=inner.slice(a[0].length);
      }
    }
    return '';
  }
  function common(q,where){
    if(!q){ E(where+': null'); return false; }
    if(!q.q||!q.c||!q.a||!q.exp) { E(where+': missing field'); return false; }
    if(q.c.indexOf(q.a)<0) E(where+': answer not in choices '+q.a+' / '+q.c.join('|'));
    var u={}; q.c.forEach(function(c){ if(u[c]) E(where+': dup choice '+c+' :: '+q.q); u[c]=1; });
    if(q.c.length<3) E(where+': few choices '+q.c.length+' :: '+q.q);
    if(bytes(q.q)>255) E(where+': q bytes '+bytes(q.q)+' '+q.q);
    if(bytes(q.a)>100) E(where+': a bytes '+bytes(q.a)+' '+q.a);
    q.c.forEach(function(c){ if(bytes(c)>100) E(where+': choice bytes '+c); if(BAD.test(c)) E(where+': bad char choice '+c); });
    if(BAD.test(q.q)) E(where+': bad char q '+q.q);
    if(/undefined|NaN|Infinity/.test(q.exp)) E(where+': bad exp '+q.exp);
    if(q.kq && BAD.test(q.kq)) E(where+': bad kq');
    if(q.ka && bytes(q.ka)>100) E(where+': ka bytes');
    if(!CATS[q.cat]) E(where+': cat '+q.cat);
    if(q.tbl){ var f=figSafe(q.tbl); if(f) E(where+': fig '+f); if(/NaN|undefined|Infinity/.test(q.tbl)) E(where+': fig NaN'); }
    return true;
  }
  /* ---- 固定問題 ---- */
  var ids={};
  BANK.forEach(function(q){
    if(ids[q.id]) E('dup id '+q.id); ids[q.id]=1;
    if(q.id.indexOf(q.cat+'_')!==0) E('id prefix '+q.id);
    common(q,q.id);
    perMode[CAT_MODE[q.cat]]=(perMode[CAT_MODE[q.cat]]||0)+1;
  });
  /* ---- 図から読み直す ---- */
  function svgDoc(s){ var d=document.createElement('div'); d.innerHTML=s; return d; }
  function polys(d,col){ return Array.prototype.filter.call(d.querySelectorAll('polygon'),function(p){ return p.getAttribute('fill')===col && !p.getAttribute('stroke'); })
    .map(function(p){ var a=p.getAttribute('points').split(' ')[0].split(',').map(Number); return a; }); }
  function texts(d,pred){ return Array.prototype.filter.call(d.querySelectorAll('text'),pred).map(function(t){ return {x:+t.getAttribute('x'),y:+t.getAttribute('y'),t:t.textContent,fill:t.getAttribute('fill'),fs:t.getAttribute('font-size')}; }); }
  function near(list,x,y){ var b=null,bd=1e9; list.forEach(function(t){ var dd=Math.hypot(t.x-x,t.y-y); if(dd<bd){bd=dd;b=t;} }); return b; }
  function num(s){ return parseFloat(String(s).replace(/[^\d.\-]/g,'')); }
  function eq(a,b){ return Math.abs(a-b)<1e-6; }
  function figCheck(q,where){
    var p=q.params, d;
    if(p.gen==='go'){
      d=svgDoc(q.tbl); var G=polys(d,FIG.ai), S=polys(d,FIG.shu);
      if(G.length!==2||S.length!==4){ E(where+': go arrows '+G.length+'/'+S.length); return; }
      var tx=G[0][0]+G[1][0]-130, ty=G[0][1]+G[1][1]-130;
      var hit=S.filter(function(s){ return Math.abs(s[0]-tx)<0.6&&Math.abs(s[1]-ty)<0.6; });
      if(hit.length!==1){ E(where+': go sum not unique '+hit.length); return; }
      var lab=near(texts(d,function(t){ return t.getAttribute('fill')===FIG.shu; }),hit[0][0],hit[0][1]+5);
      if(lab.t!==q.a) E(where+': go label '+lab.t+' vs '+q.a);
      /* ほかの候補の矢の先が近すぎない */
      for(var i=0;i<4;i++) for(var j=i+1;j<4;j++) if(Math.hypot(S[i][0]-S[j][0],S[i][1]-S[j][1])<30) E(where+': go cands close');
    }
    if(p.gen==='bu'){
      d=svgDoc(q.tbl); var F=polys(d,FIG.ai)[0]; var fx=(F[0]-130)/20, fy=(130-F[1])/20;
      var ls=Array.prototype.filter.call(d.querySelectorAll('line'),function(l){ return l.getAttribute('stroke-dasharray')==='6 4'; });
      var y=ls[1], dx=(+y.getAttribute('x2')-130), dy=(130-+y.getAttribute('y2'));
      var qq=fy/dy, pp=fx-qq*dx;
      if(!eq(pp,num(q.a))) E(where+': bu '+pp+' vs '+q.a);
    }
    if(p.gen==='tp' && p.ask!=='dots'){
      d=svgDoc(q.tbl); var L=texts(d,function(t){ return t.getAttribute('font-size')==='11'; }).sort(function(a,b){return a.x-b.x;}).map(function(t){ return num(t.t)*10; });
      var exp;
      if(p.ask==='v1') exp=L[p.t]+'cm/s';
      if(p.ask==='vall') exp=nf(L.reduce(function(s,v){return s+v;},0)/L.length)+'cm/s';
      if(p.ask==='diff') exp=nf(Math.abs(L[1]-L[0]))+'cm/s';
      if(p.ask==='kind'){ var df=L[1]-L[0]; for(var k=2;k<L.length;k++) if(!eq(L[k]-L[k-1],df)) E(where+': tp not linear');
        exp=df>0?TP_KIND[0]:df<0?TP_KIND[2]:TP_KIND[1]; }
      if(exp!==q.a) E(where+': tp '+exp+' vs '+q.a);
    }
    if(p.gen==='fu'){
      d=svgDoc(q.tbl); var T=texts(d,function(t){ return t.getAttribute('font-size')==='15'; }).sort(function(a,b){return a.x-b.x;});
      var air=num(T[0].t), wt=T[1].t==='？'?null:num(T[1].t), ex;
      var nums=(q.q.match(/[\d.]+N/g)||[]).map(num);
      if(p.ask==='fu') ex=air-wt;
      if(p.ask==='mizu') ex=air-nums[0];
      if(p.ask==='half') ex=air-2*(air-wt);
      if(p.ask==='deep') ex=nums[0];
      if(!eq(Math.round(ex*1000)/1000,num(q.a))) E(where+': fu '+ex+' vs '+q.a);
    }
    if(p.gen==='cs'){
      d=svgDoc(q.tbl);
      var pts=Array.prototype.filter.call(d.querySelectorAll('circle'),function(c){ return c.getAttribute('fill')===FIG.shu; })
        .map(function(c){ return {x:+c.getAttribute('cx'),y:+c.getAttribute('cy')}; });
      var L2=texts(d,function(t){ return t.getAttribute('fill')===FIG.shu; });
      var pt=pts.map(function(c){ return {y:c.y, l:near(L2,c.x,c.y-10).t}; });
      var ys=pt.map(function(o){return o.y;}), lo=Math.max.apply(null,ys), hi=Math.min.apply(null,ys), ans;
      if(p.ask==='fast'||p.ask==='kmax') ans=pt.filter(function(o){return o.y===lo;});
      else if(p.ask==='slow'||p.ask==='umax') ans=pt.filter(function(o){return o.y===hi;});
      else { var X=pt.filter(function(o){ return q.q.indexOf('点'+o.l+'と')>=0; })[0]; ans=pt.filter(function(o){ return o!==X && o.y===X.y; }); }
      if(ans.length!==1||ans[0].l!==q.a) E(where+': cs '+JSON.stringify(ans)+' vs '+q.a);
      var py=+texts(d,function(t){return t.textContent==='P';})[0].y+18-6; /* P の円の中心 */
      if(pt.some(function(o){ return o.y<=py; })) E(where+': cs point higher than P');
    }
    if(p.gen==='wk'){
      var m=num(q.tbl.match(/>(\d+)g</)[1]), h=num(q.q.match(/ゆっくり(\d+)cm/)[1]), w=m/100, f=w, pull=h, r=1;
      if(p.tool==='dou'){ f=w/2; pull=2*h; }
      if(p.tool==='sha'){ var Ls=num(q.tbl.match(/斜面の長さ(\d+)cm/)[1]); r=Ls/h; f=w/r; pull=Ls; }
      if(p.tool==='teko'){ var tt=q.tbl.match(/>(\d+)cm</g).map(num); r=tt[1]/tt[0]; f=w/r; pull=h*r; }
      var W=w*h/100, ex2;
      if(p.ask==='F') ex2=nf(f)+'N'; if(p.ask==='pull') ex2=nf(pull)+'cm'; if(p.ask==='W') ex2=nf(W)+'J';
      if(p.ask==='P') ex2=nf(W/num(q.q.match(/(\d+)秒かかった/)[1]))+'W';
      if(ex2!==q.a) E(where+': wk '+ex2+' vs '+q.a);
    }
    if(p.gen==='sl'){
      var mm=num(q.q.match(/質量(\d+)g/)[1]), LL=num(q.tbl.match(/長さ(\d+)cm/)[1]), hh=num(q.tbl.match(/高さ(\d+)cm/)[1]);
      if(nf(mm/100*hh/LL)+'N'!==q.a) E(where+': sl');
    }
    if(p.gen==='mk'){
      var U=num(q.q.match(/位置エネルギーは([\d.]+)J/)[1]), H=num(q.tbl.match(/A（高さ(\d+)cm/)[1]), b=num(q.tbl.match(/B（高さ(\d+)cm/)[1]);
      if(nf(U*(H-b)/H)+'J'!==q.a) E(where+': mk');
    }
    if(p.gen==='pw'){
      var M=num(q.q.match(/質量(\d+)kg/)[1]), hm=num(q.q.match(/、(\d+)mの高さ/)[1]), tm=q.q.match(/まで(\d+)(秒|分)かけて/);
      var ts=num(tm[1])*(tm[2]==='分'?60:1);
      if(nf(M*10*hm/ts)+'W'!==q.a) E(where+': pw');
    }
    if(p.gen==='td'){
      d=svgDoc(q.tbl); var dots=d.querySelectorAll('circle').length-3, cm=num(texts(d,function(t){return /cm/.test(t.textContent);})[0].t);
      var hz=num(q.q.match(/(\d+)回打点/)[1]);
      if(nf(cm/(dots/hz))+'cm/s'!==q.a) E(where+': td '+cm+' '+dots);
    }
    if(p.gen==='pe'){
      d=svgDoc(q.tbl); var cells=Array.prototype.map.call(d.querySelectorAll('td'),function(t){return t.textContent;});
      var ths=Array.prototype.map.call(d.querySelectorAll('th'),function(t){return t.textContent;});
      var x1=num(ths[1]), xq=num(ths[4]), y1=num(cells[0]), y2=num(cells[1]);
      var sq=eq(y2,4*y1);
      var ex3=sq? y1*Math.pow(xq/x1,2) : y1*xq/x1;
      if(nf(ex3)+'cm'!==q.a) E(where+': pe '+ex3+' vs '+q.a);
    }
  }
  /* ---- 生成問題 ---- */
  Object.keys(GENERATORS).forEach(function(cat){
    GENERATORS[cat].forEach(function(fn,k){
      for(var i=0;i<N;i++){
        var where=cat+'#'+k+'('+fn.name+')', q;
        try{ q=fn(); }catch(e){ E(where+': throw '+e.message); return; }
        if(!common(q,where)) return;
        if(q.cat!==cat) E(where+': cat mismatch '+q.cat);
        if(!q.params||!q.params.gen) { E(where+': no params'); return; }
        var r=rebuildFromParams(JSON.parse(JSON.stringify(q.params)));
        if(!r||r.q!==q.q||r.a!==q.a||r.c.join('|')!==q.c.join('|')||(r.tbl||'')!==(q.tbl||'')) E(where+': rebuild mismatch');
        try{ figCheck(q,where); }catch(e){ E(where+': figCheck throw '+e.message+' :: '+q.q); }
        nGen++;
      }
      perMode[CAT_MODE[cat]]=(perMode[CAT_MODE[cat]]||0)+1;
    });
  });
  /* ---- 練習プリント ---- */
  var prt={};
  Object.keys(MODES).forEach(function(m){ var it=prtPick(m); prt[m]=it.length;
    it.forEach(function(x){ if(/どれか|の何か。|と何か。|どの.{1,6}何か/.test(x.q)) E('print どれか '+x.q); }); });
  return {err:err, bank:BANK.length, nGen:nGen, perMode:perMode, prt:prt};
}
// ---- ページの中で動かす検査（ここまで） ----

test('静的問題・生成問題・図・解き直しの作り直しに矛盾がなく、図から解き直すと答えになる', async ({ page }) => {
  const pageErr = [];
  page.on('pageerror', (e) => pageErr.push(e.message));
  await page.goto(URL);
  const res = await page.evaluate(checkAll, { TAGS: FIG_TAGS, ATTRS: FIG_ATTRS, N: 300 });
  expect(res.err).toEqual([]);
  expect(res.bank).toBeGreaterThan(200);
  for (const m of MODES) {
    expect(res.perMode[m], m).toBeGreaterThanOrEqual(14);
    expect(res.prt[m], m).toBe(10);
  }
  expect(pageErr).toEqual([]);
});

test('8モードとも記述式10問の練習プリントが開く', async ({ page, context }) => {
  await page.goto(URL);
  for (const m of MODES) {
    await page.locator('.mode-card[data-mode="' + m + '"]').click();
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.locator('#printMode').click(),
    ]);
    await popup.waitForLoadState();
    const info = await popup.evaluate(() => ({
      probs: document.querySelectorAll('.p').length,
      answers: document.querySelectorAll('.a').length,
      text: Array.from(document.querySelectorAll('.p .q')).map((e) => e.textContent),
    }));
    expect(info.probs, m).toBe(10);
    expect(info.answers, m).toBe(10);
    for (const t of info.text) expect(t, m + ': ' + t).not.toMatch(/正しい|まちがって|あてはまるもの|あてはまらない|組み合わせ|次のうち|どれか|の何か。|undefined|NaN/);
    await popup.close();
  }
});

test('ミックス20問を最後まで解くと結果画面が出る', async ({ page }) => {
  await page.goto(URL);
  await page.locator('#startMix').click();
  for (let i = 0; i < 20; i++) {
    await page.locator('#choices .ch').first().click();
    await page.locator('#grade').click();
    await page.locator('#next').click();
  }
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#resTotal')).toHaveText('20');
});
