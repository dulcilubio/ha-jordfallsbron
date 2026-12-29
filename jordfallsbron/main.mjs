import http from 'node:http'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import sharp from 'sharp'
import * as tf from '@tensorflow/tfjs'
import {camera, classify, snapshot, payload} from './logic.mjs'
const opt=JSON.parse(fs.readFileSync('/data/options.json','utf8'))
const base='https://nxipwdubnjogclaeqmgq.supabase.co/functions/v1/'
const modelBase='https://bron.lovable.app/model/'
const idFile='/data/client-id'
if(!fs.existsSync(idFile))fs.writeFileSync(idFile,randomUUID())
const id=fs.readFileSync(idFile,'utf8').trim()
const key=opt.anon_key?.trim()
if(key && !key.startsWith('sb_publishable_') && JSON.parse(Buffer.from(key.split('.')[1]||'', 'base64url')).role!=='anon')throw Error('Använd bara en publik anon-nyckel')
let row={status:'unknown',reason:'Startar'}, model, last, sent
http.createServer((req,res)=>{
  if(req.url!=='/status'||req.method!=='GET')return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify(snapshot(row)))
}).listen(8099,'0.0.0.0')
async function call(path,body){
  const headers={}
  if(key){
    headers.apikey=key
    if(!key.startsWith('sb_publishable_'))headers.Authorization='Bearer '+key
  }
  if(body)headers['Content-Type']='application/json'
  const r=await fetch(base+path,{method:body?'POST':'GET',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!r.ok)throw Error(path.split('?')[0]+' HTTP '+r.status)
  if(body)return r.json()
  return Buffer.from(await r.arrayBuffer())
}
async function load(){
  const m=await (await fetch(modelBase+'metadata.json',{signal:AbortSignal.timeout(12000)})).json()
  if(m.imageSize!==224 || m.labels?.join('|')!=='Open|Closed|N/A')throw Error('Modellens format ändrat')
  return tf.loadLayersModel(modelBase+'model.json',{fetchFunc:(url,opts)=>{
    if(!String(url).startsWith(modelBase))throw Error('Okänd modellkälla')
    return fetch(url,{...opts,redirect:'error',signal:AbortSignal.timeout(30000)})
  }})
}
async function tick(){
  const c=camera(await call('trafikverket',{}),last?.photo_time)
  if(last?.photo_time!==c.PhotoTime){
    model??=await load()
    const img=await call('trafikverket-image?'+new URLSearchParams({url:c.PhotoUrl,t:c.PhotoTime}))
    const rgb=await sharp(img,{limitInputPixels:16000000}).resize(224,224,{fit:'cover',position:'centre',kernel:'cubic'}).removeAlpha().toColourspace('srgb').raw().toBuffer()
    const scores=tf.tidy(()=>Array.from(model.predict(tf.tensor4d(new Uint8Array(rgb),[1,224,224,3]).div(127).sub(1)).dataSync()))
    const {vote,confidence}=classify(scores)
    last={status:vote,confidence,photo_time:c.PhotoTime,reason:vote==='unknown'?'Osäker bild':null}
  }
  row={...last,checked_at:new Date().toISOString(),report:opt.report?'avstår':'avstängd'}
  const body=payload(row,c,id,opt.report)
  if(body){
    if(sent===c.PhotoTime)row.report='redan behandlad'
    else if(!key)row.report='publik nyckel saknas'
    else try{
      const answer=await call('bridge-vote',body)
      if(!answer.success || (!answer.applied && answer.reason!=='same_photo'))throw Error('Röst avvisad')
      sent=c.PhotoTime
      row.report=answer.applied?'skickad':'redan behandlad'
    }catch(e){row.report='Fel: '+e.message.slice(0,90)}
  }
}
async function run(){
  const start=Date.now()
  try{await tick()}catch(e){row={status:'unknown',reason:e.message.slice(0,120),checked_at:new Date().toISOString()}}
  console.log(JSON.stringify(snapshot(row)))
  setTimeout(run,Math.max(5000,60000-(Date.now()-start)))
}
run()
