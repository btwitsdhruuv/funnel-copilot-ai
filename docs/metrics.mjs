export function parse(csv){
 if(typeof csv!=='string'||csv.length>16384) throw Error('Use a CSV under 16 KB.')
 const [head,...lines]=csv.trim().split(/\r?\n/)
 if(!/^stage\s*,\s*users$/i.test(head.trim())||lines.length<2||lines.length>20) throw Error('Use stage,users followed by 2–20 stages.')
 const seen=new Set()
 let previous=Infinity
 return lines.map((line,i)=>{
  const match=line.match(/^\s*(?:"((?:[^"]|"")*)"|([^",]*))\s*,\s*"?(\d+)"?\s*$/)
  const name=(match?.[1]??match?.[2]??'').replaceAll('""','"').trim()
  const n=Number(match?.[3])
  if(!name||name.length>60||seen.has(name.toLowerCase())||!Number.isSafeInteger(n)||n>previous||(line.match(/"/g)?.length??0)%2) throw Error('Row '+(i+2)+': use a unique stage (up to 60 characters) and a whole, non-negative count no larger than the previous count.')
  seen.add(name.toLowerCase()); previous=n
  return {name,n}
 })
}
export function analyze(rows){
 const steps=rows.slice(1).map(({name,n},i)=>{
  const from=rows[i], lost=from.n-n
  return {path:from.name+' → '+name,lost,conversion:from.n?n/from.n:null,drop:from.n?lost/from.n:null}
 })
 function peak(key){
  const max=Math.max(...steps.map(s=>s[key]??0))
  return max?steps.filter(s=>s[key]===max):[]
 }
 return {steps,overall:rows[0].n?rows.at(-1).n/rows[0].n:null,relative:peak('drop'),absolute:peak('lost')}
}
