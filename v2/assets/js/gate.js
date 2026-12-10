/* Нумо Про — преглед: кодът се въвежда на началния екран (../index.html).
   Без отключване страницата връща там; след отключване показва бутон за смяна на версията.
   Защитата е само в браузъра и не е истинска сигурност. */
(function () {
  var ok = false;
  try { ok = sessionStorage.getItem("numo-unlocked") === "1"; } catch (e) {}
  if (!ok) {
    document.documentElement.style.visibility = "hidden";
    location.replace("../index.html");
    return;
  }
  function pill() {
    var a = document.createElement("a");
    a.href = "../index.html";
    a.textContent = "Версия 2 · смяна";
    a.style.cssText = "position:fixed;left:16px;bottom:16px;z-index:3000;padding:10px 16px;border-radius:999px;background:#0f2440;color:#fff;font:600 13px/1 system-ui,sans-serif;text-decoration:none;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);opacity:.92";
    document.body.appendChild(a);
  }
  if (document.body) pill(); else document.addEventListener("DOMContentLoaded", pill);
})();
