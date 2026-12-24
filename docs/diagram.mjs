// Illustration only. No dependency on the live analysis state or model.
const guide=document.querySelector('.guide')
const route=guide.querySelector('.route')
const nodes=[...route.querySelectorAll('li')]
const motion=guide.querySelector('#motion')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const wire=document.createElementNS('http://www.w3.org/2000/svg','svg')
wire.setAttribute('class','wire')
wire.setAttribute('aria-hidden','true')
route.append(wire)
let position=0,timer=null
function path(d,cls=''){
 const el=document.createElementNS(wire.namespaceURI,'path')
 el.setAttribute('d',d)
 el.setAttribute('class',cls)
 wire.append(el)
}
function draw(){
 const base=wire.getBoundingClientRect()
 const points=nodes.map(n=>{
  const r=n.querySelector('.symbol').getBoundingClientRect()
  return {x:r.left+r.width/2-base.left,y:r.top+r.height/2-base.top}
 })
 wire.replaceChildren()
 points.slice(1).forEach(({x,y},i)=>{
  const a=points[i],turn=Math.abs(y-a.y)>5
  const dir=turn?(x>base.width/2?1:-1):Math.sign(x-a.x)
  const edge=dir===1?base.width-5:5
  const line=turn?`M${a.x} ${a.y} H${edge-dir*12} q${dir*12} 0 ${dir*12} 12 V${y-12} q0 12 ${-dir*12} 12 H${x}`:`M${a.x} ${a.y} H${x}`
  path(line);path(line,'pulse')
  const cx=turn?edge:(x+a.x)/2,cy=(a.y+y)/2
  path(turn?`M${cx-5} ${cy-4} l5 5 5-5`:`M${cx-dir*4} ${cy-5} l${dir*5} 5 ${-dir*5} 5`)
 })
 paint()
}
function paint(){
 nodes.forEach((n,i)=>n.classList.toggle('lit',i===position&&(!reduced.matches||timer!==null)))
 wire.querySelectorAll('.pulse').forEach((line,i)=>line.classList.toggle('flowing',i===position&&!reduced.matches))
 guide.classList.toggle('still',timer===null)
 motion.querySelector('span').textContent=timer===null?'Play':'Pause'
 motion.querySelector('path').setAttribute('d',timer===null?'M6 4v16l13-8z':'M8 5v14 M16 5v14')
}
function play(on){
 clearInterval(timer)
 timer=on?setInterval(()=>{position=(position+1)%nodes.length;paint()},1300):null
 paint()
}
motion.onclick=()=>play(timer===null)
guide.querySelector('#replay').onclick=()=>{position=0;play(true)}
reduced.addEventListener('change',()=>play(!reduced.matches))
new ResizeObserver(draw).observe(route)
draw()
play(!reduced.matches)
