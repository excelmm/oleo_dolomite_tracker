import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
export function testDB(){
  const db=new DatabaseSync(':memory:')
  for (const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
    db.exec(readFileSync('drizzle/'+file,'utf8'))
  }
  return {prepare(sql){
    const stmt=db.prepare(sql)
    let values=[]
    return {
      bind(...args){values=args;return this},
      async first(){return stmt.get(...values)},
      async all(){return {results:stmt.all(...values)}},
      async run(){return {meta:stmt.run(...values)}}
    }
  }}
}
export const sample={v:1,name:'Schedule',brand:'Test project',version:'v3',source:'Test',
  groups:[{id:'g1',name:'Planning'}],
  tasks:[{id:'t1',g:'g1',name:'Test first task',owner:'Team',status:'Open',level:'High',s:24324,e:24327,base:[24324,24327]}],
  milestones:[{id:'m1',name:'Approval',task:'t1',e:24327,base:24327}],close:'m1'}
