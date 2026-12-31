/*
Optional independent office on Cloudflare Workers Free. Node 22.13+.
Run from a clean copy of the GitHub project. Check the Cloudflare dashboard
first. Only continue on Workers Free. Stop at any payment or upgrade request.
There are no AI API keys, file storage subscriptions or paid domains here.

1. Create an empty D1 database named night-shift in your Free account.
2. Run the following in the project folder, replacing DATABASE_UUID with
   that database's ID and the email with your public privacy contact.
   node worker/free-setup.mjs DATABASE_UUID contact@example.org
3. Inspect the generated folder and policy. From that folder, on the same
   confirmed Free account, apply the migrations and deploy with Wrangler.
   cd night-shift-free
   npx wrangler@4 d1 migrations apply DB --remote
   npx wrangler@4 deploy

The build command itself works offline, makes no purchases and does not
deploy or change any account. Quotas are shared with other projects. When
exhausted, live features can stop until the quota resets. Static assets
are served independently. A new host starts with empty offices. Users must
pair again and update their webhooks to point to that host. Keep the DB.
Never deploy the Site-specific authenticated endpoint on an untrusted host.
*/
import {copyFile,mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const [id,contact]=process.argv.slice(2)
if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id||'')||
   !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(contact||'')){
 throw Error('Expected a D1 database UUID and a public contact email. See worker/free-setup.mjs.')
}
const out=resolve('night-shift-free')
await mkdir(out)
for(const sub of ['worker','public','drizzle'])await mkdir(join(out,sub))
for(const name of ['free-office','service','desk','automations','retention','research']){
 await copyFile(join(root,'worker',name+'.mjs'),join(out,'worker',name+'.mjs'))
}
for(const name of await readdir(join(root,'drizzle'))){
 if(/^\d+_\w+\.sql$/.test(name))await copyFile(join(root,'drizzle',name),join(out,'drizzle',name))
}
const {files}=JSON.parse(await readFile(join(root,'release.json'),'utf8'))
for(const file of Object.keys(files)){
 if(/^public\/[a-zA-Z0-9_-]+\.(html|js|css|jpg|webp|mp3|mp4|json|svg)$/.test(file)){
  await copyFile(join(root,file),join(out,file))
 }
}
const studio=await readFile(join(root,'worker','studio.html'),'utf8')
await writeFile(join(out,'public','index.html'),studio)
const privacy=join(out,'public','privacy.html')
const policy=(await readFile(privacy,'utf8'))
 .replace(/The original office.*?We use an account identifier from the host or a random browser key/,'This independent office is operated by <a href="mailto:'+contact+'">'+contact+'</a>. We use a random browser key')
 .replace('OpenAI Sites and Cloudflare provide','Cloudflare provides')
 .replace('They may process identifiers','It may process identifiers')
 .replace(/or <a href="https:\/\/github.com\/atakoylan125-sketch\/night-shift\/issues[^\n]+?You may also/,'or <a href="mailto:'+contact+'">contact the operator</a>. You may also')
await writeFile(privacy,policy)
const account=join(out,'public','account.js')
await writeFile(account,(await readFile(account,'utf8')).replace('!currentUser?.signedIn&&settings===plugins','false'))
await writeFile(join(out,'public','_headers'),'/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n')
await writeFile(join(out,'wrangler.json'),JSON.stringify({
 name:'night-shift',main:'worker/free-office.mjs',compatibility_date:'2026-05-01',
 workers_dev:true,assets:{directory:'./public'},
 d1_databases:[{binding:'DB',database_name:'night-shift',database_id:id,migrations_dir:'drizzle'}],
 triggers:{crons:['17 * * * *']},observability:{enabled:false}
},null,2))
console.log('Created '+out+'. Review your privacy notice and confirm Workers Free before deploying.')
