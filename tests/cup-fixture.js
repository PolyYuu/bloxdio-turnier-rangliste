// Served only by the offline suite instead of the remote client library.
(() => {
  const role = window.testRole || 'guest';
  let session = role==='guest'?null:{user:{id:'example-user'}};
  const verified=role==='player'||role==='admin';
  const player=(id,name,ranked=false)=>({id,current_name:name,is_ranked:ranked,ranking_experience_enabled:true,
    placement_games:ranked?15:8,competitive_games:ranked?16:8,form:[],rating:ranked?1600:null,peak_rating:ranked?1650:null});
  const owner=player('a','SampleOne'),other=player('b','SampleTwo');
  const cup=(id,name,status,mode)=>({id,name,status,mode,round_count:8,current_round:2,created_at:'2026-08-22T13:00:00Z',starts_at:null,max_players:24});
  const rehearsal='151dd816-17ce-45a8-9b33-8981216a211c',test='d4ff8cb1-79cc-4ff4-88bb-94efaa8677cf';
  const people=(cup)=>[owner,other].map(g=>({id:cup+g.id,name:g.current_name,global_player_id:g.id,tournament_id:cup,team_id:cup==='one'?'duo':null}));
  const scores=(cup)=>[['a','kill'],['a','deathmatch'],['a','win'],['b','deathmatch']].map(([p,type],i)=>({id:cup+i,type,round:2,player_id:cup+p}));
  const tables=window.sampleTables={
    tournaments:[cup(rehearsal,'Training','live',1),cup(test,'Simulation','finished',2),cup('one','Summer Cup','finished',2)],
    players:[...people('one'),...people('two'),{tournament_id:test,global_player_id:'example'}],
    events:[...scores('one'),...scores('two')],teams:[{tournament_id:'one',id:'duo',name:'A + B'}],
    player_directory:[owner,other,player('example','PracticeAccount',true),player('old','ImportOnly')],
    player_career_stats:[{global_player_id:'a',cups:1,total_points:6,ranked_rounds:8}],ranking_fake_profiles:[],rating_rounds:[]
  };
  if(window.testCup)tables.tournaments.unshift(cup('two','Winter Cup',window.testCup,window.testMode||2));
  const calls=window.requests=[], observers={},authEvents=[];
  window.sampleChange=table=>{for(const fn of observers[table]||[])fn({table,new:{}});};
  window.sampleLogout=()=>{session=null;authEvents.forEach(fn=>fn('SIGNED_OUT',null));};
  function from(name){
    let rows=[...(tables[name]||[])],single=false;
    const q={select(){return q;},order(){return q;},range(i,n){rows=rows.slice(i,n+1);return q;},
      limit(n){rows=rows.slice(0,n);return q;},eq(k,v){rows=rows.filter(p=>p[k]===v);return q;},
      in(k,vs){rows=rows.filter(p=>vs.includes(p[k]));return q;},lte(k,n){rows=rows.filter(p=>p[k]<=n);return q;},
      not(){return q;},single(){single=true;return q;},maybeSingle(){single=true;return q;},
      then(done,failed){return Promise.resolve({data:single?(rows[0]||null):rows,error:null}).then(done,failed);}};
    return q;
  }
  async function rpc(name,args={}){
    calls.push({name,args});
    const result=data=>({data,error:null});
    if(name==='get_my_registration_status')return result(verified?{status:'verified',current_name:'SampleOne'}:{status:'pending',code:'DEMO1234'});
    if(name==='my_global_player_id')return result(verified?'a':null);
    if(name==='get_my_profile')return result(verified?{...owner}:null);
    if(name==='is_admin')return result(role==='admin');
    if(name==='get_my_social_state')return result({friends:[],incoming_friend_requests:[],outgoing_friend_requests:[],cup_invites:[],my_registrations:[]});
    if(name==='get_cup_registration_overview')return result([{member_names:['CupMember','CupPartner']}]);
    if(name==='get_my_cup_registration_state'&&window.failState)return {data:null,error:new Error('unavailable')};
    if(name==='search_hub_friend_candidates')return result([other].filter(p=>p.current_name.toLowerCase().includes(args.p_query.toLowerCase())));
    if(name==='admin_get_bloxd_production_health')return result({match:{status:'running',round:2},relay:{online:false}});
    if(name==='get_my_animation_state')return result(null);
    if(name==='admin_get_account_players')return result([owner,other]);
    return result([]);
  }
  const client={rpc,from,auth:{
    async getSession(){return {data:{session}};},onAuthStateChange(fn){authEvents.push(fn);return {data:{subscription:{unsubscribe(){}}}};},
    async signOut(){window.sampleLogout();return {};}},
    channel(){return {on(_,p,fn){(observers[p.table]??=[]).push(fn);return this;},subscribe(){return this;},unsubscribe(){},send(){}};},
    removeChannel(){},removeAllChannels(){}};
  window.supabase={createClient:()=>client};
})();
