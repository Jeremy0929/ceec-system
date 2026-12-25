// ===== 計算規則 第 1 版 =====
// 發布後不要修改這個檔案。舊班的金額與日期靠它維持原樣。
// 規則要改時，複製成 engine2.js、把 ENGINES[1] 改成 ENGINES[2]，再把 cfg.js 的 ENGINE 改成 2。
ENGINES[1]=(()=>{
  const nhi = (amount, S) => Math.round(amount*(+S.nhiRate||0)/100);
  function refundRule(c,S,dateStr){ // 依申請日判斷退費比例
    if(c.opened==='停開') return {pct:100, why:'停開班，無息全額退還'};
    const d=pd(dateStr), sp=span(c,S); if(!d||!sp.first) return null;
    if(d<sp.first) return {pct:90, why:`${roc(d)} 早於第一堂 ${roc(sp.first)}，退九成`};
    const cut=addDays(sp.first, Math.floor(((sp.last-sp.first)/864e5+1)/3)); // 全期日數三分之一
    const all=sessions(c,S), held=all.filter(x=>x.d<=d).length;
    const byDay = d<cut ? 50 : 0, bySess = held<=all.length/3 ? 50 : 0;
    const r = {pct:byDay, why: byDay?`${roc(d)} 在開課日（含）之後、未逾全期三分之一（${roc(cut)} 起逾三分之一），退半數`:`${roc(d)} 已逾全期三分之一（${roc(cut)} 起），不退費`};
    if(byDay!==bySess) r.warn=`以日數與堂數計算「全期三分之一」結果不同（已上 ${held}/${all.length} 堂），請主管確認`;
    return r;
  }
  const refundPct = (c,S,s) => s.refundPct!==''&&s.refundPct!=null ? +s.refundPct : ((refundRule(c,S,s.refundDate)||{}).pct??0);
  const refundAmt = (c,S,s) => s.status==='退費' ? Math.round((+s.amount||0)*refundPct(c,S,s)/100) : 0;
  function eligibility(c,S){ // 合格名單：缺課時數不超過總時數 1/2
    return (c.students||[]).filter(ACTIVE).map(s=>{ const tot=mySessions(c,S,s).reduce((t,x)=>t+x.hours,0), ab=absentHours(c,S,s); return {s, tot, ab, act:tot-ab, ok: tot>0&&ab<=tot/2}; });
  }
  function slotDates(slot, course, settings){
    const year = (+course.year||116)+1911, hol = holidayMap(settings);
    const manual = parseDateList(slot.dates, year);
    if(manual.dates.length || manual.bad.length) return {dates: manual.dates.sort((a,b)=>a-b), skipped: [], manual: true, bad: manual.bad};
    const start = pd(slot.start); if(!start) return {dates:[], skipped:[], manual:false, bad:[]};
    const skip = parseDateList(slot.skip, year); const skipSet = new Set(skip.dates.map(iso));
    const dates=[], skipped=[]; let d=start, guard=0; const n=Math.min(+slot.count||0,200);
    while(dates.length<n && guard++<300){
      const k=iso(d);
      if(hol[k]) skipped.push({d, why:hol[k]}); else if(skipSet.has(k)) skipped.push({d, why:'自訂停課'}); else dates.push(d);
      d=addDays(d,7);
    }
    return {dates, skipped, manual:false, bad: skip.bad};
  }
  // ---- 經費 ----
  function calcBudget(course, settings, override, actual){
    let fees = (course.fees||[]).map(f=>({...f, price:+f.price||0, qty:+f.qty||0}));
    let refunds=[];
    if(override) { fees.forEach(f=>f.qty=0); const lo=fees.filter(f=>f.price>0).sort((a,b)=>a.price-b.price)[0]; if(lo) lo.qty=override; }
    if(actual){ const st=(course.students||[]).filter(paidEver); fees.forEach(f=>f.qty=st.filter(s=>s.fee===f.name).length);
      const g={}; st.filter(s=>s.status==='退費').forEach(s=>{ const p=refundPct(course,settings,s), k=s.amount+'|'+p; (g[k]=g[k]||{price:+s.amount||0,pct:p,n:0,each:refundAmt(course,settings,s)}).n++; });
      refunds=Object.values(g); }
    const gross = fees.reduce((s,f)=>s+f.price*f.qty,0), refundTotal=refunds.reduce((s,r)=>s+r.each*r.n,0);
    const income = gross-refundTotal, headsAll = fees.reduce((s,f)=>s+f.qty,0), heads = headsAll-refunds.reduce((s,r)=>s+r.n,0);
    const o = course.opts||{}; const items=[]; const R=settings.nhiRate; const J=actual?course.adj||{}:{}, adj=(k,v)=>J[k]===''||J[k]==null?v:+J[k]; // 修改後經費可個別調整金額
    const ts=(course.teachers||[]).map(t=>({...t, rate:+t.rate||0, hours:+t.hours||0}));
    const lec = ts.reduce((s,t)=>s+t.rate*t.hours,0), lecN = nhi(lec, settings);
    items.push({key:'lecture', name:'講座鐘點費', base:lec, nhi:lecN, amount: lec+lecN, desc:[...ts.map(t=>`${t.name?t.name+(t.title||'')+'：':''}${nf(t.rate)} 元/時 x ${t.hours} 時 = ${nf(t.rate*t.hours)} 元`), `二代健保機關負擔費用：${nf(lec)} 元 x ${R}% ≒ ${nf(lecN)} 元`]});
    if(o.print&&o.print.on){ const per=+o.print.per||0; items.push({key:'print', name:'印刷費', amount: per*heads, desc:[TX('budget.print'), `${nf(per)} 元/人 x ${heads} 人 = ${nf(per*heads)} 元`]}); }
    if(o.work&&o.work.on){
      const w = adj('work', o.work.mode==='fixed' ? (+o.work.amt||0) : Math.round(income*(+o.work.pct||0)/100));
      const a = Math.round(w*(+settings.workAdminPct)/100), h=w-a, n=nhi(w,settings);
      items.push({key:'work', name:'工作酬勞費', base:w, admin:a, host:h, nhi:n, amount:w+n, desc:[TX('budget.admin',{pct:settings.workAdminPct,amt:nf(a)}), TX('budget.host',{pct:100-settings.workAdminPct,amt:nf(h)}), `二代健保機關負擔費用：${nf(w)} 元 x ${R}% ≒ ${nf(n)} 元`]});
    }
    if(o.plan&&o.plan.on){ const p=adj('plan',+o.plan.amt||0), n=nhi(p,settings); items.push({key:'plan', name:'開班規劃費', amount:p+n, desc:[TX('budget.plan',{amt:nf(p)}), `二代健保機關負擔費用：${nf(p)} 元 x ${R}% ≒ ${nf(n)} 元`]}); }
    (o.custom||[]).forEach((x,i)=>{ const a=adj('custom'+i,+x.amount||0); if(!x.name&&!a) return; const n=x.nhi?nhi(a,settings):0;
      items.push({key:'custom'+i, name:x.name||'（未命名項目）', amount:a+n, desc:[x.desc||'', ...(x.nhi?[`二代健保機關負擔費用：${nf(a)} 元 x ${R}% ≒ ${nf(n)} 元`]:[])].filter(Boolean)}); });
    const unit=Math.round(income*settings.unitPct/100), fund=Math.round(income*settings.fundPct/100);
    const unitDesc=[`${nf(income)} 元 x ${settings.unitPct}% = ${nf(unit)} 元`];
    if(o.split&&o.split.on){ const dp=+o.split.pct||0, d=Math.round(income*dp/100); unitDesc.push(`提撥 ${nf(income)} 元 x ${dp}% = ${nf(d)} 元，作為${course.dept||'（開設系所）'}運用`, TX('budget.split',{income:nf(income),pct:settings.unitPct-dp,amt:nf(unit-d)})); }
    else unitDesc.push(TX('budget.unit'));
    const others = items.reduce((s,i)=>s+i.amount,0)+unit+fund;
    items.splice(1,0,{key:'business', name:'業務費', amount: income-others, desc:[settings.businessDesc]});
    items.push({key:'unit', name:'開班單位費用', amount:unit, desc:unitDesc});
    items.push({key:'fund', name:'提撥校務基金', amount:fund, desc:[`${nf(income)} 元 x ${settings.fundPct}% = ${nf(fund)} 元`, TX('budget.fund')]});
    return {fees, refunds, gross, refundTotal, income, headsAll, heads, items, get:k=>items.find(i=>i.key===k), total: items.reduce((s,i)=>s+i.amount,0), business: income-others, teacherHours: ts.reduce((s,t)=>s+t.hours,0)};
  }
  // 講師鐘點：依課程規劃表的授課師資與日期，按月（或指定批次）計算
  function lectureBatches(c,S){
    const all=sessions(c,S), months=[...new Set(all.map(x=>iso(x.d).slice(0,7)))]; const spec=String(c.lectureBatches||'').trim(); let groups;
    if(spec){ groups=spec.split(/[;；]/).map(p=>{ const ms=new Set(); p.split(/[,，、]/).forEach(q=>{ const m=q.trim().match(/^(\d{1,2})(?:\s*-\s*(\d{1,2}))?$/); if(m) for(let i=+m[1];i<=+(m[2]||m[1]);i++) ms.add(i); }); return months.filter(k=>ms.has(+k.slice(5))); }).filter(g=>g.length); const used=new Set(groups.flat()); months.filter(m=>!used.has(m)).forEach(m=>groups.push([m])); }
    else groups=months.map(m=>[m]);
    const ts=c.teachers||[];
    return groups.map(g=>{ const ss=all.filter(x=>g.includes(iso(x.d).slice(0,7))); const by={}; ss.forEach(x=>{ const n=x.plan.t||(ts.length===1?ts[0].name:''); (by[n]=by[n]||[]).push(x); });
      const rows=Object.entries(by).map(([name,xs])=>{ const t=ts.find(z=>z.name===name)||{}; const h=xs.reduce((s,x)=>s+x.hours,0); return {name:name||'（未指定師資）', title:t.title||'', dates:xs.map(x=>md(x.d)), hours:h, rate:+t.rate||0, amt:h*(+t.rate||0)}; });
      const amt=rows.reduce((s,r)=>s+r.amt,0); return {label:g.map(m=>+m.slice(5)).join('、')+' 月', rows, amt, nhi:nhi(amt,S)}; });
  }

  function closeCalc(c,S){ const b=calcBudget(c,S,null,true); const run=b.items.filter(i=>!['unit','fund'].includes(i.key)).map(i=>({...i,act:c.actual[i.key]===''||c.actual[i.key]==null?null:+c.actual[i.key]})); const used=run.reduce((s,i)=>s+(i.act||0),0), unit=b.get('unit').amount, fund=b.get('fund').amount; return {b,run,used,unit,fund,out:used+unit+fund,left:b.income-used-unit-fund, keep:Math.round((b.income-used-unit-fund)*(+S.leftPct||0)/100),missing:run.filter(i=>i.act==null&&i.amount)}; }
  return {nhi,refundRule,refundPct,refundAmt,eligibility,slotDates,calcBudget,lectureBatches,closeCalc};
})();
