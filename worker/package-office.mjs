// Desktop bundle contains only public assets and the local entry point.
import {mkdtemp,rm,mkdir,writeFile,copyFile,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
const root=fileURLToPath(new URL('../',import.meta.url))
const assets=['app.js','direct.js','agents.js','exa-client.js','exa-mark.webp','exa-scene.js','exa.js','favicon.svg','icons.js','nazar-title.jpg','nazar.jpg','night-0.mp3','night-1.mp3','night-2.mp3','night-3.mp3','place.js','places.json','privacy.html','privacy.js','radio.js','room.js','style.css','tablet.js','winter.js']
// The repository launchers and the standalone bundle use these exact bytes.
export const mac=`#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$HOME/.devin/bin"
if ! command -v node >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
 source "$HOME/.nvm/nvm.sh"
fi
if ! command -v node >/dev/null || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||a===22&&b>=13?0:1)'; then
 echo "Install Node.js 22.13 or later from https://nodejs.org/en/download and open Night Shift again."
 read "?Press Return to close."
 exit 1
fi
node worker/companion.mjs
if [[ $? -ne 0 ]]; then read "?Press Return to close."; exit 1; fi
`
export const win=`@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node.exe >nul 2>&1 || goto neednode
node.exe -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22||a===22&&b>=13?0:1)"
if errorlevel 1 goto neednode
node.exe worker/companion.mjs
if errorlevel 1 pause
exit /b
:neednode
echo Install Node.js 22.13 or later from https://nodejs.org/en/download and open Night Shift again.
pause
exit /b 1
`.replaceAll('\n','\r\n')
const notes=`Night Shift | Personal office

Use Node.js 22.13 or later and only the provider app you want.
Mac: Start Night Shift.command
Windows: Start Night Shift.cmd
In Terminal: node worker/companion.mjs

Keep Terminal running. Use its private address only on your own computer.
Stop the helper with Ctrl+C. Never share the private link.

Select a robot. Install its app if needed, then sign in with the official app.
Use Agent Settings to edit its name, role, color, instructions or provider.
Start with Exa off. Exa Only does not require an agent account.
Providers have their own quotas and may charge for usage.
Results stay in the open tab. Copy the answers you want before closing.
Setup and credits at https://github.com/atakoylan125-sketch/night-shift#make-it-yours
City data adapted from GeoNames under CC BY 4.0.
`
export async function packageOffice(out){
 const path=resolve(out),base=await mkdtemp(join(tmpdir(),'night-shift-package-')),dst=join(base,'Night Shift')
 try{
  await mkdir(dirname(path),{recursive:true})
  for(const dir of ['public','worker'])await mkdir(join(dst,dir),{recursive:true})
  for(const path of [...assets.map(name=>'public/'+name),'worker/studio.html','worker/companion.mjs'])await copyFile(join(root,path),join(dst,path))
  await writeFile(join(dst,'Start Night Shift.command'),mac,{mode:0o755})
  await writeFile(join(dst,'Start Night Shift.cmd'),win)
  await writeFile(join(dst,'Read me.txt'),notes)
  const file=join(base,'Night-Shift.zip')
  execFileSync('zip',['-q','-X','-r',file,'Night Shift'],{cwd:base})
  await copyFile(file,path)
 }finally{await rm(base,{recursive:true,force:true})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await packageOffice(process.argv[2]||'dist/client/Night-Shift.zip')
