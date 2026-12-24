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
 setupAI(++revision,m,rows)
 el('error').textContent='';el('source').textContent=label
 const cards=el('cards'),chart=el('chart')
 cards.replaceChildren();chart.replaceChildren()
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
 el('note').textContent='Counts show where users left. They cannot explain why.'+(rows.some(r=>!r.n)?' N/A means the starting count for that calculation was zero.':'')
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


async function setupAI(id,m,rows){
 const panel=el('ai'),status=el('status')
 panel.replaceChildren();panel.hidden=true
 const endpoint=location.hostname.endsWith('.workers.dev')?'/api/analyse':location.origin==='https://btwitsdhruuv.github.io'?'https://funnel-copilot-ai.unnel--opilot.workers.dev/api/analyse':''
 status.textContent='AI unavailable · Local mode. You can still analyse CSVs in this browser.'
 if(!m.relative.length){status.textContent='No observed loss to investigate.';return}
 if(!endpoint)return
 panel.hidden=false
 status.textContent='Review all suggestions before using them.'
 add(panel,'p','Cloudflare Workers AI · Llama 3.3 70B Instruct FP8 Fast. Analyse sends stage counts, labels and optional feedback to Cloudflare. Use synthetic data only.')
 const feedback=add(panel,'textarea','')
 feedback.placeholder='Optional anonymised feedback, one comment per line (up to five)'
 feedback.setAttribute('aria-label','Anonymised feedback');feedback.maxLength=600
 const start=add(panel,'button','Analyse funnel','primary')
 const output=add(panel,'div','')
 async function ask(stage,data={}){
  status.textContent=['1/3 Analysing the funnel…','2/3 Drafting hypotheses…','3/3 Planning the experiment…'][stage]
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({stage,rows,...data}),signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Error()
  const body=await response.json()
  if(body.model!=='@cf/meta/llama-3.3-70b-instruct-fp8-fast'||!body.result)throw Error()
  return body.result
 }
 function fail(){if(id===revision){status.textContent='AI unavailable or response failed validation. Metrics are unchanged. Try again.';start.disabled=false;feedback.disabled=false}}
 start.onclick=async()=>{
  start.disabled=true;feedback.disabled=true;output.replaceChildren()
  const comments=feedback.value.split('\n').map(x=>x.trim()).filter(Boolean)
  if(comments.length>5){fail();status.textContent='Limit feedback to five lines.';return}
  const focus=m.relative[0], evidence=comments.map((text,i)=>({id:'F'+(i+1),text}))
  try{
   const analysis=await ask(0)
   if(id!==revision)return
   add(output,'h3','Analysis · '+focus.path);add(output,'p',analysis.investigate+' · Unknown: '+analysis.unknown)
   const ideas=await ask(1,{analysis,evidence})
   if(id!==revision)return
   const options=[[ideas.first,ideas.checkA,ideas.sourceA],[ideas.second,ideas.checkB,ideas.sourceB]]
   if(options.some(([,,s])=>s!=='none'&&!evidence.some(e=>e.id===s)))throw Error()
   status.textContent='2/3 · Select a hypothesis to plan a test. Confidence is low until validated.'
   const plan=add(output,'div','')
   for(const [i,[idea,check,source]] of options.entries()){
    const box=document.createElement('div');output.insertBefore(box,plan)
    add(box,'h3',i?'Alternative hypothesis':'Suggested hypothesis')
    add(box,'p',idea+' · Validation: '+check)
    add(box,'p',source==='none'?'No direct feedback evidence':source+' · '+evidence.find(e=>e.id===source).text)
    const choose=add(box,'button','Plan this test')
    choose.onclick=async()=>{
     output.querySelectorAll('button').forEach(b=>b.disabled=true)
     try{
      const draft=await ask(2,{idea,comment:evidence.find(e=>e.id===source)?.text})
      if(id!==revision)return
      status.textContent='3/3 · Review and edit the draft. No experiment has been launched.'
      const edit=add(plan,'textarea','');edit.rows=12;edit.setAttribute('aria-label','Experiment draft')
      edit.value=['Hypothesis: '+idea,'Evidence: '+source,...Object.entries(draft).map(([k,v])=>k+': '+v),'Randomly assign eligible users equally to control and treatment.','Primary metric per arm: users completing '+focus.path+' within the agreed window divided by all eligible users assigned to that arm.','Before launch, set the window, guardrail thresholds, sample size and duration using traffic and minimum detectable effect.'].join('\n\n')
      add(plan,'button','Export text').onclick=()=>{const a=document.createElement('a');a.download='experiment.txt';a.href=URL.createObjectURL(new Blob([edit.value],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
      start.disabled=false;feedback.disabled=false
     }catch{fail()}
    }
   }
  }catch{fail()}
 }
}
