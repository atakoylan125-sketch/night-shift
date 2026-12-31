// Personal shortcuts only. A launch never implies a live agent connection.
;(()=>{
 const examples=[
  ['ChatGPT','chatgpt.com'],['Claude','claude.ai'],['Devin','app.devin.ai'],
  ['Exa','exa.ai'],['Gemini','gemini.google.com'],['Perplexity','perplexity.ai']
 ]
 function address(raw){
  if(typeof raw!=='string')return
  const input=raw.trim()
  if(!input||input.length>2048||/[\s\\]/.test(input)||/^(?!https:\/\/)[a-z][a-z0-9+.-]*:/i.test(input))return
  try{
   const u=new URL(/^https:\/\//i.test(input)?input:'https://'+input)
   if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||u.hostname.endsWith('.'))return
   u.search='';u.hash=''
   return u.href
  }catch{}
 }
 const host=url=>new URL(url).hostname.replace(/^www\./,'')
 const guess=url=>examples.find(([,h])=>host(url)===h)?.[0]||host(url)
 const short=label=>String(label||'').trim().replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,42)
 let scope='',items=[],draft='',line=null,turn=0,fromDesk=''
 const replies=new Map()
 function reset(){
  items=[];scope='';draft='';line=null;fromDesk='';replies.clear()
 }
 function read(key){
  if(scope===key)return
  reset();scope=key
  for(const type of ['sessionStorage','localStorage']){
   try{
    const store=window[type],oldKey='nightshift-gpt-v1:'+key,legacy=store.getItem(oldKey)
    const data=JSON.parse(store.getItem('nightshift-tools-v1:'+key)||'[]')
    if(!Array.isArray(data))continue
    if(legacy&&address(legacy)&&['chatgpt.com','chat.openai.com'].includes(host(address(legacy)))){
     if(!data.some(t=>t.url===legacy)){
      const name=legacy.includes('/c/')?'Saved chat':legacy.split('/g/g-')[1]?.split('-').slice(1).join(' ')||'ChatGPT'
      data.push({url:legacy,name})
      store.setItem('nightshift-tools-v1:'+key,JSON.stringify(data))
     }
     store.removeItem(oldKey)
    }
    for(const t of data){
     const url=address(t?.url)
     if(url&&!items.some(i=>i.url===url))items.push({url,name:short(t.name)||short(guess(url)),keep:type==='localStorage'})
    }
   }catch{}
  }
 }
 function persist(next){
  try{
   for(const type of ['localStorage','sessionStorage']){
    const store=window[type],key='nightshift-tools-v1:'+scope
    const rows=next.filter(t=>t.keep===(type==='localStorage')).map(({url,name})=>({url,name}))
    if(rows.length)store.setItem(key,JSON.stringify(rows))
    else store.removeItem(key)
   }
   items=next
   return true
  }catch{status('Browser storage is unavailable. Allow site storage and try again.');return false}
 }
 function view(title,html){
  panel(title,'work','<section id="toolShelf">'+html+'<small role="status" id="toolStatus"></small></section>')
  dlg.scrollTop=0
 }
 function status(msg){const out=$('#toolStatus');if(out)out.textContent=msg}
 function edit(item){
  const first=!items.length
  view(item?'Edit tool':first?'My tools':'Add a tool',
   (first?'<p>Add any tool you use. Paste its website or a link to a specific chat.</p>':'')+
   '<label for="toolURL">Website or chat link</label>'+
   '<input type="url" autocomplete="off" spellcheck="false" id="toolURL" maxlength="2048" placeholder="https://…">'+
   '<label for="toolName">Name <span>· optional</span></label>'+
   '<input autocomplete="off" id="toolName" maxlength="42" placeholder="Use the website name">'+
   '<label class="keepTool"><input type="checkbox" id="keepTool">Remember on this browser</label>'+
   '<div class="row">'+(first?'':'<button id="backToTools">Back</button>')+'<button class="primary" id="saveTool">'+(item?'Save changes':'Add tool')+'</button></div>'+
   (item?'<button id="removeTool" class="wide">Remove shortcut</button>':'<details><summary>Choose a popular website</summary><div class="shelfOptions"></div></details>')+
   '<small class="toolFoot">Shortcuts open in a new tab. No account access or live sync. Use a regular link without passwords or keys.</small>')
  const field=$('#toolURL'),name=$('#toolName'),keep=$('#keepTool')
  field.value=item?.url||'';name.value=item?.name||'';keep.checked=!!item?.keep
  const update=()=>{
   status('')
   const url=address(field.value)
   name.placeholder=url?guess(url):'Use the website name'
   if(url&&/[?#]/.test(field.value))status('Only the website and path will be saved. Extra link parameters are removed.')
  }
  field.oninput=update
  if(!first)$('#backToTools').onclick=list
  if(item)$('#removeTool').onclick=()=>{
   if(!persist(items.filter(t=>t!==item)))return
   replies.delete(item.url);line=null
   list();status('Shortcut removed.')
  }
  else for(const [label,domain] of examples){
   add($('.shelfOptions'),'button',label).onclick=()=>{
    field.value='https://'+domain+(domain==='app.devin.ai'?'/login':'/');name.value='';update();field.focus()
   }
  }
  function submit(){
   const url=address(field.value)
   if(!url){status('Enter a website address or a secure https:// link.');field.focus();return}
   if(items.some(t=>t!==item&&t.url===url)){status('This link is already in My tools.');return}
   const row={name:short(name.value)||short(guess(url)),url,keep:keep.checked}
   if(!persist(item?items.map(t=>t===item?row:t):[...items,row]))return
   if(item&&item.url!==url)replies.delete(item.url)
   list()
  }
  $('#saveTool').onclick=submit
  for(const input of [field,name])input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submit()}}
 }
 function list(){
  if(!items.length)return edit()
  view('My tools','<div id="toolList"></div><button id="moreTools">＋ Add a tool</button>'+
   '<details class="toolFoot" id="writeTool"><summary>Write a message</summary>'+
   '<textarea rows="3" maxlength="5000" id="toolPrompt" aria-label="Message" placeholder="Write your message…"></textarea>'+
   '<small>Click a tool above to copy the message and open its website. Paste and send it there.</small></details>'+
   '<details id="returnTool"><summary>Bring back a reply</summary>'+
   '<label for="toolSource">From</label><select id="toolSource"></select>'+
   '<textarea id="toolAnswer" rows="3" maxlength="3000" placeholder="Paste a reply…" aria-label="Reply"></textarea>'+
   '<label for="toolSeat">Show at</label><select id="toolSeat"></select>'+
   '<button id="showTool" class="primary wide">Show reply</button></details>'+
   '<small>These are shortcuts. Your chats stay on each website.</small>')
  $('#moreTools').onclick=()=>edit()
  const msg=$('#toolPrompt'),answer=$('#toolAnswer'),source=$('#toolSource'),seat=$('#toolSeat')
  msg.value=draft;$('#writeTool').open=!!draft
  msg.oninput=()=>{draft=msg.value;status('')}
  for(const label of ['My desk',...names])add(seat,'option',label)
  for(const t of items){
   const row=add($('#toolList'),'div','');row.className='toolEntry'
   const a=add(row,'a','');a.href=t.url;a.target='_blank';a.rel='noopener noreferrer';a.title=t.url
   add(a,'i',Array.from(t.name)[0].toUpperCase()).setAttribute('aria-hidden','true')
   const title=add(a,'span',t.name)
   add(title,'small',host(t.url)+(t.keep?' · Saved':' · This tab'))
   add(a,'span','↗').style.flex='none'
   const btn=add(row,'button','Edit');btn.setAttribute('aria-label','Edit '+t.name);btn.onclick=()=>edit(t)
   add(source,'option',t.name).value=t.url
   a.onclick=()=>{
    if(source.value!==t.url){source.value=t.url;source.onchange()}
    if(!draft.trim())return
    function fallback(){
     if(!msg.isConnected)return
     $('#writeTool').open=true;msg.focus();msg.select();status('Copy the selected message manually and paste it in the new tab.')
    }
    try{navigator.clipboard.writeText(draft).then(()=>{if(msg.isConnected)status('Message copied. Paste it in the new tab.')},fallback)}catch{fallback()}
   }
  }
  source.onchange=()=>{
   answer.value=replies.get(source.value)||''
   const h=host(source.value)
   seat.value=({'claude.ai':'Claude Code','app.devin.ai':'Devin','devin.ai':'Devin','chatgpt.com':fromDesk==='Codex'||local?'Codex':'ChatGPT','chat.openai.com':local?'Codex':'ChatGPT'})[h]||fromDesk||'My desk'
  }
  source.onchange()
  answer.oninput=()=>replies.set(source.value,answer.value)
  $('#showTool').onclick=()=>{
   const raw=answer.value.trim()
   if(!raw){answer.focus();status('Paste a reply first.');return}
   showReply(seat.value,source.selectedOptions[0].textContent,raw)
  }
 }
 function showReply(agent,label,raw){
   const text=raw.length>150?raw.slice(0,149)+'…':raw,by=label+' · Pasted reply'
   line=null
   if(agent==='My desk'){dlg.close();say(by+' — '+text,ata,10);return}
   line={agent,text,by,at:Date.now()}
   focusDesk(agent)
 }
 async function open(brief,desk){
  const id=++turn
  let key='guest'
  if(window.officeAccount?.ready){
   view('My tools','<small>Opening your tools…</small>')
   const pending=$('#toolShelf')
   try{
    const user=await window.officeAccount.ready()
    if(user?.signedIn)key=user.scope
   }catch{key='offline'}
   if(id!==turn||!dlg.open||!pending.isConnected)return
  }
  read(key);fromDesk=desk||''
  if(typeof brief==='string')draft=brief
  list()
 }
 window.addEventListener('storage',e=>{
  if(e.key!==null&&e.key!=='nightshift-tools-v1:'+scope)return
  reset()
  if(dlg.open&&$('#toolShelf'))dlg.close()
 })
 window.toolShelf={open,showReply,note:()=>line&&Date.now()-line.at<10000?line:null}
 $('#myTools').onclick=()=>open()
 const query=new URLSearchParams(location.search)
 if(query.has('tools')||local&&query.has('gpt'))open()
})()
