import {snapshot} from './logic.mjs'
const time=t=>t?new Date(t).toLocaleTimeString('sv-SE',{timeZone:'Europe/Stockholm'}):'–'
export function display(raw,now=Date.now()){
  const row=snapshot(raw,now)
  return {
    lage:({open:'Uppe',closed:'Nere'})[row.status]||'Okänd',
    poang:row.status==='unknown'?null:Math.round(row.confidence*1000)/10,
    tid:row.analysis_ms??null,
    bild:row.photo_time??null,
    rapport:row.report||'avstår',
    orsak:row.reason||null
  }
}
export function line(raw){
  const v=display(raw)
  return [time(Date.now()),v.lage,v.poang!=null?v.poang+' %':null,v.bild?'bild '+time(v.bild):null,
    raw.held?'senaste bild '+time(raw.latest_photo_time)+' ('+Math.round(raw.latest_confidence*1000)/10+' %)':null,
    raw.reused?'samma bild':v.tid!=null?'analys '+v.tid+' ms':null,v.orsak,'rapport '+v.rapport].filter(Boolean).join(' · ')
}
export function configs(uid){
  const device={identifiers:[uid],name:'Jordfallsbron',manufacturer:'dulcilubio',model:'Broanalys',sw_version:'0.3.0'}
  return Object.entries({
    lage:{name:'Broläge',icon:'mdi:bridge'},
    poang:{name:'Modellpoäng',unit_of_measurement:'%',icon:'mdi:percent'},
    tid:{name:'Analystid',unit_of_measurement:'ms',device_class:'duration'},
    bild:{name:'Bildtid',device_class:'timestamp'},
    rapport:{name:'Rapportering',icon:'mdi:cloud-upload-outline'}
  }).map(([k,info])=>['homeassistant/sensor/'+uid+'/'+k+'/config',{
    ...info,device,unique_id:uid+'_'+k,state_topic:uid+'/state',availability_topic:uid+'/availability',
    expire_after:135,value_template:'{{ value_json.'+k+' if value_json.'+k+' is not none else "None" }}'
  }])
}
