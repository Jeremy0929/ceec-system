// ===== 本機資料夾存取 =====
const DATA='班級資料.json', SETF='_企推系統設定.json';
const safe=s=>String(s||'').replace(/[\\\/:*?"<>|\r\n]/g,'_').replace(/[. ]+$/,'').trim().slice(0,80);
const fsOK=()=>typeof window.showDirectoryPicker==='function';
class MemDir{ constructor(n){this.kind='directory';this.name=n;this.m=new Map();}
  async removeEntry(n){ this.m.delete(n); }
  async getDirectoryHandle(n,o={}){ let x=this.m.get(n); if(!x){ if(!o.create) throw Object.assign(new Error('NF'),{name:'NotFoundError'}); x=new MemDir(n); this.m.set(n,x);} return x; }
  async getFileHandle(n,o={}){ let x=this.m.get(n); if(!x){ if(!o.create) throw Object.assign(new Error('NF'),{name:'NotFoundError'}); x=new MemFile(n); this.m.set(n,x);} return x; }
  async *entries(){ for(const e of this.m) yield e; } }
class MemFile{ constructor(n){this.kind='file';this.name=n;this.b=new Uint8Array();this.t=Date.now();}
  async getFile(){ return new File([this.b],this.name,{lastModified:this.t}); }
  async createWritable(){ const s=this; let p=[]; return {write:async d=>{ p.push(d); },close:async()=>{ s.b=new Uint8Array(await new Blob(p).arrayBuffer()); s.t=Date.now(); }}; } }
const FSX={
  idb(){ return new Promise((r,j)=>{ const q=indexedDB.open('qt-banwu',1); q.onupgradeneeded=()=>q.result.createObjectStore('kv'); q.onsuccess=()=>r(q.result); q.onerror=()=>j(q.error); }); },
  async set(k,v){ const d=await this.idb(); return new Promise(r=>{ const t=d.transaction('kv','readwrite'); t.objectStore('kv').put(v,k); t.oncomplete=()=>r(); t.onerror=()=>r(); }); },
  async get(k){ const d=await this.idb(); return new Promise(r=>{ const q=d.transaction('kv').objectStore('kv').get(k); q.onsuccess=()=>r(q.result); q.onerror=()=>r(null); }); },
  async text(dir,n){ try{ return await (await (await dir.getFileHandle(n)).getFile()).text(); }catch(e){ if(e.name==='NotFoundError') return null; throw e; } },
  async write(dir,n,data){ const h=await dir.getFileHandle(n,{create:true}); const w=await h.createWritable(); await w.write(data); await w.close(); return (await h.getFile()).lastModified; },
  async stat(dir,n){ try{ return await (await dir.getFileHandle(n)).getFile(); }catch(e){ if(e.name==='NotFoundError') return null; throw e; } }
};
// 寫入產出檔：若原檔在產生後被人手動改過，先移一份到「_舊版」再覆寫
async function keepOld(dir,name,file){ const bk=await dir.getDirectoryHandle('_舊版',{create:true}); const d=new Date(), i=name.lastIndexOf('.'); const n=`${name.slice(0,i)}_${d.getFullYear()-1911}${p2(d.getMonth()+1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}${name.slice(i)}`; await FSX.write(bk,n,new Uint8Array(await file.arrayBuffer())); return n; }
async function writeOutput(dir,name,data,prev){
  const old=await FSX.stat(dir,name); let kept=''; if(old&&!(prev&&prev.file===name&&prev.mtime===old.lastModified)) kept=await keepOld(dir,name,old);
  return {mtime:await FSX.write(dir,name,data),kept};
}
// 草稿轉正式或改班名後，收掉系統先前產生的舊檔名；手動改過的先留到「_舊版」
async function dropOld(dir,prev){ const o=await FSX.stat(dir,prev.file); if(!o) return ''; const kept=o.lastModified!==prev.mtime?await keepOld(dir,prev.file,o):''; await dir.removeEntry(prev.file); return kept; }
async function listDir(dir){ const o=[]; for await(const [n,h] of dir.entries()) if(h.kind==='file'&&!n.startsWith('.')&&!n.startsWith('~$')&&n!=='desktop.ini'&&n!=='Thumbs.db') o.push(n); return o.sort(); }
async function zipDir(dir,pre=''){ let o=[]; for await(const [n,h] of dir.entries()){ if(h.kind==='file') o.push({name:pre+n,data:new Uint8Array(await (await h.getFile()).arrayBuffer())}); else o=o.concat(await zipDir(h,pre+n+'/')); } return o; }
