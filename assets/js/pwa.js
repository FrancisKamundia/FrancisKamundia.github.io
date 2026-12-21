/* Bora — installable app: service worker, install prompt, home-screen help. */
(function () {
  "use strict";
  const ZS = window.ZS || {};
  const $ = ZS.$ || (s => document.querySelector(s));

  const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;
  let deferred = null;

  if (standalone) document.documentElement.classList.add("is-standalone");

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferred = event;
    document.querySelectorAll("[data-install]").forEach(btn => btn.removeAttribute("data-install-pending"));
  });

  window.addEventListener("appinstalled", () => {
    deferred = null;
    document.documentElement.classList.add("is-standalone");
    if (ZS.toast) ZS.toast("Bora installed", "Open it from your home screen — receipts stay in the ledger.", "success");
  });

  function buildHelp() {
    if (document.getElementById("installHelp")) return;
    const wrap = document.createElement("div");
    wrap.className = "modal";
    wrap.id = "installHelp";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML =
      '<div class="modal-head">' +
        '<div><h3>Add Bora to your home screen</h3>' +
        '<p class="pwa-sub">The wallet runs full screen, keeps its icons and works offline once installed.</p></div>' +
        '<button class="x-btn" data-pwa-close aria-label="Close">' + (ZS.icon ? ZS.icon("x", 14) : "&times;") + "</button>" +
      "</div>" +
      '<div class="modal-body pwa-help">' +
        '<div class="pwa-step"><span>01</span><div><b>iPhone or iPad</b><p>Open this page in Safari, tap the Share button, then choose <em>Add to Home Screen</em>.</p></div></div>' +
        '<div class="pwa-step"><span>02</span><div><b>Android</b><p>Open in Chrome and use the menu, then <em>Install app</em> or <em>Add to Home screen</em>.</p></div></div>' +
        '<div class="pwa-step"><span>03</span><div><b>Desktop</b><p>Look for the install icon in the address bar, or open the browser menu and choose <em>Install Bora</em>.</p></div></div>' +
      "</div>" +
      '<div class="modal-foot"><button class="btn btn-ghost btn-sm" data-pwa-close>Got it</button></div>';
    document.body.appendChild(wrap);
  }

  document.addEventListener("click", async event => {
    if (event.target.closest("[data-pwa-close]")) {
      if (ZS.closeOverlay) ZS.closeOverlay("#installHelp");
      return;
    }
    const btn = event.target.closest("[data-install]");
    if (!btn) return;

    if (deferred) {
      deferred.prompt();
      const choice = await deferred.userChoice;
      deferred = null;
      if (choice.outcome === "accepted" && ZS.toast) {
        ZS.toast("Installing Bora", "The app will appear on your home screen.", "info");
      }
      return;
    }
    if (standalone) {
      if (ZS.toast) ZS.toast("Already installed", "Bora is running as an app on this device.", "info");
      return;
    }
    buildHelp();
    if (ZS.openOverlay) ZS.openOverlay("#installHelp");
  });

  const tab = new URLSearchParams(location.search).get("tab");
  if (tab) {
    const target = document.querySelector('#tabbar [data-view="' + tab + '"]');
    if (target) target.click();
  }
})();
