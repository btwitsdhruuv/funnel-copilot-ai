import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {repairTiming} from './pipeline.mjs'
import {check,fields} from './docs/flow.mjs'
const outputs=fields.map(keys=>Object.fromEntries(keys.map(k=>[k,k==='pattern'?'status':k.startsWith('source')?'none':k])))
test('requirements remove unsupported durations but still reject fabricated metrics',()=>{
 const result=repairTiming(3,{...outputs[3],requirement:'Show banner within 2 seconds of confirmation',edgeCase:'If no status after 5 seconds, keep retry disabled.'})
 assert.match(check(3,result,[]).edgeCase,/PM to define/)
 assert.doesNotMatch(result.requirement,/2/)
 assert.throws(()=>check(3,repairTiming(3,{...result,requirement:'Claim 80% conversion'}),[]))
})
class Element{
 style={};children=[];hidden=false;disabled=false;textContent='';value=''
 append(n){this.children.push(n)}
 replaceChildren(){this.children=[]}
 setAttribute(){} click(){this.onclick()}
 all(){return [this,...this.children.flatMap(n=>n.all())]}
}
for(const code of [429,502,503,504])test('preserve approval and retry after '+code,async()=>{
 const elements=new Map()
 globalThis.document={createElement:()=>new Element(),getElementById:id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)}}
 globalThis.location={hostname:'localhost',port:'8799'}
 const requests=[]
 let blocked=true
 globalThis.fetch=async(url,opts)=>{
  if(!opts)return new Response(readFileSync('docs/sample.csv'))
  const {stage,choice}=JSON.parse(opts.body);requests.push([stage,choice])
  if(stage===3&&blocked)return Response.json({error:'error'},{status:code})
  return Response.json({stage,model:'@cf/openai/gpt-oss-120b',result:outputs[stage]})
 }
 await import('./docs/app.mjs?case='+code)
 const panel=elements.get('ai')
 const find=text=>panel.all().find(n=>n.textContent.startsWith(text)&&!n.hidden)
 const tick=()=>new Promise(resolve=>setImmediate(resolve))
 find('Analyse funnel').onclick();await tick()
 find('Approve A').onclick();await tick()
 const retry=find('Retry this stage')
 assert.ok(retry&&!retry.disabled)
 assert.equal(requests.length,code===502?6:4)
 assert.ok(find('Product requirements paused.'))
 blocked=false;retry.onclick()
 assert.ok(retry.hidden&&retry.disabled)
 await tick()
 assert.ok(find('7 of 7 complete'))
 assert.deepEqual(requests.slice(-4),[3,4,5,6].map(i=>[i,'A']))
})
