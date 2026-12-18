import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.js'
import {testDB,sample} from './database.mjs'
import {createHash} from 'node:crypto'
test('private import, access checks, stale updates and reset snapshot',async()=>{
 const env={DB:testDB()}
 const call=(path,method='GET',body,user=true,extra={})=>{
   const headers={'content-type':'application/json','x-planner-request':method==='POST'?'initialize':'save',...extra}
   if(user)headers['oai-authenticated-user-id']='test'
   return worker.fetch(new Request('https://private.example/api/'+path,{method,headers,body:JSON.stringify(body)}),env)
 }
 assert.equal((await call('schedule')).status,404)
 assert.equal((await call('initialize','POST',sample,false,{origin:'https://other.example'})).status,403)
 assert.equal((await call('initialize','POST',sample,false)).status,201)
 assert.equal((await call('initialize','POST',{...sample,name:'Another plan'},false)).status,409)
 assert.equal((await call('schedule','GET',undefined,false)).status,401)
 assert.equal((await call('original','GET',undefined,false)).status,401)
 const initial=await (await call('schedule')).json()
 assert.deepEqual(initial.plan,sample)
 assert.equal(initial.revision,1)
 const digest=await (await call('verify','GET',undefined,false)).json()
 assert.equal(digest.current,createHash('sha256').update(JSON.stringify(sample)).digest('hex'))
 assert.equal(digest.initial,digest.current)
 const update={...initial,plan:{...sample,name:'Updated'}}
 assert.equal((await call('schedule','PUT',update,false)).status,401)
 assert.equal((await call('schedule','PUT',update,true,{'sec-fetch-site':'cross-site'})).status,403)
 assert.equal((await call('schedule','PUT',{...update,plan:{...sample,tasks:[{}]}})).status,422)
 const results=await Promise.all([call('schedule','PUT',update),call('schedule','PUT',initial)])
 assert.deepEqual(results.map(a=>a.status).sort(),[200,409])
 assert.equal((await (await call('schedule')).json()).plan.name,'Updated')
 assert.equal((await (await call('schedule')).json()).revision,2)
 assert.deepEqual((await (await call('original')).json()).plan,sample)
})
