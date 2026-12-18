// Local test environment only. Use synthetic records and an in-memory database.
import {createServer} from 'node:http'
import worker from '../dist/server/index.js'
import {testDB,sample} from './database.mjs'
const env={DB:testDB()}
const res=await worker.fetch(new Request('http://localhost/api/initialize',{method:'POST',headers:{'content-type':'application/json','x-planner-request':'initialize'},body:JSON.stringify(sample)}),env)
if(res.status!==201)throw Error('Unable to seed test database')
const server=createServer(async(req,reply)=>{
 const chunks=[]
 for await (const c of req)chunks.push(c)
 const body=chunks.length?Buffer.concat(chunks):undefined
 const answer=await worker.fetch(new Request('http://127.0.0.1'+req.url,{method:req.method,headers:{...req.headers,'oai-authenticated-user-id':'local-test'},body}),env)
 reply.writeHead(answer.status,Object.fromEntries(answer.headers.entries()))
 reply.end(Buffer.from(await answer.arrayBuffer()))
})
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
process.stdin.resume()
process.stdin.on('end',()=>{server.closeAllConnections();server.close()})
