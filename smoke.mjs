// Run manually against the deployed Worker. Only synthetic data is sent.
import {model} from './worker.mjs'
import {strict as assert} from 'node:assert'
const url=new URL('/api/analyse',process.argv[2])
assert(url.hostname.endsWith('.workers.dev')&&url.protocol==='https:')
const rows=[{name:'Start',n:1000},{name:'Checkout',n:800},{name:'Paid',n:400}]
async function ask(stage,extra={}){
 const start=performance.now()
 const response=await fetch(url,{method:'POST',headers:{origin:'https://btwitsdhruuv.github.io','content-type':'application/json'},body:JSON.stringify({stage,rows,...extra}),signal:AbortSignal.timeout(30000)})
 console.log(stage,response.status,Math.round(performance.now()-start),'ms')
 assert.equal(response.status,200)
 const data=await response.json()
 assert.equal(data.model,model)
 console.log(JSON.stringify(data.result))
 return data.result
}
const analysis=await ask(0)
const ideas=await ask(1,{analysis,evidence:[{id:'F1',text:'I could not tell whether payment had succeeded.'}]})
assert([ideas.sourceA,ideas.sourceB].every(id=>['none','F1'].includes(id)))
await ask(2,{idea:ideas.first,comment:ideas.sourceA==='F1'?'I could not tell whether payment had succeeded.':undefined})
