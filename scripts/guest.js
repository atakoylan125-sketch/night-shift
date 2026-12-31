// Used by both the static export and loopback preview. No local agent access.
;(()=>{
 const hosted='https://night-shift.atakoylan.chatgpt.site/'
 function show(name,only=false){
  const desk=names.includes(name)?name:chosen
  chosen=desk
  panel((only?'Exa':desk)+' · Guest preview','agents',
   '<p>Try a saved scene here, or open the live office for a new task. Your draft stays in this tab unless you copy it.</p>'+
   '<textarea id="guestDraft" aria-label="Task draft" placeholder="Write a task…" rows="3"></textarea>'+
   '<button class="wide" id="copyTask">Copy task</button><small id="copyStatus" role="status"></small>'+
   '<a class="download" id="goHosted" target="_blank" rel="noopener noreferrer"></a>'+
   '<button class="wide" id="sample">Replay a saved scene</button>')
  const a=$('#goHosted')
  a.href=hosted+(only?'?exa=1':'?task=1')
  a.textContent=only?'Search in the web office ↗':'Open a new task on the web ↗'
  $('#sample').onclick=()=>replayWith(desk)
  $('#copyTask').onclick=async()=>{
   const area=$('#guestDraft'),out=$('#copyStatus')
   if(!area.value.trim()){area.focus();out.textContent='Write a task first.';return}
   try{await navigator.clipboard.writeText(area.value);out.textContent='Copied.'}
   catch{area.select();out.textContent='Copy the selected text.'}
  }
 }
 window.openTask=show
 window.openResult=()=>show(chosen)
 $('#account span').textContent='Guest'
 $('#account').onclick=()=>show(chosen)
 $('#newTask').onclick=()=>show(chosen)
 const q=new URLSearchParams(location.search)
 if(['connect','task','chat','exa'].some(key=>q.has(key)))show(names.find(n=>n.toLowerCase()===q.get('chat')),q.has('exa'))
})()
