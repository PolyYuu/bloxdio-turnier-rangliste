(() => {
  'use strict';

  const api = window.HubAPI;
  const core = window.HubV3;
  if (!api || !core || !api.client) return;

  const live = core.live || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const CACHE_KEY = 'hub_pending_registration';

  const COPY = {
    en: {
      pending:'VERIFICATION PENDING', account:'ACCOUNT', myProfile:'MY PROFILE', changePassword:'CHANGE PASSWORD', logout:'LOG OUT',
      playerProfile:'PLAYER PROFILE', bloxdName:'Bloxd.io name', verification:'BLOXD VERIFICATION', statsHidden:'STATISTICS NOT VISIBLE YET',
      statsText:'Your statistics, rating and previous tournaments become visible as soon as you are verified. Until then, your 8-character code is your HUB identifier.',
      viewStatus:'VIEW VERIFICATION STATUS', overviewTitle:'VERIFICATION PENDING',
      overviewText:'Your account has been created. You need to wait until your account is finally verified before you can view your stats or participate in tournaments.',
      viewProfile:'GO TO FINAL VERIFICATION',
      passwordTitle:'Change password', newPassword:'New password', confirmPassword:'Repeat password', savePassword:'SAVE PASSWORD', cancel:'CANCEL',
      passwordShort:'Password must be at least 8 characters long.', passwordMismatch:'Passwords do not match.', passwordSaved:'Password changed.', passwordError:'Password could not be changed.', blocked:'This feature becomes available after your Bloxd verification.',
      pendingIntro:'Your HUB account has been created successfully. Your player name, stats, tournament history and friends become visible after verification.',
      registration:'YOUR REGISTRATION', pendingTitle:'Verification pending', pendingText:'Your account was created successfully. This registration code belongs to your Pending account and stays visible until verification has been completed.',
      yourCode:'YOUR REGISTRATION CODE', copyCode:'COPY CODE', checkStatus:'CHECK STATUS', pendingNote:'Your verification is still pending. Once your permanent Bloxd ID has been confirmed, your profile is unlocked automatically.',
      copied:'Code copied.', copyFail:'Could not copy the code.', noCode:'No registration code is available for this account.', statusError:'Could not load verification status.',
      bridgeEyebrow:'INSTANT VERIFICATION', bridgeTitle:'Verify your account right now?', bridgeBadge:'GOOGLE CHROME',
      bridgeText:'If you do not want to wait for an admin to unlock your account, you can verify it yourself immediately. Install HUB Verify and open Bloxd.io once in Google Chrome. After a few seconds, the extension detects your verification data and confirms your account automatically. HUB Verify acts as a secure bridge between Bloxd.io and the HUB so we can confirm that the Bloxd account really belongs to you.',
      bridgeBrowser:'Google Chrome is currently recommended. Microsoft Edge and Brave are also Chromium-based and can generally use Chrome extensions, but HUB Verify has not yet been officially tested there.',
      bridgeTutorial:'TUTORIAL', bridgeDownload:'DOWNLOAD EXTENSION', bridgeOpenBloxd:'OPEN BLOXD.IO',
      bridgeNote:'After successful verification, your Pending account is unlocked automatically.',
      untilThen:'Until then', untilText:'You can already use the HUB. Your player name, stats and account-bound features unlock automatically once verification is complete.', backHub:'TO OVERVIEW'
    },
    de: {
      pending:'VERIFIZIERUNG AUSSTEHEND', account:'ACCOUNT', myProfile:'MEIN PROFIL', changePassword:'PASSWORT ÄNDERN', logout:'LOG OUT',
      playerProfile:'SPIELERPROFIL', bloxdName:'Bloxd.io Name', verification:'BLOXD VERIFIZIERUNG', statsHidden:'STATISTIKEN NOCH NICHT SICHTBAR',
      statsText:'Deine Statistiken, dein Rating und deine bisherigen Turniere werden sichtbar, sobald du verifiziert wurdest. Bis dahin ist dein 8-Zeichen-Code deine HUB-Kennung.',
      viewStatus:'VERIFIZIERUNGSSTATUS ANSEHEN', overviewTitle:'VERIFIZIERUNG AUSSTEHEND',
      overviewText:'Dein Account wurde angelegt. Du musst warten, bis dein Account final verifiziert wurde, bevor du deine Stats einsehen und an Turnieren teilnehmen kannst.',
      viewProfile:'ZUR FINALEN VERIFIZIERUNG',
      passwordTitle:'Passwort ändern', newPassword:'Neues Passwort', confirmPassword:'Passwort wiederholen', savePassword:'PASSWORT SPEICHERN', cancel:'ABBRECHEN',
      passwordShort:'Das Passwort muss mindestens 8 Zeichen lang sein.', passwordMismatch:'Die Passwörter stimmen nicht überein.', passwordSaved:'Passwort wurde geändert.', passwordError:'Passwort konnte nicht geändert werden.', blocked:'Diese Funktion wird nach deiner Bloxd-Verifizierung freigeschaltet.',
      pendingIntro:'Dein HUB-Account ist erfolgreich angelegt, dein Spielername, deine Stats, Turnierhistorie und Freunde werden erst nach der Verifizierung sichtbar.',
      registration:'DEINE REGISTRIERUNG', pendingTitle:'Verifizierung ausstehend', pendingText:'Dein Account wurde erfolgreich erstellt. Dieser Registrierungscode gehört zu deinem Pending-Account und bleibt sichtbar, solange die Verifizierung noch nicht abgeschlossen ist.',
      yourCode:'DEIN REGISTRIERUNGSCODE', copyCode:'CODE KOPIEREN', checkStatus:'STATUS PRÜFEN', pendingNote:'Deine Verifizierung steht noch aus. Sobald deine permanente Bloxd-ID bestätigt wurde, wird dein Profil automatisch freigeschaltet.',
      copied:'Code kopiert.', copyFail:'Kopieren war nicht möglich.', noCode:'Für diesen Account ist kein Registrierungscode verfügbar.', statusError:'Status konnte nicht geladen werden.',
      bridgeEyebrow:'SOFORT VERIFIZIEREN', bridgeTitle:'Jetzt sofort verifizieren?', bridgeBadge:'GOOGLE CHROME',
      bridgeText:'Wenn du nicht auf die Freigabe durch einen Admin warten möchtest, kannst du deinen Account sofort selbst verifizieren. Installiere dafür HUB Verify und öffne Bloxd.io einmal in Google Chrome. Nach wenigen Sekunden erkennt die Extension deine Verifizierungsdaten und bestätigt deinen Account automatisch. HUB Verify dient dabei als sichere Brücke zwischen Bloxd.io und dem HUB, damit wir bestätigen können, dass der Bloxd-Account wirklich zu dir gehört.',
      bridgeBrowser:'Aktuell empfehlen wir Google Chrome. Microsoft Edge und Brave basieren ebenfalls auf Chromium und können Chrome-Erweiterungen grundsätzlich verwenden. HUB Verify wurde dort bisher allerdings noch nicht offiziell getestet.',
      bridgeTutorial:'TUTORIAL', bridgeDownload:'EXTENSION HERUNTERLADEN', bridgeOpenBloxd:'BLOXD.IO ÖFFNEN',
      bridgeNote:'Nach erfolgreicher Verifizierung wird dein Pending-Account automatisch freigeschaltet.',
      untilThen:'Bis dahin', untilText:'Du kannst den HUB bereits nutzen. Dein Spielername, deine Stats und accountgebundene Funktionen werden automatisch freigeschaltet, sobald die Verifizierung abgeschlossen ist.', backHub:'ZUR OVERVIEW'
    },
    fr: {
      pending:'VÉRIFICATION EN ATTENTE', account:'COMPTE', myProfile:'MON PROFIL', changePassword:'CHANGER LE MOT DE PASSE', logout:'SE DÉCONNECTER',
      playerProfile:'PROFIL DU JOUEUR', bloxdName:'Nom Bloxd.io', verification:'VÉRIFICATION BLOXD', statsHidden:'STATISTIQUES PAS ENCORE VISIBLES',
      statsText:'Tes statistiques, ton rating et tes tournois précédents deviennent visibles dès que tu es vérifié. Jusque-là, ton code à 8 caractères est ton identifiant HUB.',
      viewStatus:'VOIR LE STATUT DE VÉRIFICATION', overviewTitle:'VÉRIFICATION EN ATTENTE',
      overviewText:'Ton compte a été créé. Tu dois attendre la vérification finale avant de pouvoir consulter tes statistiques ou participer aux tournois.',
      viewProfile:'VERS LA VÉRIFICATION FINALE',
      passwordTitle:'Changer le mot de passe', newPassword:'Nouveau mot de passe', confirmPassword:'Répéter le mot de passe', savePassword:'ENREGISTRER', cancel:'ANNULER',
      passwordShort:'Le mot de passe doit contenir au moins 8 caractères.', passwordMismatch:'Les mots de passe ne correspondent pas.', passwordSaved:'Mot de passe modifié.', passwordError:'Impossible de modifier le mot de passe.', blocked:'Cette fonction sera disponible après ta vérification Bloxd.',
      pendingIntro:'Ton compte HUB a bien été créé. Ton nom de joueur, tes statistiques, ton historique de tournois et tes amis seront visibles après la vérification.',
      registration:'TON INSCRIPTION', pendingTitle:'Vérification en attente', pendingText:'Ton compte a bien été créé. Ce code d’inscription appartient à ton compte en attente et reste visible jusqu’à la fin de la vérification.',
      yourCode:'TON CODE D’INSCRIPTION', copyCode:'COPIER LE CODE', checkStatus:'VÉRIFIER LE STATUT', pendingNote:'Ta vérification est toujours en attente. Dès que ton identifiant Bloxd permanent est confirmé, ton profil est débloqué automatiquement.',
      copied:'Code copié.', copyFail:'Impossible de copier le code.', noCode:'Aucun code d’inscription n’est disponible pour ce compte.', statusError:'Impossible de charger le statut de vérification.',
      bridgeEyebrow:'VÉRIFICATION IMMÉDIATE', bridgeTitle:'Te vérifier maintenant ?', bridgeBadge:'GOOGLE CHROME',
      bridgeText:'Si tu ne veux pas attendre la validation par un administrateur, tu peux vérifier ton compte immédiatement. Installe HUB Verify puis ouvre Bloxd.io une fois dans Google Chrome. Après quelques secondes, l’extension détecte les données de vérification et confirme automatiquement ton compte. HUB Verify sert de pont sécurisé entre Bloxd.io et le HUB afin de confirmer que le compte Bloxd t’appartient vraiment.',
      bridgeBrowser:'Google Chrome est actuellement recommandé. Microsoft Edge et Brave utilisent aussi Chromium et peuvent généralement utiliser les extensions Chrome, mais HUB Verify n’y a pas encore été testé officiellement.',
      bridgeTutorial:'TUTORIEL', bridgeDownload:'TÉLÉCHARGER L’EXTENSION', bridgeOpenBloxd:'OUVRIR BLOXD.IO',
      bridgeNote:'Après la vérification, ton compte Pending est débloqué automatiquement.',
      untilThen:'En attendant', untilText:'Tu peux déjà utiliser le HUB. Ton nom de joueur, tes statistiques et les fonctions liées au compte seront débloqués automatiquement après la vérification.', backHub:'VERS L’APERÇU'
    }
  };

  const normalizeLang = value => {
    const v = String(value || '').toLowerCase();
    if (v.startsWith('de')) return 'de';
    if (v.startsWith('fr')) return 'fr';
    if (v.startsWith('en')) return 'en';
    return '';
  };

  function persistLanguage(value) {
    const lang = normalizeLang(value);
    if (!lang) return '';
    localStorage.setItem('sg-lang', lang);
    localStorage.setItem('hub_language', lang);
    localStorage.setItem('hubLang', lang);
    document.documentElement.lang = lang;
    return lang;
  }

  function language() {
    return persistLanguage(
      normalizeLang(localStorage.getItem('sg-lang')) ||
      normalizeLang(localStorage.getItem('hub_language')) ||
      normalizeLang(localStorage.getItem('hubLang')) ||
      normalizeLang(document.documentElement.lang) ||
      'en'
    );
  }

  const t = key => COPY[language()]?.[key] || COPY.en[key] || key;
  const cleanCode = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

  function installBootProgress() {
    const root = document.documentElement;
    if (!root.classList.contains('hub-live-booting')) return;
    let finishing = false;
    let released = false;
    root.style.setProperty('--hub-load-progress', '0');
    const set = value => { if (!finishing) root.style.setProperty('--hub-load-progress', String(value)); };
    setTimeout(() => set(24), 35);
    setTimeout(() => set(52), 125);
    setTimeout(() => set(70), 245);
    setTimeout(() => set(80), 390);
    const observer = new MutationObserver(() => {
      if (released || finishing || root.classList.contains('hub-live-booting')) return;
      finishing = true;
      root.classList.add('hub-live-booting');
      root.style.setProperty('--hub-load-progress', '80');
      requestAnimationFrame(() => requestAnimationFrame(() => root.style.setProperty('--hub-load-progress', '100')));
      setTimeout(() => {
        released = true;
        root.classList.remove('hub-live-booting');
        observer.disconnect();
      }, 310);
    });
    observer.observe(root, {attributes:true, attributeFilter:['class']});
  }

  function authUserId() {
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith('sb-') || !key.endsWith('-auth-token')) continue;
        const value = JSON.parse(localStorage.getItem(key) || 'null');
        const id = value?.user?.id || value?.currentSession?.user?.id || value?.session?.user?.id;
        if (id) return String(id);
      }
    } catch (_) {}
    return '';
  }

  function readCache() {
    try {
      const value = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (!value || value.status !== 'pending') return null;
      const id = authUserId();
      if (!id || (value.auth_user_id && value.auth_user_id !== id)) return null;
      return value;
    } catch (_) {
      return null;
    }
  }

  function writeCache(data, userId) {
    try {
      const id = userId || authUserId();
      if (!id) return;
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        status:'pending',
        auth_user_id:id,
        source:data?.source || '',
        code:cleanCode(data?.code || readCache()?.code),
        cached_at:Date.now()
      }));
    } catch (_) {}
  }

  function clearCache() {
    try { localStorage.removeItem(CACHE_KEY); } catch (_) {}
  }

  let pendingState = live.registrationState?.status === 'pending' ? live.registrationState : readCache();
  let active = !!pendingState;
  let syncing = false;
  let syncTimer = 0;
  let lastLang = '';

  function accountCode() {
    return cleanCode(pendingState?.code || live.registrationState?.code || readCache()?.code) || 'PENDING';
  }

  function injectStyles() {
    if ($('#hubPendingStableStyles')) return;
    const style = document.createElement('style');
    style.id = 'hubPendingStableStyles';
    style.textContent = `
      /* Loader bar is intentionally close to the visible logo width. */
      html.hub-live-booting .site-header .hub-brand::before{content:""!important;visibility:visible!important;position:absolute!important;left:50%!important;bottom:-25px!important;transform:translateX(-50%)!important;width:46%!important;height:4px!important;border-radius:999px!important;background:rgba(255,255,255,.1)!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.035)!important}
      html.hub-live-booting .site-header .hub-brand::after{content:""!important;visibility:visible!important;position:absolute!important;left:27%!important;bottom:-25px!important;width:calc(var(--hub-load-progress,0) * .46%)!important;height:4px!important;border-radius:999px!important;background:linear-gradient(90deg,#37ead7,#56c7ff,#aa55ff)!important;box-shadow:0 0 16px rgba(67,224,221,.38)!important;transition:width .26s cubic-bezier(.2,.8,.2,1)!important}

      #languageButton{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:7px!important}
      #languageButton>i{display:inline-flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;padding-bottom:8px!important;box-sizing:border-box!important;transform:none!important;margin:0!important}

      body.hub-pending-account #communityButton,
      body.hub-pending-account #friendsButton,
      body.hub-pending-account [data-open-friends],
      body.hub-pending-account [data-friends-button],
      body.hub-pending-account [data-open-register],
      body.hub-pending-account .next-cup-cta,
      body.hub-pending-account [data-register-next-cup],
      body.hub-pending-account [data-next-cup-register],
      body.hub-pending-account #editAvatarButton,
      body.hub-pending-account #renameButton,
      body.hub-pending-account #profileAdminButton{display:none!important}

      body.hub-pending-account [data-page="profile"]>*:not(#hubPendingProfileSurface){display:none!important}
      body.hub-pending-account #hubPendingProfileSurface{display:grid!important}
      body.hub-pending-account .hub-pending-overview-host>*:not(#hubPendingOverviewSurface){display:none!important}
      body.hub-pending-account #hubPendingOverviewSurface{display:grid!important}

      .hub-pending-header-status{display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(255,198,92,.28);background:rgba(255,198,92,.11);color:#ffc65c;border-radius:999px;padding:8px 11px;font:800 9px/1 Montserrat,Arial;letter-spacing:.06em;white-space:nowrap;cursor:pointer}
      .hub-pending-header-status:hover,.hub-pending-header-status.active{border-color:rgba(255,198,92,.58);background:rgba(255,198,92,.16)}
      .hub-pending-header-status i{display:grid;place-items:center;width:15px;height:15px;border:1px solid currentColor;border-radius:50%;font:italic 800 9px Georgia}

      #hubPendingOverviewSurface{gap:13px;align-content:start;box-sizing:border-box;width:100%;padding:22px 24px 20px}
      #hubPendingOverviewSurface .hub-pending-overview-kicker{color:#4de5dc;font:900 9px/1 Montserrat;letter-spacing:.12em}
      #hubPendingOverviewSurface h2{margin:0;font:900 23px/1.05 Montserrat,Arial;font-style:italic}
      #hubPendingOverviewSurface p{margin:0;color:#9d95ab;font:500 12px/1.55 Montserrat,Arial}
      #hubPendingOverviewSurface button{width:100%;margin-top:4px}

      #hubPendingProfileSurface{gap:16px;width:100%}
      .hub-pending-profile-hero,.hub-pending-profile-card{box-sizing:border-box;width:100%;border:1px solid rgba(105,60,174,.7);border-radius:16px;background:linear-gradient(180deg,rgba(30,13,52,.96),rgba(18,8,34,.96));color:#fff}
      .hub-pending-profile-hero{display:flex;align-items:center;gap:18px;padding:25px;min-height:130px}
      .hub-pending-avatar{display:grid;place-items:center;width:82px;height:82px;flex:0 0 82px;border:1px solid #3badd0;border-radius:13px;background:linear-gradient(135deg,#123f61,#32136c);font:900 25px Montserrat;color:#4de5dc;box-shadow:inset 0 0 0 8px rgba(255,255,255,.025)}
      .hub-pending-profile-copy{min-width:0}
      .hub-pending-profile-copy .kicker,.hub-pending-profile-card .kicker{display:block;margin-bottom:8px;color:#4de5dc;font:900 10px/1 Montserrat;letter-spacing:.12em}
      .hub-pending-profile-copy h1{margin:0;font:900 clamp(34px,5vw,58px)/.95 Montserrat,Arial;letter-spacing:.02em;overflow-wrap:anywhere}
      .hub-pending-profile-copy small{display:block;margin-top:8px;color:#8f88a1;font:600 10px Montserrat,Arial}
      .hub-pending-profile-copy small b{color:#ffc65c}
      .hub-pending-profile-card{padding:34px 32px;min-height:238px}
      .hub-pending-profile-card .kicker{color:#ffc65c}
      .hub-pending-profile-card h2{margin:0 0 14px;font:900 clamp(25px,3vw,34px)/1 Montserrat,Arial;font-style:italic}
      .hub-pending-profile-card p{max-width:760px;margin:0;color:#aaa2b7;font:500 15px/1.55 Montserrat,Arial}
      .hub-pending-profile-card button{margin-top:20px}

      .hub-pending-page{padding:30px 0 70px!important}
      .hub-pending-page-inner{display:grid;gap:16px;width:100%}
      .hub-pending-route-hero,.hub-pending-route-card,.hub-pending-route-strip{border:1px solid rgba(126,79,241,.46);border-radius:18px;background:linear-gradient(180deg,rgba(23,10,57,.94),rgba(12,8,36,.93));box-shadow:0 28px 80px rgba(5,0,20,.38),inset 0 1px 0 rgba(255,255,255,.035)}
      .hub-pending-route-hero{display:flex;align-items:center;gap:20px;padding:27px 26px}
      .hub-pending-route-avatar{display:grid;place-items:center;width:78px;height:78px;flex:0 0 78px;border:1px solid rgba(56,240,219,.4);border-radius:15px;background:linear-gradient(145deg,rgba(56,240,219,.13),rgba(124,66,255,.22));color:#38f0db;font:900 27px Montserrat}
      .hub-pending-route-copy{min-width:0}
      .hub-pending-route-badge{display:inline-flex;align-items:center;gap:7px;padding:6px 9px;border-radius:999px;background:rgba(244,189,79,.11);color:#f4bd4f;font:900 9px/1 Montserrat;letter-spacing:.08em}
      .hub-pending-route-badge i{display:grid;place-items:center;width:14px;height:14px;border:1px solid currentColor;border-radius:50%;font:italic 800 8px Georgia}
      .hub-pending-route-copy h1{margin:8px 0;font:900 clamp(32px,5vw,52px)/1 Montserrat,Arial;letter-spacing:.12em;overflow-wrap:anywhere}
      .hub-pending-route-copy p{max-width:900px;margin:0;color:#a79bc8;font:600 13px/1.6 Montserrat,Arial}
      .hub-pending-route-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:16px}
      .hub-pending-route-card{padding:24px}
      .hub-pending-route-card .eyebrow{display:block;margin-bottom:5px;color:#f4bd4f;font-size:9px;font-weight:900;letter-spacing:.13em}
      .hub-pending-route-card .eyebrow.teal{color:#38f0db}
      .hub-pending-route-card h2{margin:6px 0 12px;font-size:28px;letter-spacing:-.03em}
      .hub-pending-route-card p{color:#a79bc8;line-height:1.65;font-size:13px}
      .hub-pending-route-code{display:grid;gap:10px;margin:17px 0;padding:17px;border:1px solid rgba(255,255,255,.06);border-radius:12px;background:rgba(255,255,255,.035)}
      .hub-pending-route-code>span{color:#81758f;font-size:8px;font-weight:900;letter-spacing:.13em}
      .hub-pending-route-code>strong{font-size:30px;letter-spacing:.18em;word-break:break-all}
      .hub-pending-route-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:5px}
      .hub-pending-route-status{min-height:0;margin:10px 0 0!important;font-size:11px!important}
      .hub-pending-route-status:empty{display:none!important}
      .hub-pending-route-status.success{color:#54edbb!important}
      .hub-pending-route-status.error{color:#ff8194!important}
      .hub-pending-route-note{margin-top:15px!important;padding-top:15px;border-top:1px solid rgba(255,255,255,.06)}
      .hub-pending-bridge-badge{display:inline-flex;width:max-content;margin:4px 0 12px;padding:7px 10px;border:1px solid rgba(56,240,219,.28);border-radius:999px;background:rgba(56,240,219,.08);color:#59ead9;font-size:8px;font-weight:900;letter-spacing:.08em}
      .hub-pending-browser-note{margin:15px 0 0!important;padding:11px 13px;border:1px solid rgba(255,255,255,.055);border-radius:11px;background:rgba(255,255,255,.025);color:#9087a5!important;font-size:10.5px!important;line-height:1.55!important}
      .hub-pending-title-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:6px 0 12px}
      .hub-pending-title-row h2{margin:0!important}
      .hub-pending-tutorial-pill{display:inline-flex;align-items:center;gap:7px;flex:0 0 auto;padding:7px 11px;border:1px solid rgba(244,189,79,.48);border-radius:999px;background:rgba(244,189,79,.11);color:#f4bd4f;font:900 8px/1 Montserrat,Arial;letter-spacing:.07em;cursor:pointer;transition:transform .16s ease,border-color .16s ease,background .16s ease}
      .hub-pending-tutorial-pill:hover{transform:translateY(-1px);border-color:rgba(244,189,79,.8);background:rgba(244,189,79,.17)}
      .hub-pending-tutorial-pill i{display:grid;place-items:center;width:15px;height:15px;border:1px solid currentColor;border-radius:50%;font:900 9px/1 Montserrat,Arial;font-style:normal}
      .hub-pending-verify-actions{display:grid;grid-template-columns:1fr 1.15fr;gap:9px;margin:19px 0 2px}
      .hub-pending-verify-button{display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:45px;padding:0 13px;border:1px solid rgba(126,79,241,.48);border-radius:10px;background:rgba(126,79,241,.08);color:#f7f4ff!important;font:900 9px/1.18 Montserrat,Arial;letter-spacing:.045em;text-align:center;text-decoration:none!important;cursor:pointer;transition:transform .16s ease,border-color .16s ease,background .16s ease,box-shadow .16s ease}
      .hub-pending-verify-button:hover{transform:translateY(-1px);border-color:rgba(151,108,255,.9);background:rgba(126,79,241,.15)}
      .hub-pending-verify-button.primary{border-color:rgba(56,240,219,.48);background:linear-gradient(135deg,rgba(56,240,219,.20),rgba(71,186,255,.15));color:#e6fffc!important;box-shadow:0 10px 28px rgba(20,207,190,.08)}
      .hub-pending-verify-button.primary:hover{border-color:rgba(56,240,219,.82);background:linear-gradient(135deg,rgba(56,240,219,.28),rgba(71,186,255,.20));box-shadow:0 12px 32px rgba(20,207,190,.13)}
      .hub-pending-verify-button.bloxd{border-color:rgba(255,255,255,.11);background:rgba(255,255,255,.045)}
      .hub-pending-verify-button.muted{border-color:rgba(126,79,241,.35);background:rgba(126,79,241,.07)}
      .hub-pending-route-strip{display:flex;align-items:center;justify-content:space-between;gap:22px;padding:21px 24px}
      .hub-pending-route-strip strong{font-size:16px}
      .hub-pending-route-strip p{max-width:900px;margin:4px 0 0;color:#a79bc8;font-size:13px;line-height:1.55}
      .hub-pending-modal-message{min-height:19px;margin:7px 0 0;color:#ff788f;font-size:12px;font-weight:700}
      .hub-pending-modal-message.ok{color:#67e9b8}

      @media(max-width:900px){.hub-pending-route-grid{grid-template-columns:1fr}.hub-pending-verify-actions{grid-template-columns:1fr 1fr}}
      @media(max-width:760px){.hub-pending-profile-hero,.hub-pending-route-hero{align-items:flex-start;padding:20px}.hub-pending-avatar,.hub-pending-route-avatar{width:64px;height:64px;flex-basis:64px}.hub-pending-profile-card{padding:25px 20px}.hub-pending-route-card{padding:20px}.hub-pending-route-strip{align-items:stretch;flex-direction:column}}
      @media(max-width:480px){.hub-pending-route-actions{display:grid}.hub-pending-route-actions button{width:100%}.hub-pending-route-code>strong{font-size:22px;letter-spacing:.14em}.hub-pending-title-row{align-items:flex-start;flex-direction:column}.hub-pending-verify-actions{grid-template-columns:1fr}}
    `;
    document.head.appendChild(style);
  }

  function overviewHost() {
    const known = $('.my-rank-card');
    if (known) return known;
    const login = $('[data-v3-overview-login]');
    return login?.closest('.panel,.card,section,article') || null;
  }

  function showPage(name) {
    $$('.page').forEach(page => page.classList.toggle('active', page.dataset.page === name));
    $$('.primary-nav [data-route]').forEach(link => link.classList.toggle('active', link.dataset.route === name));
    $('#hubPendingHeaderStatus')?.classList.toggle('active', name === 'pending');
    if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);
    window.scrollTo({top:0, behavior:'smooth'});
  }

  function installHeader() {
    const button = $('#loginDemoButton');
    if (!button) return;
    button.removeAttribute('data-i18n');
    button.textContent = accountCode();
    button.disabled = false;
    button.removeAttribute('aria-disabled');
    button.classList.add('is-account');
    button.title = t('account');

    let status = $('#hubPendingHeaderStatus');
    if (!status) {
      status = document.createElement('button');
      status.type = 'button';
      status.id = 'hubPendingHeaderStatus';
      status.className = 'hub-pending-header-status';
      button.insertAdjacentElement('afterend', status);
      status.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        ensurePendingPage();
        showPage('pending');
      });
    }
    status.innerHTML = `<i>i</i>${t('pending')}`;
    status.classList.toggle('active', location.hash === '#pending');
  }

  function hideRestricted() {
    $$('[data-open-register],.next-cup-cta,[data-register-next-cup],[data-next-cup-register]').forEach(el => {
      el.hidden = true;
      el.style.setProperty('display','none','important');
    });
    const header = $('.site-header') || document;
    $$('#communityButton,#friendsButton,[data-open-friends],[data-friends-button]', header).forEach(el => {
      el.hidden = true;
      el.style.setProperty('display','none','important');
    });
  }

  function renderOverview() {
    const host = overviewHost();
    if (!host) return;
    host.classList.add('hub-pending-overview-host');
    let surface = $('#hubPendingOverviewSurface', host);
    if (!surface) {
      surface = document.createElement('div');
      surface.id = 'hubPendingOverviewSurface';
      host.appendChild(surface);
    }
    const lang = language();
    if (surface.dataset.lang === lang && surface.dataset.code === accountCode()) return;
    surface.dataset.lang = lang;
    surface.dataset.code = accountCode();
    surface.innerHTML = `<span class="hub-pending-overview-kicker">HUB ACCOUNT</span><h2>${t('overviewTitle')}</h2><p>${t('overviewText')}</p><button type="button" class="secondary-button" data-hub-pending-status-open>${t('viewProfile')}</button>`;
  }

  function renderProfile() {
    const page = $('[data-page="profile"]');
    if (!page) return;
    let surface = $('#hubPendingProfileSurface', page);
    if (!surface) {
      surface = document.createElement('div');
      surface.id = 'hubPendingProfileSurface';
      page.prepend(surface);
    }
    const lang = language();
    if (surface.dataset.lang === lang && surface.dataset.code === accountCode()) return;
    surface.dataset.lang = lang;
    surface.dataset.code = accountCode();
    surface.innerHTML = `<section class="hub-pending-profile-hero"><div class="hub-pending-avatar">•••</div><div class="hub-pending-profile-copy"><span class="kicker">${t('playerProfile')}</span><h1>${accountCode()}</h1><small>${t('bloxdName')} · <b>ⓘ ${t('pending')}</b></small></div></section><section class="hub-pending-profile-card"><span class="kicker">${t('verification')}</span><h2>${t('statsHidden')}</h2><p>${t('statsText')}</p><button type="button" class="secondary-button" data-hub-pending-status-open>${t('viewStatus')}</button></section>`;
  }

  function ensurePendingPage() {
    const shell = $('.app-shell');
    if (!shell) return null;
    let page = $('#hubPendingPage');
    if (!page) {
      page = document.createElement('section');
      page.id = 'hubPendingPage';
      page.className = 'page hub-pending-page';
      page.dataset.page = 'pending';
      shell.appendChild(page);
    }
    renderPendingPage(page);
    return page;
  }

  function renderPendingPage(page = $('#hubPendingPage')) {
    if (!page) return;
    const lang = language();
    const code = accountCode();
    const oldStatus = $('#hubPendingRouteStatus', page)?.textContent || '';
    const oldStatusClass = $('#hubPendingRouteStatus', page)?.className || 'hub-pending-route-status';
    if (page.dataset.lang === lang && page.dataset.code === code && page.firstElementChild) return;
    page.dataset.lang = lang;
    page.dataset.code = code;
    page.innerHTML = `<div class="hub-pending-page-inner">
      <section class="hub-pending-route-hero">
        <div class="hub-pending-route-avatar">•••</div>
        <div class="hub-pending-route-copy">
          <span class="hub-pending-route-badge"><i>i</i>${t('pending')}</span>
          <h1>${code}</h1>
          <p>${t('pendingIntro')}</p>
        </div>
      </section>

      <div class="hub-pending-route-grid">
        <article class="hub-pending-route-card">
          <span class="eyebrow">${t('registration')}</span>
          <h2>${t('pendingTitle')}</h2>
          <p>${t('pendingText')}</p>
          <div class="hub-pending-route-code">
            <span>${t('yourCode')}</span>
            <strong>${code}</strong>
            <div class="hub-pending-route-actions">
              <button type="button" class="secondary-button" data-hub-copy-code>${t('copyCode')}</button>
              <button type="button" class="secondary-button" data-hub-check-status>${t('checkStatus')}</button>
            </div>
          </div>
          <p id="hubPendingRouteStatus" class="${oldStatusClass}">${oldStatus}</p>
          <p class="hub-pending-route-note">${t('pendingNote')}</p>
        </article>

        <article class="hub-pending-route-card">
          <span class="eyebrow teal">${t('bridgeEyebrow')}</span>
          <div class="hub-pending-title-row">
            <h2>${t('bridgeTitle')}</h2>
            <button type="button" class="hub-pending-tutorial-pill"><i>?</i>${t('bridgeTutorial')}</button>
          </div>
          <span class="hub-pending-bridge-badge">${t('bridgeBadge')}</span>
          <p>${t('bridgeText')}</p>
          <p class="hub-pending-browser-note">${t('bridgeBrowser')}</p>
          <div class="hub-pending-verify-actions">
            <a class="hub-pending-verify-button muted" download href="downloads/HUB-Verify-v1.0.13.zip">${t('bridgeDownload')} · 1.0.13</a>
            <a class="hub-pending-verify-button primary" href="https://bloxd.io/play/classic_playerSchematic%7CHT_Y95VcEQaUBLbTc24H7?lobby=1" target="_blank" rel="noopener noreferrer">${t('bridgeOpenBloxd')}</a>
          </div>
          <p class="hub-pending-route-note">${t('bridgeNote')}</p>
        </article>
      </div>

      <section class="hub-pending-route-strip">
        <div><strong>${t('untilThen')}</strong><p>${t('untilText')}</p></div>
        <button type="button" class="secondary-button" data-hub-pending-overview-open>${t('backHub')}</button>
      </section>
    </div>`;
  }

  function setRouteStatus(text, type = '') {
    const el = $('#hubPendingRouteStatus');
    if (!el) return;
    el.textContent = text;
    el.className = `hub-pending-route-status ${type}`.trim();
  }

  function modalShell(id, inner) {
    $(`#${id}`)?.remove();
    const el = document.createElement('div');
    el.id = id;
    el.className = 'v3-modal-backdrop';
    el.innerHTML = inner;
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      if (e.target === el || e.target.closest('[data-v3-close]')) el.remove();
    });
    return el;
  }

  function openAccountModal() {
    if (!active) return;
    const m = modalShell('v3AccountModal', `<section class="v3-modal v3-account-modal"><button class="modal-close" data-v3-close type="button">×</button><span class="eyebrow">${t('account')}</span><h2>${accountCode()}</h2><div class="v3-account-actions"><button class="secondary-button wide" type="button" data-hub-account-profile>${t('myProfile')}</button><button class="ghost-button wide" type="button" data-hub-account-password>${t('changePassword')}</button><button class="ghost-button wide danger" type="button" data-hub-account-logout>${t('logout')}</button></div></section>`);
    $('[data-hub-account-profile]', m).onclick = () => {
      m.remove();
      showPage('profile');
      renderProfile();
    };
    $('[data-hub-account-password]', m).onclick = () => {
      m.remove();
      openPasswordModal();
    };
    $('[data-hub-account-logout]', m).onclick = () => logout();
  }

  function openPasswordModal() {
    const m = modalShell('hubPendingPasswordModal', `<section class="v3-modal"><button class="modal-close" data-v3-close type="button">×</button><span class="eyebrow">${t('account')}</span><h2>${t('passwordTitle')}</h2><form id="hubPendingPasswordForm"><label><span>${t('newPassword')}</span><input name="one" type="password" autocomplete="new-password" minlength="8"></label><label><span>${t('confirmPassword')}</span><input name="two" type="password" autocomplete="new-password" minlength="8"></label><div class="hub-pending-modal-message"></div><div class="v3-account-actions"><button class="secondary-button wide" type="button" data-v3-close>${t('cancel')}</button><button class="cta-button wide" type="submit">${t('savePassword')}</button></div></form></section>`);
    $('#hubPendingPasswordForm', m).onsubmit = async e => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const one = String(form.get('one') || '');
      const two = String(form.get('two') || '');
      const message = $('.hub-pending-modal-message', m);
      message.classList.remove('ok');
      if (one.length < 8) {
        message.textContent = t('passwordShort');
        return;
      }
      if (one !== two) {
        message.textContent = t('passwordMismatch');
        return;
      }
      e.submitter.disabled = true;
      try {
        const {error} = await api.client.auth.updateUser({password:one});
        if (error) throw error;
        message.textContent = t('passwordSaved');
        message.classList.add('ok');
        setTimeout(() => m.remove(), 700);
      } catch (error) {
        console.error(error);
        message.textContent = t('passwordError');
        e.submitter.disabled = false;
      }
    };
    setTimeout(() => $('input[name="one"]', m)?.focus(), 30);
  }

  async function copyCode() {
    const code = accountCode();
    if (!code || code === 'PENDING') {
      setRouteStatus(t('noCode'), 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      setRouteStatus(t('copied'), 'success');
    } catch (_) {
      setRouteStatus(t('copyFail'), 'error');
    }
  }

  async function logout() {
    try {
      if (window.HubPresenceClear) await window.HubPresenceClear();
    } catch (_) {}
    try {
      await api.client.auth.signOut();
    } catch (error) {
      console.warn(error);
    }
    clearCache();
    pendingState = null;
    active = false;
    live.registrationState = null;
    location.href = 'index.html#overview';
    location.reload();
  }

  function clearPendingUi() {
    active = false;
    pendingState = null;
    live.registrationState = null;
    document.body.classList.remove('hub-pending-account');
    if (document.body.dataset.hubAccountState === 'pending') delete document.body.dataset.hubAccountState;
    $('#hubPendingHeaderStatus')?.remove();
    $('#v3AccountModal')?.remove();
    $('#hubPendingPasswordModal')?.remove();
    $('#hubPendingProfileSurface')?.remove();
    $('#hubPendingOverviewSurface')?.remove();
    $('#hubPendingPage')?.remove();
    $$('.hub-pending-overview-host').forEach(host => host.classList.remove('hub-pending-overview-host'));
  }

  function sync() {
    if (!active || syncing) return;
    syncing = true;
    try {
      document.body.classList.add('hub-pending-account');
      document.body.dataset.hubAccountState = 'pending';
      $('#v3AuthModal')?.remove();
      installHeader();
      hideRestricted();
      renderOverview();
      renderProfile();
      ensurePendingPage();
      lastLang = language();
      const route = location.hash.replace('#', '');
      if (route === 'pending') showPage('pending');
    } finally {
      syncing = false;
    }
  }

  function queueSync(force = false) {
    if (!active || syncTimer) return;
    if (!force) {
      const headerOk = $('#loginDemoButton')?.textContent.trim() === accountCode();
      const langOk = language() === lastLang;
      const pendingOk = !!$('#hubPendingPage');
      const friends = $('#communityButton') || $('#friendsButton');
      const friendsHidden = !friends || getComputedStyle(friends).display === 'none';
      if (headerOk && langOk && pendingOk && friendsHidden) return;
    }
    syncTimer = setTimeout(() => {
      syncTimer = 0;
      sync();
    }, 30);
  }

  async function currentSession() {
    if (typeof api.currentSession === 'function') return await api.currentSession();
    const {data} = await api.client.auth.getSession();
    return data?.session || null;
  }

  async function refresh({showMessage = false} = {}) {
    try {
      const session = await currentSession();
      if (!session) {
        clearCache();
        clearPendingUi();
        if (location.hash === '#pending') showPage('overview');
        return;
      }
      const {data, error} = await api.client.rpc('get_my_registration_status');
      if (error) throw error;
      if (data?.status === 'pending') {
        pendingState = data;
        live.registrationState = data;
        active = true;
        writeCache(data, session.user?.id);
        sync();
        if (showMessage) setRouteStatus(t('pendingNote'));
        return;
      }
      if (data?.status === 'verified') {
        const wasPending = active || location.hash === '#pending';
        clearCache();
        clearPendingUi();
        if (wasPending) {
          location.hash = '#profile';
          location.reload();
        }
        return;
      }
      if (data?.status === 'unlinked' || data?.status === 'logged_out') {
        clearCache();
        clearPendingUi();
        if (location.hash === '#pending') location.href = 'register.html';
        return;
      }
      if (showMessage) setRouteStatus(data?.failure_reason || t('statusError'), 'error');
    } catch (error) {
      console.warn('Pending state refresh failed', error);
      const cached = readCache();
      if (cached) {
        pendingState = cached;
        active = true;
        sync();
        if (showMessage) setRouteStatus(t('statusError'), 'error');
      } else if (showMessage) {
        setRouteStatus(t('statusError'), 'error');
      }
    }
  }

  function handleWindowCapture(event) {
    if (!active) return;
    const target = event.target;
    const accountButton = target.closest?.('#loginDemoButton');
    if (accountButton) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openAccountModal();
      return;
    }
    if (target.closest?.('#communityButton,#friendsButton,[data-open-friends],[data-friends-button],[data-open-register],.next-cup-cta,[data-register-next-cup],[data-next-cup-register]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      core.toast?.(t('blocked'), true);
    }
  }

  function handleDocumentClick(event) {
    if (!active) return;
    const target = event.target;
    if (target.closest?.('[data-hub-pending-profile-open]')) {
      event.preventDefault();
      showPage('profile');
      renderProfile();
      return;
    }
    if (target.closest?.('[data-hub-pending-status-open]')) {
      event.preventDefault();
      ensurePendingPage();
      showPage('pending');
      return;
    }
    if (target.closest?.('[data-hub-pending-overview-open]')) {
      event.preventDefault();
      showPage('overview');
      return;
    }
    if (target.closest?.('[data-hub-copy-code]')) {
      event.preventDefault();
      copyCode();
      return;
    }
    if (target.closest?.('[data-hub-check-status]')) {
      event.preventDefault();
      refresh({showMessage:true});
      return;
    }
    const langButton = target.closest?.('[data-lang]');
    if (langButton?.dataset.lang) {
      persistLanguage(langButton.dataset.lang);
      setTimeout(() => queueSync(true), 0);
      setTimeout(() => queueSync(true), 100);
    }
  }

  injectStyles();
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('#hubPendingPage .hub-pending-tutorial-pill'))return;
    const guide=document.createElement('dialog');guide.id='verifyGuide';
    const tips={
      de:['Lade HUB Verify herunter und entpacke die ZIP-Datei.','Öffne chrome://extensions und aktiviere den Entwicklermodus. Wähle „Entpackte Erweiterung laden“ und den Ordner mit manifest.json.','Öffne Bloxd.io im selben Browserprofil mit deinem ursprünglichen Spielkonto. Der HUB aktualisiert die Freigabe automatisch. Teile deinen Code mit niemandem.','Schließen'],
      en:['Download HUB Verify and unzip it.','Open chrome://extensions, enable Developer mode, select “Load unpacked” and choose the folder containing manifest.json.','Open Bloxd.io in the same browser profile with your original game account. The HUB checks your status automatically. Keep your code private.','Close'],
      fr:['Télécharge HUB Verify et décompresse le fichier ZIP.','Ouvre chrome://extensions, active le mode développeur et charge le dossier contenant manifest.json comme extension non empaquetée.','Ouvre Bloxd.io dans le même profil de navigateur avec ton compte de jeu initial. Le HUB vérifie ton statut automatiquement. Garde ton code secret.','Fermer']
    };
    const [a,b,c,ok]=tips[document.documentElement.lang]||tips.en;
    guide.innerHTML=`<h2>HUB Verify · 1.0.13</h2><ol><li>${a}</li><li>${b}</li><li>${c}</li></ol><form method="dialog"><button class="secondary-button">${ok}</button></form>`;
    guide.onclose=()=>guide.remove();document.body.appendChild(guide);guide.showModal();
  });
  installBootProgress();

  window.addEventListener('click', handleWindowCapture, true);
  document.addEventListener('click', handleDocumentClick, true);

  window.addEventListener('hashchange', () => {
    if (!active) return;
    const route = location.hash.replace('#', '');
    if (route === 'pending') {
      ensurePendingPage();
      showPage('pending');
    } else {
      $('#hubPendingHeaderStatus')?.classList.remove('active');
    }
    queueSync(true);
  });

  document.addEventListener('hub:auth-restored', event => {
    const detail = event.detail || {};
    if (detail.loggedIn === false) {
      clearCache();
      clearPendingUi();
      return;
    }
    if (detail.registrationState?.status === 'pending') {
      pendingState = detail.registrationState;
      live.registrationState = pendingState;
      active = true;
      writeCache(pendingState, detail.session?.user?.id || detail.user?.id);
      sync();
      return;
    }
    if (detail.registrationState?.status === 'verified') {
      const wasPending = active;
      clearCache();
      clearPendingUi();
      if (wasPending && location.hash === '#pending') {
        location.hash = '#profile';
        location.reload();
      }
      return;
    }
    setTimeout(() => refresh(), 20);
  });

  new MutationObserver(() => queueSync(false)).observe(document.documentElement, {
    childList:true,
    subtree:true,
    characterData:true,
    attributes:true,
    attributeFilter:['hidden','class']
  });

  setTimeout(() => refresh(), 20);
  setInterval(() => refresh(), 10000);
})();
