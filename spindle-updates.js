/* Same-origin update check. Never touches manuscript storage or caches. */
const SpindleUpdates=(()=>{
 let state={kind:'idle',latest:null,message:'Check the published version without leaving this app.'},busy=false,lastCheck=0,ctx=null;
 function buildInfo(doc){
  const assets=Array.from(doc.querySelectorAll('script[src],link[rel="stylesheet"][href]')).map(el=>el.getAttribute('src')||el.getAttribute('href')).filter(Boolean);
  const app=assets.find(x=>/^app\.js\?v=/.test(x));if(!app)return null;
  const version=app.split('?v=')[1];const m=/^(\d{4})(\d{2})(\d{2})/.exec(version);
  return {version,date:m?m[1]+'-'+m[2]+'-'+m[3]:'Unknown',signature:assets.join('|')};
 }
 const current=buildInfo(document);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function panel(){return '<div class="card stack update-panel" style="margin-top:16px"><h3>App updates</h3><p>Running version: <strong>'+esc(current?.version||'Unknown')+'</strong><br>Release date: '+esc(current?.date||'Unknown')+'</p><div id="update-panel-status" role="status" aria-live="polite">'+esc(state.message)+'</div><div class="inline-actions"><button class="btn btn-secondary" data-action="update-check">Check for updates</button><button class="btn" data-action="update-reload">Reload latest version</button></div><p class="small muted">Reloading saves your current project first, keeps the same app address and does not erase browser storage. Back up your projects regularly.</p></div>';}
 function refresh(){const status=document.getElementById('update-panel-status');if(status)status.textContent=state.message;const banner=document.getElementById('update-banner');if(banner){banner.hidden=state.kind!=='available';banner.textContent='';if(!banner.hidden){const t=document.createElement('span');t.textContent='Update available: '+state.latest.version;const b=document.createElement('button');b.className='btn btn-secondary btn-small';b.dataset.action='update-reload';b.textContent='Save & reload';banner.append(t,b);}}}
 function urlFor(kind,href,now){const u=new URL(href);if(kind==='check'){u.pathname=u.pathname.replace(/\/index\.html$/,'/');if(!u.pathname.endsWith('/'))u.pathname+='/';u.search='';u.hash='';u.searchParams.set('_spindle_check',String(now));}else{u.searchParams.set('_spindle_reload',String(now));}return u;}
 async function check(manual=false){
  if(busy||(!manual&&Date.now()-lastCheck<60000))return;busy=true;lastCheck=Date.now();const prior=state;
  if(manual){state={...state,message:'Checking published version…'};refresh();}
  try{
   const response=await fetch(urlFor('check',location.href,Date.now()).href,{cache:'no-store',credentials:'same-origin',redirect:'error'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const remote=buildInfo(new DOMParser().parseFromString(await response.text(),'text/html'));
   if(!remote||!current)throw Error('Version metadata unavailable');
   state=remote.signature!==current.signature?{kind:'available',latest:remote,message:'Update available: '+remote.version+' ('+remote.date+'). Save & reload to use it.'}:{kind:'current',latest:remote,message:'You are running the latest published version.'};
   if(manual)ctx?.toast?.(state.message);
  }catch(e){state={...prior,message:'Could not check for updates. Your local projects are unaffected. Try again when connected.'};if(manual)ctx?.toast?.(state.message);}
  finally{busy=false;refresh();}
 }
 function reload(){if(!ctx?.save?.()){ctx?.toast?.('Reload cancelled: the project could not be saved. Back up all projects first.');return false;}if(!confirm('Reload Story Spindle in this same window? Your saved projects will remain in local storage.'))return false;location.replace(urlFor('reload',location.href,Date.now()).href);return true;}
 function init(context){ctx=context;refresh();check(false);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check(false);});window.addEventListener('focus',()=>check(false));window.addEventListener('online',()=>check(false));}
 return {panel,refresh,check,reload,init,buildInfo,urlFor};
})();
