import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const shell=await readFile('client.html','utf8')
const worker=await readFile('worker/index.js','utf8')
const placeholder="/*CLIENT_HTML*/''"
assert(worker.includes(placeholder))
assert(!shell.includes('id="seed"') && shell.includes('startOnline()'))
new Function(shell.split('<script>')[1].split('</script>')[0])
await mkdir('dist/server',{recursive:true})
await mkdir('dist/.openai',{recursive:true})
await copyFile('.openai/hosting.json','dist/.openai/hosting.json')
await writeFile('dist/server/index.js',worker.replace(placeholder,()=>JSON.stringify(shell)))
console.log('Private planner Worker built')
