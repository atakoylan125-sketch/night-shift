import { cp, mkdir, readFile, writeFile, unlink } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { basename } from 'node:path'
import { desktopFiles, retiredFiles, guestPage, privacyInfo } from './guest.js'
const root=new URL('../',import.meta.url)
const read=name=>readFile(new URL(name,root),'utf8')
export async function guestFiles(){
 const [page,place]=await Promise.all(['worker/studio.html','public/place.js'].map(read))
 return new Map([
  ['index.html',guestPage(page)],
  ['place.js',place.replace("fetch('/places.json')","fetch('./places.json')")],
  ['privacy.js',privacyInfo]
 ])
}
export async function build(out=new URL('../dist/',import.meta.url)){
 const overrides=await guestFiles()
 await mkdir(out,{recursive:true})
 const excluded=new Set([...desktopFiles,...retiredFiles])
 for(const name of excluded){
  try{await unlink(new URL(name,out))}catch(error){if(error.code!=='ENOENT')throw error}
 }
 await cp(new URL('public/',root),out,{recursive:true,filter:path=>!excluded.has(basename(path))&&!overrides.has(basename(path))})
 for(const [file,text] of overrides)await writeFile(new URL(file,out),text)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await build()
