import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {stage, verify} from './release.mjs'

test('Publication staging pins revisions, excludes private data and detects drift', t=>{
 const temp=mkdtempSync(join(tmpdir(),'ns-source-'))
 const cleanup=[temp]
 t.after(()=>cleanup.forEach(dir=>rmSync(dir,{recursive:true,force:true})))
 const git=(...args)=>execFileSync('git',['-C',temp,...args],{encoding:'utf8'}).trim()
 git('init','-q')
 for(const dir of ['public','worker','.openai','private'])mkdirSync(join(temp,dir))
 const write=(path,value)=>writeFileSync(join(temp,path),value)
 function revision(){
  git('add','.')
  git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','Test revision')
  return git('rev-parse','HEAD')
 }
 write('.openai/hosting.json','{}')
 write('.env','EXAMPLE=ignored')
 write('private/test.js','private')
 write('public/app.js','release one')
 write('worker/studio.html','<main></main>')
 write('worker/index.ts','export {}')
 const first=revision()
 write('public/app.js','later change')
 const second=revision()
 const out=stage(temp,1,first);cleanup.push(out)
 const roll=verify(out)
 assert.equal(roll.version,1)
 assert.equal(Object.keys(roll.files).length,3)
 assert.equal(readFileSync(join(out,'public/app.js'),'utf8'),'release one')
 const next=stage(temp,2,second);cleanup.push(next)
 assert.notEqual(roll.files['public/app.js'],verify(next).files['public/app.js'])
 writeFileSync(join(out,'public/app.js'),'edited elsewhere')
 assert.throws(()=>verify(out),/differs from release/)
 write('public/app.js','const key="ns_'+'1'.repeat(64)+'"')
 assert.throws(()=>stage(temp,3,revision()),/sensitive content/)
 write('public/app.js','clean')
 write('public/.env','EXAMPLE=unexpected')
 assert.throws(()=>stage(temp,4,revision()),/unlisted/)
})
