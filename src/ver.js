// ===== 每一班的版本紀錄：升級前備份、規則差異由承辦人決定、結案後鎖定 =====
const VER=(window.BOOT&&BOOT.cur.v)||'0';
const vcmp=(a,b)=>{ const x=String(a).split('.').map(Number), y=String(b).split('.').map(Number); for(let i=0;i<3;i++){ const d=(x[i]||0)-(y[i]||0); if(d) return d; } return 0; };
const BASIS=['engine','holidays',...RATIO];
const basisOf=S=>Object.fromEntries(BASIS.map(k=>[k,S[k]])), sig=b=>JSON.stringify(BASIS.map(k=>b[k]));
const SS=c=>c&&c.basis?{...APP.S,...c.basis}:APP.S; // 某一班實際使用的設定
function stamp(c){ c.app=VER; c.cfgv=CFG?CFG.version:0; c.v=FMT; }
// 這一班目前的重要日期與金額，用來比對規則改變前後的差異，也作為結案時的留存
function figures(c,S){ const o=[], m=v=>nf(v)+' 元', add=(k,v)=>o.push([k,v]); const all=sessions(c,S), sp=span(c,S);
  if(sp.first){ add('上課日期',`${roc(sp.first)} – ${roc(sp.last)}，共 ${sp.n} 堂`); add('各堂日期',all.map(x=>md(x.d)).join('、')); add('計畫執行迄日',execPeriod(c,S).z?roc(execPeriod(c,S).z):''); add('結案期限',roc(closeDue(c,S))); }
  const bud=(t,b)=>{ add(`${t}收入`,m(b.income)); b.items.forEach(i=>add(`${t}${i.name}`,m(i.amount))); const w=b.get('work'); if(w){ add(`${t}工作酬勞費（行政支援單位）`,m(w.admin)); add(`${t}工作酬勞費（執行單位）`,m(w.host)); } };
  bud('預估：',calcBudget(c,S)); if(c.students.some(paidEver)){ bud('修改後：',calcBudget(c,S,null,true)); c.students.filter(s=>s.status==='退費').forEach(s=>add(`退費：${s.name}`,m(refundAmt(c,S,s)))); lectureBatches(c,S).forEach(b=>add(`鐘點費：${b.label}`,m(b.amt+b.nhi))); add('合格人數',eligibility(c,S).filter(e=>e.ok).length+' 人');
    if(Object.values(c.actual).some(v=>v!==''&&v!=null)){ const k=closeCalc(c,S); add('結餘',m(k.left)); if(c.closing.mode==='split') add('結餘由開班單位運用',m(k.keep)); } } return o; }
function diffFig(a,b){ const A=new Map(a), B=new Map(b); return [...new Set([...A.keys(),...B.keys()])].filter(k=>A.get(k)!==B.get(k)).map(k=>[k,A.get(k)||'（無）',B.get(k)||'（無）']); }
const allDone=c=>!progress(c).next;
function lockClass(c,by){ c.lock={at:iso(today()),by:by||APP.me.owner,app:VER,cfgv:CFG?CFG.version:0,engine:c.basis.engine,snap:figures(c,SS(c))}; }
const fromApp=c=>c.app||'1.1.0 以前';

// 開啟一班時：舊版資料先備份再升級，結案的班鎖定，規則不同就請承辦人決定
const firstBasis=()=>({...basisOf(APP.S),...(APP.legacy||{}),engine:1}); // 1.1 版以前的班沒有記錄規則，沿用當時系統設定裡的比例
async function enterClass(e){ const c=e.c; if(c.lock) return render(); // 已鎖定的班，檔案完全不動
  const had=!!c.app, moved=c.app!==VER||c.cfgv!==(CFG?CFG.version:0)||(e.fmt||FMT)<FMT; let write=false;
  if(moved){ const raw=await FSX.text(e.dir,DATA); if(raw){ const b=await e.dir.getDirectoryHandle('_備份',{create:true}); const n=`班級資料_升級前_${safe(fromApp(c))}_${iso(new Date()).replace(/-/g,'')}`; let f=n+'.json', i=2; while(await FSX.stat(b,f)) f=`${n}-${i++}.json`; await FSX.write(b,f,raw); }
    if(had){ const S=SS(c), old=new Set(c.stale||[]), redo=new Set(c.redo||[]); // 上次存檔時沒問題的文件與步驟，不因程式或設定檔更新而變成「需重看」
      for(const k in c.outputs){ const o=c.outputs[k]; if(o.draft||old.has(k)||!D[k]) continue; try{ o.hash=hashOf(D[k](c,S)); }catch(x){} }
      for(const s of STEPS){ const m=stp(c,s.k); if(!m.done||redo.has(s.k)||!applicable(c,s)) continue; const E=[]; try{ s.chk(c,S,E,[]); }catch(x){} m.ok=E; } }
    write=true; }
  if(allDone(c)&&!c.unlocks){ lockClass(c); write=true; }
  if(write){ stamp(c); e.fmt=FMT; dirty=true; await saveNow(); }
  if(APP.cur!==e) return; render(); if(!c.lock) await askBasis(e); }
async function askBasis(e,again){ const c=e.c, nb=basisOf(APP.S); if(sig(nb)===sig(c.basis)){ if(again) toast('這一班已經使用目前的規則'); return; }
  const df=diffFig(figures(c,SS(c)),figures(c,{...APP.S,...nb}));
  if(!df.length){ c.basis=nb; delete c.keep; dirty=true; await saveNow(); if(again) toast('兩種規則算出來相同，已改用目前的規則'); return; }
  if(c.keep===sig(nb)&&!again) return; const ok=approvedAt(c);
  modal(`<h2>規則更新後，這一班的數字會不同</h2><p>${esc(title(c))} 目前沿用原本的規則。以下是改用新規則後會變動的項目。</p><div class="scr dfs"><table class="t"><tr><th>項目</th><th>原本</th><th>新規則</th></tr>${df.map(([k,a,b])=>`<tr><td>${esc(k)}</td><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table></div><p>${ok?'開班簽呈已經核定，建議維持原本的規則，金額才會和核定文件一致。':'開班簽呈還沒核定，建議套用新規則。'}</p><div class="row"><button id="bsK" class="${ok?'pri':''}">維持原本的規則</button><button id="bsA" class="${ok?'':'pri'}">套用新規則</button></div><p class="mut">選「維持」之後，仍可在這一班上方的提示再次比較。</p>`,true);
  const end=async()=>{ dirty=true; closeModal(); await saveNow(); if(APP.cur===e) render(); }; $('#bsK').onclick=()=>{ c.keep=sig(nb); end(); }; $('#bsA').onclick=()=>{ (c.basisLog=c.basisLog||[]).push({at:iso(today()),by:APP.me.owner,from:c.basis}); c.basis=nb; delete c.keep; toast('已套用新規則，受影響的文件會標示要重新產生'); end(); }; }
function lockBar(c){ if(c.lock) return `<div class="msg lock"><b>已結案鎖定</b>　${esc(c.lock.by||'')} ${roc(pd(c.lock.at))}。金額與日期照結案當時留存，程式或設定檔更新都不會改變。<br><button class="lnk" id="lkS">查看結案當時的金額</button>　<button class="lnk" id="lkU">解除鎖定</button></div>`;
  if(sig(basisOf(APP.S))!==sig(c.basis)) return `<div class="msg warn">這一班沿用原本的規則計算。<button class="lnk" id="lkC">比較新規則的差異</button></div>`; return ''; }
function bindLock(e){ const c=e.c; if($('#lkC')) $('#lkC').onclick=()=>askBasis(e,true);
  if($('#lkS')) $('#lkS').onclick=()=>modal(`<h2>結案當時的金額與日期</h2><p class="mut">使用程式 ${esc(c.lock.app)}、學院設定檔第 ${esc(c.lock.cfgv)} 版。</p><div class="scr dfs"><table class="t">${c.lock.snap.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div>`);
  if($('#lkU')) $('#lkU').onclick=()=>{ modal(`<h2>解除鎖定</h2><p>解除後可以修改資料與重新產生文件。系統會留下您的姓名、日期與原因。</p><label class="f"><span>原因（必填）</span><textarea id="ukR"></textarea></label><div class="row"><button class="pri" id="ukG">解除鎖定</button></div>`); $('#ukG').onclick=async()=>{ const r=$('#ukR').value.trim(); if(!r) return toast('請填原因',true); (c.unlocks=c.unlocks||[]).push({at:iso(today()),by:APP.me.owner,why:r,lock:c.lock}); delete c.lock; closeModal(); dirty=true; await saveNow(); render(); }; }; }
// 存檔前記下目前哪些文件、步驟需要重看，下次更新程式時才分得出來
function markState(c){ if(c.lock) return; const S=SS(c), st=new Set(), rd=[]; STEPS.forEach(s=>{ try{ const x=stepState(c,S,s); x.stale.forEach(k=>st.add(k)); if(x.st==='redo') rd.push(s.k); }catch(e){} }); c.stale=[...st]; c.redo=rd; }
