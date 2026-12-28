// ===== 文件內容；固定文字一律用 TX('代號') 向學院設定檔取 =====
const FOLD = ['001_開班籌備與規劃','002_招生與開班確認','003_課程執行與管理','004_核發證明','005_結案'];
const H1=(t,o={})=>P(t,{al:'c',b:1,sz:16,sa:6,...o});
const G='EDEFF2';
// on=true 時不列停開的班（開班後的文件用）
const slotLine=(s,r)=>{ const a=r.dates[0], z=r.dates[r.dates.length-1]; return `${roc(a)}-${roc(z)}，${r.manual?'上課日期：'+r.dates.map(d=>md(d)+'('+WD[d.getUTCDay()]+')').join('、')+'，':`每週${WD[s.wd!==''&&s.wd!=null?+s.wd:a.getUTCDay()]} `}${s.time||''}（${s.hours} 小時），共 ${r.dates.length} 堂`+(r.skipped.length?`（${r.skipped.map(x=>md(x.d)).join('、')} 停課）`:''); };
function timeText(c,S,on){ const pk=pickMode(c); return c.slots.map((s,i)=>{ const r=slotDates(s,c,S); if(!r.dates.length||(on&&pk&&s.off)) return ''; const n=pk?slotName(c,i):c.slots.length>1?s.label:''; return (n?n+'：':'')+slotLine(s,r); }).filter(Boolean).join('\n'); }
// 地點：各班不同時逐班列出
const locText=(c,room)=>{ if(!pickMode(c)) return [c.location,...(room?[c.room]:[])].filter(Boolean).join(' '); const l=c.slots.map((_,i)=>[slotName(c,i),[slotLoc(c,i),...(room&&!slotLoc(c,i).includes(slotRoom(c,i))?[slotRoom(c,i)]:[])].filter(Boolean).join(' ')]); return l.every(x=>x[1]===l[0][1])?l[0][1]:l.map(x=>x.join('：')).join('\n'); };
const each=(c,t)=>pickMode(c)?`每班 ${t}`:t, minText=c=>pickMode(c)&&c.minMode!=='all'?`每班最低開班 ${c.minStudents||'＿'} 人`:pickMode(c)?`${c.slots.length} 班合計最低開班 ${c.minStudents||'＿'} 人`:`最低開班 ${c.minStudents||'＿'} 人`;
const feeCond = f => [f.cond, pd(f.until)?`${roc(pd(f.until))} 前報名繳費者`:''].filter(Boolean).join('，');
const feeLine = c => c.fees.map((f,i)=>`${i||/優惠|價/.test(f.name)?f.name+' ':''}NT.${nf(f.price)} 元/人${feeCond(f)?`（${feeCond(f)}）`:''}`).join('\n')+(c.fees.length>1?'\n（以上優惠擇一報名，優惠僅限本課程使用）':'');
const feeShort = c => c.fees.map((f,i)=>i?`${f.name} ${nf(f.price)} 元/人`:`新台幣 ${nf(f.price)} 元/人`).join('；');
const surname = c => (c.owner||'').slice(0,1);
const planTables = (c,S,pb,no='') => pickMode(c)&&!c.planSplit&&c.slots.length<4 ? planJoint(c,S,pb,no) : c.slots.flatMap((s,i)=>{ const r=slotDates(s,c,S); if(!r.dates.length) return []; const plan=planOf(c,i), nm=pickMode(c)?slotName(c,i):s.label, one=(c.teachers[0]||{}).name||'';
  const tn=n=>{ const t=c.teachers.find(x=>x.name===n); return t?t.name+(t.title||''):n; };
  return [H1(`${i?'':no}${title(c)} 課程規劃${c.slots.length>1&&nm?'（'+nm+'）':''}`,{pb:pb||i>0}), T([1.5,2.6,4.2,6.1,3],[{hdr:1,fill:'DDD9C3',c:['週次','上課日期','單元主題','課程內容','授課師資'].map(t=>({t,al:'c'})),h:.9},...r.dates.map((d,k)=>{ const p=plan[k]||{}; return {h:.95,c:[{t:k+1,al:'c'},{t:`${md(d)}(${WD[d.getUTCDay()]})`,al:'c'},{t:p.u||'',al:'c'},{t:p.c||'',al:'c'},{t:tn(p.t||one),al:'c'}]}; })],{box:12}), P(TX('plan.note'),{al:'c',b:1,color:'C00000',sb:6})]; });
// 各班課程內容相同：一張表，一班一欄日期。跨年的第一個日期加註年度
const planJoint=(c,S,pb,no)=>{ const rs=c.slots.map(s=>slotDates(s,c,S).dates), n=Math.max(...rs.map(r=>r.length)), m=rs.length; if(!n) return []; const plan=planOf(c,0), one=(c.teachers[0]||{}).name||'', C=(t,o)=>({t,al:'c',...o});
  const tn=x=>{ const t=c.teachers.find(y=>y.name===x); return t?t.name+(t.title||''):x; }, dt=(r,k)=>!r[k]?'':(k&&r[k].getUTCFullYear()!==r[k-1].getUTCFullYear()?`${r[k].getUTCFullYear()-1911}/`:'')+`${md(r[k])}(${WD[r[k].getUTCDay()]})`;
  const w=m===2?[1.3,2.7,2.7,3.5,4.6,2.6]:[1.2,2.5,2.5,2.5,2.9,3.6,2.4], F='DDD9C3';
  return [H1(`${no}${title(c)} 課程規劃`,{pb:!!pb,sa:4}), ...c.slots.map((s,i)=>rs[i].length?P(`${'一二三'[i]}、${slotName(c,i)}：${roc(rs[i][0])}-${roc(rs[i][rs[i].length-1])} ${s.time||''}，共 ${rs[i].length} 堂${slotLoc(c,i)?'，'+slotLoc(c,i):''}`,{sz:10,sa:i===m-1?6:1}):null).filter(Boolean),
    T(w,[{hdr:1,fill:F,h:.7,c:[C('週次',{vm:'s'}),C('上課日期',{span:m}),C('單元主題',{vm:'s'}),C('課程內容',{vm:'s'}),C('授課師資',{vm:'s'})]},{hdr:1,fill:F,h:.7,c:[C('',{vm:'c'}),...c.slots.map((_,i)=>C(slotName(c,i),{sz:10})),C('',{vm:'c'}),C('',{vm:'c'}),C('',{vm:'c'})]},
     ...Array.from({length:n},(_,k)=>{ const p=plan[k]||{}; return {h:.95,c:[C(k+1),...rs.map(r=>C(dt(r,k))),C(p.u||''),C(p.c||''),C(tn(p.t||one))]}; })],{box:12}), P(TX('plan.note'),{al:'c',b:1,color:'C00000',sb:6})]; };
const D={};
D.plan=(c,S)=>({kind:'docx',m:[2.2,1.8,1.5,1.8],pages:1,parts:planTables(c,S)});
function budgetDoc(c,S,act,pb,no=''){
  const b=calcBudget(c,S,null,act), ex2=b.extra||[], pr=stp(c,'budget2'); const R=x=>({t:x,al:'r'}), C=x=>({t:x,al:'c'});
  const inc=[{hdr:1,fill:G,c:['科目','單價(元)','數量(人)','小計(元)','備註'].map(C)}, ...b.fees.map(f=>({c:[C(f.name),C(nf(f.price)),C(f.qty),R(nf(f.price*f.qty)),{t:act?'':feeCond(f),sz:9}]}))];
  if(act&&(b.refunds.length||ex2.length)){ inc.push({c:[{t:'小計',al:'c',span:2},C(b.headsAll),R(nf(b.gross)),'']}); b.refunds.forEach(r=>inc.push({c:[C('退費'),C(r.auto&&r.each!==r.auto.each?nf(r.each):`${nf(r.price)}*${r.pct/100}=${nf(r.each)}`),C(r.n),R('-'+nf(r.each*r.n)),'']})); ex2.forEach(x=>inc.push({c:[C(x.name||'（未命名項目）'),C(nf(x.price)),C(x.qty),R(nf(x.sub)),{t:x.note||'',sz:9}]})); }
  inc.push({c:[{t:'總計',al:'c',span:2,b:1},{t:b.heads,al:'c',b:1},{t:nf(b.income),al:'r',b:1},'']});
  const ex=execPeriod(c,S);
  return {kind:'docx',m:[2.2,1.8,1.4,1.8],sz:11,parts:[ H1(`${no}${title(c)}  ${act?'修改後經費表':'預估經費表'}`,{pb}), ...(act?[P([c.planCode?`會計計畫代碼：${c.planCode}　`:'', ex.a?`執行期間：${roc(ex.a)} ~ ${roc(ex.z)}`:''],{al:'c',sz:10}), ...(pd(pr.date)||pr.no?[P(`校長核定日期：${pd(pr.date)?roc(pd(pr.date)):'＿＿＿'}　公文文號：${pr.no||'＿＿＿'}`,{al:'c',sz:10})]:[])]:[]),
    P(`一、收入部分：學費${act?'':pickMode(c)?`（${c.slots.length} 班共 ${b.heads} 人）`:`（每班 ${b.heads} 人）`}`,{sb:4,sa:3}), T([3.4,3.8,2.4,3,4.8],inc,{sz:10.5}),
    P('二、支出部分',{sb:8,sa:3}), T([3,2.8,11.6],[{hdr:1,fill:G,c:['經費項目','小計(元)','說明'].map(C)},...b.items.map(i=>({c:[C(i.name),R(nf(i.amount)),{t:i.desc.join('\n')}]})),{c:[{t:'合計',al:'c',b:1},{t:nf(b.total),al:'r',b:1},'']}],{sz:10.5}),
    P(TX('budget.note'),{sz:9.5,sb:4}) ]};
}
// 教師簡歷：在「送組長與院長審議」填一次，送審書面都從這裡帶出
const CV=[['job','現職'],['edu','學歷'],['exp','經歷'],['skill','專長'],['lic','證照或著作']];
const hasCv=t=>CV.some(([k])=>String((t.cv||{})[k]||'').trim());
const cvParts=(c,pb,no='')=>{ const l=c.teachers.filter(t=>t.name&&hasCv(t)); return l.flatMap((t,i)=>[i?P('',{sz:6}):H1(`${no}${title(c)} 教師簡歷`,{pb}), T([3,14],[['姓名',t.name+(t.title?`　${t.title}`:'')],...CV.map(([k,n])=>[n,String(t.cv[k]||'').trim()]).filter(r=>r[1])].map(([k,v])=>({c:[{t:k,al:'c',b:1,fill:'F3F4F6'},{t:v}],h:.9})),{sz:11,box:12,line:1.3})]); };
// 送審書面：課程摘要、課程規劃、預估經費、教師簡歷。組長、院長與審查小組都用這一份，內容全部由前面填過的資料帶出
const PACK='一、課程摘要　二、課程規劃　三、預估經費　四、教師簡歷';
const sumTable=(c,S)=>{ const b=calcBudget(c,S), dl=pd(c.deadline), k=t=>({t,al:'c',b:1,fill:'F3F4F6'}), te=c.teachers.filter(t=>t.name).map(t=>`${t.name}${t.title||''}`).join('、');
  const rows=[['班別',title(c)],['招生對象',c.target||''],['上課時間',timeText(c,S)],['上課地點',locText(c)],['總時數',each(c,`${classHours(c,S)} 小時`)],['授課師資',te],['課程費用',feeLine(c)+(c.material?'\n'+c.material:'')],['招生人數',`${minText(c)}，預估${pickMode(c)?`${c.slots.length} 班共`:''} ${b.heads} 人${dl?`，報名至 ${rocL(dl)}`:''}`],['課程大綱\n和目標',c.purpose||''],['預估經費',`收入 ${nf(b.income)} 元。${b.items.map(i=>`${i.name} ${nf(i.amount)} 元`).join('、')}。`]];
  return T([2.8,14.6],rows.map(([a,v])=>({c:[k(a),v],h:.8})),{sz:10.5,box:12,line:1.15}); };
const packRest=(c,S)=>[...planTables(c,S,true,'二、'),...budgetDoc(c,S,false,true,'三、').parts,...cvParts(c,true,'四、')];
D.lead=(c,S)=>{ const k=t=>({t,al:'c',b:1,fill:'F3F4F6'}), C=x=>({t:x,al:'c'});
  return {kind:'docx',m:[2.2,1.8,1.4,1.8],pages:1,sz:11,parts:[H1(TX('lead.title',{title:title(c)})),P(TX('lead.ask',{title:title(c)}),{sa:3}),P('本書面內容：'+PACK,{sa:6,sz:10}),P('一、課程摘要',{b:1,sz:12,sa:3}),sumTable(c,S),P(`承辦人：${c.owner}（分機 ${c.ext||'＿＿'}）`,{al:'r',sb:4,sa:8}),
   T([2.8,4.2,6.4,4],[{hdr:1,fill:G,c:['審議','結果','意見','簽名與日期'].map(C)},...['組長','院長'].map(n=>({h:1.7,c:[k(n),{t:'□ 同意\n□ 修正後同意\n□ 不同意'},'','']}))],{sz:10.5,box:12}),...packRest(c,S)]}; };
D.budget=(c,S)=>budgetDoc(c,S,false);
D.budget2=(c,S)=>budgetDoc(c,S,true);
const contact=(c,S)=>`聯絡電話：${S.phone} 轉 ${c.ext||'＿＿'}（${S.group}${c.owner?' '+c.owner:''}）　傳真：${S.fax}\n${S.links}`;
const formParts=(c,S,pb)=>{ const B='□', k=(t,o={})=>({t,al:'c',b:1,fill:'F3F4F6',...o});
  const rows=[]; if(pickMode(c)) rows.push([k('報名班別'),{t:c.slots.map((s,i)=>`${B}${slotName(c,i)}${s.time?`（${s.time}）`:''}`).join('　'),span:4}]);
  rows.push([k('姓名\n（本名）'),{t:''},k('性別'),{t:`${B}男　${B}女`,al:'c'},{t:'相片黏貼處\n請實貼 1 吋脫帽\n半身正面照片',al:'c',vm:'s',sz:9}],
   [k('出生日期'),{t:'　　年　　月　　日',al:'c'},k('身分證字號'),'',{t:'',vm:'c'}],
   [k('服務單位'),'',k('職稱'),'',{t:'',vm:'c'}],
   [k('聯絡電話'),{t:'公：　　　　　（分機：　　）\n宅：'},k('行動電話'),{t:'',span:2}],
   [k('通訊地址'),{t:'□□□\n（請務必填寫，寄送研習證明書用）',span:4,sz:9.5}],
   [k('電子郵件'),{t:'',span:4}],
   [k('報名類別'),{t:c.fees.map(f=>`${B}${f.name} ${nf(f.price)} 元`).join('　')+'\n（舊生請附上研習證明書影本）',span:4,sz:9.5}],
   [k('得知課程\n訊息管道'),{t:TX('form.sources'),span:4,sz:9}],
   [k('備註'),{t:String(c.formNotes||'').split('\n').map(s=>s.trim()).filter(Boolean).map(s=>B+s+'　').join('')+B+'其他：＿＿＿＿＿＿＿＿\n'+TX('form.declare'),span:4,sz:9.5}],
   [{t:TX('form.consent')+`　${B}同意　${B}不同意`,span:5,sz:9.5}],
   [k('退費\n（因招生不足或個人因素不繼續上課）',{sz:9.5}),{t:TX('form.refund',{law:LAW}),span:4,sz:9.5,line:1.25}]);
  return [H1(`${title(c)} 紙本報名表`,{pb}), P(`序號：＿＿＿＿　收件時間：＿＿＿＿＿＿　郵政匯票號碼：＿＿＿＿＿＿　經手人：＿＿＿＿（以上由本單位填寫）`,{sz:9.5,sa:3}), T([2.6,5.4,2.4,3.6,3.4],rows.map(r=>({c:r,h:.85})),{sz:10.5,box:12})]; };
const minTX=(c,k,o)=>{ const n=c.minStudents||'＿', t=TX(k,{...o,min:n}); return pickMode(c)&&c.minMode==='all'?t.replace(new RegExp(`${n}\\s*[名人]`),x=>`${x}（${c.slots.length} 班合計）`):t; };
D.brochure=(c,S)=>{ const dl=pd(c.deadline), k=t=>({t,al:'c',b:1,fill:'DDD9C3'});
  const te=c.teachers.filter(t=>t.name).map(t=>`${t.name}${t.title||''}${t.bio?'：'+t.bio:''}`).join('\n');
  const n=pickMode(c)&&c.slots.length<4?c.slots.length:1, when=n>1?[[k('上課時間\n與地點'),...c.slots.map((s,i)=>{ const r=slotDates(s,c,S); return {ps:[P(slotName(c,i),{al:'c',b:1,color:'1F4E9E'}),P([slotLoc(c,i),r.dates.length?slotLine(s,r).replace('，','\n').replace(/（([^（]*停課）)$/,'\n（$1'):''].filter(Boolean).join('\n'),{al:'c',b:1,color:'1F4E9E'})]}; })]]:[[k('上課時間'),{t:timeText(c,S),b:1,color:'1F4E9E'}],[k('上課教室'),locText(c)]];
  const rows=[[k('招生對象'),c.target||''],[k('報名時間'),dl?`即日起至 ${rocL(dl)}（${WD[dl.getUTCDay()]}）止`:''],...when,[k('授課大綱\n和目標'),c.purpose||''],[k('授課師資'),te],[k('課程費用'),feeLine(c)+(c.material?'\n'+c.material:'')],
   [k('報名方式'),TX('brochure.signup',{...S,hours:S.hours.replace(/\n/g,''),owner:surname(c)?'（'+c.owner+'）':''})],
   [k('退費辦法'),`＊退費標準（依教育部「${LAW}」辦理）\n${S.refund}\n＊注意事項\n${S.refundNotes}`],
   [k('課程注意\n事項'),minTX(c,'brochure.rules',{actual:c.certHours==='actual'?'依實際簽到時數':''})+(c.notes?'\n5.'+c.notes:'')],
   [k('聯絡方式'),contact(c,S)]];
  return {kind:'docx',m:[2,1.5,1.2,1.5],pages:1,sz:10,parts:[H1(`${title(c)} 招生簡章`), T([2.6,...Array(n).fill(15.4/n)],rows.map(r=>n>1&&r.length===2?[r[0],{...(typeof r[1]==='string'?{t:r[1]}:r[1]),span:n}]:r),{sz:9.5,box:12,pad:30,line:1.1}), ...planTables(c,S,true), ...formParts(c,S,true)]}; };
D.form=(c,S)=>({kind:'docx',m:[2,1.5,1.2,1.5],sz:10,parts:formParts(c,S)});
D.notice=(c,S)=>{ const dl=pd(c.deadline), h=t=>P(t,{b:1,sb:6}), i=t=>P(t,{ind:.4,hang:.9}), j=t=>P(t,{ind:1.3,hang:.9});
  return {kind:'docx',m:[2.2,2,1.5,2],pages:1,sz:11,line:1.25,parts:[H1(`${title(c)}【報名須知】`),h('壹、依據'),P(`教育部頒布「${LAW}」辦理。`,{ind:.9}),h('貳、報名注意事項'),
   i(`一、報名期間：即日起至 ${dl?rocL(dl)+'（'+WD[dl.getUTCDay()]+'）':''} 止（以郵戳為憑），備妥相關表件後，以下列方式報名。`),j(TX('notice.onsite',S)),j(TX('notice.mail',{...S,title:title(c)})),j(TX('notice.online')),
   i('二、所需表件：'),j(`（一）學費：${c.fees.map(f=>`${f.name} ${nf(f.price)} 元${feeCond(f)?'（'+feeCond(f)+'）':''}`).join('；')}。`+TX('notice.pay')),j(TX('notice.form')),j('（三）個人證件照片（1 吋脫帽半身正面）乙張。'),
   h('參、課程注意事項'),i(`一、上課時間：${timeText(c,S)}${pickMode(c)&&locText(c)?'\n上課地點：'+locText(c).replace(/\n/g,'；'):''}`),i(TX('notice.attend')),i(minTX(c,'notice.min')),i(TX('notice.storm')),...(c.material?[i('五、'+c.material)]:[]),
   h('肆、退費相關事宜'),i(`一、退費標準（依教育部「${LAW}」辦理）\n${S.refund}`),i(`二、注意事項\n${S.refundNotes}`),h('伍、聯絡方式'),P(contact(c,S),{ind:.9})]}; };
// 線上審議不印委員勾選欄；書面與線上都在後面附上送組長、院長的同一份送審書面
const hoursLine=(c,S)=>pickMode(c)?`本課程分 ${c.slots.length} 班開課，學員擇一班報名，每班 ${classHours(c,S)} 小時，上課時間：\n${timeText(c,S)}\n收費標準為${feeShort(c)}。`:`本課程共 ${classHours(c,S)} 小時，上課時間：${timeText(c,S)}；收費標準為${feeShort(c)}。`;
const packAtt=(c,S)=>[H1(`一、${title(c)} 課程摘要`,{pb:true}),sumTable(c,S),...packRest(c,S)], attLine=()=>P(`附件：${PACK}（與送組長、院長審議的書面相同）`,{sz:11,sb:4});
D.review=(c,S)=>c.review.type==='online'?{kind:'docx',logo:false,pages:1,m:[2,1.8,1.8,1.8],sz:12,line:1.6,parts:[P(ymText(c),{al:'c',sz:14}),P(TX('online.title',{name:c.name}),{al:'c',sz:14,sa:8}),P(TX('review.unit'),{al:'r'}),P(TX('review.case',{ym:ymText(c),name:c.name}),{hang:1.3}),P('說明：'),
  P(TX('review.basis',{law:LAW,rule:TX('rule5')})),P(TX('online.intro',{ym:ymText(c),name:c.name,purpose:c.purpose||''})),P(hoursLine(c,S)),P(TX('online.ask')),attLine(),P(`承辦人：${c.owner}（分機 ${c.ext||'＿＿'}）`,{al:'r',sb:8}),...packAtt(c,S)]}:({kind:'docx',logo:false,pages:1,m:[2,1.8,1.8,1.8],sz:12,line:1.6,parts:[P(ymText(c),{al:'c',sz:14}),P(TX('review.title',{name:c.name}),{al:'c',sz:14,sa:8}),P(TX('review.unit'),{al:'r'}),P(TX('review.case',{ym:ymText(c),name:c.name}),{hang:1.3}),P('說明：'),
  P(TX('review.basis',{law:LAW,rule:TX('rule5')})),P(TX('review.intro',{ym:ymText(c),name:c.name,purpose:c.purpose||''})),P(hoursLine(c,S)),P(TX('review.ask')),
  P(TX('review.back',{due:rocLS(c.review.due),group:S.group,owner:c.owner,ext:c.ext})),P('審查結果：□ 同意　　　□ 不同意',{sb:8}),P('修改建議：'),P('_____________________________________________________________'),P('_____________________________________________________________'),P('委員簽名：_______________________',{al:'r',sb:10}),attLine(),...packAtt(c,S)]});
const pct=(a,b)=>b>0?`${Math.round(a/b*1000)/10}%`:'—';
D.record=(c,S)=>{ const r=c.review, d=pd(r.date), n=+r.members||0, q=+r.returned||0, y=+r.agree||0, z=+r.disagree||0; const L=(t)=>P(t,{ind:.8,hang:.9});
  return {kind:'docx',logo:false,m:[2,2.2,1.8,2.2],pages:1,sz:12,line:1.45,parts:[P(`${S.school}辦理 ${ymText(c)}`,{al:'c',sz:15,b:1}),P(`【${c.name}】`,{al:'c',sz:15,b:1}),P(TX('record.title'),{al:'c',sz:15,b:1,sa:6}),P(`記錄人：${c.owner}`,{al:'r'}),
  P(`一、日期：${d?rocL(d)+`（星期${WD[d.getUTCDay()]}）`:''}`,{b:1}),P(`委員人數 ${n} 人，書面審議意見回收 ${q} 份（回收率 ${pct(q,n)}）`,{ind:.9}),P('二、工作報告：',{b:1}),P(TX('review.basis',{law:LAW,rule:TX('rule5')}),{ind:.9}),P('三、提案討論：',{b:1}),
  P(TX('record.case',{ym:ymText(c),name:c.name}),{ind:.8,hang:1.7}),P('說　明：',{ind:.8}),L(TX('record.s1')),L(TX('record.s2',{ym:ymText(c),name:c.name})),L(`三、本研習班課程時數${pickMode(c)?`分 ${c.slots.length} 班開課，每班`:'共'} ${classHours(c,S)} 小時。課程費用為${feeShort(c)}。`),L(TX('record.s4',{due:rocLS(r.due)})),
  P(`四、決議：本案經審查小組委員 ${n} 人書面審查結果，共計回收意見表 ${q} 份（回收率 ${pct(q,n)}），其中同意 ${y} 人、不同意 ${z} 人，同意人數占全體委員 ${pct(y,n)}，${y>n/2?'本案通過':'本案未達過半數同意，不予通過'}。`,{b:1,hang:.9,sb:4}),...(r.comments?[P('委員意見：'+r.comments,{ind:.9})]:[])]}; };
D.room=(c,S)=>{ const all=sessions(c,S,true), pages=(pickMode(c)?c.slots.map((_,i)=>i):[null]).map(i=>{ const a=all.filter(x=>i==null||x.slot===i), f=a[0], l=a[a.length-1]; const tm=(x,k)=>{ const m=String((x||{}).time||'').match(/(\d{1,2}):(\d{2})\s*[-~～–至]\s*(\d{1,2}):(\d{2})/); return m?[m[k*2+1],m[k*2+2]]:['　','　']; };
   const ln=(w,x,k)=>x?`${w} ${rocL(x.d)}（星期${WD[x.d.getUTCDay()]}）${tm(x,k)[0]} 時 ${tm(x,k)[1]} 分`:''; return {d:{unit:S.college+S.group,owner:c.owner,ext:c.ext,activity:`【${title(c)}】${i!=null?`（${slotName(c,i)}）`:''}`,from:ln('自',f,0),to:ln('至',l,1)+(a.length>1?`（共 ${a.length} 次，${c.slots[i||0]&&parseDateList(c.slots[i||0].dates,2000).dates.length?'日期詳課程規劃':'每週'+WD[f.d.getUTCDay()]}）`:'')}}; });
  return {kind:'tpl',tpl:'room',pages}; };
// ---- 簽呈稿（文字貼入公文系統；核定仍由主管於公文系統簽核）----
const memo=(c,S,subj,items,tail)=>({kind:'docx',logo:false,font:'標楷體',m:[2.2,2.2,2,2.2],sz:14,line:1.4,parts:[P('簽（稿）',{sz:18,b:1}),P(TX('memo.from',{group:S.group}),{sa:6}),P('主旨：'+subj,{hang:1.5,sa:4}),P('說明：'),...items.map((t,i)=>P(`${'一二三四五六七八九'[i]}、${t}`,{ind:.5,hang:1})),...(tail||[]).map(t=>P(t,{sb:4,hang:t.startsWith('擬辦')?1.5:0})),]});
const memoText=m=>m.parts.map(p=>p({font:'x',sz:12}).replace(/<w:br\/>/g,'\n').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&')).join('\n');
D.proposal=(c,S)=>{ const r=c.review, sp=span(c,S,true), w=r.type!=='meeting';
  return memo(c,S,TX('proposal.subject',{ym:ymText(c),name:c.name}),[
   w?(pd(r.prevMeeting)?TX('proposal.prev',{date:rocL(pd(r.prevMeeting))}):'')+TX('proposal.basis',{rule:TX('rule5')}):TX('proposal.meeting',{date:rocLS(r.date)}),
   TX('proposal.course',{name:c.name,hours:classHours(c,S)+(pickMode(c)?'（每班）':''),purpose:c.purpose||''}),TX('proposal.law',{law:LAW}),
   pickMode(c)?`本課程分 ${c.slots.length} 班開課，時間如下，收費標準為${feeShort(c)}。\n${timeText(c,S)}`:`本課程時間：${sp.first?`${rocL(sp.first)}至 ${rocL(sp.last)}`:''}，收費標準為${feeShort(c)}。`,
   r.type==='online'?TX('proposal.online',{date:rocLS(r.date)}):w?TX('proposal.result',{members:r.members,returned:r.returned||'＿',agree:r.agree||'＿',disagree:+r.disagree?`、不同意 ${r.disagree} 份`:''}):TX('proposal.attach')],[TX('memo.cc')]); };
D.budget2memo=(c,S)=>{ const b=calcBudget(c,S,null,true); const rf=(c.students||[]).filter(s=>s.status==='退費');
  return memo(c,S,TX('budget2.subject',{title:title(c)}),[
   `旨揭課程經費來源為學員繳交課程費用（收費標準為${feeShort(c)}）。報名人數 ${b.headsAll} 人（${b.fees.filter(f=>f.qty).map(f=>`${f.name} ${nf(f.price)} 元 x ${f.qty} 人 = ${nf(f.price*f.qty)} 元`).join('；')}，共計 ${nf(b.gross)} 元）。${rf.length?`另 ${rf.length} 位學員分別於 ${[...new Set(rf.map(s=>s.refundDate))].sort().map(d=>pd(d)?`${pd(d).getUTCMonth()+1} 月 ${pd(d).getUTCDate()} 日`:'＿').join('、')}申請退費（${b.refunds.map(r=>r.auto&&r.each!==r.auto.each?`每人退 ${nf(r.each)} 元，${r.n} 人`:`${nf(r.price)} 元 x ${r.pct/100} = ${nf(r.each)} 元，${r.n} 人`).join('；')}），`:''}${(b.extra||[]).length?`另有${b.extra.map(x=>`${x.name||'未命名項目'}${x.sub<0?'減收':'增收'} ${nf(Math.abs(x.sub))} 元${x.note?`（${x.note}）`:''}`).join('、')}，`:''}總計 ${nf(b.income)} 元，會計計畫代碼：${c.planCode||'＿＿＿＿'}。`,
   TX('budget2.attach')],[TX('budget2.todo'),TX('memo.cc')]); };
D.closing=(c,S)=>memo(c,S,TX('closing.subject',{title:title(c)}),[
   TX('closing.basis'),
   TX('closing.body',{code:c.planCode||'＿＿＿＿',mode:TX(c.closing.mode==='split'?'closing.split':'closing.fund')}),TX('closing.attach')],[TX('closing.cc')]);
D.announce=(c,S)=>{ const pk=pickMode(c), on=c.slots.map((_,i)=>[slotName(c,i),slotDates(c.slots[i],c,S).dates[0]]).filter(x=>x[1]), sp=span(c,S,true), dl=pd(c.deadline), t=title(c); const te=c.teachers.filter(x=>x.name).map(x=>x.name+(x.title||'')).join('、'); const tm=timeText(c,S); const fee=c.fees.map(f=>`　${f.name}：NT$ ${nf(f.price)}${feeCond(f)?`（${feeCond(f)}）`:''}`).join('\n'); const topics=[...new Set(c.slots.flatMap((_,i)=>planOf(c,i).map(p=>p&&p.u).filter(Boolean)))];
  const common=`★上課日期與時間：\n　${tm.replace(/\n/g,'\n　')}${pk?'\n　每班總計':'，總計'} ${classHours(c,S)} 小時\n★上課教室：${pk?'\n　'+locText(c,1).replace(/\n/g,'\n　'):locText(c,1)}\n★研習費用：\n${fee}\n★報名方式：${TX('announce.how')}\n${c.ann.signup?`　線上報名：${c.ann.signup}\n`:''}${c.ann.pay?`　線上繳費：${c.ann.pay}\n`:''}★報名期間：即日起至 ${dl?`${rocL(dl)}（${WD[dl.getUTCDay()]}）`:''}止\n★現場繳費地址：${TX('announce.addr',{group:S.group})}\n\n${S.unitName}${S.group}\n聯絡電話：${S.phone} 轉 ${c.ext} ${c.owner}`;
  return {kind:'txt',text:`【一、FB 粉絲專頁招生貼文】\n\n★${t}，熱烈招生中★\n★課程介紹：\n　${c.purpose||''}\n★課程內容：${topics.join('、')}\n★師資陣容：${te}\n${common}\n\n\n【二、${S.college}首頁 招生公告】\n\n標題：【招生公告】${t}，歡迎報名\n\n★課程特色：${topics.join('、')}\n　${c.purpose||''}\n★師資陣容：${te}\n${common}\n\n\n【三、${S.college}首頁 開課公告】\n\n標題：【開課公告】${t}，${pk?on.map(([n,d])=>`${n} ${d.getUTCMonth()+1} 月 ${d.getUTCDate()} 日（${WD[d.getUTCDay()]}）`).join('、'):sp.first?`${sp.first.getUTCMonth()+1} 月 ${sp.first.getUTCDate()} 日（${WD[sp.first.getUTCDay()]}）`:''}正式開班，尚有名額，歡迎報名繳費（不開放旁聽）\n\n${common}\n`}; };
const roll=c=>(c.students||[]).filter(paidEver).sort((a,b)=>(pickMode(c)?slotOf(c,a)-slotOf(c,b):0)||String(a.sid).localeCompare(String(b.sid)));
const rmk=s=>[s.status==='退費'&&pd(s.refundDate)?`${pd(s.refundDate).getUTCMonth()+1} 月 ${pd(s.refundDate).getUTCDate()} 日申請退費`:'',s.note||''].filter(Boolean).join('；');
const slotTag=(c,s)=>{ const k=slotOf(c,s); return k<0?'未選班別':slotName(c,k); };
D.roster=(c,S)=>{ const t=title(c), r=roll(c), pk=pickMode(c); const h=a=>a.map(v=>({v,s:'h'}));
  const full=[[{v:t+'－學員名單',s:'t'}],h([...(pk?['報名班別']:[]),'學號','姓名','身分證字號','性別','出生日期','行動電話','電子郵件','郵遞區號','通訊地址','服務單位/職稱','收費級距','實繳金額','繳費日期','繳費方式','退費帳號','備註']),...r.map(s=>[...(pk?[slotTag(c,s)]:[]),s.sid,s.name,s.idno,s.sex,pd(s.birth)?roc(pd(s.birth)):isQ(s.birth)?'確認中':'',s.phone,s.email,s.zip||findZip(s.addr)||'',s.addr,s.org,s.fee,+s.amount||0,pd(s.payDate)?roc(pd(s.payDate)):'',s.payWay,s.refundAcc,rmk(s)])];
  const app=[[{v:t+' 學員名單',s:'t'}],h(['No','學號','姓名','性別','單位','班別','備註']),...r.map((s,i)=>[{v:i+1,s:'c'},{v:s.sid,s:'c'},{v:s.name,s:'c'},{v:s.sex,s:'c'},{v:S.college,s:'c'},t+(pk?`（${slotTag(c,s)}）`:''),rmk(s)])];
  return {kind:'xlsx',sheets:[{name:'學員名單(附件用)',cols:[6,13,12,7,12,40,24],rows:app,merges:['A1:G1'],hdr:2},{name:'完整資料(內部)',cols:[...(pk?[14]:[]),12,10,14,6,12,14,26,9,38,22,12,10,12,12,24,22],rows:full,merges:[pk?'A1:Q1':'A1:P1'],land:1,hdr:2}]}; };
// 分班時簽到表一班接一班，方便各班分開裝訂
D.signin=(c,S)=>{ const all=sessions(c,S); if(pickMode(c)) all.sort((a,b)=>a.slot-b.slot||a.d-b.d); const pages=all.map(x=>{ const st=roll(c).filter(s=>(!pickMode(c)||slotOf(c,s)===x.slot)&&!(s.status==='退費'&&pd(s.refundDate)&&pd(s.refundDate)<=x.d)); return {d:{title:title(c)+(pickMode(c)&&x.label?`（${x.label}）`:''),topic:x.plan.u||x.plan.c||'',date:`${rocL(x.d)}（星期${WD[x.d.getUTCDay()]}）`},rowKey:'no',rows:st.map((s,i)=>({no:i+1,sid:s.sid,name:s.name,rh:st.length>16?Math.max(420,Math.floor(12600/st.length)-60):706}))}; }); return {kind:'tpl',tpl:'sign',pages}; };
D.lecture=(c,S)=>{ const bs=lectureBatches(c,S), b=calcBudget(c,S,null,true).get('lecture'), tot=bs.reduce((s,x)=>s+x.amt,0), tn=bs.reduce((s,x)=>s+x.nhi,0), C=x=>({t:x,al:'c'}), R=x=>({t:x,al:'r'});
  return {kind:'docx',m:[2.2,1.8,1.5,1.8],parts:[H1(`${title(c)} 講師鐘點費計算表`),P(`會計計畫代碼：${c.planCode||'＿＿＿＿'}`,{al:'c',sa:4}),T([1.9,2.6,6.3,1.5,2.1,3],[{hdr:1,fill:G,c:['請款月份','講師','授課日期','時數','單價(元)','金額(元)'].map(C)},...bs.flatMap(x=>[...x.rows.map((r,i)=>({c:[{t:i?'':x.label,al:'c',vm:x.rows.length>1?(i?'c':'s'):undefined},C(r.name+r.title),C(r.dates.join(', ')),C(r.hours),C(nf(r.rate)),R(nf(r.amt))]})),{fill:'F7F8FA',c:[{t:`${x.label}小計（二代健保機關負擔 ${nf(x.amt)} x ${S.nhiRate}% = ${nf(x.nhi)} 元）`,span:5,al:'r',sz:10},R(nf(x.amt+x.nhi))]}]),{c:[{t:'合計',span:3,al:'c',b:1},{t:bs.reduce((s,x)=>s+x.rows.reduce((a,r)=>a+r.hours,0),0),al:'c',b:1},'',{t:nf(tot+tn),al:'r',b:1}]}],{sz:10.5}),P(`經費表編列講座鐘點費 ${nf(b.amount)} 元，本表合計 ${nf(tot+tn)} 元${tot+tn===b.amount?'，相符':tot!==b.base?`，差 ${nf(tot+tn-b.amount)} 元`:`（分批計算二代健保進位差 ${nf(tot+tn-b.amount)} 元）`}。`,{sz:10,sb:4}),P(TX('sign.line'),{sb:24})]}; };
const workRows=(c,g)=>(c.work||[]).filter(w=>+w.amt&&(!g||w.group===g));
const workItem=(c,S)=>calcBudget(c,S,null,true).get('work')||{base:0,nhi:0,amount:0,admin:0,host:0};
// 兩個類別的二代健保各自取整數，尾差放在執行單位，加起來等於經費表
const workNhi=(w,S)=>{ const a=Math.min(w.nhi,Math.round(w.admin*S.nhiRate/100)); return {admin:a,host:w.nhi-a}; };
D.workdist=(c,S)=>{ const w=workItem(c,S), ex=execPeriod(c,S), sp=span(c,S), C=x=>({t:x,al:'c'}); const n1=a=>(a*S.nhiRate/100).toFixed(1);
  const grp=(g,lab)=>{ const r=workRows(c).filter(x=>x.group===g), s=r.reduce((a,x)=>a+ +x.amt,0); return [...r.map((x,i)=>({h:1,c:[{t:i?'':lab,al:'c',vm:i?'c':'s'},C(x.unit),C(`${x.name}`),C(x.title),C(nf(x.amt)),C(n1(+x.amt))]})),{h:.9,fill:'F7F8FA',c:[{t:'',vm:r.length?'c':undefined},{t:'小計',span:3,al:'c',b:1},{t:nf(s),al:'c',b:1},C(n1(s))]}]; };
  return {kind:'docx',m:[2.2,1.8,1.5,1.8],parts:[H1(title(c)),P(`（會計代碼：${c.planCode||'＿＿＿＿'}；執行期間：${ex.a?`${roc(ex.a)} ~ ${roc(ex.z)}`:''}）`,{al:'c',sa:6}),P(`一、發放項目：工作酬勞費 ${nf(w.amount)} 元（${nf(w.base)} 元＋二代健保機關負擔費用 ${nf(w.nhi)} 元）`),P(`二、課程時間：${timeText(c,S,true)}`,{hang:.9}),P(`三、授課教師：${c.teachers.map(t=>t.name+(t.title||'')).join('、')}`,{sa:6}),
   T([2.4,4.6,2.8,2.6,2.2,2.8],[{hdr:1,fill:G,c:['單位別','單位','人員','職稱','金額(元)','二代健保\n機關負擔(元)'].map(C)},...grp('行政支援',`行政\n支援\n單位\n${S.workAdminPct}%`),...grp('主辦',`執行\n單位\n${100-S.workAdminPct}%`),{h:1,c:[{t:'合計（含二代健保機關負擔，總額四捨五入）',span:4,al:'c',b:1},{t:`${nf(w.amount)} 元`,span:2,al:'c',b:1}]}],{box:12}),P(TX('sign.line'),{sb:28})]}; };
// 單一類別的酬勞表
const workTable=(g,c,S)=>{ const [,name,key]=GRPS.find(x=>x[0]===g), w=workItem(c,S), n=workNhi(w,S), ex=execPeriod(c,S), C=(t,o)=>({t,al:'c',...o}), n1=a=>(a*S.nhiRate/100).toFixed(1), r=workRows(c,g), s=r.reduce((a,x)=>a+ +x.amt,0), pct=key==='admin'?+S.workAdminPct:100-S.workAdminPct;
  return {kind:'docx',m:[2.2,1.8,1.5,1.8],parts:[H1(title(c)),H1(`${name}工作酬勞費分配表`),P(`（會計代碼：${c.planCode||'＿＿＿＿'}；執行期間：${ex.a?`${roc(ex.a)} ~ ${roc(ex.z)}`:''}）`,{al:'c',sa:6}),P(`一、發放項目：${name}工作酬勞費 ${nf(w[key]+n[key])} 元（${nf(w[key])} 元＋二代健保機關負擔費用 ${nf(n[key])} 元）`),P(`二、分配比例：全班工作酬勞費 ${nf(w.base)} 元的 ${pct}%`),P(`三、課程時間：${timeText(c,S,true)}`,{hang:.9}),P(`四、授課教師：${c.teachers.map(t=>t.name+(t.title||'')).join('、')}`,{sa:6}),
   T([5,3.2,3.2,2.6,3.2],[{hdr:1,fill:G,c:['單位','人員','職稱','金額(元)','二代健保\n機關負擔(元)'].map(x=>C(x))},...r.map(x=>({h:1,c:[C(x.unit),C(x.name),C(x.title),C(nf(x.amt)),C(n1(+x.amt))]})),{h:.9,fill:'F7F8FA',c:[C('小計',{span:3,b:1}),C(nf(s),{b:1}),C(n1(s))]},{h:1,c:[C('合計（二代健保機關負擔取整數）',{span:3,b:1}),C(`${nf(s+n[key])} 元`,{span:2,b:1})]}],{box:12}),
   P(`本班工作酬勞費共 ${nf(w.amount)} 元：${GRPS.map(([,m,k])=>`${m} ${nf(w[k]+n[k])} 元`).join('、')}。`,{sz:10,sb:4}),P(TX('sign.line'),{sb:28})]}; };
D.workA=(c,S)=>workTable('行政支援',c,S); D.workH=(c,S)=>workTable('主辦',c,S);
const caseTxt=(c,S)=>{ const sp=span(c,S); return {case:title(c),period:sp.first?`${rocL(sp.first)}至 ${rocL(sp.last)}`:''}; };
const evalDoc=(c,S,g)=>{ const r=workRows(c,g), sum=g=>r.filter(x=>x.group===g).reduce((a,x)=>a+ +x.amt,0); return {kind:'tpl',tpl:'eval',pages:r.map(x=>({d:{...caseTxt(c,S),unit:x.unit,name:x.name,code:`${x.title}${x.code?'/'+x.code:''}`,total:nf(sum(x.group)),amt:nf(x.amt)}}))}; };
const sumDoc=(c,S,g)=>{ const u={}; workRows(c,g).forEach(x=>(u[x.unit]=u[x.unit]||[]).push(x)); return {kind:'tpl',tpl:'sum',pages:Object.entries(u).map(([k,xs])=>({d:{...caseTxt(c,S),unit:k,total:nf(xs.reduce((a,x)=>a+ +x.amt,0)),due:rocLS(c.workDue),contact:`${S.group}${c.owner}（分機 ${c.ext}）。`},rowKey:'name',rows:xs.map(x=>({name:x.name,code:`${x.title}${x.code?'/'+x.code:''}`,amt:nf(x.amt)}))}))}; };
D.evalA=(c,S)=>evalDoc(c,S,'行政支援'); D.evalH=(c,S)=>evalDoc(c,S,'主辦'); D.sumA=(c,S)=>sumDoc(c,S,'行政支援'); D.sumH=(c,S)=>sumDoc(c,S,'主辦');
D.eval=(c,S)=>evalDoc(c,S); D.evalsum=(c,S)=>sumDoc(c,S); // 1.4.0 以前不分類別的版本，只給已經完成這一步的舊班使用
// ---- 證明書 ----
const certList=(c,S)=>eligibility(c,S).filter(e=>e.ok).sort((a,b)=>String(a.s.sid).localeCompare(String(b.s.sid)));
const certNo=(S,n)=>S.certFormat.replace('{no}',n).replace(/ /g,'');
D.certreg=(c,S)=>{ const dt=pd(c.cert.date); const l=certList(c,S); return {kind:'xlsx',sheets:[{name:'證書登記',cols:[12,34,16,12,10,28,6,8,10,22],land:1,hdr:1,rows:[['日期','班別','類別','學號','姓名','證書字號','序','開課年月','承辦人','上課期間'].map(v=>({v,s:'h'})),...l.map((e,i)=>[dt?rocDot(dt):'',title(c),'非學分',e.s.sid,e.s.name,e.s.certNo?certNo(S,e.s.certNo):'',{v:i+1,s:'c'},{v:ymOK(c)?`${+c.year}.${p2(+c.month)}`:'',s:'c'},c.owner,((m)=>m.length?`${rocDot(m[0].d)}-${rocDot(m[m.length-1].d)}`:'')(mySessions(c,S,e.s))])]}]}; };
D.cert=(c,S)=>{ const dt=pd(c.cert.date), g=d=>`${d.getUTCFullYear()-1911} 年 ${d.getUTCMonth()+1} 月 ${d.getUTCDate()} 日`; return {kind:'tpl',tpl:'cert',pages:certList(c,S).map(e=>{ const m=mySessions(c,S,e.s); return {d:{certno:'   '+S.certFormat.replace('{no}',e.s.certNo||'＿＿＿＿'),sid:' '.repeat(47)+`學號： ${e.s.sid}`,name:e.s.name,body:TX('cert.body',{from:g(m[0].d),to:g(m[m.length-1].d),title:title(c),hours:c.certHours==='actual'?e.act:e.tot}),date:` 中華民國                    ${dt?`${dt.getUTCFullYear()-1911} 年 ${dt.getUTCMonth()+1} 月`:''}`}}; })}; };
function noRange(l){ const n=l.map(e=>+e.s.certNo).filter(Boolean).sort((a,b)=>a-b), o=[]; n.forEach(x=>{ const z=o[o.length-1]; if(z&&z[1]===x-1) z[1]=x; else o.push([x,x]); }); return o.map(([a,b])=>a===b?`${a}`:`${a}-${b}`).join('、'); }
D.seal=(c,S)=>{ const l=certList(c,S), dt=pd(c.cert.date); return {kind:'tpl',tpl:'seal',pages:[{d:{docname:`${title(c)} 研習證明書`,n:l.length,purpose:TX('seal.purpose',{who:(l[0]?l[0].s.name:'')+(l.length>1?`等 ${l.length} 人`:'')}),range:S.certFormat.replace('{no}',noRange(l)),unit:S.group,ext:c.ext,date:dt?rocL(dt):''}}]}; };
D.mail=(c,S)=>({kind:'xlsx',sheets:[{name:'郵寄名單',cols:[6,13,12,10,52,16,16],hdr:2,rows:[[{v:title(c)+'－郵寄研習證明書名單',s:'t'}],['NO','學號','姓名','郵遞區號','通訊地址','行動電話','證書號碼'].map(v=>({v,s:'h'})),...certList(c,S).map((e,i)=>[{v:i+1,s:'c'},e.s.sid,e.s.name,{v:e.s.zip||findZip(e.s.addr)||'',s:'c'},e.s.addr,e.s.phone,String(e.s.certNo||'')])],merges:['A1:G1']}]});
// ---- 結案 ----
D.remain=(c,S)=>{ const k=closeCalc(c,S), C=(t,o)=>({t,al:'c',...o}), N=n=>({t:nf(n),al:'r'}); const m75=c.closing.mode==='split', lp=+S.leftPct||0, u=k.keep;
  const rows=[{hdr:1,fill:'BFBFBF',c:[C('項目',{span:2}),C('金額(元)')]},[C('總收入'),C('學費'),N(k.b.income)],[C('總支出',{vm:'s'}),C('各項經費執行'),N(k.used)],[C('',{vm:'c'}),C(TX('remain.staff')),N(k.unit)],[C('',{vm:'c'}),C('提撥校務基金'),N(k.fund)],{fill:'E7E6E6',c:[{t:'',vm:'c',fill:'FFFFFF'},C('小計'),N(k.out)]},...(m75?[[C('結餘',{vm:'s'}),C(`開班單位運用（${lp}%）`),N(u)],[C('',{vm:'c'}),C(`納入校務基金（${100-lp}%）`),N(k.left-u)]]:[[C('結餘',{vm:'s'}),C('納入校務基金'),N(k.left)]]),{fill:'E7E6E6',c:[{t:'',vm:'c',fill:'FFFFFF'},C('小計'),N(k.left)]}];
  return {kind:'docx',logo:false,m:[3,2,2,2],sz:14,parts:[P(title(c),{al:'c',sz:18,b:1}),P('相關賸餘金額一覽表',{al:'c',sz:18,b:1,sa:8}),T([3.5,6.5,5],rows.map(r=>Array.isArray(r)?{c:r,h:1.3}:{...r,h:1.3}),{box:12})]}; };
// 文件登錄：[顯示名稱, 階段資料夾, 檔名開頭]
const DOCS={
 plan:['課程規劃',0,'01_課程規劃'], budget:['預估經費表',0,'02_預估經費表'], brochure:['招生簡章（含課程規劃、報名表）',0,'03_招生簡章'], notice:['報名須知',0,'04_報名須知'], form:['報名表（單張）',0,'05_報名表'],
 lead:['送審書面（課程摘要、課程規劃、預估經費、教師簡歷）',0,'05a_開班送審書'],
 review:['審議單（後面附同一份送審書面）',0,'06_書面審議單'], record:['審議紀錄',0,'08_書面審議紀錄'], room:['借用教室申請表',0,'09_借用教室申請表'],
 proposal:['開班簽呈稿',1,'01_開班簽呈稿'], announce:['招生公告文案',1,'03_招生公告文案'],
 roster:['學員名單',2,'01_學員名單'], signin:['簽到表（每堂一頁）',2,'02_簽到表'], budget2:['修改後經費預算表',2,'03_修改後經費預算表'], budget2memo:['修改後經費簽呈稿',2,'04_修改後經費簽呈稿'], lecture:['講師鐘點費計算表',2,'06_講師鐘點費計算表'], workdist:['工作酬勞費分配表（兩類合計）',2,'07_工作酬勞費分配表'],
 workA:['行政支援單位：酬勞表',2,'07a_行政支援單位_工作酬勞費分配表'], evalA:['行政支援單位：績效評定表（每人一份）',2,'08a_行政支援單位_績效評定表','eval'], sumA:['行政支援單位：績效表（各單位總表）',2,'09a_行政支援單位_績效評核總表','evalsum'],
 workH:['執行單位：酬勞表',2,'07b_執行單位_工作酬勞費分配表'], evalH:['執行單位：績效評定表（每人一份）',2,'08b_執行單位_績效評定表','eval'], sumH:['執行單位：績效表（各單位總表）',2,'09b_執行單位_績效評核總表','evalsum'],
 eval:['工作酬勞費績效評定表',2,'08_績效評定表'], evalsum:['行政人員績效評核總表',2,'09_績效評核總表'],
 certreg:['證書字號登記冊',3,'01_證書字號登記冊'], cert:['研習證明書（每人一頁）',3,'02_研習證明書'], seal:['用印申請表',3,'03_用印申請表'], mail:['郵寄證明書名單',3,'05_郵寄證明書名單'],
 closing:['結案簽呈稿',4,'01_結案簽呈稿'], remain:['相關賸餘金額一覽表',4,'03_相關賸餘金額一覽表'] };
// 掃描檔／外部檔案的標準檔名
const FILES={ cvFile:['講師提供的簡歷原稿（選放）',0,'05c_教師簡歷原稿'], leadOk:['組長、院長同意紀錄（郵件、LINE 截圖或簽名掃描）',0,'05b_組長院長同意紀錄'], reviewScan:['審查委員意見（掃描），或線上審議通過紀錄',0,'07_審查委員意見'], proposalOk:['開班簽呈核定本',1,'02_開班簽呈核定本'], poster:['海報',1,'04_海報'], shotFb:['FB 公告截圖',1,'05_公告截圖_FB'], shotIg:['IG 公告截圖',1,'05_公告截圖_IG'], shotTh:['Threads 公告截圖',1,'05_公告截圖_Threads'], annShot:['公告截圖（之前放的，未分平台）',1,'05_公告截圖',/^05_公告截圖_(FB|IG|Threads)[-_]/], budget2Ok:['修改後經費簽呈核定本',2,'05_修改後經費簽呈核定本'], certScan:['用印後證明書（掃描）',3,'04_用印後證明書'], okBudget:['簽准經費預算表（附件 1）',4,'02_簽准經費預算表'], ledger:['收支明細表（附件 3，主計系統列印）',4,'04_收支明細表'], closingOk:['結案簽呈核定本',4,'05_結案簽呈核定本'] };
