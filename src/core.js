// ===== 核心邏輯：日期、排課、學員、檢核；金額與日期的算法在 engine1.js =====
const WD = ['日','一','二','三','四','五','六'];
// 公開版只放全國一致的公開資料；單位資訊、比例、比重與固定文字都在「學院設定檔」（見 cfg.js）
const DEFAULT_SETTINGS = {
  engine: 1, nhiRate: 2.11,
  holidays: '2027-01-01 元旦\n2027-01-02 元旦連假\n2027-01-03 元旦連假\n2027-02-04 小年夜\n2027-02-05 除夕\n2027-02-06 春節\n2027-02-07 春節\n2027-02-08 春節\n2027-02-09 春節補假\n2027-02-10 春節補假\n2027-02-27 228連假\n2027-02-28 和平紀念日\n2027-03-01 和平紀念日補假\n2027-04-03 兒童清明連假\n2027-04-04 兒童節\n2027-04-05 清明節\n2027-04-06 兒童節補假\n2027-04-30 勞動節補假\n2027-05-01 勞動節\n2027-05-02 勞動節連假\n2027-06-09 端午節\n2027-09-15 中秋節\n2027-09-28 教師節\n2027-10-09 國慶連假\n2027-10-10 國慶日\n2027-10-11 國慶日補假\n2027-10-23 光復節連假\n2027-10-24 光復節連假\n2027-10-25 光復節\n2027-12-24 行憲紀念日補假\n2027-12-25 行憲紀念日\n2027-12-26 行憲紀念日連假\n2027-12-31 元旦補假',
  people: []
};
const LAW = '專科以上學校推廣教育實施辦法';
const nf = n => (Math.round(n)||0).toLocaleString('en-US');
const pd = s => { if(!s) return null; const m = String(s).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if(!m||+m[1]<1900) return null; const d = new Date(Date.UTC(+m[1], +m[2]-1, +m[3])); return d.getUTCMonth()===+m[2]-1 ? d : null; };
const iso = d => d.toISOString().slice(0,10);
const p2 = n => String(n).padStart(2,'0');
const roc = d => `${d.getUTCFullYear()-1911}/${p2(d.getUTCMonth()+1)}/${p2(d.getUTCDate())}`;
const rocDot = d => roc(d).replace(/\//g,'.');
const rocL = d => `${d.getUTCFullYear()-1911} 年 ${d.getUTCMonth()+1} 月 ${d.getUTCDate()} 日`;
const rocLS = s => pd(s) ? rocL(pd(s)) : '＿＿年＿＿月＿＿日';
const md = d => `${p2(d.getUTCMonth()+1)}/${p2(d.getUTCDate())}`;
const rocW = d => `${roc(d)}(${WD[d.getUTCDay()]})`;
const addDays = (d,n) => new Date(d.getTime()+n*864e5);
const addMonths = (d,n) => { const x=new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth()+n, 1)); const last=new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth()+1, 0)).getUTCDate(); x.setUTCDate(Math.min(d.getUTCDate(), last)); return x; };
let TODAY = null; // 測試用
const today = () => { if(TODAY) return pd(TODAY); const n=new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };
const ymOK = c => +c.year>0&&+c.month>=1&&+c.month<=12;
const title = c => (ymOK(c) ? `${+c.year}年${+c.month}月 ` : '') + (c.name||'').trim(); // 班別一律以開課的民國年月標示
// 班名裡自帶的「116 年」「(3 月班)」拿掉，避免和前面的年月重複
const cleanName = n => String(n||'').replace(/^\s*1\d\d\s*年度?\s*(\d{1,2}\s*月\s*)?/,'').replace(/\s*[(（]\s*\d{1,2}\s*月班?\s*[)）]/g,'').trim();
function ymText(c){ return ymOK(c)?`${+c.year} 年 ${+c.month} 月`:`${c.year||''} 年`; }

function holidayMap(settings){
  const m = {};
  String(settings.holidays||'').split(/\n/).forEach(l=>{ const t=l.trim().split(/\s+/); if(pd(t[0])) m[t[0]] = t.slice(1).join(' ')||'假日'; });
  return m;
}
function parseDateList(s, year){
  const out=[], bad=[];
  String(s||'').split(/[,，、\s]+/).filter(Boolean).forEach(tok=>{
    let d=null, m;
    if((m=tok.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) d=pd(`${m[1]}-${m[2]}-${m[3]}`);
    else if((m=tok.match(/^(\d{1,2})\/(\d{1,2})$/))) d=pd(`${year}-${m[1]}-${m[2]}`);
    else if((m=tok.match(/^(\d{3})\/(\d{1,2})\/(\d{1,2})$/))) d=pd(`${+m[1]+1911}-${m[2]}-${m[3]}`);
    d ? out.push(d) : bad.push(tok);
  });
  return {dates:out, bad};
}
// 計算規則依版本分派：每一班用自己記錄的版本（見 ver.js 的 basis）
const ENGINES={}, eng=S=>ENGINES[(S&&S.engine)||1]||ENGINES[1];
const nhi=(a,S)=>eng(S).nhi(a,S), slotDates=(s,c,S)=>eng(S).slotDates(s,c,S), refundRule=(c,S,d,st)=>eng(S).refundRule(c,S,d,st), refundPct=(c,S,x)=>eng(S).refundPct(c,S,x), refundAmt=(c,S,x)=>eng(S).refundAmt(c,S,x);
const eligibility=(c,S)=>eng(S).eligibility(c,S), calcBudget=(c,S,o,a)=>eng(S).calcBudget(c,S,o,a), lectureBatches=(c,S)=>eng(S).lectureBatches(c,S), closeCalc=(c,S)=>eng(S).closeCalc(c,S);
// 同一課程開兩班以上（pickMode）：學員只上其中一班；slotMode 為 all 時，是一班一週上兩次以上
const pickMode = c => (c.slots||[]).length>1 && c.slotMode!=='all';
const planOf = (c,i) => (pickMode(c)&&!c.planSplit?c.slots[0]:c.slots[i]||{}).plan||[]; // 各班課程內容相同時，只看第一班填的
const partDay = t => { const h=+(String(t||'').match(/^(\d{1,2})/)||[])[1]; return isNaN(h)?'':h<12?'上午':h<17?'下午':'晚間'; };
// 班別名稱：沒有填就用星期和時間自動命名，例如「週二下午班」
function slotName(c,i){ const s=c.slots[i]||{}; if(s.label||!pickMode(c)) return s.label||''; const f=x=>x.wd!==''&&x.wd!=null&&partDay(x.time)?`週${WD[+x.wd]}${partDay(x.time)}班`:''; const n=f(s); if(!n) return `第 ${i+1} 班`; const same=c.slots.map((x,k)=>k).filter(k=>!c.slots[k].label&&f(c.slots[k])===n); return same.length>1?n+'ABCDEFGH'[same.indexOf(i)]:n; }
const slotLoc = (c,i) => (c.slots[i]||{}).loc||c.location||'', slotRoom = (c,i) => pickMode(c)?(c.slots[i]||{}).room||'':c.room||'';
// 從上課地點找出教室：有編號的優先（1107 教室、1002 數位教室），沒有編號就取教室名稱（樂學教室）；只寫大樓或「教室另行公告」時找不到，回傳空的
function roomsIn(loc){ const out=[], add=(raw,name)=>{ if(!out.some(x=>x.name===name)) out.push({raw,name}); };
  String(loc||'').split(/[、，,；;\n／/]/).forEach(seg=>{ let hit=false;
    for(const m of seg.matchAll(/(?<![A-Za-z0-9-])((?:[A-Za-z]{1,2}\d{0,2}-?)?\d{3,4}[A-Za-z]?)(?![A-Za-z0-9-])\s*([\u4e00-\u9fff]{0,8}?(?:教室|(?:室|廳)(?![\u4e00-\u9fff])))?/g)){ if(!m[2]&&/^\s*[^\s(（。.]/.test(seg.slice(m.index+m[1].length))) continue; add(m[0].trim(),`${m[1]} ${m[2]||'教室'}`); hit=true; }
    if(!hit) seg.replace(/[(（][^)）]*[)）]/g,' ').split(/\s+/).forEach(t=>{ if(!/(教室|室|廳)$/.test(t)||/公告|通知|確認|另行|未定|待/.test(t)) return; const n=t.replace(/^.*(?:樓|館|學院|校區|中心|大學|本校|校內)/,''); if(!/^(?:普通|一般)?(?:教室|室|廳)$/.test(n)) add(n,n); }); });
  return out; }
const roomOf = loc => roomsIn(loc).map(x=>x.name).join('、'), sq = x => String(x||'').replace(/\s/g,'');
const roomSame = (loc,room) => { const l=roomsIn(loc).map(x=>sq(x.name)); return String(room||'').split('、').every(p=>l.includes(sq(p))||sq(loc).includes(sq(p))); };
// 對外公告的地點：上課地點還沒寫教室就補上核定教室；核定的教室和原本寫的不同時，改寫成核定的教室
function placeOf(loc,room){ if(!room||roomSame(loc,room)) return loc||''; const l=roomsIn(loc), r=String(room).split('、'); if(!l.length) return [loc,room].filter(Boolean).join(' '); if(l.length===r.length) return l.reduce((t,x,i)=>t.replace(x.raw,()=>r[i]),loc); return loc.replace(l[0].raw,()=>room); }
// 借用教室還沒完成前，申請的普通教室號碼（roomReq）和核定教室號碼（room）跟著上課地點走；承辦人改過的欄位不再動
const roomBox = c => pickMode(c)?c.slots.map((s,i)=>({o:s,p:`slots.${i}.`,loc:slotLoc(c,i),name:slotName(c,i)})):[{o:c,p:'',loc:c.location||'',name:''}];
function syncRoom(c){ if(c.lock||(c.steps.room||{}).done) return; roomBox(c).forEach(({o,loc})=>{ const a=roomOf(loc), old=o.roomAuto||''; ['room','roomReq'].forEach(k=>{ if((o[k]||'')===old) o[k]=a; }); o.roomAuto=a; }); }
const onSlots = c => c.slots.map((_,i)=>i).filter(i=>!(pickMode(c)&&c.slots[i].off)); // 沒有停開的班
const slotOf = (c,st) => pickMode(c)&&(st.slot===''||st.slot==null||!c.slots[+st.slot])?-1:+st.slot||0;
// 所有堂次（依日期排序），每堂附班別序號與課程規劃。停開的班不算在內；all=true 時連停開的班也列出（開班前的文件用）
function sessions(c, S, all){
  return (c.slots||[]).flatMap((s,i)=>!all&&s.off&&pickMode(c)?[]:slotDates(s,c,S).dates.map((d,k)=>({d, slot:i, k, id:iso(d)+'#'+i, hours:+s.hours||0, time:s.time||'', label:pickMode(c)?slotName(c,i):s.label||'', plan:planOf(c,i)[k]||{}}))).sort((a,b)=>a.d-b.d||a.slot-b.slot);
}
function span(c,S,all){ const a=sessions(c,S,all); return a.length?{first:a[0].d, last:a[a.length-1].d, n:a.length}:{first:null,last:null,n:0}; }
const mySessions = (c,S,st) => sessions(c,S).filter(x=>!pickMode(c)||x.slot===slotOf(c,st));
const classHours = (c,S) => { const all=sessions(c,S,true); if(!pickMode(c)) return all.reduce((s,x)=>s+x.hours,0); return Math.max(0,...c.slots.map((_,i)=>all.filter(x=>x.slot===i).reduce((s,x)=>s+x.hours,0))); };
function execPeriod(c,S){ const sp=span(c,S); return {a: pd(c.execStart)||sp.first, z: pd(c.execEnd)||(sp.last?addMonths(sp.last,+S.execMonths||2):null)}; }
const closeDue = (c,S) => { const l=span(c,S).last; return l?addMonths(l,+S.closeMonths||3):null; };


// ---- 學員 ----
const ACTIVE = s => s.status==='已繳費';
const paidEver = s => s.status==='已繳費'||s.status==='退費';
const feeOf = (c,s) => (c.fees||[]).find(f=>f.name===s.fee);
const isQ = v => /確認中/.test(String(v??'')); // 資料還在查證：欄位填「確認中」就先不檢查，發證書與結案前再提醒
const QF = [['name','姓名'],['idno','身分證字號'],['sex','性別'],['birth','出生日期'],['phone','電話'],['email','電子郵件'],['zip','郵遞區號'],['addr','通訊地址'],['org','服務單位'],['refundAcc','退費帳號']];
const pendQ = s => QF.filter(([k])=>isQ(s[k])).map(x=>x[1]);
const MALE = {'1':'男','2':'女','8':'男','9':'女'};
function checkId(v){ // 身分證／新式居留證檢查碼
  v=String(v||'').trim().toUpperCase(); if(!/^[A-Z][1289]\d{8}$/.test(v)) return /^[A-Z][A-D]\d{8}$/.test(v)?true:false;
  const L='ABCDEFGHJKLMNPQRSTUVXYWZIO', n=L.indexOf(v[0])+10; const a=[Math.floor(n/10), n%10, ...v.slice(1).split('').map(Number)], w=[1,9,8,7,6,5,4,3,2,1,1];
  return a.reduce((s,x,i)=>s+x*w[i],0)%10===0;
}
function normPhone(v){ let s=String(v??'').trim(); const t=s.replace(/[^\d]/g,''); if(/^9\d{8}$/.test(t)) return '0'+t; if(/^8869\d{8}$/.test(t)) return '0'+t.slice(3); if(/^09\d{8}$/.test(t)) return t; return s; }
const ZIPS = []; (typeof ZIPTXT==='string'?ZIPTXT:'').split(';').forEach(b=>{ const [k,v]=b.split(':'); (v||'').split(',').forEach(x=>x&&ZIPS.push({zip:x.slice(0,3), county:k, dist:x.slice(3)})); });
const tw = s => String(s||'').replace(/台/g,'臺').replace(/塩/g,'鹽').replace(/\s/g,'');
function findZip(addr){
  const a=tw(addr).replace(/^\d{3,6}/,''); const c2=ZIPS.filter(z=>a.startsWith(z.county));
  const inC = c2.filter(z=>a.slice(z.county.length).startsWith(z.dist)).sort((x,y)=>y.dist.length-x.dist.length)[0]; if(inC) return inC.zip;
  if(c2.length){ const k=c2.find(z=>a.slice(0,14).includes(z.dist)); return k?k.zip:null; }
  const h=ZIPS.filter(z=>a.startsWith(z.dist)); return h.length===1?h[0].zip:null; // 只寫「屏東市…」這類
}
function splitAddr(addr,zip){ let a=String(addr||'').trim(), z=String(zip||'').trim(); const m=a.match(/^(\d{3}(?:\d{2,3})?)\s*/); if(m){ if(!z) z=m[1]; a=a.slice(m[0].length); } return {zip:z, addr:a}; }
function studentIssues(c,S,s,all){
  const E=[],W=[],F={},ask=[]; const who=s.name||s.sid||'（未填姓名）'; const bad=(k,m)=>{ E.push(m); F[m]=k; }; // F：這項錯誤可以在哪個欄位標「確認中」；ask：完成前要人確認的繳費金額
  if(!String(s.name||'').trim()) E.push('未填姓名');
  if(pickMode(c)&&s.status!=='取消'){ const k=slotOf(c,s); if(k<0) (paidEver(s)?E:W).push('未選報名班別'); else if(c.slots[k].off&&s.status==='已繳費') E.push(`「${slotName(c,k)}」已停開，請改到其他班，或改為退費（全額）`); }
  if(s.status==='取消'||s.status==='報名') return {E,W,F,ask,who};
  const q=pendQ(s); if(q.length) W.push(`${q.join('、')}確認中`);
  if(s.sid&&all.filter(x=>x.sid===s.sid).length>1) E.push(`學號 ${s.sid} 重複`);
  if(isQ(s.idno)){ /* 確認中，先不檢查 */ }
  else if(s.idno){ if(!checkId(s.idno)) bad('idno',`身分證字號 ${s.idno} 檢查碼不符，可能打錯`); else { const g=MALE[s.idno[1]]; if(g&&s.sex&&!isQ(s.sex)&&g!==s.sex) bad('idno',`身分證字號顯示為${g}，性別卻填${s.sex}`); } if(all.filter(x=>x.idno===s.idno&&x.status!=='取消').length>1) bad('idno','身分證字號與另一位學員重複'); }
  else W.push('未填身分證字號');
  if(s.birth&&!isQ(s.birth)){ const b=pd(s.birth); if(!b||b>today()||today()-b>110*365*864e5) bad('birth','出生日期不合理'); }
  if(s.phone&&!isQ(s.phone)&&!/^0\d{8,9}$/.test(String(s.phone).replace(/[-\s()]/g,''))) W.push(`電話 ${s.phone} 格式可疑`);
  if(s.email&&!isQ(s.email)&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) W.push('電子郵件格式不對');
  if(!s.addr) W.push('未填通訊地址（寄證明書用）'); else if(!isQ(s.addr)){ const z=findZip(s.addr); if(s.zip&&!isQ(s.zip)&&z&&!String(s.zip).startsWith(z)) bad('zip',`郵遞區號 ${s.zip} 與地址不符，應為 ${z}`); if(!s.zip&&!z) W.push('查不到郵遞區號，請確認地址縣市與鄉鎮'); }
  feeCheck(c,s,E,W,ask);
  if(s.status==='退費'){
    if(!pd(s.refundDate)) E.push('未填退費申請日'); else {
      const r=refundRule(c,S,s.refundDate,s); if(s.refundPct!==''&&s.refundPct!=null&&r&&+s.refundPct!==r.pct){ if(!s.refundWhy) E.push(`退費比例 ${s.refundPct}% 與規定不同（${r.why}），請填原因`); else W.push(`退費比例 ${s.refundPct}% 與規定不同：${s.refundWhy}`); }
      if(r&&r.warn) W.push(r.warn); if(s.payDate&&s.refundDate<s.payDate) E.push('退費日早於繳費日'); }
    if(!s.refundAcc) W.push('未填退費帳號');
  }
  return {E,W,F,ask,who};
}
// 核對繳費日期與金額：這一天能用哪些級距、實收是不是那個價格
function feeCheck(c,s,E,W,ask){
  const f=feeOf(c,s), d=pd(s.payDate), amt=+s.amount||0, m=x=>`「${x.name}」${nf(x.price)} 元`, late=x=>!!(pd(x.until)&&d&&s.payDate>x.until);
  if(!d) (c.fees.some(x=>pd(x.until))?E:W).push('未填繳費日期，無法核對優惠期限');
  if(!f) return E.push('未選收費級距');
  if(late(f)){ const g=c.fees.find(x=>!pd(x.until)&&!x.cond&&+x.price>0)||c.fees.find(x=>!pd(x.until)&&+x.price>0), k=g?+g.price-amt:0;
    E.push(`${roc(d)} 繳費，已超過「${f.name}」截止日 ${roc(pd(f.until))}${g?`，應收${m(g)}（實收 ${nf(amt)} 元${k>0?`，少收 ${nf(k)} 元`:k<0?`，多收 ${nf(-k)} 元`:'，請改選級距'}）`:''}`); }
  else if(amt!==+f.price){ const g=c.fees.find(x=>x!==f&&+x.price===amt&&amt>0);
    E.push(g?`實繳 ${nf(amt)} 元是「${g.name}」的價格，收費級距卻選${m(f)}${late(g)?`；而且 ${roc(d)} 繳費已超過「${g.name}」截止日 ${roc(pd(g.until))}`:''}`:`實繳 ${nf(amt)} 元與${m(f)}不同`); }
  else if(d){ const g=c.fees.filter(x=>x!==f&&pd(x.until)&&!late(x)&&!x.cond&&+x.price>0&&+x.price<+f.price).sort((a,b)=>a.price-b.price)[0];
    if(g){ const t=`${roc(d)} 繳費還在「${g.name}」期限內（到 ${roc(pd(g.until))}），優惠價 ${nf(g.price)} 元，實收 ${nf(amt)} 元，請確認是否多收`; W.push(t); ask.push(t); } }
  if(d&&pd(c.deadline)&&s.payDate>c.deadline) W.push(`${roc(d)} 繳費，晚於報名截止日 ${roc(pd(c.deadline))}`);
}
const absentHours = (c,S,s) => mySessions(c,S,s).filter(x=>(s.absent||[]).includes(x.id)).reduce((t,x)=>t+x.hours,0);

const WD_RE = /(?:(1\d\d)\s*[年/.]\s*)?(\d{1,2})\s*[月/.]\s*(\d{1,2})\s*日?\s*[\(（](?:星期|週|周)?([一二三四五六日])[\)）]/g;
function scanWeekdays(text, year){
  const out=[]; let m; WD_RE.lastIndex=0;
  while((m=WD_RE.exec(text||''))){ const y=m[1]?+m[1]+1911:year; const d=pd(`${y}-${m[2]}-${m[3]}`); if(!d) out.push(`「${m[0]}」不是有效日期`); else if(WD[d.getUTCDay()]!==m[4]) out.push(`「${m[0]}」實際是星期${WD[d.getUTCDay()]}`); }
  return out;
}
// 課程與經費檢核；early=尚未簽准公告（才檢查截止日是否已過）
function validate(course, settings, early=true){
  const E=[], W=[], ME=[], MW=[]; const err=m=>E.push(m), warn=m=>W.push(m);
  const year=(+course.year||116)+1911, hol=holidayMap(settings), b=calcBudget(course,settings);
  if(!course.name) err('未填班名'); if(!course.owner) err('未填承辦人'); if(!course.ext) warn('未填承辦人分機'); if(!course.location) warn('未填上課地點'); if(!course.target) warn('未填招生對象'); if(!course.purpose) warn('未填課程大綱與目標');
  if(!ymOK(course)) err('未選開課年月'); else { const f=span(course,settings,true).first; if(f&&(f.getUTCFullYear()-1911!==+course.year||f.getUTCMonth()+1!==+course.month)) err(`開課年月是 ${title({...course,name:''}).trim()}，但第一堂課在 ${roc(f)}`); }
  if(course.name&&cleanName(course.name)!==String(course.name).trim()) warn(`班名裡已有年月，系統會自動加在前面，建議班名只寫「${cleanName(course.name)}」`);
  const yr=+course.year; const txt=[course.name, course.target, course.purpose, course.notes, course.material, ...(course.fees||[]).map(f=>f.name+' '+(f.cond||''))].join('\n');
  const yrs=[...txt.matchAll(/(?<!\d)(1[0-2]\d)\s*(學年|年)/g)].map(m=>[+m[1],m[2]]); const nm0=String(course.name||'').match(/^(1[0-2]\d)(?=[^\d,，])/); if(nm0) yrs.push([+nm0[1],'']);
  yrs.forEach(([v,k])=>{ if(!(v===yr||(k==='學年'&&v===yr-1))) err(`文字中出現「${v}${k}」，與本班年度 ${yr} 不符（是否沿用舊資料？）`); });
  scanWeekdays(txt, year).forEach(m=>err('日期星期錯誤：'+m));
  let slotHours=0; const firstDates=[], years=new Set(), pk=pickMode(course), share=pk&&!course.planSplit, maxN=share?Math.max(...course.slots.map(s=>slotDates(s,course,settings).dates.length)):0;
  if(pk){ const ns=course.slots.map((_,i)=>slotName(course,i)); ns.forEach((n,i)=>{ if(ns.indexOf(n)!==i) err(`有兩班都叫「${n}」，請改成不同的名稱`); }); }
  (course.slots||[]).forEach((s,i)=>{
    const nm=pk?`「${slotName(course,i)}」`:(course.slots.length>1?`時段${i+1}`:'上課時段')+(s.label?`「${s.label}」`:''); const r=slotDates(s,course,settings);
    r.bad.forEach(t=>err(`${nm} 日期「${t}」看不懂，請用 3/6 或 2027-03-06 格式`));
    if(!r.manual){ const st=pd(s.start); if(!st) err(`${nm} 未填開課日`); else if(s.wd!==''&&s.wd!=null&&st.getUTCDay()!==+s.wd) err(`${nm} 開課日 ${rocW(st)} 不是星期${WD[+s.wd]}`); if(st&&hol[iso(st)]) warn(`${nm} 開課日 ${roc(st)} 是${hol[iso(st)]}，已自動順延`); }
    else { r.dates.forEach(d=>{ if(s.wd!==''&&s.wd!=null&&String(s.wd).length&&d.getUTCDay()!==+s.wd) warn(`${nm} 指定日期 ${rocW(d)} 不是星期${WD[+s.wd]}`); if(hol[iso(d)]) warn(`${nm} 指定日期 ${rocW(d)} 是${hol[iso(d)]}，請確認是否照常上課`); }); if(+s.count && r.dates.length!==+s.count) err(`${nm} 填 ${s.count} 堂，但指定了 ${r.dates.length} 個日期`); }
    r.dates.forEach(d=>years.add(d.getUTCFullYear()));
    slotHours += r.dates.length*(+s.hours||0); if(r.dates[0]) firstDates.push(r.dates[0]);
    if(!s.time) err(`${nm} 未填上課時間`);
    const tm=String(s.time||'').match(/^(\d{1,2}):(\d{2})\s*[-~～–至]\s*(\d{1,2}):(\d{2})$/); if(s.time&&!tm) warn(`${nm} 時間請寫成 18:30-21:30，系統才能核對時數`);
    if(tm){ const mi=+tm[3]*60+ +tm[4]-(+tm[1]*60+ +tm[2]), dur=mi/60, hm=[Math.floor(dur)?`${Math.floor(dur)} 小時`:'',mi%60?`${mi%60} 分鐘`:''].filter(Boolean).join(' '); if(mi<=0) err(`${nm} 結束時間早於開始時間`); else if(mi<+s.hours*50) err(`${nm} ${s.time} 只有 ${hm}，每堂卻填 ${s.hours} 小時`); else if(dur<+s.hours) warn(`${nm} ${s.time} 是 ${hm}，每堂填 ${s.hours} 小時。每節以 50 分鐘計算時沒有問題，請確認`); else if(+s.hours&&dur-+s.hours>1.5) warn(`${nm} ${s.time} 共 ${hm}，每堂時數填 ${s.hours} 小時，請確認`); }
    const h=+(String(s.time||'').match(/^(\d{1,2})/)||[])[1];
    if(!isNaN(h)){ if(/下午/.test(s.label)&&(h<12||h>=18)) warn(`${nm} 名稱為下午，但時間是 ${s.time}`); if(/晚/.test(s.label)&&h<17) warn(`${nm} 名稱為晚間，但時間是 ${s.time}`); if(/上午|早/.test(s.label)&&h>=12) warn(`${nm} 名稱為上午，但時間是 ${s.time}`); }
    const full=planOf(course,i), pl=full.slice(0,r.dates.length), miss=r.dates.map((_,k)=>k+1).filter(k=>!(pl[k-1]&&(pl[k-1].u||pl[k-1].c)));
    if(r.dates.length&&miss.length) err(`${nm} 課程規劃第 ${miss.join('、')} 週還沒填單元`);
    if((!share||r.dates.length===maxN)&&full.slice(r.dates.length).some(p=>p&&(p.u||p.c))) warn(`${nm} 課程規劃比堂數多，多出的單元不會印出`);
    const names=(course.teachers||[]).map(t=>t.name).filter(Boolean); if(names.length>1){ const nt=r.dates.map((_,k)=>k+1).filter(k=>!names.includes((pl[k-1]||{}).t)); if(nt.length) err(`${nm} 第 ${nt.join('、')} 週未指定授課師資`); }
  });
  if(!(course.slots||[]).length) err('尚未設定上課時段');
  const hy=new Set(Object.keys(hol).map(k=>+k.slice(0,4))); if(early) [...years].filter(y=>!hy.has(y)).forEach(y=>warn(`系統設定沒有 ${y-1911} 年的國定假日，排課不會自動跳過假日`));
  (course.teachers||[]).forEach((t,i)=>{ if(!t.name) err(`第 ${i+1} 位師資未填姓名`); if(!(+t.rate>0)) err(`師資「${t.name||i+1}」未填鐘點單價`); });
  if(slotHours&&slotHours!==b.teacherHours) err(`上課總時數 ${slotHours} 小時與鐘點費時數 ${b.teacherHours} 小時不一致`);
  if(slotHours&&(course.teachers||[]).length>1){ const by={}; sessions(course,settings,true).forEach(x=>{ if(x.plan.t) by[x.plan.t]=(by[x.plan.t]||0)+x.hours; }); course.teachers.forEach(t=>{ if(t.name&&(by[t.name]||0)!==+t.hours) err(`${t.name} 課程規劃排了 ${by[t.name]||0} 小時，鐘點費填 ${t.hours} 小時`); }); }
  const first=firstDates.sort((a,b)=>a-b)[0], dl=pd(course.deadline), now=today();
  if(!dl) err('未填報名截止日'); else { if(first&&dl>first) err(`報名截止日 ${rocW(dl)} 晚於第一堂課 ${rocW(first)}`); if(early&&dl<now) err(`報名截止日 ${rocW(dl)} 已過（是否沿用去年日期？）`); }
  const fn=(course.fees||[]).map(f=>f.name); fn.forEach((n,i)=>{ if(!n) err(`第 ${i+1} 個收費級距未填名稱`); else if(fn.indexOf(n)!==i) err(`收費級距「${n}」名稱重複`); });
  (course.fees||[]).forEach(f=>{ const e=pd(f.until); if(e){ if(dl&&e>dl) warn(`「${f.name}」優惠截止 ${roc(e)} 晚於報名截止日`); if(early&&e<now) err(`「${f.name}」優惠截止 ${rocW(e)} 已過`); if(first&&e>=first) err(`「${f.name}」優惠截止 ${roc(e)} 未早於開課日`);} if(/早鳥/.test(f.name)&&!e) err(`「${f.name}」未填優惠截止日`); if(!(+f.price>0)) err(`收費「${f.name}」單價未填`); });
  if(b.heads===0) err('預估人數合計為 0');
  if(b.business<0) err(`業務費為負數（${nf(b.business)} 元），收入不足以支應支出`);
  const min=+course.minStudents; if(!min) warn('未填最低開班人數'); else { const each=pk&&course.minMode!=='all', lo=calcBudget(course,settings,each?min*course.slots.length:min); if(lo.business<0) warn(`以${each?`每班最低開班人數 ${min} 人（${course.slots.length} 班共 ${min*course.slots.length} 人）`:`最低開班人數 ${min} 人`}、最低優惠價計算，業務費為 ${nf(lo.business)} 元（不足），開班門檻可能偏低`); }
  ((course.opts||{}).custom||[]).forEach(x=>{ if(x.name&&!(+x.amount)) warn(`選用項目「${x.name}」金額為 0`); if(!x.name&&+x.amount) err('有選用項目未填名稱'); });
  const o=course.opts||{}; if(o.split&&o.split.on&&!course.dept) err('勾選系所拆帳，但未填開設系所');
  if(o.split&&o.split.on){ const u=b.get('unit'); if(u.dept>u.amount) err(`拆給開設系所 ${nf(u.dept)} 元，超過開班單位費用 ${nf(u.amount)} 元`); if(u.dept===0) err(`開設系所的分配${o.split.mode==='fixed'?'金額':'比例'}未填`); }
  if(o.plan&&o.plan.on&&eng(settings)!==ENGINES[1]&&!(+(o.plan.mode==='pct'?o.plan.pct:o.plan.amt)>0)) err(`開班規劃費的${o.plan.mode==='pct'?'比例':'金額'}未填`);
  return {errors:E, warns:W, budget:b};
}

// ---- 班級資料模型 ----
function blankClass(me={},S=sysS()){ const y=today().getUTCFullYear()-1911+(today().getUTCMonth()>=9?1:0); return norm({id:'k'+Date.now()+Math.random().toString(36).slice(2,6), month:'', name:'', owner:me.owner||'', ext:me.ext||'', year:y, location:S.location||'', review:{members:+S.reviewers||''}},S); }
const GRPS=[['行政支援','行政支援單位','admin'],['主辦','執行單位','host']]; // 工作酬勞費的兩個類別：[資料代號, 顯示名稱, 經費項目裡的金額欄位]
const FMT=5; // 班級資料的格式版本（3：加入組長與院長審議、教師簡歷、規劃費與系所分配的計算方式；4：修改後經費可逐項修改與新增項目；5：同一課程開兩班以上，各班有自己的地點、教室，也可以單獨停開）
const sysS=()=>typeof APP==='undefined'?DEFAULT_SETTINGS:APP.S;
function norm(c,S=sysS()){
  const d=(k,v)=>{ if(c[k]==null) c[k]=v; };
  if((+c.v||1)<3&&c.steps&&c.steps.review&&c.steps.review.done) c.noLead=true; // 舊資料已經送過審查小組，不追溯新增的組長與院長審議
  if((+c.v||1)<5&&(c.slots||[]).length>1&&c.slotMode!=='all') c.planSplit=c.slots.slice(1).some(s=>(s.plan||[]).some(p=>p&&(p.u||p.c))); // 舊資料每個時段各填一份課程規劃，照原樣保留
  c.kind='企推班務資料'; c.v=FMT;
  ['name','owner','ext','dept','location','room','target','purpose','deadline','material','notes','execStart','execEnd','planCode','lectureBatches','opened','slotMode','minMode'].forEach(k=>d(k,'')); d('planSplit',false);
  d('minStudents',+S.minStudents||''); d('formNotes',S.formNotes||''); d('certHours','total');
  if(!c.slots||!c.slots.length) c.slots=[{label:'', wd:'', start:'', count:12, hours:3, time:'18:30-21:30', skip:'', dates:''}];
  c.slots.forEach((s,i)=>{ s.plan=s.plan||(i===0&&c.topics?String(c.topics).split('\n').filter(l=>l.trim()).map(u=>({u,c:'',t:''})):[]); });
  c.adj=c.adj||{}; c.adjDesc=c.adjDesc||{}; c.incAdj=c.incAdj||{}; c.incAdd=c.incAdd||[]; c.adjAdd=c.adjAdd||[]; // 修改後經費：支出金額、說明、收入單價數量的人工修改，以及新增的收入與支出項目
  if(c.month==null){ const f=c.slots.flatMap(s=>{ const l=parseDateList(s.dates,(+c.year||116)+1911).dates; return l.length?l:[pd(s.start)]; }).filter(Boolean).sort((a,b)=>a-b)[0]; c.month=f?f.getUTCMonth()+1:''; if(f) c.year=f.getUTCFullYear()-1911; } delete c.term; // 舊資料的學期改由開課日換算成年月
  delete c.topics; delete c.sample; delete c.template;
  if(!c.fees||!c.fees.length) c.fees=[{name:'學費', price:0, qty:0, cond:'', until:''},{name:'早鳥優惠', price:0, qty:0, cond:'', until:''},{name:'舊生優惠', price:0, qty:0, cond:S.returneeCond||'', until:''}];
  if(!c.teachers||!c.teachers.length) c.teachers=[{name:'', title:'老師', rate:+S.teacherRate||'', hours:36, bio:''}];
  c.teachers.forEach(t=>t.cv={job:'',edu:'',exp:'',skill:'',lic:'',...t.cv}); // 教師簡歷，送審書面用
  c.lead={...c.lead}; ['chief','dean'].forEach(k=>c.lead[k]={send:'',way:'',ok:'',...c.lead[k]});
  c.opts=c.opts||{}; const o=c.opts; o.work={on:false,mode:'pct',pct:+S.workPct||0,amt:0,...o.work}; o.plan={on:false,mode:'fixed',pct:'',amt:0,...o.plan}; o.print={on:false,per:0,...o.print}; o.split={on:false,mode:'pct',pct:+S.splitPct||0,amt:0,...o.split}; o.custom=o.custom||[];
  c.review={type:'written', sendDate:'', due:'', members:+S.reviewers||'', returned:'', agree:'', disagree:'', date:'', comments:'', prevMeeting:'', ...c.review};
  c.ann={signup:'', pay:'', ...c.ann}; c.students=c.students||[]; c.work=c.work||[]; c.attDone=c.attDone||[];
  c.cert={start:'', date:'', ...c.cert}; c.actual=c.actual||{}; c.closing={date:'', mode:'fund', ...c.closing}; if(!['fund','split'].includes(c.closing.mode)) c.closing.mode='split';
  c.steps=c.steps||{}; c.outputs=c.outputs||{}; c.files=c.files||{}; return c;
}
function copyClass(src, me, S){ // 複製舊班：只留課程設計，清掉日期、學員與進度
  const k=['name','dept','location','target','purpose','minStudents','material','notes','formNotes','slots','fees','teachers','opts','year','slotMode','minMode','planSplit','certHours'];
  const c={}; k.forEach(x=>c[x]=JSON.parse(JSON.stringify(src[x]??'')));
  c.name=cleanName(c.name).replace(/([\(（])(\d+)([\)）])/,(m,a,n,z)=>a+(+n+1)+z);
  c.slots.forEach(s=>{s.start='';s.dates='';s.skip='';delete s.off;delete s.room;delete s.roomReq;delete s.roomAuto;}); c.fees.forEach(f=>f.until='');
  const b=blankClass(me,S); return norm({...b, ...c, year:b.year, id:b.id, owner:me.owner||src.owner, ext:me.ext||src.ext});
}
