/* Нумо Про — преглед: кодът се въвежда на началния екран (../index.html).
   Без отключване страницата връща там; след отключване прилага избраната палитра
   и показва бутон за смяната ѝ. Защитата е само в браузъра и не е истинска сигурност. */
(function () {
  var ok = false, pal = "blue";
  try { ok = sessionStorage.getItem("numo-unlocked") === "1"; } catch (e) {}
  if (!ok) {
    document.documentElement.style.visibility = "hidden";
    location.replace("../index.html");
    return;
  }
  try {
    var q = /[?&]p=(blue|orange|green)\b/.exec(location.search);
    if (q) sessionStorage.setItem("numo-palette", q[1]);
    var st = sessionStorage.getItem("numo-palette");
    pal = st === "green" || st === "orange" ? st : "blue";
  } catch (e) {}
  if (pal !== "blue") document.documentElement.setAttribute("data-theme", pal);
  function pill() {
    var a = document.createElement("a");
    a.href = "../index.html";
    a.textContent = "Палитра: " + ({ green: "зелена", orange: "оранжева" }[pal] || "синя") + " · смяна";
    a.style.cssText = "position:fixed;left:16px;bottom:16px;z-index:3000;padding:10px 16px;border-radius:999px;background:" + ({ green: "#2c3119", orange: "#3b2317" }[pal] || "#0f2440") + ";color:#fff;font:600 13px/1 system-ui,sans-serif;text-decoration:none;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);opacity:.92";
    document.body.appendChild(a);
  }
  if (document.body) pill(); else document.addEventListener("DOMContentLoaded", pill);
})();
