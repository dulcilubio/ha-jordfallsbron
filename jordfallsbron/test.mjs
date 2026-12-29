import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraName,camera,classify,snapshot,payload,fresh} from './logic.mjs'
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
test('tre minuter',()=>assert.equal(snapshot(row,t+180000).status,'unknown'))
test('lokal',()=>assert.equal(payload(row,c,'test',false,t),null))
test('för gammal',()=>assert.equal(payload(row,c,'test',true,t+180000),null))
test('röst',()=>assert.equal(payload(row,c,'test',true,t).vote,'closed'))
