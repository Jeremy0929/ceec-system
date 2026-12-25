// ===== 檢查更新、一鍵更新、離線更新檔、換回舊版 =====
// 只會向下面這個公開網址「讀取」版本資訊與新程式，不會送出任何班級資料。
const UPD='https://raw.githubusercontent.com/Jeremy0929/ceec-system/main/release/';
const LS={get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};
let NEWV=null; // 查到的新版資訊
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function getURL(n,ms){ const a=new AbortController(), t=setTimeout(()=>a.abort(),ms); try{ const r=await fetch(UPD+n,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:a.signal}); if(!r.ok) throw new Error('HTTP '+r.status); return await r.arrayBuffer(); } finally{ clearTimeout(t); } }
async function checkUpd(){ const o=JSON.parse(dec(new Uint8Array(await getURL('version.json',10000)))); if(!/^\d+\.\d+\.\d+$/.test(o.version)||!/^ceec-system-[\d.]+\.html$/.test(o.file)||!/^[0-9a-f]{64}$/.test(o.sha256)) throw new Error('版本資訊格式不對'); LS.set('qt-upd-day',iso(new Date())); NEWV=vcmp(o.version,VER)>0?o:null; return o; }
async function autoCheck(){ if(LS.get('qt-upd-auto')==='0'||LS.get('qt-upd-day')===iso(new Date())||navigator.onLine===false) return; try{ await checkUpd(); if(NEWV) badge(); }catch(e){} } // 沒有網路時不打擾
function badge(){ const b=$('#bUpd'); if(b){ b.textContent=NEWV?`有新版 ${NEWV.version}`:`版本 ${VER}`; b.className=NEWV?'new':'lnk ver'; } }
const notesHtml=n=>(n||[]).length?`<ul>${n.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
async function keepSaved(){ if(APP.cur){ await saveNow(); if(dirty) throw new Error('目前的資料還沒存好，請先處理存檔問題'); } }
async function applyBundle(b,raw){ await keepSaved(); if(APP.root&&!APP.mem&&raw) try{ const d=await APP.root.getDirectoryHandle('_程式版本',{create:true}); await FSX.write(d,`企推班務流程系統_${b.v}.html`,raw); }catch(e){} // 留一份檔案在工作資料夾，可給沒有網路的電腦使用
  await BOOT.install(b); LS.set('qt-upd-from',VER); location.reload(); }
async function netUpdate(o){ const btn=$('#uG'); if(btn){ btn.disabled=true; btn.textContent='下載中…'; } try{ const buf=await getURL(o.file,60000); if(hex(await crypto.subtle.digest('SHA-256',buf))!==o.sha256) throw new Error('下載的檔案不完整，沒有更新。請過幾分鐘再試一次'); const b=BOOT.extract(dec(new Uint8Array(buf))); if(!b||b.v!==o.version) throw new Error('下載的檔案內容不對，沒有更新'); await applyBundle(b,buf); }
  catch(e){ if(e.name==='NeedFile') return needFile(o); if(btn){ btn.disabled=false; btn.textContent='更新並重新開啟'; } toast(e.name==='AbortError'||e.name==='TypeError'?'連不到 GitHub，沒有更新。可以改用「選擇更新檔」':e.message,true); } }
function needFile(o){ modal(`<h2>這一版要換新的程式檔案</h2><p>版本 ${esc(o.version||o.v)} 改了啟動方式，不能直接在這裡更新。請下載新的 HTML 檔，取代目前使用的檔案。班級資料與學院設定檔都不受影響。</p>${o.file?`<p><a href="${UPD}${o.file}" target="_blank" rel="noopener noreferrer">開啟下載網址</a></p>`:''}`); }
async function fileUpdate(){ const f=await pickFile('.html'); if(!f) return; const raw=await f.arrayBuffer(), b=BOOT.extract(dec(new Uint8Array(raw))); if(!b) return toast('這個檔案不是可用的更新檔。請選負責人提供的「ceec-system-版本.html」',true); const d=vcmp(b.v,VER); if(!d) return toast(`這個檔案就是目前的版本 ${VER}`);
  modal(`<h2>${d>0?'更新到':'換成較舊的'} ${esc(b.v)}</h2><p>檔案：${esc(f.name)}，發布日期 ${esc(b.date||'')}。請確認是負責人提供的檔案。</p>${notesHtml(b.notes)}<div class="row"><button class="pri" id="uF">${d>0?'更新並重新開啟':'換成這一版'}</button></div>`); $('#uF').onclick=()=>applyBundle(b,raw).catch(e=>e.name==='NeedFile'?needFile(b):toast(e.message,true)); }
async function updDlg(auto){ const st=await BOOT.state(); const cur=st.list.find(x=>x.v===VER)||{};
  modal(`<h2>版本與更新</h2><div class="g2"><div><span class="mut">程式版本</span><br><b>${esc(VER)}</b>　<span class="mut">${esc(BOOT.cur.date||'')}</span></div><div><span class="mut">學院設定檔</span><br><b>${CFG?`第 ${esc(CFG.version)} 版`:'尚未匯入'}</b>　<span class="mut">${CFG?esc(CFG.date||''):''}</span></div></div>
   <div id="uR" class="mt"></div><div class="row"><button class="pri" id="uC">檢查更新</button><button id="uO">選擇更新檔</button><button id="uI">匯入學院設定檔</button></div>
   <label class="ck"><input type="checkbox" id="uA" ${LS.get('qt-upd-auto')==='0'?'':'checked'}> 每天第一次開啟時自動檢查一次（沒有網路時略過）</label>
   <p class="mut">檢查更新只會向 GitHub 讀取版本資訊，不會送出班級或學員資料。更新只換程式：已經產生的檔案不會改，進行中的班會先備份，已結案的班維持鎖定。</p>
   ${cur.notes&&cur.notes.length?`<details><summary>這一版的更新內容</summary>${notesHtml(cur.notes)}</details>`:''}
   ${st.list.length>1?`<h3 class="mt">換回其他版本</h3><table class="t">${st.list.map(x=>`<tr><td><b>${esc(x.v)}</b></td><td class="mut">${esc(x.date||'')}</td><td>${x.v===VER?'使用中':x.bad?'<span class="bad">無法啟動</span>':`<button data-uv="${esc(x.v)}">換成這一版</button>`}</td></tr>`).join('')}</table>`:''}`);
  const res=o=>{ $('#uR').innerHTML=o.err?`<div class="msg warn">${esc(o.err)}</div>`:NEWV?`<div class="msg ok"><b>有新版 ${esc(NEWV.version)}</b>（${esc(NEWV.date||'')}）${notesHtml(NEWV.notes)}<button class="pri" id="uG">更新並重新開啟</button></div>`:'<div class="msg ok">目前已經是最新版。</div>'; if($('#uG')) $('#uG').onclick=()=>netUpdate(NEWV); $('#uC').className=NEWV?'':'pri'; badge(); };
  $('#uC').onclick=async()=>{ $('#uR').innerHTML='<div class="msg">檢查中…</div>'; try{ await checkUpd(); if($('#uR')) res({}); }catch(e){ if($('#uR')) res({err:e.message==='HTTP 404'?'GitHub 上還沒有發布的版本，請負責人先完成發布。':'現在連不到 GitHub。請確認網路，或請負責人提供更新檔後按「選擇更新檔」。平常使用不受影響。'}); } };
  $('#uO').onclick=fileUpdate; $('#uI').onclick=importCfg; $('#uA').onchange=e=>LS.set('qt-upd-auto',e.target.checked?'1':'0');
  $$('[data-uv]').forEach(b=>b.onclick=async()=>{ try{ await keepSaved(); await BOOT.use(b.dataset.uv); LS.set('qt-upd-from',VER); location.reload(); }catch(e){ toast(e.message,true); } });
  if(NEWV) res({}); }
function afterUpdate(){ const f=LS.get('qt-upd-from'); if(f){ LS.set('qt-upd-from',''); if(f!==VER) toast(`已從 ${f} 換成 ${VER}`); } if(BOOT.failed) modal(`<h2>新版沒有啟動成功</h2><p>${esc(BOOT.failed)} 無法在這台電腦啟動，系統已自動換回 ${esc(VER)}。班級資料沒有受影響，請把這個情形告訴負責人。</p>`); }
