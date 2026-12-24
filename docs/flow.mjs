export const names=['Analytics','Feedback research','Solution priorities','Product requirements','Interactive prototype','Experiment','Engineering tickets']
export const fields=[
 ['signal','investigate','unknown'],
 ['theme','source','counterpoint','researchQuestion'],
 ['hypothesisA','solutionA','sourceA','hypothesisB','solutionB','sourceB','priorityReason','validation'],
 ['userStory','requirement','edgeCase','outOfScope','successEvent'],
 ['pattern','title','message','action','pending','success','failure'],
 ['treatment','guardrails','launch','stop'],
 ['interfaceTask','interfaceAcceptance','serviceTask','serviceAcceptance','trackingTask','trackingAcceptance']
]
export const patterns=['status','retry','review']
export function options(k,evidence){
 if(k==='pattern')return patterns
 if(k.startsWith('source'))return ['none',...evidence.map(e=>e.id)]
}
export function check(i,value,evidence){
 const keys=fields[i]
 if(!value||!keys||Object.keys(value).length!==keys.length)throw Error('Schema')
 for(const k of keys){
  const s=value[k],allowed=options(k,evidence)
  const prose=typeof s==='string'?s.replace(/\bF[1-5]\b/g,id=>evidence.some(e=>e.id===id)?'':id):''
  if(typeof s!=='string'||!s.trim()||s.length>360||/[<>]|https?:|javascript:|\d\s*%/i.test(s)||(allowed?!allowed.includes(s):/\d|caused by|proves that/i.test(prose)))throw Error('Invalid '+k)
 }
 if(i===2&&(value.hypothesisA===value.hypothesisB||value.solutionA===value.solutionB))throw Error('Duplicate')
 return value
}
export function chosen(strategy,choice){
 if(!['A','B'].includes(choice))throw Error('Select an option')
 return {hypothesis:strategy['hypothesis'+choice],solution:strategy['solution'+choice],source:strategy['source'+choice]}
}
export function experiment(from,to){
 return {tracking:'Given a user assigned at “'+from+'”, when they reach “'+to+'”, record completion against the same anonymous assignment key. Count each assigned user once, including non-completers in the denominator.',
 eligibility:'Users entering “'+from+'” for the first time during enrollment.',
 assignment:'Randomly split eligible users equally by stable user ID at entry. Keep repeat visits in the same arm.',
 control:'Existing experience unchanged.',
 primaryMetric:'Per arm, unique assigned users reaching “'+to+'” within the agreed window divided by all eligible users assigned to that arm.',
 beforeLaunch:'Specify the observation window, baseline, minimum detectable effect, sample size, duration and guardrail thresholds before launch.'}
}
export function previewState(pattern,state,event){
 if(!patterns.includes(pattern))throw Error('Unknown component')
 if(event==='reset')return 'initial'
 if(state==='initial'&&event==='start')return 'pending'
 if(state==='pending'&&['success','failure'].includes(event))return event
 return state
}
export function brief(rows,metrics,evidence,history,choice,edits,design){
 return {model:'@cf/openai/gpt-oss-120b',review:'Draft only. No launches or external tickets.',rows,metrics,evidence,approved:choice?chosen(history[2],choice):null,stages:history.map((output,i)=>({name:names[i],output,reviewedText:edits[i]})),experimentRules:history[5]?design:undefined}
}
