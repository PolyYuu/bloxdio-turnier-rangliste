/* Shared by the HUB, PLAY, map intros and round overlays. Presentation only.
 * Admin actions, permissions, player history and scoring stay server-side.
 */
(function (root) {
  'use strict';
  // These are fixed historical fixtures. Never infer test status from a display name.
  const rehearsal = '151dd816-17ce-45a8-9b33-8981216a211c';
  const ratingFixtures = [
    'd4ff8cb1-79cc-4ff4-88bb-94efaa8677cf',
    '919f9ed0-d555-4c21-a68c-adf065aef962'
  ];
  const fixtures = new Set([rehearsal, ...ratingFixtures]);
  const isFixture = id => fixtures.has(id);
  const visible = cup => !!cup && !isFixture(cup.id) &&
    ['registration', 'live', 'finished'].includes(cup.status);
  const isOpen = (cup, now = Date.now()) => visible(cup) && cup.status === 'registration' &&
    (!cup.registration_opens_at || Date.parse(cup.registration_opens_at) <= now) &&
    (!cup.registration_closes_at || Date.parse(cup.registration_closes_at) > now);
  const date = cup => Date.parse(cup.starts_at || cup.created_at || '') || 0;
  function selectLive(cups, requested) {
    const active = (cups || []).filter(cup => visible(cup) && cup.status === 'live');
    return active.find(cup => cup.id === requested) || active[0] || null;
  }
  function registration(cups, now = Date.now()) {
    return cups.filter(cup => isOpen(cup, now)).sort((a,b) => date(a)-date(b))[0] || null;
  }
  function preferred(cups) {
    const list = cups.filter(visible);
    return selectLive(list) || registration(list) ||
      list.find(cup => cup.status === 'registration') ||
      list.sort((a,b) => date(b)-date(a))[0] || null;
  }
  // Bloxd solo matches can have no team rows. Create a view model only for PLAY.
  function playRoster(cup, teams, players) {
    if (Number(cup.mode) !== 1) return {teams, players};
    const solo = players.map(p => ({...p, team_id: 'solo-' + p.id}));
    return {players: solo, teams: solo.map(p => ({id:p.team_id, name:p.name}))};
  }
  // Keep the 2026 scoring fixtures out of public rankings. A real entrant who
  // also helped test gets their real profile back. Never hide a player by name.
  async function fixturePlayers(client) {
    const {data, error} = await client.from('players').select('global_player_id')
      .in('tournament_id', ratingFixtures);
    if (error) throw error;
    const ids = new Set((data || []).map(p => p.global_player_id).filter(Boolean));
    if (ids.size) {
      const actual = await client.from('players').select('global_player_id,tournament_id')
        .in('global_player_id', [...ids]);
      if (actual.error) throw actual.error;
      for (const p of actual.data || []) if (!isFixture(p.tournament_id)) ids.delete(p.global_player_id);
    }
    return ids;
  }
  async function eventsFor(client, players, throughRound) {
    const ids=players.map(p=>p.id);
    const events=[];
    if(!ids.length)return events;
    for(let offset=0;;offset+=500){
      let query=client.from('events').select('id,player_id,round,type,points,created_at').in('player_id',ids);
      if(throughRound!=null)query=query.lte('round',throughRound);
      const page=await query.order('round').order('created_at').order('id').range(offset,offset+499);
      if(page.error)throw page.error;
      events.push(...(page.data||[]));
      if((page.data||[]).length<500)return events;
    }
  }
  const api = Object.freeze({isFixture, visible, isOpen, selectLive, registration, preferred, playRoster, fixturePlayers, eventsFor});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HubCompetition = api;
})(globalThis);
