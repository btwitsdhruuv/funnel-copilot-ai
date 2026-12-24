import {check,names} from './docs/flow.mjs'
import assert from 'node:assert/strict'
const url=new URL('/api/analyse',process.argv[2])
assert(['https://funnel-copilot-ai.unnel--opilot.workers.dev','http://127.0.0.1:8799'].includes(url.origin))
const rows=[{name:'Started journey',n:1000},{name:'Reached checkout',n:800},{name:'Completed payment',n:400}]
const evidence=[{id:'F1',text:'I could not tell if my payment went through. I was afraid of being charged twice.'},{id:'F2',text:'Payment failed and I could not find a way to retry.'}]
const history=[]
let retries=0
while(history.length<7){
 const stage=history.length
 const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json',origin:'https://btwitsdhruuv.github.io'},body:JSON.stringify({stage,version:2,rows,evidence,history,choice:stage>=3?'B':undefined}),signal:AbortSignal.timeout(30000)})
 console.log(names[stage],response.status)
 if(response.status===502&&retries++<2)continue
 assert.equal(response.status,200)
 const data=await response.json()
 assert.equal(data.model,'@cf/openai/gpt-oss-120b')
 assert.equal(data.stage,stage)
 history.push(check(stage,data.result,evidence))
}
console.log(history[2].sourceB,history[2].hypothesisB,history[4].title,history[5].guardrails,history[6].trackingAcceptance)
