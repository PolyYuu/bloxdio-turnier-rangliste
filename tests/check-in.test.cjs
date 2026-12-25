'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const check=require('../check-in.js');
const account={id:'a',current_name:'Old'};
const now=Date.now();
const obs={global_player_id:'b',current_name:'New',last_seen_name:'New',bloxd_db_id:'db-2',last_seen_at:new Date(now-300).toISOString()};
const linked={...obs,global_player_id:'a',current_name:'Old',last_seen_name:'Old',bloxd_db_id:'db-1'};
const assess=(rows=[obs],accounts=[account],name='New')=>check.assess(account,name,rows,accounts,now);
test('Only explicit identity matches count, irrespective of presence',()=>{
  assert.equal(check.status({...account,is_online:true},check.group([])),'missing');
  assert.equal(check.status(account,check.group([linked])),'linked');
  assert.equal(check.status(account,check.group([obs])),'missing');
  assert.equal(check.status(account,check.group([linked,linked])),'review');
  assert.equal(check.status(account,check.group([{...linked,last_seen_name:'Other'}])),'review');
});
test('No accidental negative label from malformed, refused or truncated response',async()=>{
  for(const rows of [null,undefined,[{}],{},Array(500).fill(obs)]){
    assert.equal(check.status(account,check.group(rows)),'unknown');
  }
  const bad={client:{rpc:async()=>({data:[],error:'denied'}),from(){throw Error('offline')}}};
  const r=await check.snapshot(bad,'cup');assert.equal(r.ids,null);assert.equal(r.roster,null);
});
test('Roster and labels use profile IDs, never platform IDs or join codes',async()=>{
  const api={client:{rpc:async (n,p)=>{assert.equal(n,'admin_get_bloxd_identities');assert.equal(p.p_limit,500);return {data:[obs]}},
    from(table){assert.equal(table,'players');return {select(field){assert.equal(field,'global_player_id');return {eq:async(k,val)=>{assert.equal(k,'tournament_id');assert.equal(val,'old');return {data:[obs,obs,{global_player_id:null}]}}}}}}}};
  const r=await check.snapshot(api,'old');assert.deepEqual([...r.roster],['b']);
  assert.equal(r.ids.groups.get('b').bloxd_db_id,undefined);
  assert.doesNotMatch(check.badge('linked',a=>a),/db-2/);
});
test('A replacement can only be observed, never approved by a name',()=>{
  assert.equal(assess(),'observed');assert.equal(assess([]),'none');
  assert.equal(assess([obs,obs]),'conflict');assert.equal(assess([obs,linked]),'bound');
  assert.equal(assess([obs],[account,{id:'b'}]),'conflict');
  assert.equal(assess([obs],[account,{id:'c',current_name:'NEW'}]),'conflict');
  assert.equal(assess([obs],[]),'changed');assert.equal(assess([], [account], ' old '),'same');
  assert.equal(assess(null),'unknown');
  for(const last_seen_at of ['oops',new Date(now-600000).toISOString(),new Date(now+5).toISOString()])
    assert.equal(assess([{...obs,last_seen_at}]),'stale');
});
test('One tournament world across registration, pending, login and PLAY',()=>{
  for(const file of ['register.js','pending-hub-core.js','index.html','play.html']){
    const src=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
    assert.match(src,/classic_playerSchematic%7CHT_Y95VcEQaUBLbTc24H7\?lobby=1/);
    assert.doesNotMatch(src,/tAblSWG4Pqc09SRAM8PS6/);
  }
});
