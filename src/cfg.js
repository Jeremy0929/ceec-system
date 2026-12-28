// ===== 學院設定檔：單位資訊、比例、比重、固定文字、表單範本與校徽 =====
// 這些內容不在程式裡。由負責人在校內傳給組員匯入一次，程式更新時不受影響。
const ENGINE=2; // 新開的班使用哪一版計算規則
const CFGF='_學院設定檔.json', CFGK='學院設定檔';
let CFG=null;
// 欄位：[代號, 名稱, 型別]；型別 n 數字、t 單行、a 多行；最後一欄 1 表示可以留空
const CFG_FIELDS=[
 ['school','學校全名','t'],['college','學院簡稱（用在表單）','t'],['unitName','學校與學院全名','t'],['group','組別','t'],['location','預設上課地點','t'],['office','現場收件地點','t'],['address','通信地址','t'],['phone','聯絡電話','t'],['fax','傳真','t'],
 ['certFormat','證書字號格式（{no} 是號碼）','t'],['certSerial','證書流水號碼數','n'],
 ['nhiRate','二代健保 %','n'],['unitPct','開班單位費用 %','n'],['fundPct','提撥校務基金 %','n'],['workPct','工作酬勞費占收入 %（預設）','n'],['workAdminPct','工作酬勞費行政支援 %','n'],['splitPct','系所拆帳 %（預設）','n'],['leftPct','結餘由開班單位運用 %','n'],
 ['reviewers','審查委員人數','n'],['minStudents','最低開班人數（預設）','n'],['teacherRate','鐘點單價（預設）','n'],['roomDays','借用教室須提前幾天','n'],['execMonths','執行期間到結業後幾個月','n'],['closeMonths','結案期限（結業後幾個月）','n'],
 ['hours','現場收件時間','a'],['links','網站連結','a'],['businessDesc','業務費說明','a'],['refund','退費標準','a'],['refundNotes','退費注意事項','a'],['returneeCond','舊生優惠的預設條件','t',1],['formNotes','報名表備註欄預設選項（一行一項）','a',1],['holidays','校內另外停課的日期（一行一天，例如 2027-03-15 校慶）','a',1]
];
const RATIO=['nhiRate','unitPct','fundPct','workAdminPct','leftPct','execMonths','closeMonths']; // 每一班會記住這幾項
// 固定文字：[代號, 用在哪裡, 可用的 {變數}, 預設文字]。有預設文字的項目，設定檔沒寫也能使用
const CFG_TEXTS=[
 ['plan.note','課程規劃表：下方附註'],['budget.note','經費表：備註'],['budget.print','經費表：印刷費說明'],['budget.plan','經費表：開班規劃費說明','amt'],['budget.admin','經費表：工作酬勞費行政支援','pct amt'],['budget.host','經費表：工作酬勞費主辦單位','pct amt'],['budget.unit','經費表：開班單位費用用途'],['budget.split','經費表：系所拆帳後本院部分','income pct amt'],['budget.fund','經費表：校務基金用途'],
 ['brochure.signup','招生簡章：報名方式','office hours school address unitName group owner'],['brochure.rules','招生簡章：課程注意事項','actual min'],
 ['form.sources','報名表：得知課程的管道'],['form.declare','報名表：資料不實聲明'],['form.consent','報名表：個人資料同意'],['form.refund','報名表：退費欄','law'],
 ['notice.onsite','報名須知：現場報名','office hours'],['notice.mail','報名須知：通信報名','address unitName title'],['notice.online','報名須知：線上報名'],['notice.pay','報名須知：繳費方式'],['notice.form','報名須知：報名表填寫'],['notice.attend','報名須知：簽到與缺課'],['notice.min','報名須知：未達開班人數','min'],['notice.storm','報名須知：天災停課'],
 ['lead.title','開班送審書（給組長與院長）：標題','title','{title} 開班送審書'],['lead.ask','開班送審書：說明','title','擬辦理「{title}」，檢附課程規劃、預估經費與教師簡歷，敬請審議。同意後提送推廣教育審查小組審議。'],
 ['online.title','線上審議資料：標題','name','{name} 開班計畫 線上審議資料'],['online.intro','線上審議資料：課程說明','ym name purpose','擬於 {ym}開設「{name}」。{purpose}'],['online.ask','線上審議資料：徵詢意見','','本案採線上審議方式進行，敬請審議。'],['proposal.online','開班簽呈：審議結果與附件（線上審議時）','date','推廣教育審查小組已於 {date}以線上審議方式通過本課程，附件依序為預估經費表（一）、線上審議通過紀錄（二）、招生簡章（三）。'],
 ['rule5','審查小組規定引文（審議單、審議紀錄、開班簽呈共用）'],['review.title','書面審議單：標題','name'],['review.unit','書面審議單：提案單位'],['review.case','書面審議單：案由','ym name'],['review.basis','書面審議單、審議紀錄：依據','law rule'],['review.intro','書面審議單：課程說明','ym name purpose'],['review.ask','書面審議單：徵詢意見'],['review.back','書面審議單：擲回說明','due group owner ext'],
 ['record.title','審議紀錄：標題'],['record.case','審議紀錄：案由','ym name'],['record.s1','審議紀錄：說明一'],['record.s2','審議紀錄：說明二','ym name'],['record.s4','審議紀錄：說明四','due'],
 ['memo.from','簽呈共用：發文單位','group'],['memo.cc','簽呈共用：會辦單位'],
 ['proposal.subject','開班簽呈：主旨','ym name'],['proposal.prev','開班簽呈：前次會議','date'],['proposal.basis','開班簽呈：書面審議依據','rule'],['proposal.meeting','開班簽呈：已在會議通過','date'],['proposal.course','開班簽呈：課程說明','name hours purpose'],['proposal.law','開班簽呈：免報部審查','law'],['proposal.result','開班簽呈：審議結果與附件','members returned agree disagree'],['proposal.attach','開班簽呈：附件（會議通過時）'],
 ['budget2.subject','修改後經費簽呈：主旨','title'],['budget2.attach','修改後經費簽呈：附件'],['budget2.todo','修改後經費簽呈：擬辦'],
 ['closing.subject','結案簽呈：主旨','title'],['closing.basis','結案簽呈：依據'],['closing.body','結案簽呈：說明','code mode'],['closing.split','結案簽呈：結餘部分留用'],['closing.fund','結案簽呈：結餘全數納入校務基金'],['closing.attach','結案簽呈：附件'],['closing.cc','結案簽呈：會辦單位'],['remain.staff','賸餘金額一覽表：開班單位費用列'],
 ['announce.how','公告文案：報名方式'],['announce.addr','公告文案：現場繳費地址','group'],['sign.line','計算表、分配表：簽章列'],['work.check','工作酬勞費：提醒事項'],['cert.body','研習證明書：內文','from to title hours'],['seal.purpose','用印申請表：用途','who']
];
// 表單範本：[代號, 名稱, 範本裡必須有的 {{欄位}}]
const CFG_TPL=[['room','借用教室申請表','unit owner ext activity from to'],['sign','簽到表','title topic date no sid name rh'],['eval','工作酬勞費績效評定表','case period unit name code total amt'],['sum','行政人員績效評核總表','case period unit total due contact name code amt'],['cert','研習證明書','certno sid name body date'],['seal','用印申請表','docname n purpose range unit ext date']];
const txLabel=k=>(CFG_TEXTS.find(x=>x[0]===k)||[k,k])[1];
const txDef=k=>(CFG_TEXTS.find(x=>x[0]===k)||[])[3];
const TX=(k,v={})=>{ const t=(CFG&&CFG.texts[k])??txDef(k); return t==null?`【學院設定檔缺少「${txLabel(k)}」】`:t.replace(/\{(\w+)\}/g,(q,n)=>v[n]==null?q:String(v[n])); };
function cfgMissing(o){ // 內容不齊時回傳缺少的項目
  if(!o||o.kind!==CFGK) return ['這不是學院設定檔']; const m=[], S=o.settings||{}, X0=o.texts||{}, P0=o.templates||{};
  if(!(+o.version>=1)) m.push('版次');
  CFG_FIELDS.forEach(([k,l,t,z])=>{ if(z) return; const v=S[k]; if(v==null||v===''||(t==='n'&&!Number.isFinite(+v))) m.push(l); });
  if(S.certFormat&&!S.certFormat.includes('{no}')) m.push('證書字號格式裡的 {no}'); if(!Array.isArray(S.people)||!S.people.length) m.push('工作酬勞費職務比重');
  CFG_TEXTS.forEach(([k,l,,d])=>{ if(d==null&&typeof X0[k]!=='string') m.push(l); }); CFG_TPL.forEach(([k,l])=>{ if(!P0[k]) m.push(l+'範本'); }); return m;
}
async function tplMissing(k,b){ // 檢查 Word 範本是否保留必要欄位
  let s=''; try{ s=dec((await unzip(b64(b))).find(x=>x.name==='word/document.xml').data); }catch(e){ return ['不是有效的 .docx 檔']; }
  return CFG_TPL.find(x=>x[0]===k)[2].split(' ').filter(f=>!s.includes(`{{${f}}}`)).map(f=>`{{${f}}}`);
}
const TPL=new Proxy({},{get:(_,k)=>CFG&&CFG.templates[k]});
const cfgName=c=>c?`第 ${c.version} 版（${pd(c.date)?roc(pd(c.date)):c.date||'日期不明'}）`:'尚未匯入';

// ---- 設定的組合：程式預設 ＋ 學院設定檔 ＋ 這台電腦的設定 ----
const pKey=p=>[p.group,p.unit,p.title].join('|');
function mergePeople(base,local){ // 職務與比重來自學院設定檔，姓名與員工代碼存在自己的工作資料夾
  const l=(local||[]).map(x=>({...x})), out=(base||[]).map(b=>{ const i=l.findIndex(x=>!x.extra&&pKey(x)===pKey(b)); const m=i<0?{}:l.splice(i,1)[0]; return {...b,name:m.name||b.name||'',code:m.code||b.code||''}; });
  return out.concat(l.filter(x=>x.extra||x.name).map(x=>({...x,extra:true})));
}
function buildS(){ const c=CFG?CFG.settings:{}, l=APP.local; return {...DEFAULT_SETTINGS,...c,engine:ENGINE,holidays:[DEFAULT_SETTINGS.holidays,c.holidays,l.holidays].filter(Boolean).join('\n'),people:mergePeople(c.people,l.people)}; }
function refreshS(){ APP.S=buildS(); }
// ---- 匯入 ----
const parseJ=(txt,m)=>{ try{ const o=JSON.parse(String(txt).replace(/^\ufeff/,'')); if(o&&typeof o==='object') return o; }catch(e){} throw new Error(m); };
const readCfg=async txt=>checkCfg(parseJ(txt,'這個檔案不是學院設定檔（.json）'));
async function checkCfg(o){ if(o.kind!==CFGK) throw new Error('這個檔案不是學院設定檔'); const m=cfgMissing(o); if(m.length) throw new Error(`設定檔內容不完整，缺少：${m.slice(0,4).join('、')}${m.length>4?` 等 ${m.length} 項`:''}`);
  for(const [k,l] of CFG_TPL){ const b=await tplMissing(k,o.templates[k]); if(b.length) throw new Error(`${l}範本有問題：${b.join('、')}`); } return o; }
async function useCfg(o,save=true){ CFG=o; refreshS(); if(save){ await FSX.set('cfg',o).catch(()=>{}); if(APP.root&&!APP.mem) await FSX.write(APP.root,CFGF,JSON.stringify(o,null,1)).catch(e=>toast('設定檔無法寫入工作資料夾：'+e.message,true)); } }
function pickFile(accept){ return new Promise(r=>{ const f=document.createElement('input'); f.type='file'; f.accept=accept; f.onchange=()=>r(f.files[0]); f.click(); }); }
// 學院設定檔和個人設定檔用同一個按鈕匯入，由程式分辨
async function importCfg(){ const f=await pickFile('.json'); if(!f) return; let o; try{ o=parseJ(await f.text(),'這個檔案讀不出來，請選負責人給的設定檔（.json）'); if(o.kind===PRK) return await takeProf(await readProf(o)); if(o.kind!==CFGK) throw new Error('這個檔案不是學院設定檔，也不是個人設定檔'); await checkCfg(o); }catch(e){ return toast(e.message,true); }
  const go=async()=>{ if(APP.cur){ await saveNow(); if(dirty) return; } await useCfg(o); closeModal(); if(APP.cur) await enterClass(APP.cur); else render(); toast(`已匯入學院設定檔${cfgName(o)}`); };
  if(CFG&&+o.version<+CFG.version){ modal(`<h2>這份設定檔比較舊</h2><p>目前使用${cfgName(CFG)}，選到的是${cfgName(o)}。</p><div class="row"><button class="pri" id="cfK">保留目前的</button><button id="cfY">仍要換成舊的</button></div>`); $('#cfK').onclick=closeModal; $('#cfY').onclick=go; } else await go(); }

// ---- 負責人：修改後另存新版 ----
const toB64=u8=>{ let s=''; for(let i=0;i<u8.length;i+=8192) s+=String.fromCharCode(...u8.subarray(i,i+8192)); return btoa(s); };
function cfgEditor(){ const o=JSON.parse(JSON.stringify(CFG)); const S=o.settings; CFG_TEXTS.forEach(([k,,,d])=>{ if(o.texts[k]==null) o.texts[k]=d||''; }); // 新增的固定文字先帶入預設內容
  const fld=([k,l,t])=>`<label class="f"><span>${esc(l)}</span>${t==='a'?`<textarea data-cs="${k}" rows="${Math.min(7,String(S[k]??'').split('\n').length+1)}">${esc(S[k])}</textarea>`:`<input ${t==='n'?'type="number" step="any"':''} data-cs="${k}" value="${esc(S[k])}">`}</label>`;
  const ppl=()=>`<table class="t"><tr><th>單位別</th><th>單位</th><th>職稱</th><th>分配比重</th><th></th></tr>${S.people.map((p,i)=>`<tr><td><select data-cp="${i}.group">${GRPS.map(([g,n])=>`<option value="${g}" ${p.group===g?'selected':''}>${n}</option>`).join('')}</select></td><td><input data-cp="${i}.unit" value="${esc(p.unit)}" aria-label="單位"></td><td><input data-cp="${i}.title" value="${esc(p.title)}" aria-label="職稱"></td><td class="w8"><input type="number" data-cp="${i}.weight" value="${esc(p.weight)}" aria-label="比重"></td><td><button class="x" data-cd="${i}" aria-label="刪除">✕</button></td></tr>`).join('')}</table>`;
  modal(`<h2>修改學院設定檔</h2><p class="mut">改完會另存成第 ${+o.version+1} 版的檔案，請在校內傳給組員匯入。這個檔案含校內表單與規定，請勿放到 GitHub 或公開網站。</p>
   <label class="f"><span>這次改了什麼（組員匯入時會看到）</span><input id="ceN" placeholder="例如 用印申請表改版"></label>
   <details open><summary>比例、人數與期限</summary><div class="g3">${CFG_FIELDS.filter(f=>f[2]==='n').map(fld).join('')}</div></details>
   <details><summary>工作酬勞費職務與比重</summary><div id="ceP">${ppl()}</div><button id="ceA">增加職務</button></details>
   <details><summary>單位資訊</summary><div class="g2">${CFG_FIELDS.filter(f=>f[2]==='t').map(fld).join('')}</div>${CFG_FIELDS.filter(f=>f[2]==='a').map(fld).join('')}</details>
   <details><summary>簽呈與文件的固定文字</summary><p class="mut">大括號裡的英文字會自動換成該班資料，請保留。</p>${CFG_TEXTS.map(([k,l,v])=>`<label class="f"><span>${esc(l)}${v?`　<code>${v.split(' ').map(x=>`{${x}}`).join(' ')}</code>`:''}</span><textarea data-ct="${k}" rows="${Math.min(8,Math.ceil(String(o.texts[k]).length/52)+String(o.texts[k]).split('\n').length-1)}">${esc(o.texts[k])}</textarea></label>`).join('')}</details>
   <details><summary>表單範本與校徽</summary><p class="mut">先下載目前的範本，用 Word 修改版面，保留 {{ }} 的欄位，再換上新的檔案。</p><div id="ceT"></div></details>
   <div class="row"><button class="pri" id="ceG">另存成第 ${+o.version+1} 版</button></div>`);
  const bp=()=>{ $$('[data-cp]').forEach(e=>e.oninput=()=>{ const [i,k]=e.dataset.cp.split('.'); S.people[+i][k]=k==='weight'?+e.value:e.value; }); $$('[data-cd]').forEach(e=>e.onclick=()=>{ S.people.splice(+e.dataset.cd,1); $('#ceP').innerHTML=ppl(); bp(); }); }; bp(); $('#ceA').onclick=()=>{ S.people.push({group:'主辦',unit:'',title:'',weight:1000}); $('#ceP').innerHTML=ppl(); bp(); };
  const note={}; const tp=()=>{ $('#ceT').innerHTML=CFG_TPL.map(([k,l])=>`<div class="doc"><div><b>${l}</b><div class="mut">${note[k]||''}</div></div><div class="db"><button data-td="${k}">下載</button><button data-tu="${k}">更換</button></div></div>`).join('')+`<div class="doc"><div><b>校徽圖片（PNG）</b><div class="mut">${note.logo||(o.logo?'':'沒有放校徽，文件頁首不會印')}</div></div><div class="db"><button data-tu="logo">更換</button>${o.logo?'<button id="ceL">拿掉</button>':''}</div></div>`;
    $$('[data-td]').forEach(b=>b.onclick=()=>dl(`${CFG_TPL.find(x=>x[0]===b.dataset.td)[1]}_範本.docx`,b64(o.templates[b.dataset.td]))); if($('#ceL')) $('#ceL').onclick=()=>{ o.logo=''; note.logo='已拿掉'; tp(); };
    $$('[data-tu]').forEach(b=>b.onclick=async()=>{ const k=b.dataset.tu, f=await pickFile(k==='logo'?'.png':'.docx'); if(!f) return; const u=new Uint8Array(await f.arrayBuffer()); if(k==='logo'){ if(u[0]!==0x89||u[1]!==0x50) return toast('校徽請用 PNG 檔',true); o.logo=toB64(u); } else { const v=toB64(u), m=await tplMissing(k,v); if(m.length) return toast(`這個範本少了 ${m.join('、')}，沒有更換`,true); o.templates[k]=v; } note[k]='已換成 '+esc(f.name); tp(); }); }; tp();
  $('#ceG').onclick=async()=>{ $$('[data-cs]').forEach(e=>S[e.dataset.cs]=e.type==='number'?(e.value===''?'':+e.value):e.value.trim()); $$('[data-ct]').forEach(e=>o.texts[e.dataset.ct]=e.value); o.version=+o.version+1; o.date=iso(today()); o.note=$('#ceN').value.trim();
    const m=cfgMissing(o); if(m.length){ o.version--; return toast('還有沒填的項目：'+m.join('、'),true); } dl(`學院設定檔_第${o.version}版.json`,JSON.stringify(o,null,1),'application/json'); if(APP.cur){ await saveNow(); if(dirty) return; } await useCfg(o); closeModal(); if(APP.cur) await enterClass(APP.cur); else render(); toast(`已下載第 ${o.version} 版，這台電腦也換成新版了`); }; }
