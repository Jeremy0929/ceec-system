// ===== 流程關卡 =====
const STAGES=['開班籌備與規劃','招生與開班確認','課程執行與管理','核發證明','結案'];
// 各班已繳費人數
const slotHeads=c=>c.slots.map((_,i)=>(c.students||[]).filter(s=>ACTIVE(s)&&slotOf(c,s)===i).length);
const stp=(c,k)=>c.steps[k]||(c.steps[k]={});
const need=(E,v,m)=>{ if(v===''||v==null) E.push(m); };
const dOk=(E,v,m)=>{ if(!pd(v)) E.push(m); };
const approvedAt=c=>pd(stp(c,'proposal').date);
const isStop=c=>c.opened==='停開';
// 各步驟：form=表單名稱；docs=自動產生文件；files=應歸檔的外部檔案；chk=(c,S,E錯誤,W提醒)
const MONEY=/業務費|預估人數|收費|優惠|選用項目|系所拆帳|開設系所|規劃費/; // 屬於「預估經費」那一步的檢核訊息
const STEPS=[
 {k:'course',st:0,t:'課程資料與課程規劃',tip:'整班資料只在這裡填一次，後面所有表單都從這裡帶出。',form:'course',docs:['plan'],chk:(c,S,E,W)=>{ const v=validate(c,S,!approvedAt(c)); E.push(...v.errors.filter(m=>!MONEY.test(m))); W.push(...v.warns.filter(m=>!MONEY.test(m))); }},
 {k:'budget',st:0,t:'預估經費與招生文件',tip:'經費表即時計算，檢查無誤後一次產生經費表、簡章、須知與報名表。',form:'budget',docs:['budget','brochure','notice','form'],chk:(c,S,E,W)=>{ const v=validate(c,S,!approvedAt(c)); E.push(...v.errors.filter(m=>MONEY.test(m)||/不一致/.test(m))); W.push(...v.warns.filter(m=>MONEY.test(m))); }},
 {k:'lead',st:0,t:'送組長與院長審議',tip:'系統把課程摘要、課程規劃、預估經費、教師簡歷合成一份送審書面，送組長與院長審議。同意後，審查小組也用這一份。',form:'lead',docs:['lead'],files:['leadOk','cvFile'],na:c=>!!c.noLead&&!!stp(c,'review').done,chk:(c,S,E,W)=>{ const l=c.lead;
   c.teachers.filter(t=>t.name).forEach(t=>{ if(!hasCv(t)) return E.push(`「${t.name}」還沒有教師簡歷`); const m=CV.filter(([k])=>k!=='lic'&&!String(t.cv[k]||'').trim()).map(x=>x[1]); if(m.length) W.push(`「${t.name}」的簡歷還沒填${m.join('、')}`); });
   LEAD.forEach(([k,n])=>{ const r=l[k]; dOk(E,r.send,`未填${n}送審日期`); need(E,r.way,`未選${n}送件方式`); dOk(E,r.ok,`未填${n}同意日期`); if(pd(r.send)&&pd(r.ok)&&r.ok<r.send) E.push(`${n}同意日期早於送審日期`); });
   if(pd(l.dean.send)&&pd(l.chief.ok)&&l.dean.send<l.chief.ok) W.push('送院長的日期早於組長同意日期，請確認順序'); }},
 {k:'review',st:0,t:'送推廣教育審查小組審議',tip:'選書面或線上審議。審議單後面會附上送組長、院長的同一份送審書面，不用另外填；請連同招生簡章送各委員。',form:'review',docs:c=>c.review.type==='meeting'?[]:['review'],chk:(c,S,E,W)=>{ const r=c.review; if(r.type==='meeting') return; dOk(E,r.sendDate,'未填送審日期'); const lk=LEAD.map(([k,n])=>[n,c.lead[k].ok]).filter(x=>pd(x[1])&&pd(r.sendDate)&&r.sendDate<x[1]); if(lk.length&&!STEP('lead').na(c)) E.push(`送審日期早於${lk.map(x=>x[0]).join('、')}同意日期`); if(r.type==='online') return; dOk(E,r.due,'未填委員擲回期限'); if(pd(r.sendDate)&&pd(r.due)&&r.due<r.sendDate) E.push('擲回期限早於送審日期'); }},
 {k:'record',st:0,t:'登錄審議結果',tip:'書面審議登錄委員意見，系統依人數判斷是否過半數通過；線上審議登錄通過日期。',form:'record',docs:c=>c.review.type==='written'?['record']:[],files:['reviewScan'],chk:(c,S,E,W)=>{ const r=c.review; dOk(E,r.date,{meeting:'未填審查會議日期',online:'未填線上審議通過日期'}[r.type]||'未填審議紀錄日期'); if(r.type==='online'&&pd(r.date)&&pd(r.sendDate)&&r.date<r.sendDate) E.push('通過日期早於送審日期'); if(r.type!=='written') return;
   need(E,r.returned,'未填回收份數'); need(E,r.agree,'未填同意人數'); const n=+r.members,q=+r.returned,y=+r.agree,z=+r.disagree||0; if(!n) E.push('未填委員人數'); if(q>n) E.push(`回收 ${q} 份多於委員人數 ${n} 人`); if(y+z!==q) E.push(`同意 ${y}＋不同意 ${z} 與回收 ${q} 份不符`); if(q&&!(y>n/2)) E.push(`同意 ${y} 人未超過全體委員 ${n} 人的半數，不能送簽`); if(pd(r.date)&&pd(r.sendDate)&&r.date<r.sendDate) E.push('審議紀錄日期早於送審日期'); if(q&&q<n) W.push(`尚有 ${n-q} 份未回收`); }},
 {k:'room',st:0,t:'借用教室',tip:'借用時段由課表帶出；請留意借用期限。',form:'room',docs:['room'],chk:(c,S,E,W)=>{ pickMode(c)?c.slots.forEach((s,i)=>need(E,s.room,`未填核定教室號碼（${slotName(c,i)}）`)):need(E,c.room,'未填核定教室號碼'); dOk(E,stp(c,'room').date,'未填申請日期'); const f=span(c,S,true).first, d=pd(stp(c,'room').date); if(f&&d&&(f-d)/864e5<+S.roomDays) E.push(`申請日 ${roc(d)} 距開課 ${roc(f)} 不到 ${S.roomDays} 天`); }},
 {k:'proposal',st:1,t:'開班簽呈與核定',tip:'把簽呈稿貼入公文系統陳核。校長核定後，在這裡登錄日期、文號與會計計畫代碼。',form:'proposal',docs:['proposal'],files:['proposalOk'],chk:(c,S,E,W)=>{ const s=stp(c,'proposal'); dOk(E,s.date,'未填核定日期'); need(E,s.no,'未填公文文號'); if(!c.planCode) W.push('未填會計計畫代碼（主計室建檔後補填，經費與結案文件會用到）'); if(pd(s.date)&&pd(c.review.date)&&s.date<c.review.date) E.push('核定日期早於審議日期'); const f=span(c,S,true).first; if(pd(s.date)&&f&&pd(s.date)>f) E.push(`核定日期晚於開課日 ${roc(f)}`); }},
 {k:'announce',st:1,t:'公告招生',tip:'文案直接複製貼到社群與學院首頁，日期、星期、費用都由系統帶出。FB、IG、Threads 公告後各放一張截圖。',form:'announce',docs:['announce'],files:['poster','shotFb','shotIg','shotTh','annShot'],ask:c=>shotsMiss(c).length?{t:'公告截圖還沒放齊',l:shotsMiss(c).map(n=>`還缺 ${n} 公告截圖`),p:'可以先完成這一步，之後再補。補齊之前，這一班的畫面上方會持續提醒。'}:null,chk:(c,S,E,W)=>{ const s=stp(c,'announce'); shotW(c,W); dOk(E,s.date,'未填公告日期'); if(!c.ann.signup) W.push('未填線上報名網址'); const a=approvedAt(c); if(a&&pd(s.date)&&pd(s.date)<a) E.push('公告日期早於簽呈核定日期'); const e=c.fees.map(f=>pd(f.until)).filter(Boolean)[0]; if(e&&pd(s.date)&&pd(s.date)>e) W.push('公告時優惠期限已過'); }},
 {k:'signup',st:1,t:'報名與繳費登錄',tip:'從 Google 表單匯出的 Excel 直接匯入，不用重新打字；系統會檢查身分證、電話、地址，並核對繳費日期與金額。',form:'students',docs:[],ask:(c,S)=>{ const l=feeAsk(c,S); return l.length?{t:'請確認這幾位的繳費金額',l,p:'如果金額沒有錯（例如學員不符合優惠條件），可以直接完成這一步。',y:'金額沒有錯，完成這一步'}:null; },chk:(c,S,E,W)=>stuChk(c,S,E,W)},
 {k:'open',st:1,t:'開班確認',tip:'依實際繳費人數決定開班或停開。',form:'open',docs:[],chk:(c,S,E,W)=>{ const n=c.students.filter(ACTIVE).length,m=+c.minStudents||0; need(E,c.opened||'','未選擇開班或停開'); const nt=stp(c,'open').note, low=(k,t)=>{ if(k>=m) return; if(!nt) E.push(`${t}繳費 ${k} 人未達最低開班人數 ${m} 人，若仍要開班請填核准依據`); else W.push(`${t}未達 ${m} 人仍開班：${nt}`); };
   if(c.opened==='開班'){ if(!pickMode(c)) low(n,''); else { const on=onSlots(c), g=slotHeads(c); if(!on.length) E.push('每一班都停開時，請把決定改成「停開」'); if(c.minMode==='all') low(on.reduce((s,i)=>s+g[i],0),on.length>1?`${on.length} 班合計`:''); else on.forEach(i=>low(g[i],`「${slotName(c,i)}」`));
     c.slots.forEach((s,i)=>{ if(s.off&&g[i]) E.push(`「${slotName(c,i)}」停開，但還有 ${g[i]} 位學員是「已繳費」，請到報名登錄改到其他班，或改為退費（全額）`); }); } } if(isStop(c)&&n) E.push(`停開班還有 ${n} 位學員狀態是「已繳費」，請到報名登錄改為退費（全額）`); }},
 {k:'roster',st:2,t:'學員名單與簽到表',tip:'學號自動連號；簽到表每堂一頁，日期與單元已印好，退費學員自動移除。',form:'roster',docs:['roster','signin'],chk:(c,S,E,W)=>{ stuChk(c,S,E,W); const u=c.students.filter(s=>ACTIVE(s)&&!s.sid).length; if(u) E.push(`${u} 位學員還沒有學號`); if(!roll(c).length) E.push('還沒有已繳費學員'); }},
 {k:'budget2',st:2,t:'修改後經費預算',tip:'依實際報名與退費人數重算經費，每個項目都可以再修改或新增，然後產生經費表與簽呈稿。',form:'budget2',docs:['budget2','budget2memo'],files:['budget2Ok'],chk:(c,S,E,W)=>{ const b=calcBudget(c,S,null,true), s=stp(c,'budget2'); if(b.business<0) E.push(`業務費為負數（${nf(b.business)} 元），請調低其他支出項目`); b2Chk(c,S,b,E,W); need(E,c.planCode,'未填會計計畫代碼'); dOk(E,s.date,'未填核定日期'); need(E,s.no,'未填公文文號'); c.students.filter(x=>x.status==='退費').forEach(x=>{ const i=studentIssues(c,S,x,c.students); i.E.filter(m=>/退費/.test(m)).forEach(m=>E.push(`${i.who}：${m}`)); }); }},
 {k:'lecture',st:2,t:'講師鐘點費',tip:'依課程規劃表的講師與日期按月計算，核對總額後請款。',form:'lecture',docs:['lecture'],chk:(c,S,E,W)=>{ const b=calcBudget(c,S,null,true).get('lecture'), x=lectureBatches(c,S), h=x.reduce((s,q)=>s+q.rows.reduce((a,r)=>a+r.hours,0),0), t=x.reduce((s,q)=>s+q.amt,0), n=x.reduce((s,q)=>s+q.nhi,0); if(b.man&&t!==b.base) (t>b.base?E:W).push(`計算表鐘點 ${nf(t)} 元${t>b.base?'超過':'少於'}修改後經費人工核列的 ${nf(b.base)} 元${t>b.base?'，請回「修改後經費預算」調整':'，請確認'}`); else if(t!==b.base) E.push(`計算表鐘點 ${nf(t)} 元與經費表 ${nf(b.base)} 元不同，請檢查課程規劃的授課師資`); else if(n!==b.nhi) W.push(`分批計算的二代健保合計 ${n} 元，與經費表 ${b.nhi} 元差 ${n-b.nhi} 元（進位差），可調整請款批次`); dOk(E,stp(c,'lecture').date,'未填最後一次請款日期'); const l=span(c,S).last; if(l&&pd(stp(c,'lecture').date)&&pd(stp(c,'lecture').date)<l) W.push('請款日期早於最後一堂課'); }},
 {k:'work',st:2,t:'工作酬勞與績效',tip:'分成行政支援單位與執行單位。金額填一次，兩個類別各自產生酬勞表與績效表，評核等級由主管勾選。',form:'work',docs:c=>stp(c,'work').done&&c.outputs.eval&&!c.outputs.evalA&&!c.outputs.evalH?['workdist','eval','evalsum']:[...WORK_DOCS.admin,...WORK_DOCS.host,'workdist'],na:c=>!c.opts.work.on,chk:(c,S,E,W)=>{ const w=calcBudget(c,S,null,true).get('work'); if(!w) return; const r=c.work.filter(x=>+x.amt); const a=r.filter(x=>x.group==='行政支援').reduce((s,x)=>s+ +x.amt,0), h=r.filter(x=>x.group==='主辦').reduce((s,x)=>s+ +x.amt,0); if(a!==w.admin) E.push(`行政支援單位分配 ${nf(a)} 元，應為 ${nf(w.admin)} 元（差 ${nf(w.admin-a)}）`); if(h!==w.host) E.push(`執行單位分配 ${nf(h)} 元，應為 ${nf(w.host)} 元（差 ${nf(w.host-h)}）`); r.forEach(x=>{ if(!x.name) E.push(`${x.unit}${x.title} 有金額但沒有姓名`); }); dOk(E,c.workDue,'未填評核表擲回期限'); W.push(TX('work.check')); }},
 {k:'attend',st:3,t:'出席登錄與合格名單',tip:'只要勾缺席的人；缺課時數不超過總時數二分之一者列入合格名單。',form:'attend',docs:[],chk:(c,S,E,W)=>{ const all=sessions(c,S), un=all.filter(x=>!c.attDone.includes(x.id)); if(un.length) E.push(`還有 ${un.length} 堂未登錄出席`); const el=eligibility(c,S), no=el.filter(e=>!e.ok); if(no.length) W.push(`缺課超過二分之一、不發證明書：${no.map(e=>e.s.name).join('、')}`); if(!el.some(e=>e.ok)) E.push('沒有合格學員'); }},
 {k:'cert',st:3,t:'證書字號與研習證明書',tip:'向全組登記冊確認起始號碼後自動編號；登記冊、證明書、用印申請表的姓名與字號一致。',form:'cert',docs:['certreg','cert','seal'],files:['certScan'],ask:(c,S)=>pendAsk(certList(c,S).map(e=>e.s)),chk:(c,S,E,W)=>{ const l=certList(c,S); pendW(l.map(e=>e.s),W); l.filter(e=>isQ(e.s.name)).forEach(e=>E.push(`「${e.s.name}」的姓名還在確認中，不能印證明書`)); const no=l.filter(e=>!e.s.certNo); if(no.length) E.push(`${no.length} 位合格學員還沒有證書字號`); const ns=l.map(e=>String(e.s.certNo||'')).filter(Boolean); if(new Set(ns).size!==ns.length) E.push('證書字號重複'); const bad=c.students.filter(s=>s.certNo&&!l.some(e=>e.s===s)); if(bad.length) E.push(`不合格或已退費卻有證書字號：${bad.map(s=>s.name).join('、')}`);
   dOk(E,c.cert.date,'未填發證（用印申請）日期'); const d=pd(c.cert.date), z=span(c,S).last; if(d&&z&&d<z) E.push(`發證日期早於結業日 ${roc(z)}`); if(d) ns.forEach((n,i)=>{ if(i===0&&!n.startsWith(String(d.getUTCFullYear()-1911))) E.push(`證書字號 ${n} 開頭不是發證年度 ${d.getUTCFullYear()-1911}`); }); if(ns.some(n=>!certNoOk(S,n))) E.push(`證書字號應為 ${certLen(S)} 碼（年度 3 碼＋流水號 ${S.certSerial} 碼）`); const dup=dupCert(c,ns); if(dup) E.push(`證書字號與「${dup}」重複`); if(c.certHours!=='actual'&&l.some(e=>e.ab>0)) W.push('有學員缺課，但證明書設定為印全班總時數；若要依實際簽到時數，請在下方改選'); }},
 {k:'mail',st:3,t:'寄送證明書',tip:'只列合格學員，郵遞區號由地址自動查出並核對。',form:'mail',docs:['mail'],chk:(c,S,E,W)=>{ certList(c,S).forEach(({s})=>{ if(!s.addr) E.push(`${s.name}：沒有通訊地址`); else if(isQ(s.addr)||isQ(s.zip)) E.push(`${s.name}：${isQ(s.addr)?'通訊地址':'郵遞區號'}還在確認中，不能寄送`); else { const z=findZip(s.addr); if(s.zip&&z&&!String(s.zip).startsWith(z)) E.push(`${s.name}：郵遞區號 ${s.zip} 應為 ${z}`); if(!s.zip&&!z) W.push(`${s.name}：查不到郵遞區號（${s.addr.slice(0,8)}…）`); } }); dOk(E,stp(c,'mail').date,'未填寄出日期'); }},
 {k:'settle',st:4,t:'收支結算',tip:'照主計系統的收支明細表填實支數，系統核對收入並算出結餘。',form:'settle',docs:['remain'],files:['ledger'],chk:(c,S,E,W)=>{ const k=closeCalc(c,S); if(k.missing.length) E.push(`未填實支數：${k.missing.map(i=>i.name).join('、')}`); need(E,c.actual.income,'未填主計系統實收數'); if(c.actual.income!==''&&c.actual.income!=null&&+c.actual.income!==k.b.income) E.push(`主計系統實收 ${nf(c.actual.income)} 元與修改後經費的收入 ${nf(k.b.income)} 元不同`); k.run.forEach(i=>{ if(i.act>i.amount) W.push(`${i.name}實支 ${nf(i.act)} 元超過預算 ${nf(i.amount)} 元（各項可勻支，請確認）`); }); if(k.left<0) E.push(`結餘為負數（${nf(k.left)} 元）`); }},
 {k:'closing',st:4,t:'結案簽呈',tip:'應於結業後的規定期限內結案。',form:'closing',docs:['closing'],files:['okBudget','closingOk'],ask:c=>{ const a=pendAsk(c.students.filter(paidEver)), m=shotsMiss(c).map(n=>`還缺 ${n} 公告截圖`), l=[...(a?a.l:[]),...m]; return l.length?{t:'結案前還有資料沒補齊',l,p:'結案後這一班會鎖定。建議先補齊；要先結案也可以，之後補資料要先解除鎖定。',y:'先結案'}:null; },chk:(c,S,E,W)=>{ const s=stp(c,'closing'), due=closeDue(c,S); pendW(c.students.filter(paidEver),W); shotW(c,W); need(E,c.planCode,'未填會計計畫代碼'); dOk(E,c.closing.date,'未填簽辦日期'); dOk(E,s.date,'未填核定日期'); need(E,s.no,'未填公文文號'); const d=pd(c.closing.date)||today(); if(due&&d>due) W.push(`已超過結案期限 ${roc(due)}（結業後 ${S.closeMonths} 個月）`); }}
];
// 修改後經費：人工修改後的收支核對
function b2Chk(c,S,b,E,W){ if(b.diff==null) return; // 沿用第 1 版規則的班沒有逐項修改
  if(b.diff) E.push(`支出合計 ${nf(b.total)} 元比收入 ${nf(b.income)} 元${b.diff>0?'少':'多'} ${nf(Math.abs(b.diff))} 元。請調整金額，或把業務費清空，由系統自動補平`);
  b.items.filter(i=>i.key!=='business'&&i.amount<0).forEach(i=>E.push(`${i.name}不能是負數`)); if(b.income<0) E.push('收入合計不能是負數');
  c.incAdd.forEach((x,i)=>{ if(!x.name) E.push(`新增的收入或退費項目第 ${i+1} 列未填名稱`); else if(!(+x.price>0)) E.push(`「${x.name}」未填單價`); }); c.adjAdd.forEach((x,i)=>{ if(!x.name) E.push(`新增的支出項目第 ${i+1} 列未填名稱`); else if(!(+x.amount>0)) E.push(`「${x.name}」未填金額`); });
  const u=b.get('unit'); if(u.dept>u.amount) E.push(`拆給開設系所 ${nf(u.dept)} 元，超過開班單位費用 ${nf(u.amount)} 元`);
  const inc=[...b.fees.filter(f=>f.man).map(f=>f.name),...b.refunds.filter(r=>r.man).map(r=>`退費 ${r.pct}%`)], man=[...inc,...b.items.filter(i=>i.man).map(i=>i.name)], add=[...b.extra.map(x=>x.name),...b.items.filter(i=>i.added).map(i=>i.name)].filter(Boolean);
  if(man.length) W.push(`人工修改 ${man.length} 項：${man.join('、')}`); if(add.length) W.push(`人工新增 ${add.length} 項：${add.join('、')}`);
  const txt=b.items.filter(i=>!i.added&&i.desc!==i.autoDesc).map(i=>i.name); if(txt.length) W.push(`${txt.join('、')}的說明是自己寫的，金額再變動時請一併核對文字`);
  if(b.income!==b.autoIncome) W.push(`收入 ${nf(b.income)} 元與報名名單計算的 ${nf(b.autoIncome)} 元不同，請確認`);
  if(b.refunds.length&&b.extra.some(x=>x.kind==='quit')) W.push(`名單上 ${b.refunds.reduce((s,r)=>s+r.n,0)} 位退費學員已自動列入，請確認新增的退班退費沒有重複`);
  [['unit','unitPct'],['fund','fundPct']].forEach(([k,p])=>{ const i=b.get(k); if(i.man) W.push(`${i.name}改成 ${nf(i.amount)} 元，與規定的 ${S[p]}%（${nf(i.auto)} 元）不同，請確認有核准依據`); }); }
// 修改後經費的核定日期與文號，先自動帶入開班簽呈的；承辦人改過就不再覆蓋
function syncApv(c){ const p=stp(c,'proposal'), s=stp(c,'budget2'); if(c.lock||s.done||!(s.auto||(!s.date&&!s.no))) return; s.date=p.date||''; s.no=p.no||''; s.auto=!!(s.date||s.no); }
const LEAD=[['chief','組長'],['dean','院長']], WAYS=['Email','LINE','書面'];
// 公告截圖：看班級資料夾裡有沒有檔案，所以只判斷目前開啟的班
const SHOTS=[['shotFb','FB'],['shotIg','IG'],['shotTh','Threads']];
const shotsMiss=c=>typeof APP!=='undefined'&&APP.cur&&APP.cur.c===c&&!isStop(c)?SHOTS.filter(([k])=>!found(k).length).map(x=>x[1]):[];
const shotW=(c,W)=>{ const m=shotsMiss(c); if(m.length) W.push(`還缺 ${m.join('、')} 公告截圖`); };
const feeAsk=(c,S)=>c.students.flatMap(s=>{ const i=studentIssues(c,S,s,c.students); return i.ask.map(m=>`${i.who}：${m}`); });
const pendList=l=>l.map(s=>[s,pendQ(s)]).filter(x=>x[1].length).map(([s,q])=>`${s.name||s.sid}：${q.join('、')}`);
const pendW=(l,W)=>{ const p=pendList(l); if(p.length) W.push(`還有資料在確認中，請補上：${p.join('；')}`); };
const pendAsk=l=>{ const p=pendList(l); return p.length?{t:'還有學員資料在確認中',l:p,p:'請先回「報名與繳費登錄」補上正確資料。真的還查不到，可以先完成這一步，結案前會再提醒。',go:'signup'}:null; };
const certLen=S=>3+(+S.certSerial||4), certNoOk=(S,n)=>new RegExp(`^\\d{${certLen(S)}}$`).test(String(n));
const STEP=k=>STEPS.find(s=>s.k===k);
function stuChk(c,S,E,W){ let w=0; c.students.forEach(s=>{ const i=studentIssues(c,S,s,c.students); i.E.forEach(m=>E.push(`${i.who}：${m}`)); w+=i.W.length?1:0; }); if(w) W.push(`${w} 位學員有提醒事項（表格中以黃色標示）`); if(!c.students.some(paidEver)) E.push('還沒有已繳費學員'); const pend=c.students.filter(s=>s.status==='報名').length; if(pend) W.push(`${pend} 位已報名但未繳費，不會列入名單與經費`); }
function dupCert(c,ns){ const set=new Set(ns); for(const o of (typeof APP!=='undefined'?APP.classes:[])){ if(o.c.id===c.id) continue; if(o.c.students.some(s=>s.certNo&&set.has(String(s.certNo)))) return title(o.c); } return ''; }
const WORK_DOCS={admin:['workA','evalA','sumA'],host:['workH','evalH','sumH']};
const docsOf=(s,c)=>typeof s.docs==='function'?s.docs(c):s.docs||[];
function stepState(c,S,s){ // na 不適用｜wait 前面未完成｜todo 待處理｜done 完成｜redo 完成後資料又改了
  if(c.lock) return {st:applicable(c,s)?'done':'na',E:[],W:[],stale:[],miss:[],prev:[]}; // 已結案鎖定的班不再重新檢核
  const i=STEPS.indexOf(s); if(s.na&&s.na(c)) return {st:'na',E:[],W:[],stale:[]};
  if(isStop(c)&&s.st>=2) return {st:'na',E:[],W:[],stale:[]};
  const E=[],W=[]; s.chk(c,S,E,W); const m=stp(c,s.k); const stale=[], miss=[];
  docsOf(s,c).forEach(k=>{ const o=c.outputs[k]; if(!o||o.draft) miss.push(k); else { let h=''; try{ h=hashOf(D[k](c,S)); }catch(e){} if(h!==o.hash) stale.push(k); } });
  const prev=STEPS.slice(0,i).filter(p=>!(p.na&&p.na(c))&&!stp(c,p.k).done&&!(isStop(c)&&p.st>=2));
  const E2=E.filter(x=>!(m.ok||[]).includes(x)); // m.ok：更新程式前就完成的步驟，不追溯新增的檢核
  if(m.done) return {st:(E2.length&&!m.force)||stale.length?'redo':'done',E,W,stale,miss,prev};
  return {st:prev.length?'wait':'todo',E,W,stale,miss,prev};
}
const applicable=(c,s)=>!(s.na&&s.na(c))&&!(isStop(c)&&s.st>=2);
function progress(c){ const a=STEPS.filter(s=>applicable(c,s)); const d=a.filter(s=>stp(c,s.k).done).length; return {n:a.length,d,next:a.find(s=>!stp(c,s.k).done)}; }
// 期限提醒
function deadlines(c,S){ const o=[], sp=span(c,S), dn=k=>stp(c,k).done; const add=(d,t,k)=>{ if(d&&!dn(k)&&applicable(c,STEP(k))) o.push({d,t,k}); };
  if(c.review.type==='written') add(pd(c.review.due),'委員擲回書面審議單','record'); if(sp.first){ add(addDays(sp.first,-(+S.roomDays||0)),'借用教室申請期限','room'); add(sp.first,'開課（須先核定簽呈）','proposal'); }
  c.fees.forEach(f=>{ if(pd(f.until)&&pd(f.until)>=today()) add(pd(f.until),`${f.name}截止`,'open'); }); add(pd(c.deadline),'報名截止，確認是否開班','open'); if(sp.first) add(sp.first,'開課，備妥名單與簽到表','roster');
  add(pd(c.workDue),'工作酬勞評核表擲回','work'); if(sp.last) { add(addDays(sp.last,14),'結業後核發證明書','cert'); add(closeDue(c,S),`結案期限（結業後 ${S.closeMonths} 個月內）`,'closing'); } const ex=execPeriod(c,S).z; add(ex,'計畫執行期間結束，核銷須完成','settle'); return o; }
