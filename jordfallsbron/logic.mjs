export const cameraName='Jordfallsbron Öst västerut'
export function fresh(t, now=Date.now()){
  const age=now-Date.parse(t)
  return age>=-60000 && age<180000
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
  const vote=confidence<0.6?'unknown':['open','closed','unknown'][scores.indexOf(confidence)]
  return {vote,confidence}
}
export function snapshot(row,now=Date.now()){
  if(!fresh(row.photo_time,now))return {...row,status:'unknown',reason:row.reason||'Ingen färsk bild'}
  return row
}
export function payload(row,c,client,enabled,now=Date.now()){
  if(!enabled || !['open','closed'].includes(row.status) || row.confidence<0.6 ||
    row.photo_time!==c.PhotoTime || !fresh(c.PhotoTime,now))return null
  return {client_id:client,photo_time:c.PhotoTime,image_url:c.PhotoUrl,vote:row.status,confidence:row.confidence}
}
