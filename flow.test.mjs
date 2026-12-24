import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fields,check,chosen,previewState,experiment} from './docs/flow.mjs'
import worker from './worker.mjs'
const rows=[{name:'Checkout',n:50},{name:'Paid',n:20}]
const evidence=[{id:'F1',text:'No retry button'}]
const outputs=fields.map(keys=>Object.fromEntries(keys.map(k=>[k,k==='pattern'?'retry':k.startsWith('source')?'F1':k])))
async function run(stage,extra={},ai=async()=>({response:outputs[stage]})){
 const body=JSON.stringify({version:2,rows,evidence,stage,choice:'B',history:outputs.slice(0,stage),...extra})
 const req=new Request('https://test.workers.dev/api/analyse',{method:'POST',headers:{Origin:'https://btwitsdhruuv.github.io','content-type':'application/json','content-length':Buffer.byteLength(body)},body})
 return worker.fetch(req,{LIMIT:{limit:async()=>({success:true})},AI:{run:ai}})
}
test('seven calls preserve selected branch and verified counts',async()=>{
 for(let i=0;i<7;i++){
  let data
  const res=await run(i,{},async(_,input)=>{data=JSON.parse(input.messages[1].content);return {response:outputs[i]}})
  assert.equal(res.status,200);assert.equal(data.verified.lost,30)
  if(i&&i!==3)assert.deepEqual(data.previous.output,outputs[i-1])
  if(i>=3){assert.deepEqual(data.approved,chosen(outputs[2],'B'));assert.equal(data.comment,evidence[0].text)}
  if(i===6){assert.deepEqual(data.prototype,outputs[4]);assert.deepEqual(data.requirements,outputs[3])}
 }
})
for(const [name,i,override] of [['approval missing',3,{choice:null}],['skip',4,{history:[]}],['forged source',3,{evidence:[]}],['invalid ID',1,{evidence:[{id:'xx',text:'x'}]}]])test(name,async()=>assert.equal((await run(i,override)).status,400))
for(const bad of [{pattern:'script'},{action:'<script>'},{title:'javascript:alert()'},{url:'example'},{message:'100% improved'}])test(JSON.stringify(bad),()=>assert.throws(()=>check(4,{...outputs[4],...bad},evidence)))
test('preview requires explicit start, supports both outcomes and reset',()=>{
 for(const outcome of ['success','failure']){
  assert.equal(previewState('retry','initial',outcome),'initial')
  assert.equal(previewState('retry',previewState('retry','initial','start'),outcome),outcome)
  assert.equal(previewState('retry',outcome,'reset'),'initial')
 }
})
test('invalid evidence in model reply',async()=>assert.equal((await run(1,{},async()=>({response:{...outputs[1],source:'F9'}}))).status,502))
test('quota on final call',async()=>assert.equal((await run(6,{},async()=>{throw Error()})).status,503))
test('primary metric covers all assigned users',()=>assert.match(experiment('Checkout','Paid').primaryMetric,/Paid.*all eligible users assigned/))
import {brief} from './docs/flow.mjs'
test('JSON preserves the selected evidence, edits and measurement contract',()=>{
 const result=JSON.parse(JSON.stringify(brief(rows,{},evidence,outputs,'B',{3:'human revision'},experiment('Checkout','Paid'))))
 assert.equal(result.approved.solution,'solutionB')
 assert.equal(result.stages.length,7)
 assert.equal(result.stages[3].reviewedText,'human revision')
 assert.match(result.experimentRules.tracking,/Paid.*same anonymous assignment key/)
})
test('partial export before approval',()=>assert.equal(brief(rows,{},[],outputs.slice(0,2),undefined,{},{}).approved,null))
