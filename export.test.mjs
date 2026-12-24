import {test} from 'node:test'
import assert from 'node:assert/strict'
import {featurePDF,ticketCSV,csvCell,tickets} from './docs/exports.mjs'
import {brief,check,chosen,experiment} from './docs/flow.mjs'
import {analyze} from './docs/metrics.mjs'
import {writeFileSync} from 'node:fs'
const rows=[{name:'Started journey',n:1000},{name:'Reached checkout',n:800},{name:'Completed payment',n:400}]
const evidence=[{id:'F1',text:'I couldn’t tell if my payment went through. I was afraid of being charged twice.'},{id:'F2',text:'Payment failed and I could not find a way to retry.'}]
const history=[
 {signal:'The largest relative loss occurs between checkout and completed payment.',investigate:'Compare payment submission, processor response and confirmation events for the same checkout.',unknown:'The number of users who saw an ambiguous payment status is unknown.'},
 {theme:'Uncertainty about payment status may discourage completion.',source:'F1',counterpoint:'The second comment describes a missing retry after a confirmed failure.',researchQuestion:'What did you expect to see immediately after submitting payment?'},
 {hypothesisA:'Users may leave if they cannot tell whether a payment went through.',solutionA:'Show the confirmed payment status and offer a receipt on success.',sourceA:'F1',hypothesisB:'Users may leave after a payment failure.',solutionB:'Offer retry after a confirmed failure.',sourceB:'F2',priorityReason:'A addresses the risk of duplicate attempts.',validation:'Compare unresolved payment events with exits and interview affected users.'},
 {userStory:'As a shopper, I want to know whether my payment succeeded before attempting it again.',requirement:'Display the provider-confirmed status and show a receipt link only after settlement.',edgeCase:'If confirmation times out, keep the transaction pending and block duplicate submissions.',outOfScope:'Refunds and order changes are excluded.',successEvent:'PaymentConfirmedBannerShown'},
 {pattern:'status',title:'Check your payment',message:'See the latest payment status before trying again.',action:'Check status',pending:'Waiting for confirmation. Please do not pay again.',success:'Payment confirmed. Your receipt is ready.',failure:'Payment was unsuccessful. Review your details before retrying.'},
 {treatment:'Display the current status and enable a receipt only after confirmed success.',guardrails:'Monitor duplicate charge rate, payment errors and unresolved pending transactions.',launch:'Verify event coverage, assignment consistency and pending-state handling.',stop:'Pause if duplicates or payment errors exceed agreed safety thresholds.'},
 {interfaceTask:'Display a “Payment pending” banner, then show the final status.',interfaceAcceptance:'Given an unresolved payment, when checkout opens, then retry remains disabled.',serviceTask:'Read the provider status without triggering a second charge.',serviceAcceptance:'Given repeated requests, when status is checked, then the same transaction is returned.',trackingTask:'Record assignment and completed payment with a shared anonymous key.',trackingAcceptance:'Given a completed payment, when a callback repeats, then completion is counted once.'}
]
const doc=brief(rows,analyze(rows),evidence,history,'A',{},experiment(rows[1].name,rows[2].name))
test('recovery round trip preserves all seven validated outputs',()=>{
 const copy=JSON.parse(JSON.stringify(doc))
 assert.deepEqual(copy.stages.map((s,i)=>check(i,s.output,copy.evidence)),history)
 assert.deepEqual(copy.approved,chosen(history[2],'A'))
})
test('quote CSV and block formula prefixes',()=>{
 for(const s of ['=SUM(A1)',' +1','-2','@import','\tplain','\r=2','\u200b＝x','\n+1'])assert.ok(csvCell(s).startsWith('"'+"'"))
 assert.equal(csvCell('first,"second"\nthird'),'"first,""second""\r\nthird"')
 assert.equal(tickets(doc).length,3)
 assert.throws(()=>ticketCSV({...doc,stages:doc.stages.slice(0,5)}))
})
test('reviewed ticket fields take precedence and malformed edits block CSV',()=>{
 const copy=structuredClone(doc)
 copy.stages[6].reviewedText='Interface Task: =1+2\nInterface Acceptance: Review\nService Task: Build\nService Acceptance: Verify\nTracking Task: Count\nTracking Acceptance: Confirm'
 assert.equal(tickets(copy)[0][1].split('\n')[0],'=1+2')
 assert.ok(ticketCSV(copy).includes('"\'=1+2'))
 copy.stages[6].reviewedText='invalid'
 assert.throws(()=>tickets(copy))
})
test('PDF opens and covers completed results only',async()=>{
 const {PDFDocument}=await import('./docs/vendor/pdf.mjs')
 const bytes=await featurePDF(doc)
 assert.equal((await PDFDocument.load(bytes)).getPageCount(),4)
 assert.equal((await PDFDocument.load(await featurePDF({...doc,stages:doc.stages.slice(0,1),approved:null}))).getPageCount(),1)
 if(process.env.EXPORT_FIXTURE){
  for(const [ext,data] of Object.entries({pdf:bytes,csv:ticketCSV(doc),json:JSON.stringify(doc)}))writeFileSync(process.env.EXPORT_FIXTURE+'.'+ext,data)
 }
})
test('ticket summaries carry stable numbers and distinct names',()=>{
 assert.deepEqual(tickets(doc).map(row=>row[0].split(' • ')[0]),['Ticket 01 · Interface','Ticket 02 · Service','Ticket 03 · Tracking'])
})
test('platform CSV headers, numbered rows, embedded criteria and blank Linear metadata',()=>{
 for(const platform of ['jira','linear']){
  const linear=platform==='linear'
  const header=linear?['Title','Description','Priority','Status','Assignee','Created','Completed','Labels','Estimate']:['Summary','Description','Priority']
  const csv=ticketCSV(doc,platform)
  assert.equal(csv.split('\r\n')[0],header.map(csvCell).join(','))
  for(const [title,description,criteria] of tickets(doc)){
   assert.ok(csv.includes([title,description+'\n\nAcceptance criteria:\n'+criteria,'Medium'].map(csvCell).join(',')+(linear?',""'.repeat(6):'')+'\r\n'))
  }
 }
})
test('twenty long stage names paginate in a partial brief',async()=>{
 const rows=Array.from({length:20},(_,i)=>({name:'Checkout '+(i+1)+' '+ 'W'.repeat(47),n:1000-i*i}))
 const data={...doc,rows,metrics:analyze(rows),stages:[{output:{signal:'Review the final transition.'}}],approved:null}
 const bytes=await featurePDF(data)
 const {PDFDocument}=await import('./docs/vendor/pdf.mjs')
 assert.ok((await PDFDocument.load(bytes)).getPageCount()>1)
 if(process.env.EXPORT_FIXTURE)writeFileSync(process.env.EXPORT_FIXTURE+'20.pdf',bytes)
})
