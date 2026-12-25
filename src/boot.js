// ===== 啟動器：決定要執行哪一版程式 =====
// 這個檔案內含一版程式；從 GitHub 或更新檔裝進來的版本存在瀏覽器（IndexedDB）。
// 啟動時用最新的可用版本，新版若無法啟動就自動退回上一版。
(()=>{
  'use strict';
  const SHELL=1, KEEP=4, KEY='app';
  const EMB=JSON.parse(document.getElementById('bundle').textContent);
  const cmp=(a,b)=>{ const x=String(a).split('.').map(Number), y=String(b).split('.').map(Number); for(let i=0;i<3;i++){ const d=(x[i]||0)-(y[i]||0); if(d) return d; } return 0; };
  const open=()=>new Promise((r,j)=>{ const q=indexedDB.open('qt-banwu',1); q.onupgradeneeded=()=>q.result.createObjectStore('kv'); q.onsuccess=()=>r(q.result); q.onerror=()=>j(q.error); });
  const get=async k=>{ const d=await open(); return new Promise((r,j)=>{ const q=d.transaction('kv').objectStore('kv').get(k); q.onsuccess=()=>{ d.close(); r(q.result); }; q.onerror=()=>j(q.error); }); };
  const put=async(k,v)=>{ const d=await open(); return new Promise((r,j)=>{ const t=d.transaction('kv','readwrite'); t.objectStore('kv').put(v,k); t.oncomplete=()=>{ d.close(); r(); }; t.onerror=()=>j(t.error); }); };
  const load=async()=>({list:[],pin:null,bad:{},boot:null,...(await get(KEY).catch(()=>null)||{})});
  const usable=(b,st)=>b&&(b.shell||1)<=SHELL&&!st.bad[b.v];
  const pick=st=>{ const all=[EMB,...st.list.filter(b=>b.v!==EMB.v)].filter(b=>usable(b,st)); if(!all.length) return EMB; return all.find(b=>b.v===st.pin)||all.sort((a,b)=>cmp(b.v,a.v))[0]; };
  const validBundle=b=>!!b&&/^\d+\.\d+\.\d+$/.test(b.v)&&typeof b.js==='string'&&typeof b.css==='string'&&b.js.length>1000;
  const BOOT=window.BOOT={ shell:SHELL, cmp, emb:EMB.v, cur:null, ok:false, failed:'',
    // 從下載的 HTML 取出程式內容
    extract(html){ const m=/<script type="application\/json" id="bundle">([\s\S]*?)<\/script>/.exec(html); let b=null; try{ b=m&&JSON.parse(m[1]); }catch(e){} return validBundle(b)?b:null; },
    async state(){ const st=await load(); return {pin:st.pin,bad:st.bad,list:[EMB,...st.list.filter(b=>b.v!==EMB.v)].sort((a,b)=>cmp(b.v,a.v)).map(b=>({v:b.v,date:b.date,notes:b.notes,bad:!usable(b,st)}))}; },
    async install(b){ if(!validBundle(b)) throw new Error('檔案內容不完整'); if((b.shell||1)>SHELL) throw Object.assign(new Error('這一版要換新的程式檔案'),{name:'NeedFile'}); const st=await load(); const cur=BOOT.cur; delete st.bad[b.v]; st.pin=cmp(b.v,EMB.v)<0?b.v:null; st.pinEmb=EMB.v;
      st.list=[b,...st.list.filter(x=>x.v!==b.v)]; if(cur.v!==b.v&&!st.list.some(x=>x.v===cur.v)) st.list.push(cur); // 目前這一版也留著，才能換回
      st.list.sort((x,y)=>cmp(y.v,x.v)); const top=st.list.slice(0,KEEP); if(!top.some(x=>x.v===b.v)) top.push(b); if(!top.some(x=>x.v===cur.v)) top.push(cur); st.list=top; st.boot=null; await put(KEY,st); },
    async use(v){ const st=await load(); st.pin=v; st.pinEmb=EMB.v; delete st.bad[v]; st.boot=null; await put(KEY,st); },
    async ready(){ if(BOOT.ok) return; BOOT.ok=true; clearTimeout(BOOT.t); if(BOOT.cur!==EMB){ const st=await load(); if(st.boot&&st.boot.v===BOOT.cur.v){ st.boot=null; await put(KEY,st).catch(()=>{}); } } } };
  const show=m=>{ document.body.innerHTML='<p style="font:16px/1.7 sans-serif;margin:12vh auto;max-width:32em;padding:0 20px"></p>'; document.body.firstChild.textContent=m; };
  async function fail(why){ if(BOOT.ok||BOOT.dead) return; BOOT.dead=true; const v=BOOT.cur&&BOOT.cur.v; const st=await load(); if(!BOOT.cur||!st.list.some(b=>b.v!==v&&usable(b,st))&&(BOOT.cur===EMB||st.bad[EMB.v])) return show('程式無法啟動：'+why+'。請用最新版的 Microsoft Edge 或 Google Chrome 開啟，或向負責人索取程式檔。');
    st.bad[v]=String(why).slice(0,200); if(st.pin===v) st.pin=null; st.boot=null; await put(KEY,st); try{ sessionStorage.setItem('qt-back',v); }catch(e){} location.reload(); }
  (async()=>{ let st; try{ st=await load(); }catch(e){ st={list:[],pin:null,bad:{},boot:null}; }
    if(st.boot&&Date.now()-st.boot.at>15000){ if(st.boot.n>=2){ st.bad[st.boot.v]='上次沒有正常啟動'; if(st.pin===st.boot.v) st.pin=null; st.boot=null; await put(KEY,st).catch(()=>{}); } }
    if(st.pin&&st.pinEmb!==EMB.v&&cmp(EMB.v,st.pin)>0) st.pin=null; // 換了較新的程式檔案，就不再停留在舊版
    const b=BOOT.cur=pick(st); BOOT.pin=st.pin; try{ BOOT.failed=sessionStorage.getItem('qt-back')||''; sessionStorage.removeItem('qt-back'); }catch(e){}
    if(b!==EMB){ st.boot={v:b.v,at:Date.now(),n:(st.boot&&st.boot.v===b.v?st.boot.n:0)+1}; await put(KEY,st).catch(()=>{}); }
    addEventListener('error',e=>fail(e.message||'執行錯誤')); addEventListener('unhandledrejection',e=>fail((e.reason&&e.reason.message)||'執行錯誤')); BOOT.t=setTimeout(()=>fail('逾時'),20000);
    const c=document.createElement('style'); c.textContent=b.css; document.head.appendChild(c); const s=document.createElement('script'); s.textContent=b.js; document.body.appendChild(s); })();
})();
