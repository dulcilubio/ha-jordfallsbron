export const MAX_AGE_MS=300000
export const MIN_SCORE=0.8
export const cameraName='Jordfallsbron Öst västerut'
export function fresh(t, now=Date.now()){
  const age=now-Date.parse(t)
  return age>=-60000 && age<MAX_AGE_MS
}
export function camera(data,previous,now=Date.now()){
  const c=data.cameras?.find(x=>x.Name===cameraName)
  if(data.stale || !c?.PhotoUrl || !fresh(c.PhotoTime,now)) throw Error('Ingen färsk kamerabild')
  if(Date.parse(c.PhotoTime)<Date.parse(previous)) throw Error('Äldre bild än senast')
  return c
}
export function classify(scores){
  if(scores.length!==3 || scores.some(x=>!Number.isFinite(x)||x<0||x>1) ||
    Math.abs(scores.reduce((a,b)=>a+b,0)-1)>0.001) throw Error('Ogiltigt modellsvar')
  const confidence=Math.max(...scores)
  const vote=confidence<MIN_SCORE?'unknown':['open','closed','unknown'][scores.indexOf(confidence)]
  return {vote,confidence}
}
export function snapshot(row,now=Date.now()){
  if(!fresh(row.photo_time,now))return {...row,status:'unknown',reason:row.held?'Senaste säkra bild för gammal':row.reason||'Ingen färsk bild'}
  return row
}
export function payload(row,c,client,enabled,now=Date.now()){
  if(!enabled || !['open','closed'].includes(row.status) || row.held || !(row.confidence>=MIN_SCORE) ||
    row.photo_time!==c.PhotoTime || !fresh(c.PhotoTime,now))return null
  return {client_id:client,photo_time:c.PhotoTime,image_url:c.PhotoUrl,vote:row.status,confidence:row.confidence}
}

export function resolved(raw,previous,now=Date.now()){
  if(raw.status!=='unknown'||!previous||!fresh(previous.photo_time,now))return raw
  return {...raw,status:previous.status,photo_time:previous.photo_time,confidence:previous.confidence,
    held:true,latest_photo_time:raw.photo_time,latest_confidence:raw.confidence,
    reason:raw.reason+' · visar senaste säkra läge'}
}
