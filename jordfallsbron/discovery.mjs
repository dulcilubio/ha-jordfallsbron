import {MAX_AGE_MS} from './logic.mjs'
import mqtt from 'mqtt'
import {configs,display} from './display.mjs'
export function discovery(id,read){
  const uid='jordfallsbron_'+id.replaceAll('-','')
  const availability=uid+'/availability'
  let client, expiry, failed=false
  function send(){
    clearTimeout(expiry)
    const remaining=Date.parse(read().photo_time)+MAX_AGE_MS-Date.now()
    if(remaining>0)expiry=setTimeout(send,remaining+10)
    if(client?.connected)client.publish(uid+'/state',JSON.stringify(display(read())))
  }
  function announce(){
    if(!client?.connected)return
    for(const [topic,config] of configs(uid))client.publish(topic,JSON.stringify(config),{retain:true,qos:1})
    client.publish(availability,'online',{retain:true})
    send()
  }
  async function connect(){
    try{
      const response=await fetch('http://supervisor/services/mqtt',{headers:{Authorization:'Bearer '+process.env.SUPERVISOR_TOKEN},signal:AbortSignal.timeout(6000),redirect:'error'})
      if(!response.ok)throw Error()
      const {data:d}=await response.json()
      if(!d?.host||!d.port)throw Error()
      client=mqtt.connect({host:d.host,port:Number(d.port),protocol:d.ssl?'mqtts':'mqtt',
        username:d.username,password:d.password,clientId:uid.slice(0,23),reconnectPeriod:0,connectTimeout:10000,
        will:{topic:availability,payload:'offline',retain:true,qos:1}})
      client.on('error',()=>{if(!failed)console.warn('MQTT-anslutning misslyckades');failed=true})
      client.once('close',()=>{client=null;setTimeout(connect,60000)})
      client.on('connect',()=>{
        console.log('MQTT ansluten · annonserar fem sensorer')
        failed=false
        client.subscribe('homeassistant/status')
        announce()
      })
      client.on('message',(topic,message)=>{if(message.toString()==='online')announce()})
    }catch{
      if(!failed)console.warn('MQTT saknas i Supervisor · REST fungerar fortfarande. Nytt försök om en minut.')
      failed=true
      setTimeout(connect,60000)
    }
  }
  connect()
  return send
}
