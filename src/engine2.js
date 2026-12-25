// ===== 計算規則 第 2 版（1.3.0 起）=====
// 發布後不要修改這個檔案。和第 1 版的差別：開班規劃費、拆給開設系所的金額，都可以選「按收入比例」或「固定金額」。
// 其餘（退費、排課、鐘點費、合格名單）沿用第 1 版。同樣的資料，兩版算出來的金額相同。
ENGINES[2]=(()=>{
  const {nhi,refundPct,refundAmt}=ENGINES[1];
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
    if(o.plan&&o.plan.on){ const pp=+o.plan.pct||0, raw=o.plan.mode==='pct'?Math.round(income*pp/100):+o.plan.amt||0, p=adj('plan',raw), n=nhi(p,settings); items.push({key:'plan', name:'開班規劃費', base:p, nhi:n, amount:p+n, desc:[...(o.plan.mode==='pct'&&p===raw?[`${nf(income)} 元 x ${pp}% = ${nf(p)} 元`]:[]), TX('budget.plan',{amt:nf(p)}), `二代健保機關負擔費用：${nf(p)} 元 x ${R}% ≒ ${nf(n)} 元`]}); }
    (o.custom||[]).forEach((x,i)=>{ const a=adj('custom'+i,+x.amount||0); if(!x.name&&!a) return; const n=x.nhi?nhi(a,settings):0;
      items.push({key:'custom'+i, name:x.name||'（未命名項目）', amount:a+n, desc:[x.desc||'', ...(x.nhi?[`二代健保機關負擔費用：${nf(a)} 元 x ${R}% ≒ ${nf(n)} 元`]:[])].filter(Boolean)}); });
    const unit=Math.round(income*settings.unitPct/100), fund=Math.round(income*settings.fundPct/100);
    let dept=0; const unitDesc=[`${nf(income)} 元 x ${settings.unitPct}% = ${nf(unit)} 元`];
    if(o.split&&o.split.on&&o.split.mode==='fixed'){ dept=adj('split',+o.split.amt||0); unitDesc.push(`提撥 ${nf(dept)} 元，作為${course.dept||'（開設系所）'}運用`, `其餘 ${nf(unit-dept)} 元，${TX('budget.unit')}`); }
    else if(o.split&&o.split.on){ const dp=+o.split.pct||0, d=dept=Math.round(income*dp/100); unitDesc.push(`提撥 ${nf(income)} 元 x ${dp}% = ${nf(d)} 元，作為${course.dept||'（開設系所）'}運用`, TX('budget.split',{income:nf(income),pct:settings.unitPct-dp,amt:nf(unit-d)})); }
    else unitDesc.push(TX('budget.unit'));
    const others = items.reduce((s,i)=>s+i.amount,0)+unit+fund;
    items.splice(1,0,{key:'business', name:'業務費', amount: income-others, desc:[settings.businessDesc]});
    items.push({key:'unit', name:'開班單位費用', amount:unit, dept, desc:unitDesc});
    items.push({key:'fund', name:'提撥校務基金', amount:fund, desc:[`${nf(income)} 元 x ${settings.fundPct}% = ${nf(fund)} 元`, TX('budget.fund')]});
    return {fees, refunds, gross, refundTotal, income, headsAll, heads, items, get:k=>items.find(i=>i.key===k), total: items.reduce((s,i)=>s+i.amount,0), business: income-others, teacherHours: ts.reduce((s,t)=>s+t.hours,0)};
  }
  function closeCalc(c,S){ const b=calcBudget(c,S,null,true); const run=b.items.filter(i=>!['unit','fund'].includes(i.key)).map(i=>({...i,act:c.actual[i.key]===''||c.actual[i.key]==null?null:+c.actual[i.key]})); const used=run.reduce((s,i)=>s+(i.act||0),0), unit=b.get('unit').amount, fund=b.get('fund').amount; return {b,run,used,unit,fund,out:used+unit+fund,left:b.income-used-unit-fund, keep:Math.round((b.income-used-unit-fund)*(+S.leftPct||0)/100),missing:run.filter(i=>i.act==null&&i.amount)}; }
  return {...ENGINES[1],calcBudget,closeCalc};
})();
