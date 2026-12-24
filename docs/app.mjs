import {featurePDF,ticketCSV,tickets} from './exports.mjs?v=imports1'
import {parse,analyze} from './metrics.mjs'
const el=id=>document.getElementById(id)
const pct=x=>x==null?'N/A':(100*x).toLocaleString('en-US',{maximumFractionDigits:2})+'%'
const num=x=>x.toLocaleString('en-US')
function add(parent,tag,value,cls=''){
 const node=document.createElement(tag);node.textContent=value;node.className=cls;parent.append(node);return node
}
let revision=0
function render(csv,label){
 const rows=parse(csv), m=analyze(rows)
 setupAI(++revision,m,rows,label.startsWith("Sample ·"))
 el('error').textContent='';el('source').textContent=label
 const cards=el('cards'),chart=el('chart')
 cards.replaceChildren();chart.replaceChildren();chart.scrollTop=0
 function card(title,value,detail){
  const a=add(cards,'article','');add(a,'small',title);add(a,'strong',value);add(a,'p',detail)
 }
 card('Overall completion',pct(m.overall),num(rows.at(-1).n)+' of '+num(rows[0].n)+' users')
 const paths=list=>list.map(s=>s.path).join(' · ')||'No users lost'
 card('Highest drop-off',pct(m.relative[0]?.drop??(rows[0].n?0:null)),paths(m.relative))
 card('Most users lost',num(m.absolute[0]?.lost??0),paths(m.absolute))
 rows.forEach(({name,n},i)=>{
  const row=add(chart,'div','','row stage'),s=m.steps[i-1]
  add(row,'b',name+' · '+num(n))
  add(row,'small',s?pct(s.conversion)+' converted  ·  '+pct(s.drop)+' dropped  ·  '+num(s.lost)+' lost':'Starting group')
  add(add(chart,'div','','track'),'div','','bar').style.width=(rows[0].n?n/rows[0].n*100:0)+'%'
 })
 el('note').textContent=(rows.length>5?rows.length+' stages · Scroll within the chart to see all stages. ':'')+'Counts show where users left. They cannot explain why.'+(rows.some(r=>!r.n)?' N/A means the starting count for that calculation was zero.':'')
}
const demo=await (await fetch('sample.csv')).text()
el('sample').onclick=()=>render(demo,'Sample · Checkout journey')
el('upload').onclick=()=>el('file').click()
el('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value=''
 try{if(f.size>16384)throw Error('Maximum file size is 16 KB.');render(await f.text(),f.name)}
 catch(err){el('error').textContent=err.message+' Still showing the previous funnel.'}
}
el('sample').click()


import {names,check,chosen,experiment,previewState,brief} from './flow.mjs?v=recovery'
const labelFor=k=>k.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase())
function button(parent,text,fn,primary=false){
 const b=add(parent,'button',text,primary?'primary':'');b.onclick=fn;return b
}
function preview(parent,spec){
 const box=add(parent,'div','','mock')
 let state='initial'
 function draw(event){
  state=previewState(spec.pattern,state,event)
  box.replaceChildren()
  const instruction={review:'Review the details before continuing.',retry:'Retry only after confirmed failure.',status:'Check the outcome before trying again.'}
  add(box,'small','Simulation · '+spec.pattern+' · '+state)
  add(box,'h3',({initial:spec.title,pending:'In progress',success:'Success',failure:'Action failed'})[state])
  if(state==='initial')add(box,'small',instruction[spec.pattern])
  add(box,'p',state==='initial'?spec.message:spec[state])
  if(state==='initial')button(box,spec.action,()=>draw('start'),true)
  if(state==='pending'){
   button(box,'Simulate success',()=>draw('success'))
   button(box,'Simulate failure',()=>draw('failure'))
  }
  if(state!=='initial')button(box,'Reset preview',()=>draw('reset'))
 }
 draw('reset')
}
function setupAI(id,m,rows,sample){
 const panel=el('ai'),status=el('status')
 panel.replaceChildren();panel.hidden=true
 const endpoint=location.hostname==='btwitsdhruuv.github.io'?'https://funnel-copilot-ai.unnel--opilot.workers.dev/api/analyse':'/api/analyse'
 if(!m.relative.length){status.textContent='No observed loss to investigate.';return}
 if(location.port==='4173'){status.textContent='AI unavailable in static local mode.';return}
 panel.hidden=false
 const focus=m.relative[0],index=m.steps.indexOf(focus)
 const design=experiment(rows[index].name,rows[index+1].name)
 status.textContent='Seven sequential stages · One model · OpenAI GPT-OSS 120B on Cloudflare Workers AI'
 add(panel,'div','Highest drop-off · '+focus.path+' · '+pct(focus.drop)+' dropped · '+num(focus.lost)+' lost','focus')
 add(panel,'p','Optional feedback · Up to five synthetic comments. Cloudflare processes inputs when you start. No tickets or tests are launched.')
 const input=add(panel,'textarea','')
 input.setAttribute('aria-label','Anonymised feedback');input.rows=3;input.maxLength=600
 if(sample)add(panel,'small','Synthetic example · F1 and F2 follow the line order.')
 if(sample)input.value='I could not tell if my payment went through. I was afraid of being charged twice.\nPayment failed and I could not find a way to retry.'
 const controls=add(panel,'div','','controls')
 const start=button(controls,'Analyse funnel',begin,true)
 const reset=button(controls,'Start over',()=>setupAI(++revision,m,rows,sample))
 const progress=add(panel,'p','','progress');progress.setAttribute('role','status')
 const retry=button(panel,'Retry this stage',()=>{if(failed&&!running)run(true)},true)
 retry.hidden=true
 const resume=add(panel,'details','')
 add(resume,'summary','Resume an exported brief')
 const paste=add(resume,'textarea','');paste.setAttribute('aria-label','Exported brief JSON')
 paste.placeholder='Paste a partial JSON export for this funnel'
 button(resume,'Restore completed stages',()=>{
  try{
   const doc=JSON.parse(paste.value)
   if(JSON.stringify(doc.rows)!==JSON.stringify(rows)||!Array.isArray(doc.evidence)||doc.evidence.length>5||doc.evidence.some((e,j)=>e.id!=='F'+(j+1)||typeof e.text!=='string'||!e.text.trim())||doc.evidence.map(e=>e.text).join('').length>600||!Array.isArray(doc.stages)||!doc.stages.length||doc.stages.length>7)throw Error()
   const prior=doc.stages.map(({output},i)=>check(i,output,doc.evidence))
   const selection=prior.length>=3&&doc.approved?['A','B'].find(k=>['hypothesis','solution','source'].every(field=>chosen(prior[2],k)[field]===doc.approved[field])):undefined
   if((prior.length>3||doc.approved)&&!selection)throw Error()
   history.push(...prior);choice=selection;evidence=doc.evidence
   doc.stages.forEach((s,i)=>{if(typeof s.reviewedText==='string')edits[i]=s.reviewedText})
   input.value=evidence.map(e=>e.text).join('\n');input.disabled=true
   start.hidden=true;resume.hidden=true;paste.value=''
   failed=history.length<7&&(history.length!==3||!!choice)
   progress.textContent=history.length+' stages restored. '+(failed?'Continue at '+names[history.length]+'.':choice?'Review your brief.':'Select a hypothesis.')
   show(history.length-1)
  }catch{progress.textContent='Use a valid JSON brief exported for this exact funnel.'}
 })
 const nav=add(panel,'div','','rail')
 const view=add(panel,'div','','artifact')
 const footer=add(panel,'div','','controls exports')
 const history=[],edits={},tabs=[]
 let choice,evidence=[],running=false,failed=false,active=0,retries=0
 const snapshot=()=>brief(rows,m,evidence,history,choice,edits,design)
 const notice=add(panel,'small','','export-note')
 notice.setAttribute('role','status')
 function save(data,type,file){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type}))
  a.download=file
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 const pdf=button(footer,'Download brief · PDF',async()=>{
  pdf.disabled=true
  notice.textContent='Preparing PDF…'
  try{
   save(await featurePDF(snapshot()),'application/pdf','feature-brief.pdf')
   notice.textContent='PDF prepared from completed stages.'
  }catch{notice.textContent='Could not build the PDF. Save recovery JSON before trying again.'}
  finally{pdf.disabled=false}
 },true)
 const imports=add(panel,'details','','import-help')
 add(imports,'summary','How to import tickets')
 add(imports,'p','Review default Medium priorities. Acceptance criteria are in Description. These files follow the documented formats. External imports have not been verified.')
 const csv=['Jira','Linear'].map(name=>{
  const jira=name==='Jira',platform=name.toLowerCase()
  const tip=add(imports,'p',jira?'Jira · Map Summary, Description and Priority in the CSV importer. Check your project’s required fields. ':'Linear · A workspace admin runs the CLI importer, selects Linear CSV and chooses the destination team. ')
  const link=add(tip,'a',name+' guide')
  link.href=jira?'https://support.atlassian.com/jira-software-cloud/docs/create-issues-using-the-csv-importer/':'https://linear.app/docs/cli-importer'
  link.target='_blank';link.rel='noopener noreferrer'
  return button(footer,name+' CSV',()=>{
   try{
    save(ticketCSV(snapshot(),platform),'text/csv;charset=utf-8',platform+'-tickets.csv')
    notice.textContent=name+' CSV prepared. Review Medium priorities before importing. No tickets were posted.'
   }catch(err){notice.textContent=err.message}
  })
 })
 const download=button(footer,'Save recovery JSON',()=>{
  save(JSON.stringify(snapshot(),null,2),'application/json','feature-brief.json')
  notice.textContent='Use Resume an exported brief to restore this JSON with the same funnel.'
 })
 names.forEach((name,i)=>tabs.push(button(nav,'',()=>show(i))))
 panel.append(nav,footer,notice,imports,view)
 function update(){
  tabs.forEach((tab,i)=>{
   const next=i===history.length
   const state=i<history.length?'Done':next&&running?'Running':next&&failed?'Paused':next&&i===3&&!choice?'Awaiting choice':'Waiting'
   tab.replaceChildren();add(tab,'small',(i+1)+' · '+state);add(tab,'span',names[i])
   tab.disabled=i>=history.length
   tab.setAttribute('aria-pressed',String(active===i&&!tab.disabled))
  })
  retry.hidden=!failed||running
  retry.disabled=running||!failed
  retry.textContent='Retry this stage · '+(names[history.length]||'')
  reset.hidden=!history.length&&!failed&&!running
  pdf.hidden=download.hidden=!history.length
  for(const control of [...csv,imports])control.hidden=history.length!==7
  pdf.textContent=history.length===7?'Download feature brief · PDF':'Download partial brief · PDF'
 }
 function show(i){
  active=i;update();view.replaceChildren()
  const r=history[i]
  if(!r)return
  add(view,'small',i===0?'Input · Verified funnel counts':i===3?'Input · Approved option '+choice+' and cited feedback':'Input · '+names[i-1])
  const heading=add(view,'h3',names[i])
  function line(title,text,target=view){add(target,'b',title);add(target,'p',text)}
  function cite(key,target){
   const e=evidence.find(e=>e.id===key)
   add(target,'small',e?e.id+' · '+e.text:'No direct feedback evidence')
  }
  if(i===2){
   line('Why A ranks first',r.priorityReason)
   const grid=add(view,'div','','choices')
   for(const letter of ['A','B']){
    const card=add(grid,'div','','option')
    const item=chosen(r,letter)
    line('Hypothesis '+letter,item.hypothesis,card);cite(item.source,card)
    line('Proposed change',item.solution,card)
    if(!choice)button(card,'Approve '+letter+' and continue',()=>{if(choice)return;choice=letter;show(2);run()},letter==='A')
    else if(choice===letter)add(card,'b','✓ Approved')
   }
   line('Validation before launch',r.validation)
  }else if(i===4){
   add(view,'p','Try the interaction and simulate either outcome. This preview cannot process payments.')
   preview(view,r)
  }else{
   if(i===3)line('Approved change',chosen(history[2],choice).solution)
   let renderTickets
   if(i===6){
    const grid=add(view,'div','','tickets')
    renderTickets=()=>{
     grid.replaceChildren()
     let rows
     try{rows=tickets(snapshot())}catch(e){add(grid,'p',e.message);return}
     heading.textContent=names[i]+' · '+rows.length+' generated'
     for(const [summary,description,criteria,priority] of rows){
      const card=add(grid,'article','','ticket')
      add(card,'h4',summary.split(' • ')[0])
      add(card,'small','Priority · '+priority+' (default, review)')
      line('Description',description,card)
      line('Acceptance criteria',criteria,card)
     }
    }
    renderTickets()
   }
   let plan=view
   if(i===5){
    const map=add(view,'div','','split')
    line('Eligible cohort',design.eligibility,map)
    add(map,'b','↓ Random assignment')
    add(map,'p',design.assignment)
    const arms=add(map,'div','','arms')
    line('A · Control',design.control,add(arms,'div',''))
    line('B · Treatment',r.treatment,add(arms,'div',''))
    line('↓ Shared primary metric',design.primaryMetric,map)
    const rules=add(map,'div','','rules')
    line('Guardrails',r.guardrails,add(rules,'div',''))
    const decision=add(rules,'div','')
    line('Launch and stop rules',r.launch,decision)
    add(decision,'p',r.stop)
    plan=add(view,'details','')
    add(plan,'summary','Full experiment plan')
    for(const [k,v] of Object.entries(design))line(labelFor(k),v,plan)
   }
   if(i!==6)for(const [k,v] of Object.entries(r)){
    if(k==='source')cite(v,view)
    else line(labelFor(k),v,plan)
   }
   if(i>=3){
    const details=add(view,'details','');add(details,'summary','Edit draft for export')
    const edit=add(details,'textarea','');edit.rows=10;edit.setAttribute('aria-label','Edit '+names[i])
    edit.value=edits[i]??Object.entries({...i===5?design:{},...r}).map(([k,v])=>labelFor(k)+': '+v).join('\n\n')
    edit.oninput=()=>{edits[i]=edit.value;renderTickets?.()}
    add(details,'small','Edits are exported alongside the original. They do not rerun other stages.')
   }
  }
 }
 function begin(){
  const comments=input.value.split('\n').map(s=>s.trim()).filter(Boolean)
  if(comments.length>5){progress.textContent='Use up to five feedback lines.';return}
  evidence=comments.map((text,i)=>({id:'F'+(i+1),text}))
  input.disabled=true;start.hidden=true;resume.hidden=true;run()
 }
 async function run(manual=false){
  if(running||id!==revision)return
  running=true;failed=false;start.hidden=true;update()
  try{
   while(history.length<7&&id===revision){
    const stage=history.length
    if(stage===3&&!choice)break
    progress.textContent=(stage+1)+' of 7 · Working on '+names[stage].toLowerCase()+'…'+(retries?' · Retries used '+retries+'/2':'')
    update()
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:2,stage,rows,evidence,history,choice}),signal:AbortSignal.timeout(30000)})
    if(id!==revision)return
    if(!manual&&response.status===502&&retries<2){retries++;continue}
    if(!response.ok){
     const reason=await response.json().catch(()=>({}))
     throw Error(reason.error==='provider_limit'?'provider_limit':String(response.status))
    }
    const body=await response.json()
    if(id!==revision)return
    if(body.model!=='@cf/openai/gpt-oss-120b'||body.stage!==stage)throw Error()
    history.push(check(stage,body.result,evidence))
    if(stage<=2||stage===4||active===stage-1&&stage!==5)show(stage)
   }
   progress.textContent=history.length===3?'Choose a hypothesis below to draft the feature. Confidence is limited by the evidence.':'7 of 7 complete · Select any stage to review its output. No external changes made.'
  }catch(err){
   failed=true
   const reason={'400':'The saved inputs could not be validated. Check the brief before retrying.','429':'Request limit reached. Wait a minute and retry.','502':'The AI draft failed validation. Retry for a new draft.','503':'The AI service is temporarily unavailable. Try again later.',provider_limit:'The AI provider has reached a usage limit. Retry after it resets.','504':'The AI request timed out. Retry this stage.'}
   const message=reason[err.message]||(err.name==='TimeoutError'?reason['504']:err instanceof TypeError?'Connection failed. Check your connection and retry.':'The response could not be validated. Retry this stage.')
   progress.textContent=names[history.length]+' paused. '+message+' Completed work is preserved.'
  }finally{running=false;update()}
 }
 update()
}
