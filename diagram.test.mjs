import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
test('reduced motion starts static, supports manual replay and pause without network access',()=>{
 let tick=null,active=-1
 const element={setAttribute(){},append(){},replaceChildren(){},getBoundingClientRect:()=>({left:0,top:0,width:50,height:50}),classList:{toggle(){}},querySelector:()=>element}
 const nodes=Array.from({length:10},(_,i)=>({...element,classList:{toggle(k,on){if(on)active=i}}}))
 const route={...element,querySelectorAll:()=>nodes}
 const motion={...element},replay={}
 const guide={...element,querySelector:k=>({'.route':route,'#motion':motion,'#replay':replay})[k]}
 runInNewContext(readFileSync('docs/diagram.mjs','utf8'),{
  document:{querySelector:()=>guide,createElementNS:()=>({...element,querySelectorAll:()=>[]})},
  matchMedia:()=>({matches:true,addEventListener(){}}),ResizeObserver:class{observe(){}},
  setInterval(fn){tick=fn;return 1},clearInterval(){tick=null}
 })
 assert.equal(tick,null);assert.equal(active,-1)
 replay.onclick();assert.equal(active,0);tick();assert.equal(active,1)
 motion.onclick();assert.equal(tick,null)
})
