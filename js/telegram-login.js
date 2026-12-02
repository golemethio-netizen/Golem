/* Sign in with Telegram. Telegram signs the user's details; the Edge Function
   "telegram-auth" checks that signature and returns a one-time token, which
   Supabase turns into a normal session. Shared by the marketplace and Wana Dating. */
(function () {
  "use strict";
  function loadWidget() {
    return new Promise(function (resolve, reject) {
      if (window.Telegram && window.Telegram.Login) return resolve();
      var s = document.createElement("script");
      s.src = "https://telegram.org/js/telegram-widget.js?22";
      s.async = true;
      s.onload = function () { window.Telegram && window.Telegram.Login ? resolve() : reject(new Error("Telegram could not be loaded")); };
      s.onerror = function () { reject(new Error("Telegram could not be loaded. Check your internet connection.")); };
      document.head.appendChild(s);
    });
  }
  window.wanaTelegramSignIn = async function () {
    var botId = (window.WANA_LOGIN || {}).telegramBotId;
    if (!botId) throw new Error("Telegram sign-in is not set up yet.");
    await loadWidget();
    var tgUser = await new Promise(function (resolve, reject) {
      window.Telegram.Login.auth({ bot_id: botId }, function (u) {
        u ? resolve(u) : reject(new Error("Telegram sign-in was cancelled."));
      });
    });
    var res = await _supabase.functions.invoke("telegram-auth", { body: tgUser });
    var token = res && res.data && res.data.token_hash;
    if (res.error || !token) {
      var msg = (res && res.data && res.data.error) || "Telegram sign-in failed. Please try again.";
      throw new Error(msg);
    }
    var v = await _supabase.auth.verifyOtp({ token_hash: token, type: "magiclink" });
    if (v.error) throw new Error(v.error.message);
    return v.data;
  };
})();
