// ===== 計算規則 第 2 版（1.3.0 起）=====
// 發布後不要修改這個檔案。和第 1 版的差別：
// 1. 開班規劃費、拆給開設系所的金額，都可以選「按收入比例」或「固定金額」。
// 2. 修改後經費（actual）的每個項目都可以人工改金額、改說明，也可以新增收入、退費或支出項目。業務費沒有人工改時，自動補平收支。
// 3. 同一課程開兩班以上時：退費依學員自己那一班的上課日期計算，停開的那一班全額退還；修改後經費的鐘點時數只算有開的班。
// 其餘（退費、排課、鐘點費、合格名單）沿用第 1 版。沒有用到新功能時，兩版算出來的金額相同。
ENGINES[2]=(()=>{
  const {nhi}=ENGINES[1];
  function refundRule(c,S,dateStr,st){
    if(c.opened==='停開'||!st||!pickMode(c)) return ENGINES[1].refundRule(c,S,dateStr);
    const k=slotOf(c,st); if(k<0) return null; if(c.slots[k].off) return {pct:100, why:`「${slotName(c,k)}」停開，無息全額退還`};
    return ENGINES[1].refundRule({...c,slots:[c.slots[k]]},S,dateStr);
  }
  const refundPct = (c,S,s) => s.refundPct!==''&&s.refundPct!=null ? +s.refundPct : ((refundRule(c,S,s.refundDate,s)||{}).pct??0);
  const refundAmt = (c,S,s) => s.status==='退費' ? Math.round((+s.amount||0)*refundPct(c,S,s)/100) : 0;
  // ---- 經費 ----
  function calcBudget(course, settings, override, actual){
    let fees = (course.fees||[]).map(f=>({...f, price:+f.price||0, qty:+f.qty||0}));
    let refunds=[], extra=[], autoIncome=0;
    if(override) { fees.forEach(f=>f.qty=0); const lo=fees.filter(f=>f.price>0).sort((a,b)=>a.price-b.price)[0]; if(lo) lo.qty=override; }
    if(actual){ const st=(course.students||[]).filter(paidEver); fees.forEach(f=>f.qty=st.filter(s=>s.fee===f.name).length);
      const g={}; st.filter(s=>s.status==='退費').forEach(s=>{ const p=refundPct(course,settings,s), k=s.amount+'|'+p; (g[k]=g[k]||{price:+s.amount||0,pct:p,n:0,each:refundAmt(course,settings,s)}).n++; });
      refunds=Object.values(g);
      const IJ=course.incAdj||{}, num=(k,n,v)=>{ const x=(IJ[k]||{})[n]; return x===''||x==null?v:+x; }; // 收入的單價、數量人工修改；auto 留著系統算的數字
      autoIncome=fees.reduce((s,f)=>s+f.price*f.qty,0)-refunds.reduce((s,r)=>s+r.each*r.n,0);
      fees=fees.map((f,i)=>({...f,k:'f'+i,auto:{price:f.price,qty:f.qty},price:num('f'+i,'price',f.price),qty:num('f'+i,'qty',f.qty)}));
      refunds=refunds.map(r=>{ const k=`r${r.price}_${r.pct}`.replace(/\W/g,'_'); return {...r,k,auto:{each:r.each,n:r.n},each:num(k,'each',r.each),n:num(k,'n',r.n)}; });
      [...fees.map(f=>[f,'price','qty']),...refunds.map(r=>[r,'each','n'])].forEach(([x,p,q])=>x.man=x[p]!==x.auto[p]||x[q]!==x.auto[q]);
      extra=(course.incAdd||[]).map(x=>({...x,price:+x.price||0,qty:x.qty===''||x.qty==null?1:+x.qty||0})).filter(x=>x.name||x.price).map(x=>({...x,sub:(x.kind==='in'?1:-1)*x.price*x.qty})); }
    const gross = fees.reduce((s,f)=>s+f.price*f.qty,0), refundTotal=refunds.reduce((s,r)=>s+r.each*r.n,0);
    const income = gross-refundTotal+extra.reduce((s,x)=>s+x.sub,0), headsAll = fees.reduce((s,f)=>s+f.qty,0), heads = headsAll-refunds.reduce((s,r)=>s+r.n,0)-extra.reduce((s,x)=>s+(x.kind==='quit'?x.qty:0),0);
    const o = course.opts||{}; const items=[]; const R=settings.nhiRate; const J=actual?course.adj||{}:{}, raw={}, adj=(k,v)=>{ raw[k]=v; return J[k]===''||J[k]==null?v:+J[k]; }, set=(k,v,n)=>v===raw[k]?null:`修改後核列 ${nf(v)} 元（${n} ${nf(raw[k])} 元）`; // raw：系統算的金額；set：人工修改後的說明
    const ts=(course.teachers||[]).map(t=>({...t, rate:+t.rate||0, hours:+t.hours||0}));
    if(actual&&pickMode(course)&&course.slots.some(s=>s.off)){ const on=sessions(course,settings); ts.forEach(t=>t.hours=on.filter(x=>ts.length===1||x.plan.t===t.name).reduce((s,x)=>s+x.hours,0)); }
    const lec = adj('lecture',ts.reduce((s,t)=>s+t.rate*t.hours,0)), lecN = nhi(lec, settings), lecT=set('lecture',lec,'依課程規劃計算為');
    items.push({key:'lecture', name:'講座鐘點費', base:lec, nhi:lecN, amount: lec+lecN, desc:[...(lecT?[lecT]:ts.map(t=>`${t.name?t.name+(t.title||'')+'：':''}${nf(t.rate)} 元/時 x ${t.hours} 時 = ${nf(t.rate*t.hours)} 元`)), `二代健保機關負擔費用：${nf(lec)} 元 x ${R}% ≒ ${nf(lecN)} 元`]});
    if(o.print&&o.print.on){ const per=+o.print.per||0, a=adj('print',per*heads); items.push({key:'print', name:'印刷費', base:a, amount:a, desc:[TX('budget.print'), set('print',a,'依人數計算為')||`${nf(per)} 元/人 x ${heads} 人 = ${nf(per*heads)} 元`]}); }
    if(o.work&&o.work.on){
      const w = adj('work', o.work.mode==='fixed' ? (+o.work.amt||0) : Math.round(income*(+o.work.pct||0)/100));
      const a = Math.round(w*(+settings.workAdminPct)/100), h=w-a, n=nhi(w,settings);
      items.push({key:'work', name:'工作酬勞費', base:w, admin:a, host:h, nhi:n, amount:w+n, desc:[TX('budget.admin',{pct:settings.workAdminPct,amt:nf(a)}), TX('budget.host',{pct:100-settings.workAdminPct,amt:nf(h)}), `二代健保機關負擔費用：${nf(w)} 元 x ${R}% ≒ ${nf(n)} 元`]});
    }
    if(o.plan&&o.plan.on){ const pp=+o.plan.pct||0, p=adj('plan',o.plan.mode==='pct'?Math.round(income*pp/100):+o.plan.amt||0), n=nhi(p,settings); items.push({key:'plan', name:'開班規劃費', base:p, nhi:n, amount:p+n, desc:[...(o.plan.mode==='pct'&&p===raw.plan?[`${nf(income)} 元 x ${pp}% = ${nf(p)} 元`]:[]), TX('budget.plan',{amt:nf(p)}), `二代健保機關負擔費用：${nf(p)} 元 x ${R}% ≒ ${nf(n)} 元`]}); }
    (o.custom||[]).forEach((x,i)=>{ const a=adj('custom'+i,+x.amount||0); if(!x.name&&!a) return; const n=x.nhi?nhi(a,settings):0;
      items.push({key:'custom'+i, name:x.name||'（未命名項目）', base:a, nhi:n, amount:a+n, desc:[x.desc||'', ...(x.nhi?[`二代健保機關負擔費用：${nf(a)} 元 x ${R}% ≒ ${nf(n)} 元`]:[])].filter(Boolean)}); });
    (actual?course.adjAdd||[]:[]).forEach(x=>{ const a=+x.amount||0, n=x.nhi?nhi(a,settings):0; if(!x.name&&!a) return;
      items.push({key:'add_'+x.id, name:x.name||'（未命名項目）', base:a, nhi:n, amount:a+n, added:true, desc:[x.desc||'', ...(x.nhi?[`二代健保機關負擔費用：${nf(a)} 元 x ${R}% ≒ ${nf(n)} 元`]:[])].filter(Boolean)}); });
    const unit=adj('unit',Math.round(income*settings.unitPct/100)), fund=adj('fund',Math.round(income*settings.fundPct/100)), unitT=set('unit',unit,`按收入 ${settings.unitPct}% 計算為`), fundT=set('fund',fund,`按收入 ${settings.fundPct}% 計算為`);
    let dept=0; const unitDesc=[unitT||`${nf(income)} 元 x ${settings.unitPct}% = ${nf(unit)} 元`];
    if(o.split&&o.split.on&&o.split.mode==='fixed'){ dept=adj('split',+o.split.amt||0); unitDesc.push(`提撥 ${nf(dept)} 元，作為${course.dept||'（開設系所）'}運用`, `其餘 ${nf(unit-dept)} 元，${TX('budget.unit')}`); }
    else if(o.split&&o.split.on){ const dp=+o.split.pct||0, d=dept=Math.round(income*dp/100); unitDesc.push(`提撥 ${nf(income)} 元 x ${dp}% = ${nf(d)} 元，作為${course.dept||'（開設系所）'}運用`, unitT?`其餘 ${nf(unit-d)} 元，${TX('budget.unit')}`:TX('budget.split',{income:nf(income),pct:settings.unitPct-dp,amt:nf(unit-d)})); }
    else unitDesc.push(TX('budget.unit'));
    const others = items.reduce((s,i)=>s+i.amount,0)+unit+fund;
    const biz=adj('business',income-others); items.splice(1,0,{key:'business', name:'業務費', base:biz, amount:biz, desc:[settings.businessDesc]});
    items.push({key:'unit', name:'開班單位費用', base:unit, amount:unit, dept, desc:unitDesc});
    items.push({key:'fund', name:'提撥校務基金', base:fund, amount:fund, desc:[fundT||`${nf(income)} 元 x ${settings.fundPct}% = ${nf(fund)} 元`, TX('budget.fund')]});
    if(actual){ const DJ=course.adjDesc||{}; items.forEach(i=>{ if(!i.added){ i.auto=raw[i.key]; i.man=i.base!==i.auto; } i.autoDesc=i.desc; const d=String(DJ[i.key]||'').trim(); if(d) i.desc=d.split('\n'); }); }
    const total=items.reduce((s,i)=>s+i.amount,0);
    return {fees, refunds, extra, autoIncome, gross, refundTotal, income, headsAll, heads, items, get:k=>items.find(i=>i.key===k), total, diff:income-total, splitAuto:raw.split, business: biz, teacherHours: ts.reduce((s,t)=>s+t.hours,0)};
  }
  function closeCalc(c,S){ const b=calcBudget(c,S,null,true); const run=b.items.filter(i=>!['unit','fund'].includes(i.key)).map(i=>({...i,act:c.actual[i.key]===''||c.actual[i.key]==null?null:+c.actual[i.key]})); const used=run.reduce((s,i)=>s+(i.act||0),0), unit=b.get('unit').amount, fund=b.get('fund').amount; return {b,run,used,unit,fund,out:used+unit+fund,left:b.income-used-unit-fund, keep:Math.round((b.income-used-unit-fund)*(+S.leftPct||0)/100),missing:run.filter(i=>i.act==null&&i.amount)}; }
  return {...ENGINES[1],refundRule,refundPct,refundAmt,calcBudget,closeCalc};
})();
