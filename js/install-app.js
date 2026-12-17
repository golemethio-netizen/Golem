/* WanaGebya marketplace: "Install app" (Android, desktop Chrome/Edge, and an Add-to-Home-Screen hint for iPhone).
 * Shows a small card a few seconds after the page opens, plus an always-available "Install app" pill.
 * Everything here fails quietly: if anything is missing the site simply behaves as before. */
(function () {
  "use strict";
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function amharic() { return lsGet("wg_lang") === "am"; }
  function t(en, am) { return amharic() ? am : en; }

  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

  /* Service worker (needed by browsers before they offer "Install"). It never caches anything. */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function () {});
    });
  }
  if (standalone) return;                       // already running as an installed app: show nothing

  var css = document.createElement("style");
  css.textContent =
    ".wgi-card,.wgi-prog{position:fixed;z-index:900;left:12px;right:12px;bottom:calc(78px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #e6e6e6;border-radius:16px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.18);font-family:'Poppins','Noto Sans Ethiopic',Arial,sans-serif;animation:wgiUp .35s ease-out}" +
    ".wgi-card img,.wgi-prog img{width:46px;height:46px;border-radius:11px;flex:0 0 auto;object-fit:cover}" +
    ".wgi-text{display:grid;gap:2px;min-width:0;flex:1}" +
    ".wgi-text strong{font-size:.92rem;color:#0A291A;line-height:1.25}" +
    ".wgi-text span{font-size:.78rem;color:#666;line-height:1.35}" +
    ".wgi-go{border:0;border-radius:10px;padding:10px 16px;background:#0A291A;color:#fff;font:700 .85rem 'Poppins','Noto Sans Ethiopic',Arial,sans-serif;cursor:pointer;flex:0 0 auto}" +
    ".wgi-go:hover{background:#0f3a25}" +
    ".wgi-x{border:0;background:none;color:#999;font-size:1.05rem;cursor:pointer;padding:4px;flex:0 0 auto}" +
    ".wgi-pill{position:fixed;z-index:250;left:12px;bottom:calc(78px + env(safe-area-inset-bottom,0px));border:0;border-radius:24px;padding:10px 16px;background:#0A291A;color:#fff;font:700 .8rem 'Poppins','Noto Sans Ethiopic',Arial,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}" +
    ".wgi-pill:hover{background:#0f3a25}" +
    ".wgi-bar{height:6px;border-radius:99px;background:#e8efe9;overflow:hidden;margin-top:6px}" +
    ".wgi-bar i{display:block;height:100%;width:40%;border-radius:99px;background:linear-gradient(90deg,#F5A623,#0A291A);animation:wgiSlide 1.1s ease-in-out infinite}" +
    ".wgi-prog.done .wgi-bar i{width:100%;animation:none;background:#1fa95a}" +
    ".wgi-prog.out{opacity:0;transform:translateY(12px);transition:.4s}" +
    "@keyframes wgiUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}" +
    "@keyframes wgiSlide{0%{margin-left:-40%}100%{margin-left:100%}}" +
    "@media (min-width:769px){.wgi-card,.wgi-prog{left:0;right:0;margin:0 auto;bottom:24px;width:380px}.wgi-pill{left:0;right:0;margin:0 auto;width:max-content;bottom:24px}}" +
    "@media (prefers-reduced-motion:reduce){.wgi-card,.wgi-prog,.wgi-bar i{animation:none}}";
  document.head.appendChild(css);

  var deferred = null, card = null, pill = null, prog = null, progTimer = null, done = false;
  function dismissed() { var x = parseInt(lsGet("wg_mkt_install_dismissed") || "0", 10); return x && Date.now() - x < 2 * 864e5; }

  function helpText() {
    var ua = navigator.userAgent;
    if (isIOS) return t("In Safari tap Share, then “Add to Home Screen”.", "በSafari «አጋራ» ን ነክተው «ወደ መነሻ ማያ ገጽ አክል» ይምረጡ።");
    if (/android/i.test(ua)) return t("Open the Chrome menu (⋮) and choose “Install app” or “Add to Home screen”. Use Chrome, not an in-app browser.", "በChrome ሜኑ (⋮) «መተግበሪያ ጫን» ወይም «ወደ መነሻ ማያ ገጽ አክል» ይምረጡ።");
    if (/firefox/i.test(ua)) return t("Firefox on computers can’t install web apps. Open this page in Chrome or Edge.", "Firefox ኮምፒውተር ላይ መጫንን አይደግፍም። Chrome ወይም Edge ይጠቀሙ።");
    return t("In Chrome or Edge, click the install icon at the right of the address bar, or open the menu and choose “Install WanaGebya”.", "በChrome ወይም Edge አድራሻ መስመር ውስጥ ያለውን የመጫን አዶ ይንኩ፣ ወይም ሜኑ ▸ «ጫን»።");
  }

  function panel(cls) {
    var d = document.createElement("div"); d.className = cls; return d;
  }
  function el(tag, attrs) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); });
    return e;
  }

  function installProgress() {
    done = false; if (prog) prog.remove();
    prog = panel("wgi-prog"); prog.setAttribute("role", "status"); prog.setAttribute("aria-live", "polite");
    var img = el("img", { src: "pwa/icon-192.png", alt: "", width: "46", height: "46" });
    var txt = panel("wgi-text");
    txt.appendChild(el("strong", { text: t("Installing WanaGebya…", "ዋና ገበያ በመጫን ላይ…") }));
    txt.appendChild(el("span", { text: t("Hang on, this takes a few seconds.", "እባክዎ ይጠብቁ") }));
    var bar = panel("wgi-bar"); bar.appendChild(document.createElement("i")); txt.appendChild(bar);
    prog.appendChild(img); prog.appendChild(txt); document.body.appendChild(prog);
    clearTimeout(progTimer); progTimer = setTimeout(installDone, 25000);
  }
  function installDone() {
    if (done) return; done = true; clearTimeout(progTimer);
    if (!prog) { installProgress(); done = true; }
    prog.classList.add("done");
    var s = prog.querySelectorAll(".wgi-text > strong, .wgi-text > span");
    s[0].textContent = "✓ " + t("WanaGebya is installed!", "ዋና ገበያ ተጭኗል!");
    s[1].textContent = t("Open it from your home screen, app list or desktop.", "ከመነሻ ማያ ገጽዎ ወይም ከዴስክቶፕዎ ይክፈቱት።");
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (e) {}
    var p = prog; setTimeout(function () { p.classList.add("out"); setTimeout(function () { p.remove(); if (prog === p) prog = null; }, 450); }, 5000);
  }

  async function runPrompt() {
    if (!deferred) return false;
    var d = deferred, choice = null; deferred = null;
    try { d.prompt(); choice = await d.userChoice; } catch (e) {}
    if (card) { card.remove(); card = null; }
    if (choice && choice.outcome === "accepted") { if (pill) { pill.remove(); pill = null; } installProgress(); }
    else showPill();
    return true;
  }

  function showCard(kind) {
    if (card || standalone || dismissed()) return;
    card = panel("wgi-card"); card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Install WanaGebya");
    var txt = panel("wgi-text");
    txt.appendChild(el("strong", { text: t("Install the WanaGebya app", "የዋና ገበያ መተግበሪያን ይጫኑ") }));
    txt.appendChild(el("span", { text: kind === "ios"
      ? t("Tap Share, then “Add to Home Screen”.", "«አጋራ» ን ነክተው «ወደ መነሻ ማያ ገጽ አክል» ይምረጡ።")
      : t("Open the marketplace in one tap, full screen, like a normal app.", "ገበያውን በአንድ ንክኪ፣ እንደ መተግበሪያ በሙሉ ማያ ገጽ ይክፈቱ።") }));
    card.appendChild(el("img", { src: "pwa/icon-192.png", alt: "", width: "46", height: "46" }));
    card.appendChild(txt);
    if (kind !== "ios") {
      var go = el("button", { type: "button", class: "wgi-go", text: t("Install", "ጫን") });
      go.onclick = runPrompt; card.appendChild(go);
    }
    var x = el("button", { type: "button", class: "wgi-x", "aria-label": "Close", text: "✕" });
    x.onclick = function () { lsSet("wg_mkt_install_dismissed", String(Date.now())); card.remove(); card = null; showPill(); };
    card.appendChild(x);
    document.body.appendChild(card);
  }

  function showPill() {
    if (pill || card || prog) return;       // never stack on top of the card or the progress panel
    pill = el("button", { type: "button", class: "wgi-pill", text: "📲 " + t("Install app", "መተግበሪያ ጫን") });
    pill.onclick = async function () {
      if (!(await runPrompt())) alert(helpText());
    };
    document.body.appendChild(pill);
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e;
    setTimeout(function () { showCard("native"); }, 4000);
  });
  window.addEventListener("appinstalled", function () {
    if (card) { card.remove(); card = null; }
    if (pill) { pill.remove(); pill = null; }
    installDone();
  });

  document.addEventListener("DOMContentLoaded", function () {
    setTimeout(showPill, 8000);
    // when the card was open at 8s, the pill appears as soon as the card goes away (see showCard / close handlers)
    if (isIOS) setTimeout(function () { showCard("ios"); }, 6000);
  });
})();
