import app from './worker.mjs'
const models=['@cf/meta/llama-3.3-70b-instruct-fp8-fast','@cf/meta/llama-4-scout-17b-16e-instruct','@cf/openai/gpt-oss-120b']
export default {async fetch(req,env){
 if(new URL(req.url).hostname!=='127.0.0.1')return new Response(null,{status:403})
 const selected=models[Number(req.headers.get('X-Case'))]
 let meta={}
 const response=await app.fetch(req,{LIMIT:env.LIMIT,AI:{run:async(_,input)=>{
  if(!selected.includes('oss')){delete input.reasoning_effort;input.max_tokens=480}
  const r=await env.AI.run(selected,input)
  meta={fields:Object.keys(r),usage:r.usage}
  return r
 }}})
 return Response.json({status:response.status,...meta,result:(await response.json()).result})
}}
