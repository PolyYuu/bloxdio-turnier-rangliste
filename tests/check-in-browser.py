"""Exercise the actual page offline. All accounts, IDs, sessions and RPCs are synthetic."""
from pathlib import Path
from urllib.parse import urlparse
import mimetypes,os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
MOCK=r"""
window.calls=[];window.errors=[];
const role=localStorage.role,admin=role==='admin',session=role==='guest'?null:{user:{id:'user'}};
const accounts=['Anka','Ben','Chris'].map((current_name,i)=>({current_name,id:'a'+i,rating:1300,placement_games:8,is_online:i===0,ranking_experience_enabled:true}));
const fakeCup={id:'first',name:'First Tournament',mode:1,status:'finished',current_round:1,editing_round:1,round_count:1,created_at:'2026-01-01',max_players:24};
const from=t=>{let rows=({tournaments:[fakeCup],players:accounts.slice(0,2).map(p=>({id:'c'+p.id,global_player_id:p.id,name:p.current_name,tournament_id:'first'})),player_directory:accounts})[t]||[];
 const chain=new Proxy({}, {get(o,k){
 if(k==='then')return (resolve)=>resolve({data:rows,error:null});
 if(k==='single'||k==='maybeSingle')return ()=>({data:rows[0]||{},error:null});
 return ()=>chain; }});return chain;};
const channel={on(){return this},subscribe(){return this},unsubscribe(){}};
const client={auth:{getSession:async()=>({data:{session}}),onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}}}},from,channel:()=>channel,removeChannel(){},
 rpc:async(name,p)=>{
 calls.push(name);
 if(name==='admin_get_bloxd_identities'){
 if(window.failRead)return {error:'unavailable'};
 return {data:[['a0','Anka'],['a3','NewGuy']].map(([global_player_id,n])=>({global_player_id,current_name:n,last_seen_name:n,bloxd_db_id:'PRIVATE-'+n,last_seen_at:new Date().toISOString()}))};}
 return {data:({my_global_player_id:'a0',is_admin:admin,get_my_profile:accounts[0],get_my_registration_status:{status:'verified'},get_my_social_state:{friends:[]},admin_get_account_players:accounts,admin_get_global_players:accounts})[name]??[]};
 }};
window.supabase={createClient:()=>client};
"""
def serve(route):
    url=urlparse(route.request.url)
    if url.hostname=='cdn.jsdelivr.net':
        return route.fulfill(content_type='application/javascript',body=MOCK)
    if url.hostname=='hub.local':
        path=(ROOT/(url.path.lstrip('/') or 'index.html')).resolve()
        if path.is_relative_to(ROOT) and path.is_file():
            return route.fulfill(path=path,content_type=mimetypes.guess_type(str(path))[0] or 'application/octet-stream')
    route.abort()

def new(browser,lang,width,role):
    context=browser.new_context(viewport={'width':width,'height':920},service_workers='block')
    context.route('**/*',serve)
    page=context.new_page()
    page.add_init_script(f"localStorage.setItem('sg-lang','{lang}');localStorage.role='{role}'")
    page.set_default_timeout(3900)
    page.on('pageerror',lambda e: errors.append(str(e)))
    return context,page

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None)
    for lang in ('de','en','fr'):
        for width in (390,1366):
            errors=[]
            ctx,page=new(browser,lang,width,'admin')
            page.goto('https://hub.local/index.html')
            page.wait_for_selector('#v3AdminPrimaryNav',state='attached')
            page.evaluate("setPage('admin')")
            page.locator('[data-v3-admin-section=players]').click()
            page.wait_for_selector('.hub-link-badge')
            def number(state):return page.locator('[data-link-filter="'+state+'"]').inner_text().split()[-1]
            assert number('all')=='3' and number('linked')=='1' and number('missing')=='2'
            page.select_option('#hubLinkCup','first')
            page.wait_for_function("document.querySelector('[data-link-filter=all]').textContent.endsWith('2')")
            assert number('linked')=='1' and number('missing')=='1'
            page.click('[data-link-filter=missing]')
            assert page.locator('.v3-admin-account-row').count()==1
            page.fill('#v3AdminAccountSearch','Anka')
            assert page.locator('.v3-admin-account-row').count()==0
            page.fill('#v3AdminAccountSearch','Ben')
            assert 'PRIVATE-' not in page.content()
            assert page.locator('#v3AdminPlayersPanel').evaluate("e=>e.scrollWidth<=e.clientWidth+2")
            page.click('[data-v3-manage-global=a1]')
            page.wait_for_selector('.hub-transfer summary')
            assert page.locator('[data-v3-create-account]').is_hidden()
            assert page.locator('[data-v3-admin-password]').is_visible()
            page.click('.hub-transfer summary')
            page.fill('.hub-transfer input','NewGuy')
            page.click('.hub-transfer button')
            page.wait_for_function("document.querySelector('.hub-transfer output').innerText.length>10")
            assert 'PRIVATE-' not in page.content()
            assert not page.evaluate("calls.some(n=>/admin_link|admin_set|admin_rollback/.test(n))")
            page.click('.v3-player-admin-modal [data-v3-close]')
            page.evaluate("window.failRead=true")
            page.click('[data-refresh]')
            page.wait_for_selector('[data-link-filter=unknown]')
            assert number('unknown')=='2' and number('missing')=='0'
            assert not errors,errors
            ctx.close()
            ctx,page=new(browser,lang,width,'guest')
            page.goto('https://hub.local/register.html')
            page.click('#returnLabel')
            assert page.locator('#returnCopy').inner_text().strip()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
            page.click('#returnLogin')
            page.wait_for_selector('#v3AuthModal')
            page.click('.hub-return summary')
            assert 'lobby=1' in page.locator('.hub-return a').get_attribute('href')
            assert not page.locator('.hub-links').count()
            assert 'admin_get_bloxd_identities' not in page.evaluate('calls')
            assert not errors,errors
            ctx.close()
            print('PASS',lang,width)
    browser.close()
