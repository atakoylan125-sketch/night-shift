// Desktop bundle contains only public assets and the local entry point.
import {mkdtemp,rm,mkdir,writeFile,copyFile,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
const root=fileURLToPath(new URL('../',import.meta.url))
const assets=['connect.js','web-agents.js','chat.js','app.js','direct.js','agents.js','exa-client.js','exa-mark.webp','exa-scene.js','exa.js','favicon.svg','icons.js','nazar-title.jpg','nazar.jpg','night-0.mp3','night-1.mp3','night-2.mp3','night-3.mp3','place.js','places.json','privacy.html','privacy.js','radio.js','room.js','signals.js','style.css','tablet.js','tools.js','winter.js']
const mac=`#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$HOME/.devin/bin"
if ! command -v node >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
 source "$HOME/.nvm/nvm.sh"
fi
if ! command -v node >/dev/null; then
 echo "Please install Node.js 22 or later from https://nodejs.org/ and reopen Night Shift."
 read "?Press Return to close."
 exit 1
fi
node worker/companion.mjs
if [[ $? -ne 0 ]]; then read "?Press Return to close."; fi
`
const win='@echo off\r\ncd /d "%~dp0"\r\nnode worker\\companion.mjs\r\nif errorlevel 1 pause\r\n'
const notes=`Night Shift | Ata Koylan

Mac
Open Start Night Shift.command. If you prefer Terminal, open the extracted
folder there and run node worker/companion.mjs.

Windows
Open Start Night Shift.cmd. Use a native CLI installation, not a shell alias.

Linux
From this folder run node worker/companion.mjs.

You need Node.js 22 or later. Get it from https://nodejs.org/en/download.
Keep the terminal open. Your browser opens a private copy on this computer.
Never share the private address or its access code. Press Ctrl+C in the
terminal to stop. Launch the same file the next time you want to work.
There is no background installation.

Select Connect to see installed apps. Sign in once with the official app
through its own browser or terminal prompt. Use Refresh accounts afterwards.
Only install the provider you want to use. A website login alone cannot run
a task here. The provider may require you to sign in again.

GPT via Codex CLI     https://developers.openai.com/codex/cli/
Claude Code           https://code.claude.com/docs/en/quickstart
Devin CLI             https://docs.devin.ai/work-with-devin/devin-cli

If you already use these in Terminal, try codex login, claude auth login
or devin auth login there. Use up-to-date versions of the official apps.
Do not enter agent account passwords or session tokens in Night Shift.

Use New task or click a desk. Search with Exa first sends your question
to Exa and passes excerpts to the chosen app. Exa only requests sources
without running a language model. Free Exa searches need a direct IPv4
connection and have limits. For an optional personal Exa API key use
Connect in the local office. Check the box on each search to use that key.

Answers appear in the room. Click the activity label to read a result.
Closing or reloading the tab loses the local results. These are single
research and writing tasks without project access. Use the providers'
own applications for file edits or long-running work.

The local office works without the hosted site. To use your local agents
through the original website, select Connect, then Link web office and
approve the browser's local network request if you want to allow access.
This is optional. Unlink web office revokes that browser's access.
Do not grant access on a shared computer. The web link lasts 30 days.

Provider limits and fees apply to the signed-in user. Check your usage
settings before sending work. This app has no shared model API key.

See Privacy & data in the office for data handling details.
Source and attribution at https://github.com/atakoylan125-sketch/night-shift.
City data from GeoNames under CC BY 4.0, adapted through geonamescache.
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
