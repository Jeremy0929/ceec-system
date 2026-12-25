// ===== 啟動 =====
window.addEventListener('beforeunload',e=>{ if(dirty){ saveNow(); e.preventDefault(); e.returnValue=''; } });
window.addEventListener('focus',async()=>{ if(APP.cur&&$('#side')){ const a=JSON.stringify(APP.files); await refreshFiles(); if(APP.cur&&JSON.stringify(APP.files)!==a) live(); } });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('#modal .close')) closeModal(); if((e.ctrlKey||e.metaKey)&&e.key==='s'){ e.preventDefault(); if(dirty) saveNow(); else toast('資料都已存檔'); } });
(async()=>{ const o=await FSX.get('cfg').catch(()=>null); if(o&&!cfgMissing(o).length) CFG=o; refreshS(); render(); if(!$('#hd').children.length) throw new Error('畫面沒有顯示'); await BOOT.ready(); afterUpdate(); autoCheck(); })();
