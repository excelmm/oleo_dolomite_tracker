// This site has one owner-private schedule. Row 0 is the original import.
// The Sites proxy gates all routes, including the write-once service import.
// Interactive plan reads and edits also require the signed-in visitor header.
const page = /*CLIENT_HTML*/'';
const encoder = new TextEncoder();
const limit = 1500000;
const base = {
  "Cache-Control":"private, no-store, max-age=0",
  "X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer",
  "X-Robots-Tag":"noindex, nofollow"
};
const json = (value,status=200) => Response.json(value,{status,headers:base});
const error = (status,message) => json({message},status);
const hash = async text => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(text))), v=>v.toString(16).padStart(2,"0")).join("");
const month = n=>n===null||(Number.isInteger(n)&&n>=1901*12&&n<2200*12);
const str = s=>typeof s==="string"&&s.trim().length>0;
function validPlan(p){
  if(!p||p.v!==1||!str(p.brand)||!str(p.name)||!Array.isArray(p.groups)||!p.groups.length||!Array.isArray(p.tasks)||p.tasks.length>4000||!Array.isArray(p.milestones))return false;
  const ids=new Set(),groups=new Set(),tasks=new Set();
  for(const a of [...p.groups,...p.tasks,...p.milestones]){
    if(!str(a?.id)||!/^[\w-]{1,80}$/.test(a.id)||ids.has(a.id)||!str(a.name))return false;
    ids.add(a.id);
  }
  for(const g of p.groups) groups.add(g.id);
  for(const t of p.tasks){
    if(!groups.has(t.g)||typeof t.owner!=="string"||!["Critical","High","Medium","Low"].includes(t.level)
       ||!["Open","In Progress","On Hold","Blocked","Complete"].includes(t.status)
       ||!month(t.s)||!month(t.e)||(t.s===null)!==(t.e===null)||t.s>t.e
       ||!Array.isArray(t.base)||t.base.length!==2||!t.base.every(month))return false;
    tasks.add(t.id);
  }
  return p.milestones.every(m=>month(m.e)&&month(m.base)&&(!m.task||tasks.has(m.task)));
}
async function handle(request,env){
  const path=new URL(request.url).pathname, method=request.method;
  if((method==="GET"||method==="HEAD")&&(path==="/"||path==="/index.html")){
    return new Response(method==="HEAD"?null:page,{headers:{...base,"Content-Type":"text/html; charset=utf-8"}});
  }
  if(path==="/favicon.ico")return new Response(null,{status:204,headers:base});
  if(!["/api/schedule","/api/verify","/api/initialize","/api/original"].includes(path))return error(404,"Not found");
  const interactive=path==="/api/schedule"||path==="/api/original";
  if(interactive&&!request.headers.get("oai-authenticated-user-id"))return error(401,"Sign in to access your schedule.");
  if(!env.DB)return error(503,"Online storage unavailable.");
  const db=env.DB;
  if(path==="/api/verify"&&method==="GET"){
    const {results}=await db.prepare("SELECT id, revision, document FROM schedules ORDER BY id").all();
    if(!results.length)return json({application:"timeline-v1",empty:true});
    if(results.length!==2)return error(503,"Incomplete setup.");
    const current=JSON.parse(results[1].document);
    return json({application:"timeline-v1",empty:false,initial:await hash(results[0].document),current:await hash(results[1].document),revision:results[1].revision,tasks:current.tasks.length,groups:current.groups.length,milestones:current.milestones.length});
  }
  if(interactive&&method==="GET"){
    const row=await db.prepare("SELECT document, revision, updated FROM schedules WHERE id=?").bind(path==="/api/original"?0:1).first();
    if(!row)return error(404,"Your online schedule has not been initialized yet.");
    return json({plan:JSON.parse(row.document),revision:row.revision,updated:row.updated});
  }
  const initialize=path==="/api/initialize"&&method==="POST";
  if(!initialize&&(path!=="/api/schedule"||method!=="PUT"))return error(405,"Unsupported method");
  if(request.headers.get("X-Planner-Request")!==(initialize?"initialize":"save")||
     !/^application\/json(?:;|$)/i.test(request.headers.get("content-type")||"")||
     ["same-site","cross-site"].includes(request.headers.get("sec-fetch-site")))return error(403,"Invalid request.");
  if(initialize&&request.headers.has("origin"))return error(403,"Use the private import tool.");
  if(Number(request.headers.get("Content-Length"))>limit+512)return error(413,"Schedule too large.");
  let input;
  try{input=await request.json()}catch{return error(400,"Invalid JSON.")}
  const plan=initialize?input:input?.plan;
  if(!validPlan(plan))return error(422,"Invalid schedule.");
  const doc=JSON.stringify(plan),now=new Date().toISOString();
  if(encoder.encode(doc).length>limit)return error(413,"Schedule too large.");
  if(initialize){
    const insert=await db.prepare("INSERT OR IGNORE INTO schedules (id,revision,document,updated) VALUES (0,1,?1,?2),(1,1,?1,?2)").bind(doc,now).run();
    return insert.meta.changes===2?json({revision:1,updated:now},201):error(409,"Already initialized.");
  }
  if(!Number.isSafeInteger(input.revision)||input.revision<1)return error(400,"Missing revision.");
  const result=await db.prepare("UPDATE schedules SET revision=revision+1,document=?,updated=? WHERE id=1 AND revision=?").bind(doc,now,input.revision).run();
  if(result.meta.changes!==1)return error(409,"Another session changed this schedule.");
  return json({revision:input.revision+1,updated:now});
}
export default {
  async fetch(request,env){
    try{return await handle(request,env)}
    catch{return error(503,"Online storage unavailable. Please try again.")}
  }
};
