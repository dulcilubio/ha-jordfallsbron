import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraName,camera,classify,snapshot,payload,fresh,resolved} from './logic.mjs'
const t=Date.now(), iso=n=>new Date(t+n).toISOString()
const c={Name:cameraName,PhotoTime:iso(0),PhotoUrl:'example'}
const row={status:'closed',confidence:.99,photo_time:iso(0)}
test('nere',()=>assert.equal(classify([.01,.99,0]).vote,'closed'))
test('uppe',()=>assert.equal(classify([.8,.1,.1]).vote,'open'))
test('osäker',()=>assert.equal(classify([.55,.45,0]).vote,'unknown'))
test('N/A',()=>assert.equal(classify([0,0,1]).vote,'unknown'))
test('korrupt',()=>assert.throws(()=>classify([NaN,0,1])))
test('fel kamera',()=>assert.throws(()=>camera({cameras:[{...c,Name:'x'}]})))
test('äldre',()=>assert.throws(()=>camera({cameras:[c]},iso(1000),t)))
test('framtid',()=>assert.equal(fresh(iso(61000),t),false))
test('fem minuter',()=>assert.equal(snapshot(row,t+300000).status,'unknown'))
test('lokal',()=>assert.equal(payload(row,c,'test',false,t),null))
test('för gammal',()=>assert.equal(payload(row,c,'test',true,t+300000),null))
test('röst',()=>assert.equal(payload(row,c,'test',true,t).vote,'closed'))

import {configs,display} from './display.mjs'
test('fem unika sensorer',()=>assert.equal(new Set(configs('test').map(x=>x[1].unique_id)).size,5))
test('analystid',()=>assert.equal(display({...row,analysis_ms:151},t).tid,151))
test('svenskt läge',()=>assert.equal(display(row,t).lage,'Nere'))
test('gammal bild saknar poäng',()=>assert.equal(display(row,t+300000).poang,null))
test('inga hemligheter i MQTT',()=>assert.equal(JSON.stringify(display({...row,anon_key:'private'},t)).includes('private'),false))

test('samma gräns åt båda håll',()=>{
  for(const [i,status] of ['open','closed'].entries()){
    for(const score of [.637,.732,.79999,.8,.99]){
      const scores=[1-score,1-score,0]
      scores[i]=score
      assert.equal(classify(scores).vote,score>=.8?status:'unknown')
      assert.equal(!!payload({...row,status,confidence:score},c,'test',true,t),score>=.8)
    }
  }
})
test('osäker bild ger ingen röst och förlänger inte tiden',()=>{
  const uncertain={status:'unknown',reason:'Osäker bild',confidence:.73,photo_time:iso(240000)}
  const held=resolved(uncertain,row,t+240000)
  assert.equal(held.photo_time,row.photo_time)
  assert.equal(display(held,t+299999).lage,'Nere')
  assert.equal(display(held,t+300000).lage,'Okänd')
  assert.equal(payload(held,c,'test',true,t+240000),null)
  assert.equal(resolved(uncertain,row,t+300000).status,'unknown')
  assert.equal(resolved(uncertain,null,t+240000).status,'unknown')
  assert.equal(resolved({...uncertain,status:'open',confidence:.81},row,t+240000).status,'open')
})
