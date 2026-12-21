/* Bora — store listings: switch stores, render the phone QR. */
(function () {
  "use strict";
  const ZS = window.ZS;
  const $ = ZS.$;
  const $$ = ZS.$$;

  const tabs = $$(".store-tab");
  const panels = $$("[data-panel]");

  function showStore(name) {
    tabs.forEach(t => {
      const on = t.dataset.store === name;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", String(on));
    });
    panels.forEach(p => { p.hidden = p.dataset.panel !== name; });
  }

  tabs.forEach(tab => tab.addEventListener("click", () => showStore(tab.dataset.store)));

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href="#play-listing"], a[href="#appstore-listing"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    const panel = document.getElementById(id);
    if (!panel) return;
    event.preventDefault();
    showStore(panel.dataset.panel);
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", "#" + id);
  });

  if (location.hash === "#appstore-listing") showStore("app");

  const qr = $("#qrBox");
  if (qr && ZS.qrSvg) {
    qr.innerHTML = ZS.qrSvg(new URL("app.html", location.href).href, 92);
  }
})();
