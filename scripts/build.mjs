// Keep the hosted source intact. Override only the guest-facing entry points.
import { cp, mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const root=new URL('../',import.meta.url)
const read=name=>readFile(new URL(name,root),'utf8')
export async function guestFiles(){
 const [page,place,agents,guest]=await Promise.all([
  'worker/studio.html','public/place.js','public/agents.js','scripts/guest.js'
 ].map(read))
 const stub='// Guest preview. Live connections are available in the hosted office.\n'
 const assets=new Set(await readdir(new URL('public/',root)))
 const files=new Map([
  ['index.html',page.replace('<title>Night Shift</title>','<title>Night Shift · Guest preview</title>')],
  ['place.js',place.replace("fetch('/places.json')","fetch('./places.json')")],
  ['agents.js',agents.replace("location.origin==='http://127.0.0.1:48764'","false")],
  ['direct.js',guest]
 ])
 for(const name of ['signals.js','exa-client.js','chat.js','privacy.js']){
  if(assets.has(name))files.set(name,stub)
 }
 return files
}
export async function build(out=new URL('../dist/',import.meta.url)){
 const overrides=await guestFiles()
 await mkdir(out,{recursive:true})
 await cp(new URL('public/',root),out,{recursive:true,filter:src=>!overrides.has(src.split(/[\\/]/).at(-1))})
 for(const [file,text] of overrides)await writeFile(new URL(file,out),text)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await build()
