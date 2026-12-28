// ===== 個人設定檔：負責人把計畫書整理成每位承辦人一份，同事匯入後一次建立自己各班的資料夾 =====
// 檔案可以附上學院設定檔，同事只要匯入一個檔。內容含校內與講師資料，只能在校內傳送，不可放進公開的儲存庫。
const PRK='企推個人設定檔', PRV=1;
const pS=(v,n=4000)=>typeof v==='string'||typeof v==='number'?String(v).replace(/\r/g,'').trim().slice(0,n):'';
const p1=(v,n)=>pS(v,n).replace(/\s*\n\s*/g,' '); // 單行欄位
const pN=v=>v===''||v==null||!Number.isFinite(+v)?'':+v;
const pD=v=>pd(v)?iso(pd(v)):'';
const pL=(v,n,f)=>(Array.isArray(v)?v:[]).slice(0,n).filter(x=>x&&typeof x==='object').map(f);
// 只取課程設計、收費、師資與日期；學員、公文文號、進度、產生過的文件一律不帶
function profPick(c){ c=c&&typeof c==='object'?c:{}; const o=c.opts||{}, pct=x=>({on:!!(x||{}).on,mode:(x||{}).mode==='fixed'?'fixed':'pct',pct:pN((x||{}).pct),amt:pN((x||{}).amt)||0});
  const r={name:cleanName(p1(c.name,120)),owner:p1(c.owner,40),ext:p1(c.ext,20),dept:p1(c.dept,80),location:p1(c.location,200),target:pS(c.target),purpose:pS(c.purpose),deadline:pD(c.deadline),minStudents:pN(c.minStudents),material:p1(c.material),notes:p1(c.notes),
    slotMode:c.slotMode==='all'?'all':'',minMode:c.minMode==='all'?'all':'',planSplit:!!c.planSplit,
    slots:pL(c.slots,12,s=>({label:p1(s.label,60),wd:/^[0-6]$/.test(String(s.wd))?+s.wd:'',start:pD(s.start),count:pN(s.count),hours:pN(s.hours),time:p1(s.time,40),skip:p1(s.skip,400),dates:p1(s.dates,800),loc:p1(s.loc,200),plan:pL(s.plan,80,x=>({u:p1(x.u,600),c:p1(x.c,3000),t:p1(x.t,40)}))})),
    fees:pL(c.fees,20,f=>({name:p1(f.name,80),price:pN(f.price)||0,qty:pN(f.qty)||0,cond:p1(f.cond,400),until:pD(f.until)})),
    teachers:pL(c.teachers,30,t=>({name:p1(t.name,40),title:p1(t.title,40),rate:pN(t.rate),hours:pN(t.hours)||0,bio:p1(t.bio),cv:Object.fromEntries(['job','edu','exp','skill','lic'].map(k=>[k,pS((t.cv||{})[k])]))})),
    opts:{...(o.work?{work:pct(o.work)}:{}),...(o.plan?{plan:pct(o.plan)}:{}),...(o.split?{split:pct(o.split)}:{}),...(o.print?{print:{on:!!o.print.on,per:pN(o.print.per)||0}}:{}),custom:pL(o.custom,20,x=>({name:p1(x.name,80),amount:pN(x.amount)||0,desc:p1(x.desc,600),nhi:!!x.nhi}))},
    ann:{signup:p1((c.ann||{}).signup,400)}};
  if(+c.year>=100&&+c.year<200) r.year=+c.year; if(+c.month>=1&&+c.month<=12) r.month=+c.month; return r; }
const pWarn=l=>pL(l,40,w=>({k:STEPS.some(s=>s.k===w.k)?w.k:'course',t:p1(w.t,600)})).filter(w=>w.t);
async function readProf(o){ if(!(+o.v>=1)) throw new Error('這份個人設定檔的格式不對'); if(+o.v>PRV) throw new Error('這份個人設定檔是用較新的程式做的，請先按右上角的版本號碼更新程式');
  const l=pL(o.classes,200,x=>({key:p1(x.key,80),src:p1(x.src,120),c:profPick(x.c),warn:pWarn(x.warn)})).filter(x=>x.c.name); if(!l.length) throw new Error('這份個人設定檔裡沒有班級');
  if(o.cfg) await checkCfg(o.cfg); return {owner:p1(o.owner,40),ext:p1(o.ext,20),date:pD(o.date),note:p1(o.note,300),cfg:o.cfg||null,classes:l}; }
// 變成可以直接使用的班級：沒寫的欄位用系統預設，時數與開課年月由課表計算
function profClass(x){ const p=JSON.parse(JSON.stringify(x.c)); if(!p.location) delete p.location; if(!p.slots.length) delete p.slots; if(!p.fees.length) delete p.fees; if(!p.teachers.length) delete p.teachers;
  const c=norm({...pickBase(blankClass({owner:p.owner,ext:p.ext},APP.S)),...p}); c.basis=basisOf(APP.S); c.planKey=x.key||''; c.from=x.src||''; c.checks=x.warn.map(w=>({...w})); syncHours(c); return c; }
const pickBase=b=>{ const {id,year,month,owner,ext,location,review}=b; return {id,year,month,owner,ext,location,review}; };
const profHave=x=>APP.classes.find(e=>!e.bad&&x.key&&(e.c.planKey===x.key||e.c.id===x.key));
const profLeft=p=>p.classes.filter(x=>!profHave(x)).length;

// 讀到個人設定檔：先套用附帶的學院設定檔、填姓名，選好資料夾後才列出班級
async function takeProf(p){ if(APP.root&&APP.mem) return toast('目前是範例模式，匯入的班關掉就會消失。請先離開範例，選擇工作資料夾，再匯入個人設定檔',true);
  const had=!!CFG; if(APP.cur){ await saveNow(); if(dirty) return; APP.cur=null; } if(p.cfg&&(!CFG||+p.cfg.version>+CFG.version)) await useCfg(p.cfg);
  if(!CFG) return toast('這份個人設定檔沒有附學院設定檔。請先匯入學院設定檔，再匯入這一份',true);
  APP.prof=p; keepMe(); if(p.owner&&(!APP.me.owner||(APP.me.owner===p.owner&&!APP.me.ext))){ APP.me={owner:p.owner,ext:p.ext||APP.me.ext}; try{ localStorage.setItem('qt-me',JSON.stringify(APP.me)); }catch(e){} if(APP.root) await saveSettings(); }
  closeModal(); render(); if(!APP.root) toast(`已讀入 ${p.owner||''} 的個人設定檔，共 ${p.classes.length} 班。接著選擇工作資料夾`); else if(had) profDlg(); }
// 工作資料夾打開之後，接著處理還沒建立的班
function afterRoot(first){ if(!CFG||$('#modal').innerHTML) return; if(APP.prof) return profLeft(APP.prof)?profDlg():(APP.prof=null,render(),toast('這份個人設定檔的班都已經建立過了，沒有更動')); if(first&&!APP.classes.length) newDlg(); }
const profBar=()=>{ const p=APP.prof, n=p?profLeft(p):0; return n?`<div class="msg warn">${esc(p.owner)} 的個人設定檔還有 ${n} 班沒有建立。<button class="lnk" id="hG">選擇要建立的班</button>　<button class="lnk" id="hX">不用了</button></div>`:''; };
const slotText=c=>c.slots.map((s,i)=>{ const f=slotDates(s,c,SS(c)).dates; return `${pickMode(c)?esc(slotName(c,i))+'　':''}${f.length?`${rocW(f[0])}起 ${f.length} 堂`:'尚未排課'}　${esc(s.time)}`; }).join('<br>');
function profDlg(){ const p=APP.prof; if(!p) return; const L=p.classes.map(x=>{ const c=profClass(x), have=profHave(x), same=!have&&APP.classes.some(e=>!e.bad&&title(e.c)===title(c)); return {x,c,have,same,on:!have&&!same}; }), other=[...new Set(L.map(r=>r.c.owner).filter(o=>o&&o!==APP.me.owner))];
  modal(`<h2>匯入個人設定檔</h2><p>${esc(p.owner)}，共 ${L.length} 班${p.date?`，${roc(pd(p.date))} 製作`:''}。${p.note?esc(p.note):''}勾選的班會各建立一個資料夾，並帶入課程設計、日期、收費與師資。</p>${other.length&&APP.me.owner?`<div class="msg warn">您的承辦人姓名是「${esc(APP.me.owner)}」，這份檔案裡有「${other.map(esc).join('、')}」的班，會照原承辦人建立。如果拿錯檔案，請關閉這個視窗。</div>`:''}
   <div class="scr pfs"><table class="t pf"><tr><th><input type="checkbox" id="pfA" aria-label="全選"></th><th>班級</th><th>上課時間</th><th>待確認</th><th>狀態</th></tr>${L.map((r,i)=>`<tr class="${r.have?'off':''}"><td><input type="checkbox" data-pf="${i}" ${r.on?'checked':''} ${r.have?'disabled':''} aria-label="${esc(title(r.c))}"></td><td><b>${esc(title(r.c))}</b><div class="mut">${esc(r.c.teachers.map(t=>t.name).filter(Boolean).join('、')||'尚未填師資')}</div></td><td>${slotText(r.c)}</td><td>${r.x.warn.length?`<span class="pill warn">${r.x.warn.length} 項</span>`:'—'}</td><td>${r.have?'已建立，不會更動':r.same?'<span class="wn">資料夾裡已有同名的班</span>':'可以建立'}</td></tr>`).join('')}</table></div>
   <p class="mut">「待確認」是計畫書裡沒有寫、前後不一致或需要您決定的地方。建立之後會列在該班對應步驟的上方，確認後逐項打勾。</p><div class="row"><button class="pri big" id="pfG"></button><span id="pfS" class="mut"></span></div>`);
  const boxes=$$('[data-pf]'), on=()=>boxes.filter(b=>b.checked), upd=()=>{ const n=on().length; $('#pfG').textContent=n?`建立 ${n} 個班級`:'請勾選班級'; $('#pfG').disabled=!n; const f=boxes.filter(b=>!b.disabled); $('#pfA').checked=!!f.length&&f.every(b=>b.checked); $('#pfA').disabled=!f.length; };
  boxes.forEach(b=>b.onchange=upd); $('#pfA').onchange=e=>{ boxes.forEach(b=>{ if(!b.disabled) b.checked=e.target.checked; }); upd(); }; upd();
  $('#pfG').onclick=async()=>{ const l=on().map(b=>L[+b.dataset.pf]); $$('#modal button,#modal input').forEach(b=>b.disabled=true); let n=0; try{ for(const r of l){ $('#pfS').textContent=`正在建立 ${n+1} / ${l.length}：${title(r.c)}`; await addClass(r.c); n++; } }catch(e){ closeModal(); render(); return toast(`已建立 ${n} 班，接下來的沒有完成：${e.message}。請再匯入一次，已建立的不會重複`,true); }
    if(l.some(r=>r.c.owner!==APP.me.owner)) APP.all=true; if(!profLeft(p)) APP.prof=null; const w=l.reduce((s,r)=>s+r.x.warn.length,0); closeModal(); render(); toast(`已建立 ${n} 個班級資料夾${w?`，共 ${w} 項要確認，點進各班就會看到`:''}`,false,7000); }; }

// ---- 每一步上方的待確認事項 ----
const openChecks=(c,k)=>(c.checks||[]).filter(x=>!x.done&&(!k||x.k===k));
function checkBar(c){ const l=(c.checks||[]).map((x,i)=>({...x,i})).filter(x=>x.k===APP.step); if(!l.length) return ''; const n=l.filter(x=>!x.done).length, li=`<ul class="cks">${l.map(x=>`<li><label class="${x.done?'ok':''}"><input type="checkbox" data-ck="${x.i}" ${x.done?'checked':''}><span>${esc(x.t)}</span></label></li>`).join('')}</ul>`;
  return n?`<div class="msg warn ckb"><b>依計畫書帶入，還有 ${n} 項要確認</b>${c.from?`<span class="mut">　資料來源：${esc(c.from)}</span>`:''}<div>修改或確認沒問題之後打勾。</div>${li}</div>`:`<details class="ckd"><summary>計畫書帶入的 ${l.length} 項都確認過了</summary>${li}</details>`; }
const checkAsk=(c,k)=>{ const l=openChecks(c,k); return l.length?{t:'還有待確認事項沒有打勾',l:l.map(x=>x.t),p:'這些是從計畫書帶入時發現的問題，印成文件前請先確認。'}:null; };

// ---- 負責人：從資料夾裡的班製作個人設定檔 ----
function makeProfDlg(){ const all=APP.classes.filter(e=>!e.bad&&!e.newer), own=[...new Set(all.map(e=>e.c.owner).filter(Boolean))].sort(); if(!own.length) return toast('資料夾裡還沒有班級，請先建立或匯入',true);
  modal(`<h2>製作個人設定檔</h2><p>把工作資料夾裡某位承辦人的班做成一個檔案，同事匯入後就會建立自己的班級資料夾。只帶課程設計、日期、收費與師資，不含學員、公文文號與進度。</p><div class="g2"><label class="f"><span>承辦人</span><select id="mpO">${own.map(o=>`<option ${o===APP.me.owner?'selected':''}>${esc(o)}</option>`).join('')}</select></label><label class="f"><span>分機</span><input id="mpE"></label></div><div id="mpL"></div>
   <label class="f"><span>說明（同事匯入時會看到，可不填）</span><input id="mpN"></label><label class="ck"><input type="checkbox" id="mpC" checked> 附上目前的學院設定檔${esc(cfgName(CFG))}，同事只要匯入這一個檔</label>
   <div class="msg warn">檔案含校內表單與講師資料，請在校內直接傳給本人，不要放到 GitHub 或公開網站。同事已經建立的班不會被新檔案更動。</div><div class="row"><button class="pri" id="mpG">下載個人設定檔</button></div>`);
  let l=[]; const show=()=>{ const o=$('#mpO').value; l=all.filter(e=>e.c.owner===o); $('#mpE').value=(l.find(e=>e.c.ext)||{c:{ext:''}}).c.ext; $('#mpL').innerHTML=l.map((e,i)=>`<label class="ck"><input type="checkbox" data-mp="${i}" ${e.c.lock?'':'checked'}> ${esc(title(e.c))}${e.c.lock?'　<span class="mut">已結案</span>':''}</label>`).join(''); }; $('#mpO').onchange=show; show();
  $('#mpG').onclick=()=>{ const s=$$('[data-mp]').filter(b=>b.checked).map(b=>l[+b.dataset.mp].c), o=$('#mpO').value, x=$('#mpE').value.trim(); if(!s.length) return toast('請至少勾選一班',true);
    dl(`個人設定檔_${safe(o)}.json`,JSON.stringify({kind:PRK,v:PRV,owner:o,ext:x,date:iso(today()),note:$('#mpN').value.trim(),classes:s.map(c=>({key:c.planKey||c.id,src:c.from||'',c:{...profPick(c),ext:x||c.ext},warn:openChecks(c).map(w=>({k:w.k,t:w.t}))})),...($('#mpC').checked?{cfg:CFG}:{})},null,1),'application/json'); closeModal(); toast(`已下載 ${o} 的個人設定檔，共 ${s.length} 班`); }; }
