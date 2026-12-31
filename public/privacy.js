;(()=>{
 const button=document.getElementById('erase'),info=document.getElementById('scope'),status=document.getElementById('status')
 const get=(type,k)=>{try{return window[type].getItem(k)||''}catch{return ''}}
 const device=get('localStorage','night-office-v1'),tab=get('sessionStorage','night-shift-tab-v1')||(()=>{try{const saved=JSON.parse(get('localStorage','night-shift-remember-v1'));return saved?.until>Date.now()?saved.tab:''}catch{return ''}})()
 const headers=tab?{'X-Studio-Tab':tab}:{}
 async function identity(){
  if(location.origin==='http://127.0.0.1:48764')return {signedIn:false}
  const response=await fetch('./api/account',{headers,cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error()
  const user=await response.json()
  if(typeof user.signedIn!=='boolean')throw Error()
  return user
 }
 async function setup(){
  const user=await identity()
  const remote=!!(user.signedIn||device||tab),id=user.signedIn?user.scope:'guest'
  const label=user.signedIn?'your signed-in office':'this browser’s guest office and this tab’s research desk'
  info.textContent=(remote?'Delete all reports and disconnect all links in '+label+'. ':'')+
   'This clears saved drafts, shortcuts and room preferences for this office on this device. Other providers and other devices keep their own copies.'
  button.textContent=remote?'Delete office data':'Clear this browser’s preferences'
  button.hidden=false
  button.onclick=async()=>{
   if(!confirm(remote?'Permanently erase '+label+', including older reports?':'Clear this office’s preferences and shortcuts from this browser?'))return
   button.disabled=true
   try{
    const check=await identity()
    if(check.signedIn!==user.signedIn||check.scope!==user.scope||device!==get('localStorage','night-office-v1'))throw Error()
    if(remote){
     const res=await fetch('./api/privacy',{method:'POST',headers:{...headers,'X-Studio':'erase-office','X-Office-Scope':user.scope||'guest',...(!user.signedIn&&device?{'X-Night-Office':device}:{})},signal:AbortSignal.timeout(20000)})
     if(!res.ok||!(await res.json()).deleted)throw Error()
    }
    if(globalThis.indexedDB)await new Promise((resolve,reject)=>{
     const req=indexedDB.deleteDatabase('night-shift-accounts')
     req.onsuccess=resolve;req.onerror=req.onblocked=reject
    })
    const keys=['night-profiles-v1','night-native','night-free','night-router-cost','night-sign-in-v1','night-unlink','night-agent','night-local','night-companion','night-usage-Codex','night-usage-Devin','night-usage-Claude Code','night-shift-city-v1','gece-fm','gece-desk-lines-v1','gece-coffee-lines-v2','nightshift-tools-v1:'+id,'nightshift-gpt-v1:'+id]
    if(user.signedIn)keys.push('desk-'+id)
    else keys.push('night-shift-remember-v1','night-office-v1','night-shift-tab-v1')
    for(const key of keys)for(const type of ['localStorage','sessionStorage'])window[type].removeItem(key)
    localStorage.setItem('night-erased',String(Date.now()))
    localStorage.removeItem('night-erased')
    button.hidden=true
    status.textContent=remote?'Office data deleted.':'Preferences cleared.'
   }catch{
    button.disabled=false
    status.textContent='Deletion could not be confirmed. Reload this page and try again.'
   }
  }
 }
 setup().catch(()=>{info.textContent='Online deletion controls are unavailable here. Open Privacy & data from the live office or try again later.'})
})()
