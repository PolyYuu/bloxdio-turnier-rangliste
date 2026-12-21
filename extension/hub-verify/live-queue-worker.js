/* Persistent tournament LiveSync transport for HUB Verify. */
'use strict';
(() => {
  const ENDPOINT='https://nxzrgbpaxukgjyzwupjp.supabase.co/functions/v1/hub-extension-live-ingest';
  const STORE='hubLiveTransportV1';
  const ALARM='hub-live-transport-retry';
  const MAX_QUEUE=1000;
  const MAX_DONE=1600;
  const MAX_DEAD=40;
  const MAX_SNAPSHOT_MARKERS=102;
  const MAX_RECENT=120;
  const RETRY_MAX_MS=60000;
  let chain=Promise.resolve();
  let uiChain=Promise.resolve();
  let running=null;

  const initial=()=>({
    queue:[],
    done:[],
    uploadedKeys:[],
    snapshots:{},
    dead:[],
    last:null
  });

  const serial=fn=>{
    const p=chain.then(fn,fn);
    chain=p.catch(()=>{});
    return p;
  };

  async function read(){
    const x=await chrome.storage.local.get(STORE);
    const stored=x[STORE]||{};
    return {...initial(),...stored,snapshots:(stored.snapshots&&typeof stored.snapshots==='object')?stored.snapshots:{}};
  }

  const change=fn=>serial(async()=>{
    const s=await read();
    const result=await fn(s);
    await chrome.storage.local.set({[STORE]:s});
    return result;
  });

  function rawKey(raw){
    let h=2166136261;
    for(let i=0;i<raw.length;i+=1)h=Math.imul(h^raw.charCodeAt(i),16777619);
    return String(h>>>0);
  }

  function markerType(raw){return String(raw||'').split('|')[1]||'';}
  function markerMatchId(raw){return String(raw||'').split('|')[2]||'';}
  function snapshotEventId(raw){return String(raw||'').split('|')[5]||'';}
  function queueIdForSingle(raw){return `single:${rawKey(raw)}`;}
  function queueIdForSnapshot(matchId,eventId,markers){return `snapshot:${matchId}:${eventId||rawKey(markers[0]||'')}`;}
  function now(){return Date.now();}

  function retryDelay(attempts){
    return Math.min(RETRY_MAX_MS,1000*(2**Math.min(Math.max(1,attempts),6)));
  }

  async function post(body){
    const ctl=new AbortController();
    const timeout=setTimeout(()=>ctl.abort(),12000);
    try{
      const response=await fetch(ENDPOINT,{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(body),
        signal:ctl.signal
      });
      const data=await response.json().catch(()=>null);
      if(!response.ok||data?.ok!==true){
        const message=String(data?.error||`live_http_${response.status}`);
        const error=new Error(message);
        const clearlyInvalid=response.status===401||response.status===403||response.status===404||response.status===405||response.status===413||response.status===422||
          (response.status===400&&/(invalid|unsupported|json object|required|too many markers|method not allowed|signature)/i.test(message));
        error.terminal=clearlyInvalid;
        throw error;
      }
      if(!data?.event||!data?.eventId){
        const error=new Error('live_processing_unconfirmed');
        error.terminal=false;
        throw error;
      }
      return data;
    }finally{
      clearTimeout(timeout);
    }
  }

  const updateUi=fn=>{
    const p=uiChain.then(async()=>{
      const state=await chrome.storage.local.get({
        totalLiveObserved:0,
        totalLiveUploaded:0,
        recentLive:[],
        latestLiveUpload:null
      });
      const patch=await fn(state)||{};
      if(Object.keys(patch).length)await chrome.storage.local.set(patch);
    },async()=>{});
    uiChain=p.catch(()=>{});
    return p;
  };


  async function recordQueued(raw){
    const key=rawKey(raw),at=now();
    await updateUi(state=>{
      const recent=Array.isArray(state.recentLive)?state.recentLive:[];
      const existing=recent.find(x=>x?.key===key);
      const item={key,type:markerType(raw),matchId:markerMatchId(raw),seenAt:existing?.seenAt||at,status:'queued',uploadedAt:existing?.uploadedAt||null,error:null};
      return {
        totalLiveObserved:Number(state.totalLiveObserved||0)+(existing?0:1),
        recentLive:[item,...recent.filter(x=>x?.key!==key)].slice(0,MAX_RECENT)
      };
    });
  }

  async function recordBuffered(raw){
    const key=rawKey(raw),at=now();
    await updateUi(state=>{
      const recent=Array.isArray(state.recentLive)?state.recentLive:[];
      const existing=recent.find(x=>x?.key===key);
      const item={key,type:markerType(raw),matchId:markerMatchId(raw),seenAt:existing?.seenAt||at,status:'buffered',uploadedAt:existing?.uploadedAt||null,error:null};
      return {
        totalLiveObserved:Number(state.totalLiveObserved||0)+(existing?0:1),
        recentLive:[item,...recent.filter(x=>x?.key!==key)].slice(0,MAX_RECENT)
      };
    });
  }

  async function recordUploaded(markers,result,newlyUploaded){
    const markerList=Array.isArray(markers)?markers:[];
    const at=now();
    await updateUi(state=>{
      let recent=Array.isArray(state.recentLive)?state.recentLive:[];
      for(const raw of markerList){
        const key=rawKey(raw),existing=recent.find(x=>x?.key===key);
        const item={key,type:markerType(raw),matchId:markerMatchId(raw),seenAt:existing?.seenAt||at,status:'uploaded',uploadedAt:at,error:null};
        recent=[item,...recent.filter(x=>x?.key!==key)].slice(0,MAX_RECENT);
      }
      return {
        totalLiveUploaded:Number(state.totalLiveUploaded||0)+Number(newlyUploaded||0),
        recentLive:recent,
        latestLiveUpload:{ok:true,seenAt:at,event:result?.event||markerType(markerList[markerList.length-1]||''),error:null}
      };
    });
  }

  async function recordFailure(entry,error,terminal){
    const markers=entry.kind==='snapshot'?(entry.markers||[]):[entry.raw];
    const at=now();
    await updateUi(state=>{
      let recent=Array.isArray(state.recentLive)?state.recentLive:[];
      for(const raw of markers){
        const key=rawKey(raw),existing=recent.find(x=>x?.key===key);
        const item={key,type:markerType(raw),matchId:markerMatchId(raw),seenAt:existing?.seenAt||at,status:terminal?'rejected':'retry',uploadedAt:existing?.uploadedAt||null,error:String(error?.message||error)};
        recent=[item,...recent.filter(x=>x?.key!==key)].slice(0,MAX_RECENT);
      }
      return {recentLive:recent,latestLiveUpload:{ok:false,seenAt:at,event:entry.type||'LIVE',error:String(error?.message||error)}};
    });
  }

  async function arm(){
    try{await chrome.alarms.create(ALARM,{periodInMinutes:0.5});}catch(_){try{await chrome.alarms.create(ALARM,{periodInMinutes:1});}catch(__){}}
  }

  async function enqueueSingle(raw){
    const key=rawKey(raw),id=queueIdForSingle(raw),createdAt=now();
    const result=await change(s=>{
      if(s.done.includes(key)||s.uploadedKeys.includes(key))return{ok:true,duplicate:true};
      if(s.queue.some(q=>q.id===id))return{ok:true,queued:true,duplicate:true};
      if(s.queue.length>=MAX_QUEUE)return{ok:false,error:'live_queue_full'};
      s.queue.push({id,kind:'single',type:markerType(raw),matchId:markerMatchId(raw),raw,markerKeys:[key],attempts:0,next:0,createdAt});
      s.last={ok:true,status:'queued',at:createdAt};
      return{ok:true,queued:true};
    });
    if(result.ok&&!result.duplicate)await recordQueued(raw);
    if(result.ok){await arm();void drain();}
    return result;
  }

  async function enqueueSnapshotMarker(raw){
    const type=markerType(raw),matchId=markerMatchId(raw),key=rawKey(raw),at=now();
    if(!matchId)return{ok:false,error:'missing_match_id'};

    const result=await change(s=>{
      const queuedSnapshot=s.queue.find(q=>q.kind==='snapshot'&&q.matchId===matchId);
      if(queuedSnapshot&&(queuedSnapshot.markerKeys||[]).includes(key))return{ok:true,queued:true,duplicate:true};
      if(s.done.includes(key)||s.uploadedKeys.includes(key))return{ok:true,duplicate:true};

      let buf=s.snapshots[matchId];
      if(type==='SNAPBEGIN'){
        if(!buf){
          buf={matchId,eventId:snapshotEventId(raw),markers:[raw],markerKeys:[key],startedAt:at,updatedAt:at,complete:false};
          s.snapshots[matchId]=buf;
          return{ok:true,buffered:true};
        }
        if((buf.markerKeys||[]).includes(key))return{ok:true,buffered:true,duplicate:true};
        return{ok:false,error:'snapshot_begin_conflict'};
      }

      if(!buf)return{ok:false,error:'snapshot_buffer_missing'};
      if((buf.markerKeys||[]).includes(key))return{ok:true,buffered:!buf.complete,queued:buf.complete,duplicate:true};
      if(buf.complete)return{ok:false,error:'snapshot_already_complete'};
      if(buf.markers.length>=MAX_SNAPSHOT_MARKERS)return{ok:false,error:'snapshot_too_large'};

      buf.markers.push(raw);
      buf.markerKeys.push(key);
      buf.updatedAt=at;

      if(type!=='SNAPEND')return{ok:true,buffered:true};
      if(buf.markers.length>MAX_SNAPSHOT_MARKERS)return{ok:false,error:'snapshot_too_large'};
      buf.complete=true;
      const id=queueIdForSnapshot(matchId,buf.eventId,buf.markers);
      if(!s.queue.some(q=>q.id===id)){
        if(s.queue.length>=MAX_QUEUE)return{ok:false,error:'live_queue_full'};
        s.queue.push({id,kind:'snapshot',type:'SNAPSHOT',matchId,markers:buf.markers.slice(),markerKeys:buf.markerKeys.slice(),attempts:0,next:0,createdAt:at});
      }
      s.last={ok:true,status:'snapshot_queued',at};
      return{ok:true,queued:true,snapshot:true};
    });

    if(result.ok&&!result.duplicate){
      if(type==='SNAPEND')await recordQueued(raw);else await recordBuffered(raw);
    }
    if(result.ok&&result.queued){await arm();void drain();}
    return result;
  }

  async function enqueue(raw){
    const type=markerType(raw);
    if(type==='SNAPBEGIN'||type==='SNAPPLAYER'||type==='SNAPEND')return enqueueSnapshotMarker(raw);
    return enqueueSingle(raw);
  }

  async function handleSuccess(entry,result){
    const markers=entry.kind==='snapshot'?(entry.markers||[]):[entry.raw];
    let newlyUploaded=0;
    await change(s=>{
      s.queue=s.queue.filter(q=>q.id!==entry.id);
      for(const key of entry.markerKeys||[]){
        if(!s.done.includes(key))s.done.push(key);
        if(!s.uploadedKeys.includes(key)){s.uploadedKeys.push(key);newlyUploaded+=1;}
      }
      s.done=s.done.slice(-MAX_DONE);
      s.uploadedKeys=s.uploadedKeys.slice(-MAX_DONE);
      if(entry.kind==='snapshot'&&s.snapshots[entry.matchId])delete s.snapshots[entry.matchId];
      s.last={ok:true,status:result?.duplicate?'uploaded_duplicate':'uploaded',event:result?.event||entry.type,at:now()};
    });
    await recordUploaded(markers,result,newlyUploaded);
  }

  async function handleFailure(entry,error){
    const terminal=Boolean(error?.terminal);
    const at=now();
    await change(s=>{
      const current=s.queue.find(q=>q.id===entry.id);
      if(!current)return;
      current.attempts=Number(current.attempts||0)+1;
      current.lastError=String(error?.message||error);
      current.lastAttemptAt=at;
      if(terminal){
        s.queue=s.queue.filter(q=>q.id!==entry.id);
        s.dead=[...s.dead.filter(x=>x.id!==entry.id),{...current,rejectedAt:at}].slice(-MAX_DEAD);
        if(entry.kind==='snapshot'&&s.snapshots[entry.matchId])delete s.snapshots[entry.matchId];
        s.last={ok:false,status:'rejected',error:current.lastError,at};
      }else{
        current.next=at+retryDelay(current.attempts);
        s.last={ok:false,status:'retry',error:current.lastError,at};
      }
    });
    await recordFailure(entry,error,terminal);
    if(!terminal)await arm();
  }

  async function drain(){
    if(running)return running;
    running=(async()=>{
      for(let i=0;i<80;i+=1){
        const s=await read();
        const entry=s.queue[0];
        if(!entry)break;
        if(Number(entry.next||0)>now())break; // FIFO: never overtake an earlier failed event.
        try{
          const result=await post(entry.kind==='snapshot'?{markers:entry.markers}:{raw:entry.raw});
          await handleSuccess(entry,result);
        }catch(error){
          await handleFailure(entry,error);
          if(!error?.terminal)break;
        }
      }
    })().finally(()=>{running=null;});
    return running;
  }

  async function diagnostics(){
    const s=await read();
    return{
      queued:s.queue.length,
      snapshots:Object.keys(s.snapshots||{}).length,
      rejected:s.dead.length,
      last:s.last,
      nextRetryAt:s.queue[0]?.next||null
    };
  }

  async function resetDiagnostics(){
    await change(s=>{s.last=null;});
  }

  chrome.alarms.onAlarm.addListener(a=>{if(a.name===ALARM)void drain();});
  chrome.runtime.onStartup.addListener(()=>{void arm().then(drain);});
  chrome.runtime.onInstalled.addListener(()=>{void arm().then(drain);});

  globalThis.HubLiveTransport={enqueue,kick:async()=>{await arm();return drain();},diagnostics,resetDiagnostics};
})();
