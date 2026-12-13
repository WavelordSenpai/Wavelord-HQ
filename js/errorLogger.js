/* WAVELORD errorLogger - 20-entry ring buffer, redact keys */
(function(){
  const KEY='wavelord_errors'; let buf=[];
  try{ buf=JSON.parse(localStorage.getItem(KEY)||'[]'); }catch(e){}
  function redact(s){ return String(s||'').replace(/(gsk_|sk-|AIza)[A-Za-z0-9_-]+/g,'[REDACTED]'); }
  function log(type,msg){ buf.push({t:new Date().toISOString(),type,msg:redact(msg).slice(0,500)}); buf=buf.slice(-20);
    try{ localStorage.setItem(KEY,JSON.stringify(buf)); }catch(e){} }
  window.addEventListener('error',e=>log('error',e.message+' '+(e.filename||'')+':'+(e.lineno||'')));
  window.addEventListener('unhandledrejection',e=>log('promise',e.reason?.message||e.reason));
  window.WavelordErrors={ list:()=>buf, report:()=>{ location.href='mailto:?subject=Wavelord Bug Report&body='+encodeURIComponent(JSON.stringify(buf,null,2)); } };
})();