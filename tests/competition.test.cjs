'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const rules=require('../competition.js');
const fixture={id:'151dd816-17ce-45a8-9b33-8981216a211c',status:'live'};
const old={id:'test',name:'Test Cup',status:'finished',created_at:'2025-01-01'};
const now={id:'today',status:'live'};
const open={id:'solo',status:'registration',mode:1};
test('visibility follows real status and fixed historical IDs, never name',()=>{
  assert.equal(rules.visible(null),false);
  assert.equal(rules.visible(old),true);
  assert.equal(rules.visible({...old,status:'draft'}),false);
  assert.equal(rules.preferred([fixture]),null);
  assert.equal(rules.preferred([fixture,old]),old);
  assert.equal(rules.selectLive([fixture,old]),null);
  assert.equal(rules.selectLive([fixture,now],fixture.id),now);
  assert.equal(rules.preferred([old,fixture,open,now]),now);
});
test('registration starts inclusively, ends exclusively and fails closed for invalid dates',()=>{
  const windowed={...open,registration_opens_at:'2026-01-02T10:00:00+01:00',registration_closes_at:'2026-01-02T13:00:00+01:00'};
  const start=Date.parse('2026-01-02T09:00:00Z'),end=start+10800000;
  assert.equal(rules.isOpen(windowed,start-1),false);
  assert.equal(rules.isOpen(windowed,start),true);
  assert.equal(rules.isOpen(windowed,end-1),true);
  assert.equal(rules.isOpen(windowed,end),false);
  assert.equal(rules.isOpen({...open,registration_closes_at:'not a date'}),false);
  assert.equal(rules.registration([windowed,old,open],end),open);
  assert.equal(rules.isOpen({...fixture,status:'registration'}),false);
});
test('PLAY solo projection never mutates the canonical roster or merges independent entrants',()=>{
  const people=[{id:'one',name:'A',team_id:null},{id:'two',name:'B',team_id:null}];
  const {players,teams}=rules.playRoster(open,[],people);
  assert.equal(teams.length,2);
  assert.notEqual(players[0].team_id,players[1].team_id);
  assert.equal(players[0].team_id,teams[0].id);
  assert.equal(people[0].team_id,null);
  assert.equal(rules.playRoster({mode:2},teams,people).players,people);
});
test('only players exclusively in synthetic scoring cups are filtered from ranking',async()=>{
  const records=[['a','d4ff8cb1-79cc-4ff4-88bb-94efaa8677cf'],['b','919f9ed0-d555-4c21-a68c-adf065aef962'],['b','summer'],['c',fixture.id]]
    .map(([global_player_id,tournament_id])=>({global_player_id,tournament_id}));
  const stub={from:()=>({select:()=>({in:(k,ids)=>({data:records.filter(r=>ids.includes(r[k]))})})})};
  assert.deepEqual([...await rules.fixturePlayers(stub)],['a']);
});

// Exercise the unmodified distributed worker offline, with a stub HTTP peer.
// These are synthetic transport records. The test makes no claims about signing.
const worker=fs.readFileSync(require.resolve('../extension/hub-verify/live-queue-worker.js'),'utf8');
const messages=['BEGIN|round|test|1|arena|2','PLAYER|round|test|1|one|A||','PLAYER|round|test|1|two|B||',
  'DM|round|test|1|dm1|one|A','DM|round|test|1|dm2|two|B','KILL|round|test|1|k|one|A|two|B','WIN|round|test|1|w|one|A',
  'SNAPBEGIN|round|test|1|snap|arena|2','SNAPPLAYER|round|one|A|||1|1|1','SNAPPLAYER|round|two|B|||0|1|0',
  'SNAPEND|round|snap','END|round|test|1|end'].map(s=>'__SG_EVT__|'+s+'|SIG='+'X'.repeat(22));
function start(store,posts,offline=false){
  const hook={addListener(){}};
  const copy=obj=>JSON.parse(JSON.stringify(obj,(_,item)=>item && typeof item==='object'&&!Array.isArray(item)
    ?Object.fromEntries(Object.entries(item).reverse()):item));
  const local={
    get:async k=>copy(typeof k==='string'?{[k]:store[k]}:Object.fromEntries(Object.entries(k).map(([name,value])=>[name,store[name]??value]))),
    set:async patch=>Object.assign(store,copy(patch))
  };
  const ctx=vm.createContext({chrome:{storage:{local},alarms:{onAlarm:hook,create:async()=>{}},runtime:{onStartup:hook,onInstalled:hook}},
    Date:class extends Date{static now(){return store.now;}},
    AbortController,setTimeout,clearTimeout,
    fetch:async(_,opts)=>{
      if(offline)throw new Error('test network outage');
      const body=JSON.parse(opts.body);
      posts.push(body);
      return {ok:true,status:200,json:async()=>({ok:true,event:'mock',eventId:'id'+posts.length})};
    }});
  vm.runInContext(worker,ctx);
  return ctx.HubLiveTransport;
}
async function send(worker,records){
  for(const raw of records)assert.equal((await worker.enqueue(raw)).ok,true);
  await worker.kick();
}
test('1.0.13 preserves snapshot pieces through restart and sends END last without duplicates',async()=>{
  const store={now:1000000},posts=[],first=start(store,posts);
  await send(first,messages.slice(0,10));
  assert.equal(posts.length,7);
  assert.equal((await first.diagnostics()).snapshots,1);
  const resumed=start(store,posts);
  await send(resumed,messages.slice(10));
  assert.equal(posts.length,9);
  assert.deepEqual(posts[7].markers,messages.slice(7,11));
  assert.equal(posts[8].raw,messages.at(-1));
  await send(resumed,[messages[5],messages.at(-1)]);
  assert.equal(posts.length,9);
  const {queued,rejected,snapshots}=await resumed.diagnostics();
  assert.deepEqual([queued,rejected,snapshots],[0,0,0]);
});
test('1.0.13 replays a full offline round exactly once in order',async()=>{
  const store={now:2000000},posts=[];
  const first=start(store,posts,true);
  await send(first,messages);
  assert.equal((await first.diagnostics()).queued,9);
  assert.equal(posts.length,0);
  store.now+=90000;
  const resumed=start(store,posts);
  await resumed.kick();await resumed.kick();
  assert.deepEqual(posts.flatMap(body=>body.markers||[body.raw]),messages);
  assert.equal((await resumed.diagnostics()).queued,0);
});
test('HUB and PLAY read all event pages and apply the requested round limit', async()=>{
  const rows=Array.from({length:1201},(_,id)=>({id,round:id<1000?1:2}));
  const stub={from:()=>{
    let data=rows;
    const q={select:()=>q,in:()=>q,order:()=>q,lte:(_,n)=>{data=data.filter(x=>x.round<=n);return q;},
      range:(lo,hi)=>({data:data.slice(lo,hi+1)})};
    return q;
  }};
  assert.deepEqual(await rules.eventsFor(stub,[{id:1}]),rows);
  assert.deepEqual(await rules.eventsFor(stub,[{id:1}],1),rows.slice(0,1000));
  assert.deepEqual(await rules.eventsFor(stub,[]),[]);
});
