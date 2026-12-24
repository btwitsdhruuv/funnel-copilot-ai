const label=k=>k.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase())
const percent=n=>n==null?'N/A':(n*100).toLocaleString('en-US',{maximumFractionDigits:2})+'%'
const types=['interface','service','tracking']
export function tickets(doc){
 const stage=doc.stages[6]
 if(!stage)throw Error('Complete Engineering tickets to export the CSV.')
 let values=stage.output
 if(stage.reviewedText!==undefined){
  const keys=types.flatMap(t=>[t+'Task',t+'Acceptance'])
  const matches=[...stage.reviewedText.matchAll(/^(Interface|Service|Tracking) (Task|Acceptance):[ \t]*/gm)]
  if(matches.length!==6||matches[0].index!==0)throw Error('Keep all six original ticket field labels when editing for CSV.')
  values={}
  matches.forEach((m,i)=>{
   const k=keys.find(k=>label(k)===m[0].split(':')[0])
   values[k]=stage.reviewedText.slice(m.index+m[0].length,matches[i+1]?.index).trim()
  })
  if(keys.some(k=>!values[k]))throw Error('Each ticket needs a task and acceptance criteria.')
 }
 return types.map((t,i)=>{
  const task=values[t+'Task']
  const summary='Ticket 0'+(i+1)+' · '+label(t)+' • '+task.replace(/\s+/g,' ')
  return [summary.length>220?summary.slice(0,217)+'...':summary,task+'\n\nApproved change: '+doc.approved.solution,values[t+'Acceptance']+(t==='tracking'?'\n'+doc.experimentRules.tracking:''),'Medium']
 })
}
export function csvCell(s){
 let value=String(s).replace(/\0/g,'').replace(/\r\n?|\n/g,'\r\n')
 if(/^[\s\p{Cf}\p{Cc}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(value))value="'"+value
 return '"'+value.replaceAll('"','""')+'"'
}
export function ticketCSV(doc,platform='general'){
 if(platform==='jira'||platform==='linear'){
  const linear=platform==='linear'
  const header=linear?['Title','Description','Priority','Status','Assignee','Created','Completed','Labels','Estimate']:['Summary','Description','Priority']
  const rows=tickets(doc).map(([title,description,criteria,priority])=>[
   title,description+'\n\nAcceptance criteria:\n'+criteria,priority,...(linear?Array(6).fill(''):[])
  ])
  return [header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n'
 }
 return '\ufeff'+[['Summary','Description','Acceptance Criteria','Priority'],...tickets(doc)].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n'
}
export async function featurePDF(doc){
 const {PDFDocument,StandardFonts,rgb}=await import('./vendor/pdf.mjs')
 const pdf=await PDFDocument.create()
 pdf.setTitle('Feature brief | Funnel Copilot AI')
 const regular=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 const ink=rgb(.07,.13,.19),green=rgb(.02,.39,.21),muted=rgb(.29,.36,.41),pale=rgb(.91,.97,.93)
 const clean=s=>String(s).replace(/[‐‑‒–—−]/g,'-').replace(/→/g,' to ').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim()
 let page,y,title
 const draw=(text,x,top,size=11,font=regular,color=ink)=>page.drawText(text,{x,y:842-top,size,font,color})
 function sheet(name){
  title=name;page=pdf.addPage([595,842])
  page.drawRectangle({x:0,y:835,width:595,height:7,color:green})
  for(const [i,w] of [16,10,4].entries())page.drawRectangle({x:50-w/2,y:810-i*5,width:w,height:3,color:green})
  draw('FUNNEL COPILOT AI    /    FEATURE BRIEF',65,40,10,bold,green)
  page.drawRectangle({x:445,y:796,width:108,height:20,color:pale})
  draw('DRAFT FOR REVIEW',455,40,9,bold,green)
  draw(name,42,82,25,bold);y=111
 }
 function room(space){if(y+space>780)sheet(title)}
 function heading(text){
  room(81)
  page.drawRectangle({x:42,y:832-y,width:3,height:15,color:green})
  draw(text,52,y+7,14,bold,ink);y+=28
 }
 async function field(name,value){
  if(!value)return
  const text=clean(value)
  let canvas,ctx
  try{regular.encodeText(text)}catch{
   canvas=document.createElement('canvas');canvas.width=1536;canvas.height=51
   ctx=canvas.getContext('2d');ctx.font='33px system-ui'
  }
  const width=s=>ctx?ctx.measureText(s).width/3:regular.widthOfTextAtSize(s,11)
  const lines=[]
  let line=''
  for(const word of text.split(' ')){
   if(line&&width(line+' '+word)>510){lines.push(line);line=''}
   if(width(word)>510){
    for(const c of word){if(width(line+c)>510){lines.push(line);line=''}line+=c}
   }else line+=(line?' ':'')+word
  }
  if(line)lines.push(line)
  room(21+Math.min(lines.length,5)*15)
  if(name){draw(name,42,y,10,bold,green);y+=15}
  for(const l of lines){
   room(16)
   if(ctx){
    ctx.clearRect(0,0,1536,51);ctx.fillStyle='#122130';ctx.fillText(l,0,37)
    const img=await pdf.embedPng(canvas.toDataURL())
    page.drawImage(img,{x:42,y:842-y-4,width:512,height:17})
   }else draw(l,42,y)
   y+=15
  }
  y+=5
 }
 async function block(i,extra={}){
  const s=doc.stages[i]
  if(!s)return
  if(s.reviewedText?.trim()){
   for(const para of s.reviewedText.split(/\n\s*\n/))await field('Reviewed draft',para)
  }else for(const [k,v] of Object.entries({...extra,...s.output}))await field(label(k),v)
 }
 const m=doc.metrics,f=m.relative[0]
 sheet('Funnel diagnosis')
 const base=doc.rows[0].n
 const stats=[['Overall completion',percent(m.overall)],['Highest drop-off',percent(base?f?.drop??0:null)],['Lost at that step',String(f?.lost??0)]]
 stats.forEach(([k,v],i)=>{
  const x=42+i*173
  page.drawRectangle({x,y:681,width:165,height:61,color:i?pale:green})
  draw(k,x+12,120,10,bold,i?green:rgb(1,1,1))
  draw(v,x+12,148,Math.min(21,140/bold.widthOfTextAtSize(v,1)),bold,i?ink:rgb(1,1,1))
 })
 y=185
 await field('Focus transition',f?.path)
 heading('Funnel  /  Share of starting users')
 for(const [i,r] of doc.rows.entries()){
  const share=base?r.n/base:null
  if(y+55>780){sheet('Funnel diagnosis');heading('Funnel  /  Continued')}
  await field('',(i+1)+'.  '+r.name+'   /   '+r.n.toLocaleString('en-US')+' users   /   '+percent(share))
  page.drawRectangle({x:42,y:842-y+5,width:511,height:5,color:pale})
  if(share)page.drawRectangle({x:42,y:842-y+5,width:511*share,height:5,color:green})
  y+=10
 }
 y+=8
 if(y>660)sheet('Funnel diagnosis')
 heading('What to investigate')
 await block(0)
 if(doc.stages[1]){
  if(y>545)sheet('Customer evidence')
  else heading('Customer evidence')
  for(const e of doc.evidence)await field(e.id,e.text)
  await block(1)
 }
 if(doc.stages[2]){
  sheet('Product decision')
  if(doc.approved){
   await field('Selected hypothesis',doc.approved.hypothesis)
   await field('Supporting feedback',doc.approved.source==='none'?'No direct evidence':doc.approved.source)
   await field('Approved change',doc.approved.solution)
   await field('Validation to consider',doc.stages[2].output.validation)
  }else{heading('Options awaiting approval');await block(2)}
  if(doc.stages[3]){heading('Product requirements');await block(3)}
  if(doc.stages[4]){heading('Prototype walkthrough');await block(4)}
 }
 if(doc.stages[5]){
  sheet('Experiment design')
  if(doc.stages[5].reviewedText?.trim())await block(5,doc.experimentRules)
  else{
   const plan={...doc.experimentRules,...doc.stages[5].output}
   for(const [section,keys] of [
    ['Audience and assignment',['eligibility','assignment']],
    ['A / B comparison',['control','treatment']],
    ['Measurement',['primaryMetric','guardrails','tracking']],
    ['Launch decision',['beforeLaunch','launch','stop']]
   ]){
    heading(section)
    for(const key of keys)await field(label(key),plan[key])
   }
  }
  await field('Decision boundary','This is a proposed test. Funnel counts cannot establish causality. No experiment has been launched.')
 }
 if(doc.stages[6]){
  const rows=tickets(doc)
  sheet('Engineering tickets · '+rows.length+' generated')
  for(const [summary,description,criteria,priority] of rows){
   const ticket=summary.split(' • ')[0]
   room(205)
   title=ticket+' (continued)'
   page.drawRectangle({x:42,y:842-y-14,width:511,height:27,color:pale})
   draw(ticket,50,y+5,13,bold,green)
   draw('Priority: '+priority+' (default, review)',374,y+4,10,bold,muted)
   y+=32
   await field('Description',description)
   await field('Acceptance criteria',criteria)
   y+=16
  }
 }
 pdf.getPages().forEach((p,i)=>{
  page=p
  page.drawLine({start:{x:42,y:46},end:{x:553,y:46},color:pale,thickness:2})
  draw('GPT-OSS 120B    /    '+doc.stages.length+' of 7 stages complete    /    Verify hypotheses before launch',42,816,9,regular,muted)
  draw((i+1)+' / '+pdf.getPageCount(),519,816,9,bold)
 })
 return pdf.save()
}
