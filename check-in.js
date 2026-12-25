/* Admin check-in. Only the server determines who may read identities.
 * Never equate a HUB login or the online indicator with a permanent link.
 * Keep platform IDs out of the DOM, logs, local storage and copied summaries.
 */
(function(root){
  'use strict';
  const limit=500;
  const normal=name=>String(name||'').trim().toLowerCase();
  const states=['all','linked','missing','review','unknown'];
  const labels={
    all:['All','Alle','Tous'],
    linked:['Linked','Verknüpft','Lié'],
    missing:['Not linked','Nicht verknüpft','Non lié'],
    review:['Check','Prüfen','À vérifier'],
    unknown:['Unknown','Unbekannt','Inconnu']
  };
  function group(rows){
    if(!Array.isArray(rows)||rows.some(r=>!r?.global_player_id||!r.bloxd_db_id))return null;
    const groups=new Map();
    for(const row of rows){
      const id=row.global_player_id;
      const item=groups.get(id)||{count:0,name:row.last_seen_name,at:row.last_seen_at};
      item.count++;
      groups.set(id,item);
    }
    return {groups,complete:rows.length<limit};
  }
  function status(account,ids){
    if(!ids?.complete)return 'unknown';
    const entry=ids.groups.get(account.id);
    if(!entry)return 'missing';
    return entry.count===1&&normal(entry.name)===normal(account.current_name)?'linked':'review';
  }
  function assess(target,name,rows,accounts,now=Date.now()){
    const ids=group(rows);
    if(!ids?.complete||!Array.isArray(accounts))return 'unknown';
    if(accounts.filter(a=>a.id===target.id&&a.current_name===target.current_name).length!==1)return 'changed';
    if(status(target,ids)!=='missing')return 'bound';
    if(!normal(name)||normal(name)===normal(target.current_name))return 'same';
    const hits=rows.filter(r=>normal(r.last_seen_name)===normal(name)||normal(r.current_name)===normal(name));
    if(!hits.length)return 'none';
    const source=hits[0];
    if(hits.length!==1||ids.groups.get(source.global_player_id).count!==1||
       normal(source.last_seen_name)!==normal(source.current_name)||
       accounts.some(a=>a.id===source.global_player_id||normal(a.current_name)===normal(name)))return 'conflict';
    const age=now-Date.parse(source.last_seen_at);
    if(!Number.isFinite(age)||age<0||age>=600000)return 'stale';
    return 'observed';
  }
  const explanations={
    unknown:['Check unavailable. Try again.','Prüfung nicht verfügbar. Erneut versuchen.','Vérification indisponible. Réessayer.'],
    changed:['The account changed. Reload the list.','Das Konto hat sich geändert. Liste aktualisieren.','Le compte a changé. Actualise la liste.'],
    bound:['Already linked. Never overwrite this link.','Verknüpfung vorhanden. Diese Zuordnung muss zuerst separat geprüft werden.','Lien existant. Vérifie-le séparément avant toute modification.'],
    same:['Use the original account for a regular check-in.','Für den bisherigen Namen den Originalaccount zum Check-in verwenden.','Utilise le compte d’origine pour ce nom.'],
    none:['No identity found. Check the lobby and relay.','Kein Nachweis gefunden. Lobby und Übertragung prüfen.','Identité introuvable. Vérifie le salon et le relais.'],
    conflict:['Conflicting name or account. Stop and review.','Name oder Konto bereits belegt oder mehrdeutig. Zuordnung gesperrt.','Nom ou compte ambigu ou déjà utilisé. Liaison bloquée.'],
    stale:['No recent activity. Check ownership before requesting a fresh observation.','Keine aktuelle Sichtung. Erst Inhaberschaft klären, dann einen frischen Nachweis anfordern.','Aucune activité récente. Confirme d’abord le propriétaire.'],
    observed:['Recent activity found. The organiser must verify ownership, signed proof and empty source before separately approving a transfer.','Aktuelle Sichtung gefunden. Vor der separaten Freigabe müssen Inhaberschaft, signierter Nachweis und das leere Quellprofil geprüft werden.','Activité récente. Le propriétaire, la preuve signée et le profil source vide restent à vérifier avant toute autorisation.']
  };
  async function identities(api){
    const {data,error}=await api.client.rpc('admin_get_bloxd_identities',{p_limit:limit});
    if(error)throw error;
    return data;
  }
  async function snapshot(api,cup){
    const [ids,roster]=await Promise.all([
      identities(api).then(group).catch(()=>null),
      cup ? (async()=>{
        const {data,error}=await api.client.from('players').select('global_player_id').eq('tournament_id',cup);
        if(error||!Array.isArray(data))return null;
        return new Set(data.map(p=>p.global_player_id).filter(Boolean));
      })().catch(()=>null) : null
    ]);
    return {ids,roster,cup};
  }
  function controls(panel,cups,copy,reload){
    if(!panel)return;
    let bar=panel.querySelector('.hub-links');
    if(!bar){
      bar=document.createElement('div');bar.className='hub-links';
      bar.innerHTML='<div class="hub-link-tools"><label><span></span><select id="hubLinkCup"></select></label><div class="hub-filters" role="group"></div><button type="button" class="ghost-button" data-refresh></button></div><div class="hub-link-note" role="status"></div>';
      panel.querySelector('header').after(bar);
      bar.querySelector('select').onchange=()=>reload(true);
      bar.querySelector('[data-refresh]').onclick=()=>reload(true);
      bar.querySelector('.hub-filters').onclick=e=>{
        const state=e.target.closest('button')?.dataset.linkFilter;
        if(!states.includes(state))return;
        bar.dataset.filter=state;reload(false);
      };
    }
    const select=bar.querySelector('select'), prev=select.value;
    const options=[['',copy('All HUB accounts','Alle HUB-Konten','Tous les comptes HUB')],...cups.map(c=>[c.id,c.name])];
    if(JSON.stringify(options)!==bar.dataset.options){
      select.replaceChildren(...options.map(([id,text])=>new Option(text,id)));
      select.value=options.some(o=>o[0]===prev)?prev:'';
      bar.dataset.options=JSON.stringify(options);
    }
    bar.querySelector('label span').textContent=copy('Roster','Teilnehmerkreis','Participants');
    bar.querySelector('.hub-filters').setAttribute('aria-label',copy('Bloxd connection','Bloxd-Verknüpfung','Lien Bloxd'));
    bar.querySelector('[data-refresh]').textContent=copy('Refresh','Aktualisieren','Actualiser');
  }
  function filter(panel,accounts,data,copy){
    const bar=panel?.querySelector?.('.hub-links');
    if(!bar)return accounts;
    const missing=bar.querySelector('select').value && (!data?.roster||data.cup!==bar.querySelector('select').value);
    const list=missing?[]:accounts.filter(p=>!data?.cup||data.roster?.has(p.id));
    const rows=list.map(p=>({...p,linkState:status(p,data?.ids)}));
    const active=bar.dataset.filter||'all';
    const buttons=bar.querySelector('.hub-filters');
    for(const key of states){
      const count=key==='all'?rows.length:rows.filter(p=>p.linkState===key).length;
      let btn=buttons.querySelector('[data-link-filter="'+key+'"]');
      if(!btn){btn=document.createElement('button');btn.type='button';btn.dataset.linkFilter=key;buttons.append(btn);}
      btn.hidden=!count&&['review','unknown'].includes(key)&&active!==key;
      btn.setAttribute('aria-pressed',String(active===key));
      btn.textContent=copy(...labels[key])+' '+count;
    }
    bar.querySelector('.hub-link-note').textContent=missing?copy('Roster unavailable. Refresh to retry.','Teilnehmerliste nicht verfügbar. Bitte aktualisieren.','Liste indisponible. Actualise la page.'):
      !data?.ids?.complete?copy('Link status incomplete. Do not assign new identities.','Status unvollständig. Keine neue Zuordnung vornehmen.','État incomplet. Ne crée aucun lien.'):
      copy('Permanent Bloxd links for HUB accounts in this selection. Search narrows the list below.','Dauerhafte Bloxd-Verknüpfungen der ausgewählten HUB-Konten. Die Suche filtert die Liste darunter.','Liens Bloxd permanents des comptes sélectionnés. La recherche filtre la liste ci-dessous.');
    return active==='all'?rows:rows.filter(p=>p.linkState===active);
  }
  function badge(state,copy){
    if(!states.includes(state)||state==='all')return '';
    return '<span class="hub-link-badge" data-state="'+state+'">Bloxd · '+copy(...labels[state])+'</span>';
  }
  function edit(modal,player,api,copy,current){
    const shell=modal.querySelector('.v3-admin-player-head');
    const card=document.createElement('section');card.className='hub-transfer';
    card.innerHTML='<strong></strong><p></p><details><summary></summary><p></p><div><input maxlength="64" autocomplete="off" spellcheck="false"><button class="ghost-button" type="button"></button></div><output role="status"></output></details>';
    shell.after(card);
    const input=card.querySelector('input'),btn=card.querySelector('button'),result=card.querySelector('output');
    const same=()=>current()&&modal.isConnected;
    card.querySelector('strong').textContent=copy('Checking Bloxd link…','Bloxd-Verknüpfung wird geprüft…','Vérification du lien Bloxd…');
    card.querySelector('p').textContent=copy('Returning player? Keep the existing HUB login and stats. Use the original Bloxd account in the tournament lobby.','Für Rückkehrer bleiben HUB-Login und Statistik erhalten. Zum Check-in mit dem ursprünglichen Bloxd-Konto die Turnierlobby betreten.','Un ancien joueur garde son compte HUB et ses stats. Rejoins le salon avec le compte Bloxd d’origine.');
    card.querySelector('summary').textContent=copy('Lost Bloxd access? Check replacement','Bloxd-Zugang verloren? Wechsel prüfen','Accès Bloxd perdu ? Vérifier le remplacement');
    card.querySelector('details p').textContent=copy('Read-only. Only check a new name after confirming ownership. No second HUB account.','Nur Lesezugriff. Erst die Inhaberschaft klären, dann den neuen Namen prüfen. Kein zweites HUB-Konto erstellen.','Lecture seule. Confirme le propriétaire avant de vérifier le nouveau nom. Ne crée pas de deuxième compte HUB.');
    input.placeholder=copy('New Bloxd name','Neuer Bloxd-Name','Nouveau nom Bloxd');
    input.setAttribute('aria-label',input.placeholder);
    btn.textContent=copy('Check','Prüfen','Vérifier');
    let revision=0;
    input.oninput=()=>{revision++;result.textContent='';btn.disabled=false;};
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();btn.click();}};
    btn.onclick=async()=>{
      if(!same()||btn.disabled)return;
      const value=input.value,seq=++revision;
      btn.disabled=true;result.textContent='…';
      let outcome='unknown';
      try{
        const [rows,accounts]=await Promise.all([identities(api),api.adminGetAccountPlayers()]);
        outcome=assess(player,value,rows,accounts);
      }catch{}
      if(!same()||seq!==revision)return;
      result.textContent=copy(...explanations[outcome])+' '+copy('No changes made.','Nichts geändert.','Aucune modification.');
      btn.disabled=false;
    };
    Promise.all([identities(api).then(group).catch(()=>null),api.adminGetAccountPlayers().catch(()=>null)]).then(([ids,accounts])=>{
      if(!same())return;
      const s=status(player,ids);
      card.querySelector('strong').innerHTML=badge(s,copy);
      const has=accounts?.some(p=>p.id===player.id);
      card.querySelector('details').hidden=!has||s!=='missing';
      const create=modal.querySelector('[data-v3-create-account]'),reset=modal.querySelector('[data-v3-admin-password]');
      create.hidden=!accounts||has;reset.hidden=!has;
      if(s==='review')card.querySelector('p').textContent=copy(...explanations.conflict);
      if(!has)card.querySelector('p').textContent=accounts?copy('Historical profile without a HUB login.','Historisches Profil ohne HUB-Login.','Profil historique sans compte HUB.'):copy(...explanations.unknown);
    });
    card.querySelector('details').hidden=true;
    const area=modal.querySelector('.v3-admin-password');
    area.querySelectorAll('button').forEach(button=>button.hidden=true);
    const hint=document.createElement('small');area.prepend(hint);
    hint.textContent=copy('Confirm ownership before setting a temporary password. Share it privately and have the player change it after signing in.','Vor der Passwortvergabe Inhaberschaft prüfen. Ein temporäres Passwort privat mitteilen und nach dem Login ändern lassen.','Confirme le propriétaire. Transmets le mot de passe temporaire en privé et demande au joueur de le changer dès sa connexion.');
  }
  const api={group,status,assess,snapshot,controls,filter,badge,edit};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.HubCheckIn=Object.freeze(api);
})(globalThis);
