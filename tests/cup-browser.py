"""Full pages, temporary browser context, mocked Supabase and zero external requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,mimetypes
from urllib.parse import urlparse
root=Path(__file__).resolve().parents[1]
url='https://hub.example/'
def setup(browser,role='guest',status='',mode=2,width=1320,language='de',path='index.html#overview'):
    ctx=browser.new_context(viewport={'width':width,'height':910},locale=language,service_workers='block',reduced_motion='reduce')
    ctx.add_init_script('localStorage.setItem("sg-lang",'+json.dumps(language)+'); window.testRole='+json.dumps(role)+'; window.testCup='+json.dumps(status)+'; window.testMode='+str(mode)+';')
    errors=[]
    games=[]
    def intercept(route):
        req=route.request
        uri=urlparse(req.url)
        if uri.hostname=='cdn.jsdelivr.net' and 'supabase' in uri.path:
            return route.fulfill(path=root/'tests/cup-fixture.js',content_type='application/javascript')
        if uri.hostname=='bloxd.io':games.append(uri.path)
        if uri.hostname=='hub.example':
            file=(root/(uri.path.lstrip('/') or 'index.html')).resolve()
            if file.is_relative_to(root) and file.is_file():
                return route.fulfill(path=file,content_type=mimetypes.guess_type(str(file))[0] or 'application/octet-stream')
            errors.append('Missing '+uri.path)
        if req.method!='GET':errors.append('Unexpected external request')
        return route.fulfill(body='',content_type='text/css' if req.resource_type=='stylesheet' else 'text/html')
    ctx.route('**/*',intercept)
    page=ctx.new_page()
    page.games=games
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e: errors.append(str(e)[:160]))
    page.on('console',lambda msg:errors.append(str(msg.text)[:150]) if msg.type=='error' else None)
    page.goto(url+path,wait_until='domcontentloaded')
    if path.startswith('index'):
        page.wait_for_function('!document.documentElement.classList.contains("hub-live-booting")')
    page.wait_for_timeout(240)
    return page,errors
def launch(p):
    return p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--disable-gpu','--disable-software-rasterizer'])

checks=0
def check(ok, label):
    global checks
    assert ok, label
    checks+=1

def begin(b,role='guest',status='',mode=1,width=1280,language='de',path='index.html#cup'):
    p,err=setup(b,role,status,mode,width,language,path)
    p.problems=err
    check(p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'layout '+role+' '+language+' '+str(width))
    return p

def finish(p):
    p.wait_for_timeout(120)
    check(not p.problems, str(p.problems[:3]))
    p.context.close()

def cases(b):
    def public():
        for lang,w in [('de',390),('en',1320),('fr',390)]:
            p=begin(b,language=lang,width=w,path='index.html#overview')
            body=p.locator('body').inner_text().lower()
            check('summer cup' in body and 'sampleone' in body, 'real cup fallback')
            check(all(k not in body for k in ['simulation','training','practiceaccount','stalker_curry']),'no sample data')
            check(p.locator('#cupSelect option').count()==1,'one public cup')
            check(not p.locator('[data-hub-play-link]').is_visible(),'no guest PLAY')
            check(p.locator('#loginDemoButton').is_visible(),'login visible')
            p.locator('.primary-nav [data-route=cup]').click()
            check(p.locator('#cupTeamRows .cup-points').first.inner_text()=='9','team sum')
            p.locator('[data-cup-tab=individual]').click()
            check(p.locator('#cupIndividualRows .cup-points').all_text_contents()==['6','3'],'individual points')
            p.locator('#cupIndividualRows [data-v3-cup-player-id]').first.click()
            p.locator('#cupPlayerCardWrap [data-profile-player]').click()
            p.wait_for_selector('#v3ProfilePlacement')
            check('8 / 15' in p.locator('#v3ProfilePlacement').inner_text(),'real placements')
            check(not p.evaluate('HubV3.live.player'),'public visitor stays logged out')
            check(not p.locator('#editAvatarButton').is_visible(),'guest cannot edit')
            p.locator('.primary-nav [data-route=cup]').click()
            p.locator('#cupIndividualRows [data-v3-cup-player-id]').last.click()
            check('SampleTwo' in p.locator('#cupPlayerDetailTitle').text_content(),'second profile')
            finish(p)
    def translations():
        p=begin(b,language='en',path='index.html#overview')
        for lang,text in [('de','Anmelden'),('fr','Se connecter'),('en','Log in')]:
            p.click('#languageButton')
            p.click(f'#languageMenu [data-lang="{lang}"]')
            check(p.locator('#loginDemoButton').text_content()==text, 'header translated '+lang)
            check(p.locator('#languageButton').get_attribute('aria-expanded')=='false','menu state')
            check(not p.locator('.next-cup-cta').is_visible(),'no inactive signup')
            check(not p.locator('.cup-priority em').inner_text().strip(),'no stale live status')
        finish(p)
    def access():
        for page in ['profile','admin']:
            p=begin(b,path='index.html#'+page)
            check(p.url.endswith('#overview'),'guest direct route '+page)
            check(not p.locator('[data-page=admin]').is_visible(),'admin protected')
            check(not p.locator('[data-page=profile]').is_visible(),'no demo profile')
            finish(p)
        p=begin(b,'pending','registration',path='index.html#pending')
        check(p.locator('#hubPendingPage').is_visible(),'pending status page')
        check(p.locator('[data-hub-play-link]').get_attribute('aria-disabled')=='true','pending PLAY disabled')
        check(p.locator('#hubPendingPage a[href*="1.0.13.zip"]').count()>=1,'current extension download')
        p.locator('.primary-nav [data-route=cup]').click()
        check(not p.locator('.registration-hero [data-open-register]').is_visible(),'pending cannot sign up')
        finish(p)
        p=begin(b,'guest','registration',width=390)
        p.locator('.registration-hero [data-open-register]').click()
        check(p.locator('#v3AuthModal').is_visible(),'login required')
        finish(p)
        p=begin(b,path='register.html',width=390)
        p.fill('#registrationCode','123')
        p.click('#submitBloxd')
        check(bool(p.locator('#message').text_content()),'reject short codes')
        finish(p)
    def signup():
        for mode,lang in [(1,'de'),(2,'en'),(2,'fr')]:
            p=begin(b,'player','registration',mode,390 if lang!='en' else 1280,lang)
            check(p.locator('.registration-meter b').text_content()=='2','registered members')
            if mode==1:
                check('Solo-Cup' in p.locator('#upcomingCupView ol').inner_text(),'solo instructions')
            p.locator('.registration-hero [data-open-register]').click()
            p.wait_for_selector('#v3RegForm')
            check(not p.evaluate('requests.some(r=>r.name==="create_cup_registration")'),'opening is read-only')
            button=p.locator('#v3RegForm button[type=submit]')
            if mode>1:
                field=p.locator('.hub-slot input')
                field.fill('ImportOnly')
                p.wait_for_function('document.querySelector(".hub-mates").textContent.length>0')
                check(button.is_disabled() and not p.locator('.hub-mates button').count(),'exclude nonaccounts')
                field.fill('Sample')
                p.locator('.hub-mates button').click()
                check(field.input_value()=='SampleTwo' and button.is_enabled(),'real account selected')
            button.click()
            p.wait_for_selector('#v3RegForm',state='detached')
            calls=p.evaluate('requests.filter(r=>r.name==="create_cup_registration").map(r=>r.args)')
            check(calls==[{'p_tournament_id':'two','p_invited_player_ids':['b'] if mode>1 else []}], 'one correct request')
            finish(p)
        p=begin(b,'player','registration')
        p.locator('.registration-hero [data-open-register]').click()
        p.wait_for_selector('#v3RegForm')
        p.evaluate('sampleLogout()')
        check(not p.locator('#v3RegForm').count(),'logout closes signup')
        check(not p.evaluate('requests.some(r=>r.name==="create_cup_registration")'),'no stale signups')
        finish(p)
    def scoring():
        p=begin(b,'guest','live')
        check(p.locator('#cupSelect').input_value()=='two','real live selected')
        check(p.locator('#cupIndividualRows').is_visible(),'solo tab')
        check(p.locator('#roundSummary').inner_text().lower().count('rundensieger')==1,'one winner')
        p.locator('#cupIndividualRows [data-v3-cup-player-id]').first.click()
        check('SampleTwo' not in p.locator('#cupPlayerDetailSummary').text_content(),'no other solo team mates')
        p.locator('#cupPlayerDetailModal .modal-close').click()
        p.locator('[data-cup-tab=rounds]').click()
        p.locator('[data-v3-cup-round="1"]').click()
        p.evaluate("sampleTables.events.push({id:'extra',player_id:'twoa',type:'kill',round:2});sampleChange('events')")
        p.wait_for_function('document.querySelector("#cupIndividualRows .cup-points").textContent==="7"')
        check(p.locator('#roundPicker .active').text_content()=='1','viewed round preserved')
        check('rundensieger' not in p.locator('#roundSummary').inner_text().lower(),'no winner inferred')
        p.select_option('#cupSelect','one')
        p.evaluate("sampleChange('events')")
        p.wait_for_timeout(450)
        check(p.locator('#cupSelect').input_value()=='one','selected past Cup preserved')
        finish(p)
    def administration():
        p=begin(b,'admin','live',path='index.html#admin')
        check(p.locator('#v3AdminCupSelect option').count()==4,'admin retains test cups')
        check(p.locator('#v3AdminCupSelect').text_content().count('[TEST]')==2,'admin test labels')
        p.locator('[data-page=admin] [data-i18n="admin.createCup"]').click()
        check(p.locator('#v3CupCreate select[name=status]').input_value()=='draft','new cups begin as drafts')
        check(not p.evaluate('requests.some(r=>r.name==="admin_create_cup")'),'no unconfirmed create')
        p.locator('.v3-modal-backdrop:has(#v3CupCreate) [data-v3-close]').click()
        p.locator('#v3LiveSyncButton').click()
        check(p.locator('#v3LiveSyncKey').get_attribute('type')=='password','key hidden')
        check('Snapshot und END' in p.locator('.v3-live-health').text_content(),'incomplete match notice')
        p.evaluate('sampleLogout()')
        check(not p.locator('#v3LiveSyncKey').count(),'key cleared')
        check(not p.locator('[data-page=admin]').is_visible(),'admin closed')
        finish(p)
    def play():
        for role,expected in [('player','play.html'),('guest','#overview'),('pending','#pending')]:
            p=begin(b,role,'live',path='play.html')
            p.wait_for_url('**/*'+expected)
            check(len(p.games)==(1 if role=='player' else 0),'game loaded only for a verified user')
            if role=='player':
                board=' '.join(p.locator('body').inner_text().lower().split())
                check('winter cup' in board and 'training' not in board,'PLAY chooses live')
                check('6 pts' in board and '3 pts' in board,'PLAY solo score')
            else:check('play.html' not in p.url,'PLAY requires verified account')
            finish(p)
    failed=[]
    for f in [public,translations,access,signup,scoring,administration,play]:
        try:
            f()
            print('PASS',f.__name__)
        except Exception as e:
            import traceback
            failed.append(f.__name__)
            traceback.print_exc(limit=2)
            for ctx in b.contexts:
                for page in ctx.pages:print('problems',getattr(page,'problems',[])[:3])
                ctx.close()
    print(checks,'browser assertions, failures',failed)
    assert not failed

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=launch(pw)
        cases(browser)
        browser.close()
