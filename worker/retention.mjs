// One expiry clock for every client. Expose only the conditional operations
// used by desk.mjs and research.mjs. New desk records never go to file storage.
import {scope,desks,sameOrigin} from './desk.mjs'
export const day=86400000, shift=day/3, inactive=90*day, historyTTL=3*day
const legacyEnd=Date.UTC(2027,0,3)
const idFor=key=>scope('shift:'+key)
const expiry=(key,value,now)=>key.endsWith('/watch.json')?value.at+45000:
  Math.min(value.until??((value.at??now)+shift),now+(value.inbox===true?30*day:shift))
const object=row=>row&&({etag:row.etag,customMetadata:{channel:row.channel},json:async()=>JSON.parse(row.payload)})
export function shortStore(db,legacy){
 const sql=(q,...args)=>db.prepare(q).bind(...args)
 const select=id=>sql('SELECT * FROM short_lived WHERE id=?',id).first()
 return {
  async get(key){
   const id=await idFor(key),now=Date.now()
   let row=await select(id)
   // Preserve open shifts from the last file-backed deployment. Only read
   // existing objects during the transition. Never extend the original TTL.
   if(!row&&legacy&&now<legacyEnd){
    const f=await legacy.get(key)
    if(f){
     const payload=await f.json(),when=Number(f.uploaded)
     const until=Math.min(when+shift,expiry(key,payload,when))
     if(until>now){
      await sql('INSERT OR IGNORE INTO short_lived (id,payload,etag,channel,expires) VALUES (?,?,?,?,?)',
       id,JSON.stringify(payload),crypto.randomUUID(),f.customMetadata?.channel??null,until).run()
      row=await select(id)
     }
     await legacy.delete(key)
    }
   }
   return row?.expires>now?object(row):null
  },
  async put(key,raw,{onlyIf,customMetadata}={}){
   const id=await idFor(key),now=Date.now(),expires=expiry(key,JSON.parse(raw),now)
   const fields=[raw,crypto.randomUUID(),customMetadata?.channel??null,expires]
   if(expires<=now)return null
   if(onlyIf?.etagMatches){
    return sql('UPDATE short_lived SET payload=?,etag=?,channel=?,expires=? WHERE id=? AND etag=? AND expires>? RETURNING etag',
     ...fields,id,onlyIf.etagMatches,now).first()
   }
   // Never let the transient store grow without a bound, even with many guests.
   const condition=onlyIf?.etagDoesNotMatch?' WHERE short_lived.expires<=?':''
   const saved=await sql(`INSERT INTO short_lived(id,payload,etag,channel,expires)
    SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM short_lived)<10000 OR EXISTS(SELECT 1 FROM short_lived WHERE id=?)
    ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,etag=excluded.etag,
      channel=excluded.channel,expires=excluded.expires`+condition+' RETURNING etag',id,...fields,id,...(condition?[now]:[])).first()
   if(!saved&&!await select(id))throw new Error('Storage limit')
   return saved
  },
  async delete(key){
   if(legacy&&Date.now()<legacyEnd)await legacy.delete(key)
   await sql('DELETE FROM short_lived WHERE id=?',await idFor(key)).run()
  }
 }
}
// Expired rows are unreadable immediately. Prune in limited batches, including
// offices that never return. Old files are read-only and never reused.
const legacyKey=/^(?:grants\/[a-f0-9]{64}\.json|(?:studio|temporary)\/[^/]+\/(?:watch|pair-[0-3]|search(?:-[0-3])?)\.json)$/
export async function sweep(db,legacy,now=Date.now()){
 const sql=(q,...args)=>db.prepare(q).bind(...args)
 const res=await db.batch([
  sql('DELETE FROM short_lived WHERE id IN (SELECT id FROM short_lived WHERE expires<=? ORDER BY expires LIMIT 1000)',now),
  sql('DELETE FROM runs WHERE id IN (SELECT id FROM runs WHERE updated<=? ORDER BY updated LIMIT 1000)',now-historyTTL),
  sql(`DELETE FROM connectors WHERE id IN (SELECT id FROM connectors WHERE revoked<=?
   OR (revoked IS NULL AND created<=? AND (checked IS NULL OR checked<=?)
   AND NOT EXISTS (SELECT 1 FROM runs WHERE connector=connectors.id AND updated>?)) LIMIT 100)`,now-historyTTL,now-inactive,now-inactive,now-historyTTL)
 ])
 if(legacy?.list){
  for(const prefix of ['temporary/','studio/','grants/']){
   let cursor
   for(let page=0;page<3;page++){
    const list=await legacy.list({prefix,limit:500,cursor})
    const stale=list.objects.filter(o=>legacyKey.test(o.key)&&Number(o.uploaded)<=now-shift)
    if(stale.length)await legacy.delete(stale.map(o=>o.key))
    if(!list.truncated)break
    cursor=list.cursor
   }
  }
 }
 return res.every(r=>r.success!==false)
}
let due=0,job
export function tidy(db,legacy,force=false){
 if(job)return job
 if(Date.now()<due&&!force)return Promise.resolve(true)
 due=Date.now()+30*60000
 job=sweep(db,legacy).catch(()=>{due=0;return false}).finally(()=>{job=null})
 return job
}
export async function erase(req,db,store){
 const reject=(status)=>Response.json({error:'Reopen the office to delete data.'},{status})
 if(req.method!=='POST'||!sameOrigin(req)||req.headers.get('X-Studio')!=='erase-office')return reject(403)
 const user=req.headers.get('oai-authenticated-user-id'),tab=req.headers.get('X-Studio-Tab'),device=req.headers.get('X-Night-Office')
 const valid=v=>/^[a-f0-9]{64}$/.test(v||'')
 if(req.headers.get("X-Office-Scope")!==(user?await scope(user):"guest"))return reject(409)
 if(!user&&!valid(tab)&&!valid(device))return reject(401)
 const owner=user?await scope('member:'+user):valid(device)?await scope('device:'+device):null
 const folder=user?'studio/'+encodeURIComponent(user)+'/':valid(tab)?'temporary/'+await scope('tab:'+tab)+'/':null
 if(owner)await db.prepare('DELETE FROM connectors WHERE owner=?').bind(owner).run()
 if(folder){
  for(let i=0;i<desks.length;i++){
   const key=folder+'pair-'+i+'.json',pair=await store.get(key)
   await store.delete(key)
   const id=(await pair?.json())?.id
   if(id)await store.delete('grants/'+id+'.json')
   await store.delete(folder+'question-'+i+'.json')
   await store.delete(folder+(i?'search-'+i+'.json':'search.json'))
  }
  await store.delete(folder+'watch.json')
 }
 return Response.json({deleted:true},{headers:{'Cache-Control':'no-store'}})
}
