// One shared monitor in the room, two independent accounts behind it.
// Only display labels are grouped. Never use them as a task or grant key.
window.seatPicker=(()=>{
 const shared='Codex / GPT'
 const labels=[shared,'Claude Code','Devin']
 const modes=['Codex','ChatGPT']
 let lastMode='Codex'
 function mount(row,switcher,initial,select){
  const buttons=labels.map((label,i)=>{
   const b=add(row,'button',label)
   b.onclick=()=>select(i===0?lastMode:label)
   return b
  })
  const options=modes.map(name=>{
   const b=add(switcher,'button',name)
   b.onclick=()=>select(name)
   return b
  })
  const press=(b,on)=>{
   b.classList.toggle('sel',on)
   b.setAttribute('aria-pressed',String(on))
  }
  function mark(name){
   const paired=modes.includes(name)
   if(paired)lastMode=name
   buttons.forEach((b,i)=>press(b,i===0?paired:labels[i]===name))
   switcher.hidden=!paired
   options.forEach((b,i)=>press(b,modes[i]===name))
  }
  row.markSeat=mark
  mark(initial)
 }
 return {mount,labels,shared,current:()=>lastMode,matches:(label,name)=>label===shared?modes.includes(name):name===label}
})()
