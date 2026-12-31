// Build a portable guest preview, including when hosted at /a-fork/.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export async function build(out = new URL('../dist/',import.meta.url)) {
  const root = new URL('../',import.meta.url)
  const hosted = 'https://night-shift.atakoylan.chatgpt.site/?connect=1'
  await mkdir(out,{recursive:true})
  await cp(new URL('public/',root),out,{recursive:true})
  const read = name => readFile(new URL(name,root),'utf8')
  const write = (name,data) => writeFile(new URL(name,out),data)
  await write('index.html',(await read('worker/studio.html')).replace('<title>Night Shift</title>','<title>Night Shift · Guest preview</title>'))
  await write('place.js',(await read('public/place.js')).replace("fetch('/places.json')","fetch('./places.json')"))
  await write('agents.js',(await read('public/agents.js'))
    .replace('src="/Night-Shift-Exa.mp4"','src="./Night-Shift-Exa.mp4"')
    .replace("location.hostname==='127.0.0.1'&&location.port==='48763'","false"))
  await write('account.js',`
;(()=>{
 const open=()=>panel('My office','agents',
  '<p>This copy runs in guest mode. You can explore the room and replay the interviews here.</p>'+
  '<a href="${hosted}" target="_blank" rel="noopener noreferrer">Open the hosted office to connect an agent ↗</a>'+
  '<button class="wide primary" id="sample">Replay a sample</button>')
 const show=()=>{open();$('#sample').onclick=replayVegas}
 $('#account span').textContent='Guest'
 $('#account').onclick=show
 window.officeAccount={open:show,signed:()=>false,hasPair:()=>false,paint:()=>{$('#connectWeb').textContent='Connect on web'}}
 if(new URLSearchParams(location.search).has('connect'))show()
})()
`)
  await write('signals.js',"// Guest build. No account or research traffic.\nwindow.watchOffice=()=>window.officeAccount.open()\n")
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await build()
