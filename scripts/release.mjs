// Export a published revision into a new temporary directory. No network,
// credentials, database reads or writes to either working tree.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const allowed=/^(?:cloudflare-env\.d\.ts|db\/schema\.ts|drizzle\/(?:\d+_[a-zA-Z0-9_]+\.sql|meta\/(?:\d+_snapshot|_journal)\.json)|worker\/[A-Za-z0-9_-]+(?:\.[a-z]+)*\.(?:ts|mjs|html)|public\/[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*\.(?:js|css|json|html|svg|webp|png|jpg|mp3|mp4|woff2))$/
const sensitive=/(?:^|[./_-])(?:private|secrets?|tokens?|keys?|credentials?|sessions?|backup|dump|\.env)(?:[./_-]|$)/i
const secrets=/-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:gh[pousr]_[A-Za-z0-9]{24,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{20,}|(?:ns_|office_)[a-f0-9]{64}|appgprj_[a-z0-9]{16,}|AKIA[A-Z0-9]{16})|(?:api[-_]?key|password|secret|token)\s*[:=]\s*["'][^"'\s]{14,}["']/i
function check(path,data){
 if(!allowed.test(path)||sensitive.test(path)||path.includes('..'))throw Error('Review unlisted path: '+path)
 if(!/\.(jpg|webp|png|mp3|mp4|woff2)$/.test(path)){
  const text=new TextDecoder('utf-8',{fatal:true}).decode(data)
  if(text.includes('\0')||secrets.test(text))throw Error('Review sensitive content in '+path)
 }
}
export function blob(data){
 return createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
}
export function verify(dir=root){
 const release=JSON.parse(readFileSync(join(dir,'release.json'),'utf8'))
 if(!Number.isSafeInteger(release.version)||!release.files?.['worker/studio.html']||!release.files?.['public/app.js'])throw Error('Missing release metadata.')
 for(const [path,sha] of Object.entries(release.files)){
  if(!allowed.test(path)||path.includes('..'))throw Error('Unexpected release path.')
  const file=join(dir,path)
  if(!lstatSync(file).isFile())throw Error('Expected a file for '+path)
  const data=readFileSync(file)
  check(path,data)
  if(blob(data)!==sha)throw Error('File differs from release: '+path)
 }
 return release
}
export function stage(source,number,commit){
 const version=Number(number)
 if(!Number.isSafeInteger(version)||version<1||!/^[a-f0-9]{40}$/.test(commit))throw Error('Expected a version and a full published Git commit.')
 const git=(...args)=>execFileSync('git',['-C',resolve(source),...args],{maxBuffer:64*1024*1024})
 const records=git('ls-tree','-rz',commit,'--','public','worker','db/schema.ts','drizzle','cloudflare-env.d.ts').toString().split('\0').filter(Boolean)
 const files={},outputs=[]
 for(const record of records){
  const [meta,path]=record.split('\t')
  const [mode,type,hash]=meta.split(' ')
  if(mode!=='100644'||type!=='blob'||!allowed.test(path))throw Error('Review unlisted file: '+path)
  const data=git('cat-file','blob',hash)
  check(path,data)
  if(hash!==blob(data))throw Error('Invalid blob for '+path)
  files[path]=hash
  outputs.push([path,data])
 }
 if(!files['worker/studio.html']||!files['worker/index.ts']||!files['public/app.js'])throw Error('Incomplete source tree.')
 const out=mkdtempSync(join(tmpdir(),'night-shift-release-'))
 for(const [path,data] of outputs){
  const dest=join(out,path)
  mkdirSync(dirname(dest),{recursive:true})
  writeFileSync(dest,data,{flag:'wx'})
 }
 writeFileSync(join(out,'release.json'),JSON.stringify({version,files},null,2)+'\n')
 verify(out)
 return out
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [flag,...args]=process.argv.slice(2)
 if(flag==='--stage'&&args.length===3)console.log(stage(...args))
 else if(!flag){
  const release=verify()
  console.log('Verified Night Shift v'+release.version+' · '+Object.keys(release.files).length+' source files')
 }else throw Error('Use --stage <site-checkout> <version> <published-sha> or omit all arguments to verify.')
}
