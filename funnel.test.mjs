import test from 'node:test'
import assert from 'node:assert/strict'
import {parse,analyze} from './docs/metrics.mjs'
const run=counts=>analyze(parse('stage,users\n'+counts.map((x,i)=>'Stage '+i+','+x).join('\n')))
for(const [label,input,overall,rate,loss] of [
 ['checkout',[1000,800,400],.4,.5,400],['split',[10000,6000,3000],.3,.5,4000],
 ['flat',[10,10],1,0,0],['empty',[0,0],null,0,0],['empty tail',[10,0,0],0,1,10],
 ['single user',[1,0],0,1,1],['first loss',[100,50,45],.45,.5,50],
 ['late loss',[100,100,90],.9,.1,10],['equal rate',[100,50,25],.25,.5,50],
 ['equal loss',[100,80,60],.6,.25,20]
])test(label,()=>{
 const m=run(input)
 assert.equal(m.overall,overall);assert.equal(m.relative[0]?.drop??0,rate);assert.equal(m.absolute[0]?.lost??0,loss)
 if(label==='empty tail')assert.equal(m.steps[1].conversion,null)
 if(label==='equal rate')assert.equal(m.relative.length,2)
 if(label==='equal loss')assert.equal(m.absolute.length,2)
 if(label==='split')assert.notEqual(m.relative[0],m.absolute[0])
})
for(const value of ['-1','1.5','NaN','', '101','1e1','2,3','"5','Infinity','+1'])test('reject '+value,()=>assert.throws(()=>run([100,value])))
test('quoted stage',()=>assert.equal(parse('stage,users\n"Start, here",2\nEnd,1')[0].name,'Start, here'))
