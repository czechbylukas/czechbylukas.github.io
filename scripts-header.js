
const isReviewScan = new URLSearchParams(location.search).has('reviewScan');

// Disable Google Translate Auto-Popup
const metaNoTranslate = document.createElement('meta');
metaNoTranslate.name = "google";
metaNoTranslate.content = "notranslate";
document.head.appendChild(metaNoTranslate);

// --- GLOBAL FIREBASE CONFIG ---
const firebaseConfig = {
    apiKey: "AIzaSyDvZOaC5tYjw6pOQ5YBmjNqSwLvYjb5-g4",
    authDomain: "vocabsql-database.firebaseapp.com",
    databaseURL: "https://vocabsql-database-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "vocabsql-database",
    storageBucket: "vocabsql-database.firebasestorage.app",
    messagingSenderId: "122357206206",
    appId: "1:122357206206:web:bc6a3b03e4f87c910ae2ef"
};

// Start Firebase if it hasn't been started yet
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
// ------------------------------


// --- ACCESS TIERS (freemium) ---
// Free: no login needed. Quizzes (except the index): login required. B1 topic lessons: paid (set in b1-core.js).
// Study tool and games are open to everyone; each lesson is checked with haczLessonAccess().
const HACZ_FREE_LESSONS = ['000 Užitečná slova', '001 Minulý čas', '002 Tázací slova', '003 Přítomný čas (-ám)'];
const HACZ_PATH = decodeURI(location.pathname);
const HACZ_FREE_PAGE = /\/(vocabulary|exercise|tests)\/(1_usefulphrases|2_pasttense|3_questionwords|4_verbs_a)\.html$|\/exercise\/quizes\/(past_tense\/Minuly_cas|animals\/animals)\.html$|\/(VocabSQL_database\/test|learn\/games)\.html$/.test(HACZ_PATH);
const HACZ_QUIZ_PAGE = /\/exercise\/quizes\/(?!index\.html$)[^?#]+\.html$/.test(HACZ_PATH);
const HACZ_LESSON_PAGE = /\/(vocabulary|exercise|tests)\/(?!index\.html$)[^?#]+\.html$/.test(HACZ_PATH);
const HACZ_GRAMMAR_PAGE = /\/lessons\/B1\/Grammar\/(?!index\.html$|wip\/)[^?#]+\.html$/.test(HACZ_PATH);
// Notice shown on paid or login-only walls; lists the free lessons that belong to the current section.
function haczFreeNote() {
    const origin = location.origin;
    let intro = 'These lessons are free, you are welcome to check them:';
    let links;
    if (HACZ_PATH.indexOf('/lessons/B1/') !== -1) {
        intro = 'These B1 lessons are free, you are welcome to check them:';
        links = [
            ['/lessons/B1/1_rodina_a_osobni_zivot/1_Moje_rodina.html', 'Lesson 1: Moje rodina'],
            ['/lessons/B1/1_rodina_a_osobni_zivot/2_Osobni_zivot.html', 'Lesson 2: Osobní život a rodina'],
            ['/lessons/B1/1_rodina_a_osobni_zivot/3_Rodokmen_a_rodinna_historie.html', 'Lesson 3: Rodokmen a rodinná historie']
        ];
    } else if (HACZ_PATH.indexOf('/lessons/podcasts/') !== -1) {
        intro = 'These podcast episodes are free, you are welcome to check them:';
        links = [
            ['/lessons/podcasts/Vinohradska12/index.html?episode=1_dvojcata.json', 'Dvojčata mizela v oblacích prachu'],
            ['/lessons/podcasts/Vinohradska12/index.html?episode=2_schodek.json', 'Extrémní schodek?']
        ];
    } else if (HACZ_PATH.indexOf('/exercise/quizes/') !== -1) {
        links = [
            ['/exercise/quizes/past_tense/Minuly_cas.html', 'Past Tense quiz'],
            ['/exercise/quizes/animals/animals.html', 'Animals quiz']
        ];
    } else {
        const section = (HACZ_PATH.match(/\/(vocabulary|exercise|tests)\//) || [, 'vocabulary'])[1];
        links = [
            ['/' + section + '/2_pasttense.html', '001 Past Tense'],
            ['/' + section + '/3_questionwords.html', '002 Question Words'],
            ['/' + section + '/4_verbs_a.html', '003 Verbs (-ám)']
        ];
    }
    const items = links.map(([path, label]) => '<li><a href="' + origin + path + '">' + label + '</a></li>').join('');
    return '<span style="display: block; color: #e67e22; font-weight: 600; font-size: 0.95rem; margin-top: 8px;">' + intro + '</span>'
        + '<ul style="display: block; text-align: left; margin: 6px 0; font-size: 0.95rem; font-weight: 400;">' + items + '</ul>'
        + '<span style="display: block; color: #e67e22; font-weight: 600; font-size: 0.95rem;">For more, write to lukas@hackczech.com to get premium access'
        + (HACZ_PATH.indexOf('/lessons/podcasts/') !== -1 ? '.</span>' : ' to the B1 course.</span>');
}

// This respects the <script>window.isLoginOnlyPage = true;</script> in your HTML
window.isPremiumPage = window.isPremiumPage || false;
window.isLoginOnlyPage = window.isLoginOnlyPage || false;
if (HACZ_FREE_PAGE) {
    window.isLoginOnlyPage = false;
    window.isPremiumPage = false;
} else if (HACZ_QUIZ_PAGE) {
    window.isLoginOnlyPage = true;
} else if (HACZ_LESSON_PAGE && !HACZ_FREE_PAGE) {
    // Every other vocabulary, practice and test lesson is paid.
    window.isPremiumPage = true;
}

const haczAccessStyle = document.createElement('style');
haczAccessStyle.textContent = `
html.hacz-free .content-layout { display: block !important; }
html.hacz-teaser body:not(.logged-in) .hacz-locked { filter: blur(6px); pointer-events: none; user-select: none; }
body.logged-in .hacz-unlock-banner { display: none; }
.hacz-unlock-banner { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin: 12px 0; padding: 12px 16px; border-radius: 8px; background: #fff7e6; border: 1px solid #f5c26b; font-family: sans-serif; color: #333; }
.hacz-unlock-banner button { cursor: pointer; padding: 6px 14px; border: none; border-radius: 6px; background: #e67e22; color: #fff; font-weight: 600; }
`;
document.head.appendChild(haczAccessStyle);
if (HACZ_FREE_PAGE) document.documentElement.classList.add('hacz-free');
if (HACZ_GRAMMAR_PAGE) document.documentElement.classList.add('hacz-teaser');

// Returns 'ok' when the lesson may be used, 'login' when the visitor must log in, or 'paid' when the account is not paid.
window.haczLessonAccess = async function (lesson, isFree) {
    if (isFree || HACZ_FREE_LESSONS.includes(lesson)) return 'ok';
    // On page load currentUser can still be null, so wait for the first auth state.
    const user = firebase.auth().currentUser || await new Promise(resolve => {
        const unsubscribe = firebase.auth().onAuthStateChanged(u => { unsubscribe(); resolve(u); });
    });
    if (!user) return 'login';
    let status = sessionStorage.getItem('userStatus');
    if (!status) {
        const snapshot = await firebase.database().ref('users/' + user.uid + '/status').get();
        status = snapshot.val();
        sessionStorage.setItem('userStatus', status);
    }
    return status === 'paid' ? 'ok' : 'paid';
};

// Shows the login overlay ('login') or the premium notice ('paid') for a lesson that is not free.
window.haczShowAccessWall = function (access) {
    ensureAuthOverlay();
    const overlay = document.getElementById('auth-overlay');
    if (!overlay) return;
    const title = document.getElementById('auth-title');
    const fields = ['auth-email', 'auth-pass', 'toggle-link', 'forgot-link', 'auth-confirm-btn', 'google-auth-wrap'].map(id => document.getElementById(id)).filter(Boolean);
    const isLogin = access === 'login';
    fields.forEach(el => el.style.display = isLogin ? '' : 'none');
    if (title) {
        title.innerHTML = isLogin
            ? 'Log in to use this lesson'
            : "Premium lesson<br>" + haczFreeNote();
    }
    overlay.style.display = 'flex';
    const closeBtn = document.getElementById('close-x');
    if (closeBtn) {
        closeBtn.style.display = 'block';
        closeBtn.onclick = () => overlay.style.display = 'none';
    }
};

// Grammar pages: the intro stays free; everything after it is wrapped in .hacz-locked (blurred for logged-out visitors).
function addHaczUnlockBanner() {
    const main = document.querySelector('main.page-content');
    // The review badge ("Čeká na revizi") is text inside the heading, so match the end of the heading text.
    const intro = main && [...main.querySelectorAll('h2')].find(h => h.textContent.trim().endsWith('Úvod'));
    const introP = intro && intro.nextElementSibling;
    if (!introP || document.querySelector('.hacz-locked')) return;

    // Collect every node after the intro paragraph, at each level up to <main>, so the wrapper keeps document order.
    const following = [];
    for (let cur = introP; cur && cur !== main; cur = cur.parentElement) {
        for (let s = cur.nextSibling; s; s = s.nextSibling) following.push(s);
    }
    const locked = document.createElement('div');
    locked.className = 'hacz-locked';
    introP.after(locked);
    locked.append(...following);

    const banner = document.createElement('div');
    banner.className = 'hacz-unlock-banner';
    banner.innerHTML = '<span>🔒 Log in to see the rest of this lesson.</span><button type="button">Log in</button>';
    banner.querySelector('button').onclick = () => { const icon = document.getElementById('auth-icon'); if (icon) icon.click(); };
    locked.before(banner);
}









async function applyAccessControl(user) {
    if (!document.body) {
        setTimeout(() => applyAccessControl(user), 50);
        return;
    }

    // Define these properly at the start
    const authOverlay = document.getElementById('auth-overlay');
    const authTitle = document.getElementById('auth-title');
    let authIcon = document.getElementById('auth-icon'); // Added 'let' here

    // 1. Logic to show/hide the overlay container
    if (window.isLoginOnlyPage || window.isPremiumPage) {
        ensureAuthOverlay();
    }

    // IMPORTANT: Redefine overlay here in case ensureAuthOverlay just created it
    const activeOverlay = document.getElementById('auth-overlay');
    
    if (activeOverlay && !window.isLoginOnlyPage && !window.isPremiumPage) {
        activeOverlay.style.display = 'none';
    }

    // 1. Icon Management
    if (!authIcon) {
        authIcon = document.createElement('div');
        authIcon.id = 'auth-icon';
        authIcon.style = "cursor:pointer; font-size:24px; display:inline-block; margin-left:15px; vertical-align:middle; line-height:1;";
        
        const target = document.getElementById('auth-status-container') || 
                       document.getElementById('language-selector-container') || 
                       document.querySelector('header') ||
                       document.body; // Fallback to body if header is missing

        target.appendChild(authIcon);
    }


        const rightGroup = document.getElementById('auth-status-container') || 
                           document.getElementById('language-selector-container') || 
                           document.getElementById('header-right-group');
        const header = document.querySelector('header');

        if (rightGroup) { rightGroup.appendChild(authIcon); } 
        else if (header) { header.appendChild(authIcon); }


    authIcon.innerText = user ? '🚪' : '👤'; 
    // (because the function ended above, it doesn't know what authIcon is anymore)

    authIcon.onclick = (e) => {
        e.stopPropagation();
        if (user) { 
            if (confirm("Logout?")) window.signOutUser(); 
        } 
        else { 
            // FIX: Re-find or ensure the overlay exists before showing it
            ensureAuthOverlay(); 
            const targetOverlay = document.getElementById('auth-overlay');
            if (targetOverlay) {
                targetOverlay.style.display = 'flex';
                // Ensure the 'X' button is visible so people can close it on free pages
                const closeBtn = document.getElementById('close-x');
                if (closeBtn) {
                    closeBtn.style.display = 'block';
                    // On free pages, just hide it; on restricted, go home
                    closeBtn.onclick = (window.isLoginOnlyPage || window.isPremiumPage) 
                        ? () => window.location.href = 'https://www.hackczech.com'
                        : () => targetOverlay.style.display = 'none';
                }
            }
        }
    };




    // 2. The Logic Gate
    // 2. The Logic Gate
    if (user) {
        if (window.isPremiumPage) {
            // --- SPEED BOOST: Check cache first ---
            let status = sessionStorage.getItem('userStatus');

            if (!status) {
                console.log("Fetching status from Firebase...");
                const snapshot = await firebase.database().ref('users/' + user.uid + '/status').get();
                status = snapshot.val();
                sessionStorage.setItem('userStatus', status); 
            }

            if (status === 'paid') {
                document.body.classList.add('logged-in');
                if (authOverlay) authOverlay.style.display = 'none';
            } else {
                // Logged in but not approved (Pending or Unpaid)
                document.body.classList.remove('logged-in');
                if (authOverlay) {
                    authOverlay.style.display = 'flex';
                    
                    if (authTitle) authTitle.innerHTML = "Premium Access Required<br>" + haczFreeNote();
                    
                    // Hide login fields since they are already logged in, just unpaid
                    if (document.getElementById('auth-email')) document.getElementById('auth-email').style.display = 'none';
                    if (document.getElementById('auth-pass')) document.getElementById('auth-pass').style.display = 'none';
                    const mainBtn = authOverlay.querySelector('button:not(#close-x)');
                    if (mainBtn) mainBtn.style.display = 'none';
                    if (document.getElementById('toggle-link')) document.getElementById('toggle-link').style.display = 'none';
                    if (document.getElementById('forgot-link')) document.getElementById('forgot-link').style.display = 'none';
                    if (document.getElementById('google-auth-wrap')) document.getElementById('google-auth-wrap').style.display = 'none';

                    const closeBtn = document.getElementById('close-x');
                    if (closeBtn) {
                        closeBtn.style.display = 'block';
                        closeBtn.onclick = () => window.location.href = 'https://www.hackczech.com';
                    }
                }
            }
        } else {
            // Normal logged-in page (not premium)
            document.body.classList.add('logged-in');
            if (authOverlay) authOverlay.style.display = 'none';
        }
    } else { 
        // Not logged in section
        document.body.classList.remove('logged-in');
        if ((window.isLoginOnlyPage || window.isPremiumPage) && authOverlay) {
            authOverlay.style.display = 'flex';
            if (window.isPremiumPage && authTitle && !authTitle.querySelector('.hacz-free-link')) {
                authTitle.insertAdjacentHTML('beforeend', '<br><span class="hacz-free-link">' + haczFreeNote() + '</span>');
            }
            const closeBtn = document.getElementById('close-x');
            if (closeBtn) {
                closeBtn.style.display = 'block';
                // THIS IS THE IMPORTANT ADDITION:
                closeBtn.onclick = () => window.location.href = 'https://www.hackczech.com';
            }
        }
    }

    const adminBtn = document.getElementById('admin-console-btn'); // CORRECT ID
    if (adminBtn) {
        adminBtn.style.display = (user && user.email === 'lukas@hackczech.com') ? 'block' : 'none';
        if (!adminBtn.dataset.bound) {
            adminBtn.dataset.bound = '1';
            const adminUrl = adminBtn.dataset.adminUrl || '/reports/index.html';
            adminBtn.addEventListener('click', (e) => {
                if (e.button === 0) window.location.href = adminUrl;
            });
            adminBtn.addEventListener('auxclick', (e) => {
                if (e.button === 1) {
                    window.open(adminUrl, '_blank');
                    e.preventDefault();
                }
            });
        }
    }
}


// THIS IS THE CRITICAL CHANGE
// --- ENFORCEMENT ---
// --- NEW GLOBAL ENFORCEMENT ---
document.addEventListener('DOMContentLoaded', function() {
    // 1. Prepare the overlay in the background
    ensureAuthOverlay();
    if (HACZ_GRAMMAR_PAGE) addHaczUnlockBanner();

    if (typeof firebase !== 'undefined') {
        // 2. This is the official Firebase "Observer"
        firebase.auth().onAuthStateChanged(async (user) => {
            // Other scripts (e.g. review UI) read the login state from here instead of using Firebase themselves.
            window.haczUser = user ? { email: user.email } : null;
            window.haczAuthReady = true;
            syncAdFreeFlag(user);
            window.dispatchEvent(new CustomEvent('hacz-auth-changed', { detail: window.haczUser }));
            ensureAuthOverlay();
            // 3. Run your access logic (Checking paid status, etc.)
            await applyAccessControl(user);

            // 4. Mark the body as checked so the CSS reveals the page
            document.body.classList.add('auth-checked');
            
            // 5. Speed Boost: If user is logged in, start loading the DB early
            if (user && typeof initDatabase === 'function') {
                console.log("User verified, initializing database...");
                initDatabase();
            }
        });
    }
});








/** * MASTER HEADER SCRIPT + COOKIE BANNER + PRIVACY LINK
 */


// Owner's account never sees ads. The flag is cached in localStorage so ad loaders can read it synchronously on page load.
const AD_FREE_EMAIL = 'lukas@hackczech.com';
function isAdFreeUser() {
    return localStorage.getItem('haczAdFree') === '1';
}
function syncAdFreeFlag(user) {
    if (user && user.email === AD_FREE_EMAIL) localStorage.setItem('haczAdFree', '1');
    else localStorage.removeItem('haczAdFree');
}

// 0. FUNCTION TO LOAD ADSENSE
function loadAdSense() {
    if (isReviewScan) return;
    if (isAdFreeUser()) return;
    // 1. Strict block for specific pages (like your Dashboard)
    if (window.canShowAds === false) {
        console.log("Ads are disabled for this page.");
        return; 
    }
    if (window.b1ManualAd &&
        (localStorage.getItem("cookieConsent") !== "granted" ||
         (window.isLoginOnlyPage && (!document.body || !document.body.classList.contains("logged-in"))))) {
        return;
    }

    // 2. Load the script if it's not already there
    if (!document.querySelector('script[src*="pagead2"]')) {
        var adsenseScript = document.createElement('script');
        adsenseScript.async = true;
        // adsenseScript.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9067674021614925';
        adsenseScript.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
        adsenseScript.crossOrigin = 'anonymous';
        document.head.appendChild(adsenseScript);
    }
}




// 1. INITIAL CONSENT (Consent Mode v2 Compliant)
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}

const consentStatus = localStorage.getItem("cookieConsent");

if (consentStatus === "granted") {
    gtag('consent', 'default', {
        'ad_storage': 'granted',
        'ad_user_data': 'granted',
        'ad_personalization': 'granted',
        'analytics_storage': 'granted'
    });
    loadAdSense();
} else {
    gtag('consent', 'default', {
        'ad_storage': 'denied',
        'ad_user_data': 'denied',
        'ad_personalization': 'denied',
        'analytics_storage': 'denied'
    });
}

// 2. LOAD GOOGLE TAG
if (!isReviewScan) {
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-1BCW5XQ0X5';
    document.head.appendChild(script);

    gtag('js', new Date());
    document.addEventListener("DOMContentLoaded", function() {
        const gaLang = (localStorage.getItem("selectedLanguage") || "en").toLowerCase();
        gtag('config', 'G-1BCW5XQ0X5', {
            'language_code': gaLang,
            'page_title': '[' + gaLang.toUpperCase() + '] ' + (document.title || "HáCZech")
        });
    });
}

// 3. COOKIE BANNER LOGIC
document.addEventListener("DOMContentLoaded", function() {
    const savedConsent = localStorage.getItem("cookieConsent");
    if (savedConsent && (!window.b1ManualAd || savedConsent === "granted" || savedConsent === "denied")) return;

    const banner = document.createElement('div');
    banner.id = "cookie-banner";
    // Styling the banner
    banner.style = "position:fixed; bottom:0; left:0; width:100%; background:#2b593e; color:white; padding:15px 20px; text-align:center; z-index:9999; font-family:sans-serif; box-shadow: 0 -2px 10px rgba(0,0,0,0.3); line-height: 1.5;";
    
    // Logic for language
    const isCzech = (localStorage.getItem("selectedLanguage") === "cs");
    const msg = isCzech ? "Tento web používá cookies pro lepší zkušenost." : "This website uses cookies to improve your experience.";



const btnAccept = isCzech ? "Přijmout" : "Accept";
    const btnReject = isCzech ? "Odmítnout" : "Reject";
    const policyText = isCzech ? "Zásady ochrany soukromí" : "Privacy Policy";

    banner.innerHTML = `
        <span style="display:inline-block; margin-bottom:10px;">${msg}</span> 
        <div style="display:inline-block; margin-left:15px;">
            <a href="/privacy.html" style="color:white; text-decoration:underline; font-size:14px; margin-right:15px;">${policyText}</a>
            <button id='reject-cookies' style='padding:6px 14px; cursor:pointer; background:transparent; color:white; border:1px solid white; border-radius:5px; margin-right:10px;'>${btnReject}</button>
            <button id='accept-cookies' style='padding:8px 18px; cursor:pointer; background:white; color:#2b593e; border:none; border-radius:5px; font-weight:bold;'>${btnAccept}</button>
        </div>
    `;


    document.body.appendChild(banner);

// Handle Accept
    document.getElementById('accept-cookies').addEventListener('click', function() {
        localStorage.setItem("cookieConsent", "granted");

        gtag('consent', 'update', {
            'ad_storage': 'granted',
            'ad_user_data': 'granted',
            'ad_personalization': 'granted',
            'analytics_storage': 'granted'
        });
        
        loadAdSense(); 

        // NEW: This triggers any ad placeholders already on the page
        // Trigger ads even if footer/sidebar are still loading
        let checkAds = setInterval(() => {
            const ads = document.querySelectorAll('ins.adsbygoogle:not([data-adsbygoogle-status="done"])');
            if (ads.length > 0) {
                // ads.forEach(() => (window.adsbygoogle = window.adsbygoogle || []).push({}));
                clearInterval(checkAds);
            }
        }, 500);
        setTimeout(() => clearInterval(checkAds), 5000); // Stop looking after 5s

        banner.style.display = "none";
    }); // <--- FIX 1: Closes Accept Click Listener

// Handle Reject
    document.getElementById('reject-cookies').addEventListener('click', function() {
        localStorage.setItem("cookieConsent", "denied");
        
        // Signal Google to show ONLY non-personalized ads
        gtag('consent', 'update', {
            'ad_storage': 'denied',
            'ad_user_data': 'denied',
            'ad_personalization': 'denied',
            'analytics_storage': 'denied'
        });

        loadAdSense(); // Still load the script
        
// Trigger non-personalized ads even if footer/sidebar are still loading
        let checkAdsNPA = setInterval(() => {
            const ads = document.querySelectorAll('ins.adsbygoogle:not([data-adsbygoogle-status="done"])');
            if (ads.length > 0) {
                ads.forEach(() => {
                    (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = 1;
                    (window.adsbygoogle = window.adsbygoogle || []).push({});
                });
                clearInterval(checkAdsNPA);
            }
        }, 500);
        setTimeout(() => clearInterval(checkAdsNPA), 5000); // Stop looking after 5s

        banner.style.display = "none";
    });
}); // <--- FIX 2: Closes the Cookie Banner DOMContentLoaded block






// --- AUTO-INJECT & ACTIVATE LOGO ---
document.addEventListener("DOMContentLoaded", function() {
    const header = document.querySelector('header');
    
    if (header && !header.querySelector('[data-site-logo]')) {
        // 1. Create a Link Wrapper (This enables the "Open in new tab" right-click menu)
        const logoLink = document.createElement('a');
        logoLink.href = window.location.origin;
        logoLink.id = 'dynamic-main-logo-link';
        
        logoLink.style.cssText = `
            position: absolute;
            left: 20px;
            top: 50%;
            transform: translateY(-50%);
            z-index: 100;
            display: flex;
            align-items: center;
        `;

        // 2. Create the Image
        const logoImg = document.createElement('img');
        logoImg.src = '/images/hackczech-logo.png'; 
        logoImg.id = 'dynamic-main-logo';
        logoImg.title = "Go to Home";
        
        logoImg.style.cssText = `
            width: 100px;
            height: auto;
            cursor: pointer;
        `;

        // Put the image inside the link, then the link inside the header
        logoLink.appendChild(logoImg);
        header.prepend(logoLink);

        // 3. Social links right next to the logo on the left side
        const social = document.createElement('div');
        social.id = 'dynamic-social-links';
        social.style.cssText = `
            position: absolute;
            left: 135px;
            top: 50%;
            transform: translateY(-50%);
            z-index: 100;
            display: flex;
            gap: 12px;
            align-items: center;
        `;
        social.innerHTML = `
            <a href="https://www.instagram.com/hack__czech?lqvp=MWh3NXdobWNycnoyNQ%3D%3D&utm_source=qr" target="_blank" rel="noopener" aria-label="Instagram" title="Instagram" style="color: white; display: flex;"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg></a>
            <a href="https://www.facebook.com/share/1EcfyZNSXu/?mibextid=wwXIfr" target="_blank" rel="noopener" aria-label="Facebook" title="Facebook" style="color: white; display: flex;"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg></a>
            <a href="https://www.threads.com/@hack__czech?igshid=NTc4MTIwNjQ2YQ==" target="_blank" rel="noopener" aria-label="Threads" title="Threads" style="color: white; display: flex;"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z"/></svg></a>
        `;
        header.appendChild(social);
    }
});









window.isSignUp = false;

window.toggleAuth = function() {
    window.isSignUp = !window.isSignUp;
    const title = document.getElementById('auth-title');
    const fields = document.getElementById('signup-fields');
    const link = document.getElementById('toggle-link');
    if (title) title.innerText = window.isSignUp ? "Sign Up" : "Log In";
    if (fields) fields.style.display = window.isSignUp ? 'block' : 'none';
    if (link) link.innerText = window.isSignUp ? "Already have an account? Log In" : "Need an account? Sign Up";
};

window.forgotPassword = function() {
    const emailField = document.getElementById('auth-email');
    const email = emailField ? emailField.value : '';
    
    if(!email) return alert("Please enter your email address first.");

    // Visual feedback that something is happening
    const originalText = "Forgot Password?";
    console.log("Attempting password reset for:", email);

    firebase.auth().sendPasswordResetEmail(email)
        .then(() => {
            alert("Success! If an account exists for " + email + ", a reset link has been sent. Please check your Spam folder.");
        })
        .catch((error) => {
            console.error("Reset Error:", error.code, error.message);
            // Common error: user-not-found
            alert("Error: " + error.message);
        });
};

window.signOutUser = function() { 
    // 1. Clear the cache from EVERYWHERE
    sessionStorage.removeItem('userStatus'); 
    localStorage.removeItem('userStatus'); 
    
    // 2. Hide content immediately for visual security
    document.body.classList.remove('logged-in');
    
    // 3. Log out and refresh
    firebase.auth().signOut().then(() => {
        window.location.href = 'https://www.hackczech.com'; // Send them home
    }); 
};


// Google sign-in. Needs the Google provider enabled in the Firebase console (Authentication > Sign-in method).
window.handleGoogleAuth = async function() {
    try {
        // Must be the first await: any earlier await (e.g. setPersistence) makes the browser block the popup.
        const c = await firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider());
        // New Google accounts get the same default record as email sign-ups, so they stay 'pending' until approved.
        const ref = firebase.database().ref('users/' + c.user.uid);
        const snapshot = await ref.get();
        if (!snapshot.exists()) {
            await ref.set({ name: c.user.displayName || '', email: c.user.email || '', status: 'pending' });
        }
    } catch (e) {
        if (e.code === 'auth/account-exists-with-different-credential') {
            await linkGoogleToPasswordAccount(e);
        } else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
            alert(e.message);
        }
    }
};

// The email already has a password account: sign in with that password, then attach the Google credential
// to it so the existing uid (and its paid/pending status) is kept.
async function linkGoogleToPasswordAccount(e) {
    try {
        const methods = await firebase.auth().fetchSignInMethodsForEmail(e.email);
        if (!methods.includes('password')) {
            alert('This email already signs in with: ' + methods.join(', ') + '. Use that method instead.');
            return;
        }
        const pass = prompt('This email already has a password account. Enter its password to link Google sign-in to it:');
        if (!pass) return;
        const c = await firebase.auth().signInWithEmailAndPassword(e.email, pass);
        await c.user.linkWithCredential(e.credential);
    } catch (err) {
        alert(err.message);
    }
}

window.handleAuth = async function() {
    const email = document.getElementById('auth-email').value;
    const pass = document.getElementById('auth-pass').value;
    try {
        if (window.isSignUp) {
            const name = document.getElementById('reg-name').value;
            const c = await firebase.auth().createUserWithEmailAndPassword(email, pass);
            // This sets the default status to pending
        await firebase.database().ref('users/' + c.user.uid).set({ 
            name, 
            email, 
            status: 'pending' // This must match the status check in applyAccessControl
            });
            alert("Account created. Please ask Lukas for premium approval.");
        } else {
            await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL);
            await firebase.auth().signInWithEmailAndPassword(email, pass);
        }
    } catch (e) { alert(e.message); }
};


// Handle ads for returning users who already gave consent or rejected
// --- UPDATE THIS BLOCK AT THE END OF YOUR SCRIPT ---
if (localStorage.getItem("cookieConsent") && window.canShowAds !== false) { 
    let checkAdsReturning = setInterval(() => {
        const ads = document.querySelectorAll('ins.adsbygoogle:not([data-adsbygoogle-status="done"])');
        if (ads.length > 0) {
            const isNPA = localStorage.getItem("cookieConsent") === "denied";
            ads.forEach(() => {
                // if (isNPA) (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = 1;
                // (window.adsbygoogle = window.adsbygoogle || []).push({});
            });
            clearInterval(checkAdsReturning);
        }
    }, 500);
    setTimeout(() => clearInterval(checkAdsReturning), 5000);
}








// --- SMART PAGE TIME TRACKER (MULTI-TAB & IDLE PROOF) ---
let totalActiveTime = 0;
let lastActivePulse = Date.now(); 
let lastIntervalTick = Date.now();
const IDLE_TIMEOUT = 60000; // 1 minute: if no movement, stop counting

// 1. Activity Detector
['mousedown', 'keydown', 'scroll', 'touchstart'].forEach(evt => {
    window.addEventListener(evt, () => {
        lastActivePulse = Date.now();
    });
});

function logTimeSpent() {
    if (isReviewScan) return;
    const timeToLog = Math.round(totalActiveTime / 1000); 
    
    if (typeof firebase !== 'undefined' && firebase.auth().currentUser && timeToLog > 1) {
        const user = firebase.auth().currentUser;
        const dateKey = new Date().toISOString().split('T')[0];
        
        const titleText = document.title || "General | Main Page | HáCZech";
        const parts = titleText.split('|').map(p => p.trim());
        const group = parts[0] || 'General';
        const detail = parts[1] || 'Main';

        const safeGroup = group.replace(/[.#$[\]]/g, "_");
        const safeDetail = detail.replace(/[.#$[\]]/g, "_");

        const path = `users/${user.uid}/detailed_usage/${dateKey}/${safeGroup}/${safeDetail}`;
        
        // TRANSACTION ensures that even if 2 tabs log at once, 
        // they add to the total rather than overwriting each other.
        firebase.database().ref(path).transaction((currentValue) => {
            return (currentValue || 0) + timeToLog;
        });
        
        totalActiveTime = 0; 
    }
}

// 2. The Logic Filter
setInterval(() => {
    const now = Date.now();
    
    // CONDITION 1: Tab must be the active one the user is looking at
    const isVisible = document.visibilityState === 'visible';
    
    // CONDITION 2: The window must have functional focus (clicked/active)
    const isFocused = document.hasFocus();
    
    // CONDITION 3: User must have moved mouse/typed in last 60s
    const isNotIdle = (now - lastActivePulse) < IDLE_TIMEOUT;

    if (isVisible && isFocused && isNotIdle) {
        totalActiveTime += (now - lastIntervalTick);
    }
    
    lastIntervalTick = now;
}, 1000);

// 3. Save triggers
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
        logTimeSpent();
    } else {
        // Just returned to the page? Reset the tick so we don't count the away-time
        lastIntervalTick = Date.now();
        lastActivePulse = Date.now(); 
    }
});
setInterval(logTimeSpent, 10000);








// 1. Run immediately on load to catch restricted pages

// --- AT THE VERY END OF scripts-header.js ---



function ensureAuthOverlay() {
    // 1. If it's already there, don't make another one
    if (document.getElementById('auth-overlay')) return;

    // 2. Safety: If body doesn't exist yet, wait and try again
    if (!document.body) {
        setTimeout(ensureAuthOverlay, 50);
        return;
    }

    // 3. Create the element
    const overlay = document.createElement('div');
    overlay.id = 'auth-overlay';
    
    // FORCE visibility for troubleshooting
overlay.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.9); display:none; justify-content:center; align-items:center; z-index:999999; font-family:sans-serif; backdrop-filter: blur(5px);";    
        overlay.innerHTML = `
        <div style="background:white; padding:30px; border-radius:12px; width:90%; max-width:350px; text-align:center; position:relative; box-shadow: 0 10px 25px rgba(0,0,0,0.5); color: #333 !important;">
            <span id="close-x" onclick="window.location.href='https://www.hackczech.com'" style="position:absolute; right:15px; top:10px; cursor:pointer; font-size:24px; color:#000;">&times;</span>
            
            <h2 id="auth-title" style="margin-top:0; color:#2b593e;">Log In</h2>

            <div id="signup-fields" style="display:none;">
                <input type="text" id="reg-name" placeholder="Full Name" style="width:100%; padding:12px; margin-bottom:10px; border:1px solid #ddd; border-radius:5px; box-sizing:border-box;">
            </div>
            <input type="email" id="auth-email" placeholder="Email" style="width:100%; padding:12px; margin-bottom:10px; border:1px solid #ddd; border-radius:5px; box-sizing:border-box;">
            <input type="password" id="auth-pass" placeholder="Password" style="width:100%; padding:12px; margin-bottom:15px; border:1px solid #ddd; border-radius:5px; box-sizing:border-box;">
            <button id="auth-confirm-btn" onclick="handleAuth()" style="width:100%; padding:12px; background:#2b593e; color:white; border:none; border-radius:5px; cursor:pointer; font-weight:bold; font-size:16px;">Confirm</button>
            <div id="google-auth-wrap" style="margin-top:12px;">
                <div style="color:#888; font-size:0.85rem; margin-bottom:10px;">or</div>
                <button id="google-auth-btn" onclick="handleGoogleAuth()" style="width:100%; padding:12px; background:white; color:#333; border:1px solid #ddd; border-radius:5px; cursor:pointer; font-weight:bold; font-size:16px;">Continue with Google</button>
            </div>
            <p style="margin-top:20px; font-size:0.9rem;">
                <span id="toggle-link" style="color:#3498db; cursor:pointer;" onclick="toggleAuth()">Need an account? Sign Up</span><br><br>
                <span id="forgot-link" style="color:#e67e22; cursor:pointer; font-size:0.8rem;" onclick="forgotPassword()">Forgot Password?</span><br><br>
                <a href="https://www.hackczech.com" style="color:#666; text-decoration:none; font-size:0.8rem; display:block; margin-top:10px;">🏠 Back to Home</a>
            </p>
        </div>`;

    document.body.appendChild(overlay);
    console.log("Auth overlay has been appended to body."); // Check your console for this!
}