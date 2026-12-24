import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const files={'/funnel.svg':'funnel.svg','/exports.mjs':'exports.mjs','/vendor/pdf.mjs':'vendor/pdf.mjs','/diagram.mjs':'diagram.mjs','/flow.mjs':'flow.mjs','/':'index.html','/sample.csv':'sample.csv','/metrics.mjs':'metrics.mjs','/app.mjs':'app.mjs'}
createServer(async(req,res)=>{
 const file=Object.hasOwn(files,req.url.split("?")[0])&&files[req.url.split("?")[0]]
 if(!file)return res.writeHead(404).end()
 res.setHeader('Content-Type',file.endsWith('mjs')?'text/javascript':file.endsWith('svg')?'image/svg+xml':file.endsWith('csv')?'text/csv':'text/html; charset=utf-8')
 res.end(await readFile(new URL('./docs/'+file,import.meta.url)))
}).listen(4173,'127.0.0.1')
